/**
 * PDFMaster - Core Compression Pipeline Engine
 * High-performance, memory-guarded compression engine supporting Mode A (Lossless Vector)
 * and Mode B (Hardware-Adaptive Multi-Page Downsampling with IndexedDB Streaming).
 */
(function () {
  "use strict";

  const state = window.PDFCompressState;
  const { fmtBytes, showToast } = window.PDFCompressUtils;
  const storage = window.PDFCompressStorage;
  const canvasPool = window.PDFCompressCanvasPool;
  const health = window.PDFCompressHealth;
  const ui = window.PDFCompressUI;
  const device = window.PDFCompressDevice;

  async function runCompression() {
    if (!state.currentBlob || !state.pdfJsDoc) return;

    const startTime = performance.now();
    const settings = ui.getEffectiveSettings();
    const allowedPages = ui.parsePageRange(state.pageRange, state.totalPages);

    const hwConfig =
      state.hardwareConfig ||
      (device && device.detectHardwareCapabilities
        ? device.detectHardwareCapabilities()
        : {
            tier: "Adaptive",
            startConcurrency: 10,
            minConcurrency: 1,
            maxConcurrency: 16,
            targetConcurrency: 10,
            maxPendingBuffer: 18,
            maxPoolCapacity: 16,
            maxCanvasDimension: 3200,
            maxRamBufferBytes: 64 * 1024 * 1024,
            workerCleanupInterval: 200,
            interPageYieldDelayMs: 0,
          });
    state.hardwareConfig = hwConfig;

    ui.showLoadingModal(
      true,
      "Compressing PDF…",
      "Preparing document compression…",
      5,
    );

    let usedDbSpill = false;
    let trackedBytesThisRun = 0;
    let cleanupCount = 0;
    let totalCleanupMs = 0;
    let governor = null;
    let peakWorkerCount = 1;
    const extraWorkers = []; // [{ worker, loadingTask, doc, range }]
    const workerDocs = [state.pdfJsDoc];
    const completedPageMap = new Map(); // pageNum -> { origViewport, storedInDb, fallbackBlob, byteSize }
    const embeddedPageMap = new Map(); // pageNum -> { embeddedImg, origViewport }
    const copiedPagesMap = new Map(); // pageNum -> lossless PDFLib PDFPage (unselected range pages)

    const teardownExtraWorkers = async () => {
      if (extraWorkers.length === 0) return;
      const toClose = extraWorkers.splice(0, extraWorkers.length);
      workerDocs.length = 1;
      await Promise.allSettled(
        toClose.map(async ({ worker, loadingTask, doc, range }) => {
          try {
            if (range && typeof range.abort === "function") range.abort();
          } catch (_) {}
          try {
            if (loadingTask && typeof loadingTask.destroy === "function") {
              await loadingTask.destroy();
            } else if (doc && typeof doc.destroy === "function") {
              await doc.destroy();
            }
          } catch (_) {}
          try {
            if (worker && typeof worker.destroy === "function")
              worker.destroy();
          } catch (_) {}
        }),
      );
    };

    try {
      let outBlob;

      // ==================================================
      //  MODE A: 100% LOSSLESS VECTOR & OBJECT COMPACT
      // ==================================================
      if (settings.isLossless) {
        ui.updateLoadingProgress(
          20,
          "Loading PDF catalog and stream dictionaries…",
        );
        const arrayBuf = await state.currentBlob.arrayBuffer();
        const pdfDoc = await PDFLib.PDFDocument.load(arrayBuf, {
          ignoreEncryption: true,
        });

        ui.updateLoadingProgress(
          50,
          "Stripping redundant metadata and unpackaging…",
        );
        pdfDoc.setProducer("PDFMaster (pdfmaster.co.in)");
        pdfDoc.setCreator("PDFMaster Client Compressor");

        ui.updateLoadingProgress(
          80,
          "Re-encoding Flate object streams with compression…",
        );
        const compressedBytes = await pdfDoc.save({
          useObjectStreams: true,
          addDefaultPage: false,
        });

        outBlob = new Blob([compressedBytes], { type: "application/pdf" });
      } else {
        // ==================================================
        //  MODE B: MULTI-PAGE ADAPTIVE CONCURRENT DOWNSAMPLING PIPELINE
        // ==================================================
        const newDoc = await PDFLib.PDFDocument.create();
        const total = state.totalPages;
        const targetDpi = Math.max(50, settings.dpi || 144);
        const scale = targetDpi / 72;
        const quality = Math.max(0.15, Math.min(0.95, settings.quality));

        // Copy unselected pages losslessly in a single batch when it fits safely in RAM.
        // pdf-lib expands a PDF ~3-4x in JS heap during load/copy; for huge PDFs (e.g. 368 MB)
        // fall back to the Blob.slice() streaming path to prevent browser OOM crashes.
        const unselectedIndices = [];
        if (allowedPages && allowedPages.size < total) {
          for (let p = 1; p <= total; p++) {
            if (!allowedPages.has(p)) unselectedIndices.push(p - 1);
          }
        }
        if (unselectedIndices.length > 0) {
          const preMetrics = health.sampleHealthMetrics();
          const maxSafeLosslessCopyBytes = 60 * 1024 * 1024;
          const estCopyPeakMb = Math.ceil(
            (state.currentBlob.size * 4) / 1048576,
          );
          const freeHeapMb = Math.max(
            0,
            preMetrics.limitMb - preMetrics.usedMb,
          );
          const canSafeLosslessCopy =
            state.currentBlob.size <= maxSafeLosslessCopyBytes &&
            !preMetrics.isWarning &&
            !preMetrics.isCritical &&
            (!preMetrics.hasPerformanceMemory ||
              estCopyPeakMb < freeHeapMb * 0.5);

          if (canSafeLosslessCopy) {
            ui.updateLoadingProgress(
              8,
              `Preserving ${unselectedIndices.length} unselected page(s) losslessly…`,
            );
            try {
              let srcBuf = await state.currentBlob.arrayBuffer();
              let srcDoc = await PDFLib.PDFDocument.load(srcBuf, {
                ignoreEncryption: true,
              });
              srcBuf = null; // Free raw buffer reference before copying pages
              const copiedPages = await newDoc.copyPages(
                srcDoc,
                unselectedIndices,
              );
              for (let i = 0; i < unselectedIndices.length; i++) {
                copiedPagesMap.set(unselectedIndices[i] + 1, copiedPages[i]);
              }
              srcDoc = null;
            } catch (copyErr) {
              console.warn(
                "Lossless copy of unselected pages failed; falling back to render:",
                copyErr,
              );
              copiedPagesMap.clear();
            }
          } else {
            showToast(
              "Large PDF detected — using low-RAM mode for unselected pages to avoid OOM.",
              "info",
              4500,
            );
          }
        }
        const pagesToRenderTotal = total - copiedPagesMap.size;

        // Configure spoof-proof memory-headroom + throughput adaptive governor
        governor =
          health && health.createAdaptiveGovernor
            ? health.createAdaptiveGovernor({
                startConcurrency:
                  hwConfig.startConcurrency || hwConfig.targetConcurrency || 10,
                minConcurrency: hwConfig.minConcurrency || 1,
                maxConcurrency: hwConfig.maxConcurrency || 16,
              })
            : null;
        if (governor) governor.start();
        let currentConcurrency =
          hwConfig.startConcurrency || hwConfig.targetConcurrency || 10;

        let nextPageToRender = 1;
        let nextPageToEmbed = 1;
        let pagesProcessedCount = 0;
        let renderedPagesDispatched = 0;
        let lastYieldTime = performance.now();

        const inFlightRenders = new Map(); // pageNum -> Promise

        // Safe multi-worker PDF.js pool (zero 368MB RAM duplication via Blob range transport)
        const initExtraWorkers = async () => {
          const initialMetrics = health.sampleHealthMetrics();
          if (initialMetrics.isWarning || initialMetrics.isCritical) return;
          if (
            pagesToRenderTotal < 24 ||
            state.currentBlob.size < 1024 * 1024
          ) {
            return;
          }

          const pdfjsLib =
            window.PDFCompressUtils && window.PDFCompressUtils.getPdfJsLib
              ? await window.PDFCompressUtils.getPdfJsLib()
              : window.pdfjsLib;
          if (
            !pdfjsLib ||
            typeof pdfjsLib.PDFWorker !== "function" ||
            !window.PDFCompressUtils.createPdfDocumentParams
          ) {
            return;
          }

          const rawCores =
            typeof navigator.hardwareConcurrency === "number" &&
            navigator.hardwareConcurrency > 0
              ? navigator.hardwareConcurrency
              : 0;
          const rawDevMem =
            typeof navigator.deviceMemory === "number" &&
            navigator.deviceMemory > 0
              ? navigator.deviceMemory
              : 0;
          // Conservative RAM safety guard: never spawn extra isolates on <= 2GB RAM or <= 2 cores.
          // Spoofed/unknown cores get 2 workers total on large files; mid-range (3-5 cores / <=4GB)
          // gets 2 workers; higher-core/RAM machines scale up to 3-4 workers.
          let targetWorkers = 1;
          if (
            (rawCores > 0 && rawCores <= 2) ||
            (rawDevMem > 0 && rawDevMem <= 2)
          ) {
            targetWorkers = 1;
          } else if (rawCores === 0) {
            if (
              pagesToRenderTotal >= 40 &&
              state.currentBlob.size >= 2 * 1024 * 1024
            ) {
              targetWorkers = 2;
            }
          } else if (rawCores <= 5 || (rawDevMem > 0 && rawDevMem <= 4)) {
            if (
              pagesToRenderTotal >= 40 &&
              state.currentBlob.size >= 2 * 1024 * 1024
            ) {
              targetWorkers = 2;
            }
          } else {
            targetWorkers =
              pagesToRenderTotal >= 150 &&
              state.currentBlob.size >= 10 * 1024 * 1024
                ? 4
                : pagesToRenderTotal >= 40 &&
                    state.currentBlob.size >= 2 * 1024 * 1024
                  ? 3
                  : 2;
          }

          const overrideMax = hwConfig && hwConfig.maxWorkers;
          if (typeof overrideMax === "number" && overrideMax >= 1) {
            targetWorkers = Math.min(targetWorkers, overrideMax);
          }

          const extraCount = Math.max(0, Math.min(3, targetWorkers - 1));
          if (extraCount === 0) return;

          const spawns = [];
          for (let i = 0; i < extraCount; i++) {
            spawns.push(
              (async () => {
                let worker = null;
                let loadingTask = null;
                let range = null;
                try {
                  worker = new pdfjsLib.PDFWorker();
                  const params =
                    await window.PDFCompressUtils.createPdfDocumentParams(
                      state.currentBlob,
                      pdfjsLib,
                      { worker },
                    );
                  range = params.range || null;
                  loadingTask = pdfjsLib.getDocument(params);
                  const doc = await loadingTask.promise;
                  return { worker, loadingTask, doc, range };
                } catch (err) {
                  console.warn("Extra PDF.js worker init skipped:", err);
                  try {
                    if (range && typeof range.abort === "function")
                      range.abort();
                  } catch (_) {}
                  try {
                    if (loadingTask && typeof loadingTask.destroy === "function")
                      await loadingTask.destroy();
                  } catch (_) {}
                  try {
                    if (worker && typeof worker.destroy === "function")
                      worker.destroy();
                  } catch (_) {}
                  return null;
                }
              })(),
            );
          }

          const created = await Promise.all(spawns);
          for (const entry of created) {
            if (entry && entry.doc) {
              extraWorkers.push(entry);
              workerDocs.push(entry.doc);
            }
          }
          peakWorkerCount = workerDocs.length;
        };

        await initExtraWorkers();

        // Safe drain helper so PDF.js cleanup() frees memory across all workers without throwing mid-render
        const flushInterval = hwConfig.workerCleanupInterval || 200;
        const warningCleanupCooldownPages = 12;
        let lastCleanupRenderCount = 0;
        const drainAndCleanup = async (keepLoadedFonts = true) => {
          const drainStart = performance.now();
          if (inFlightRenders.size > 0) {
            const settled = await Promise.allSettled(
              Array.from(inFlightRenders.values()),
            );
            const failed = settled.find((r) => r.status === "rejected");
            if (failed) throw failed.reason;
          }
          await Promise.allSettled(
            workerDocs.map(async (doc) => {
              if (doc && typeof doc.cleanup === "function") {
                try {
                  await doc.cleanup(keepLoadedFonts);
                } catch (_) {}
              }
            }),
          );
          cleanupCount++;
          totalCleanupMs += performance.now() - drainStart;
          // Anchor cooldown to renderedPagesDispatched so already-rendered pages embedded
          // right after the drain (or skipped copied pages) cannot immediately trigger another drain.
          lastCleanupRenderCount = renderedPagesDispatched;
          if (governor && typeof governor.markPause === "function") {
            governor.markPause();
          }
        };

        // Keep compressed JPEG blobs in RAM when healthy; spill to IndexedDB only under pressure
        const maxRamBufferBytes =
          hwConfig.maxRamBufferBytes || 64 * 1024 * 1024;
        let pendingBlobBytes = 0;

        // Individual Page Render Task
        const executePageRender = async (pageNum) => {
          let slot = null;
          let page = null;
          try {
            const doc = workerDocs[(pageNum - 1) % workerDocs.length] || state.pdfJsDoc;
            page = await doc.getPage(pageNum);
            const origViewport = page.getViewport({ scale: 1.0 });

            const isUnselected = allowedPages && !allowedPages.has(pageNum);
            const renderViewport = isUnselected
              ? page.getViewport({ scale: 1.5 })
              : page.getViewport({ scale });

            const targetWidth = Math.round(renderViewport.width);
            const targetHeight = Math.round(renderViewport.height);
            const needsGrayscale = Boolean(settings.grayscale && !isUnselected);
            slot = canvasPool.acquireCanvasSlot(
              targetWidth,
              targetHeight,
              needsGrayscale,
            );

            await page.render({
              canvasContext: slot.ctx,
              viewport: renderViewport,
            }).promise;

            // Fast 32-bit Grayscale conversion if requested
            if (needsGrayscale) {
              const imgData = slot.ctx.getImageData(
                0,
                0,
                slot.canvas.width,
                slot.canvas.height,
              );
              const d32 = new Uint32Array(imgData.data.buffer);
              const len = d32.length;
              for (let i = 0; i < len; i++) {
                const px = d32[i];
                const r = px & 0xff;
                const g = (px >> 8) & 0xff;
                const b = (px >> 16) & 0xff;
                const a = px & 0xff000000;
                const gray = (r * 77 + g * 151 + b * 28) >> 8;
                d32[i] = a | (gray << 16) | (gray << 8) | gray;
              }
              slot.ctx.putImageData(imgData, 0, 0);
            }

            const jpegBlob = await new Promise((res) =>
              slot.canvas.toBlob(res, "image/jpeg", quality),
            );
            if (!jpegBlob) {
              throw new Error(`Failed to encode page ${pageNum} as JPEG.`);
            }

            const byteSize = jpegBlob.size;
            const currentMetrics = health.sampleHealthMetrics();
            const shouldSpillToDb =
              Boolean(storage && storage.storeRenderedPageInDB) &&
              (currentMetrics.isWarning ||
                currentMetrics.isCritical ||
                pendingBlobBytes + byteSize > maxRamBufferBytes);

            let storedOk = false;
            if (shouldSpillToDb) {
              const pageData = {
                pageNum,
                width: origViewport.width,
                height: origViewport.height,
                jpegBlob,
              };
              storedOk = await storage.storeRenderedPageInDB(pageNum, pageData);
              if (storedOk) {
                usedDbSpill = true;
              }
            }

            if (!storedOk) {
              pendingBlobBytes += byteSize;
            }
            trackedBytesThisRun += byteSize;
            canvasPool.addTrackedBytes(byteSize);

            return {
              pageNum,
              origViewport,
              storedInDb: storedOk,
              fallbackBlob: storedOk ? null : jpegBlob,
              byteSize,
            };
          } finally {
            if (slot) canvasPool.releaseCanvasSlot(slot);
            if (page && typeof page.cleanup === "function") page.cleanup();
          }
        };

        // Sliding window pipeline execution
        while (nextPageToEmbed <= total) {
          // 1. Health check & adaptive AIMD + frame-watchdog governor
          const metrics = health.sampleHealthMetrics();

          const renderedSinceCleanup =
            renderedPagesDispatched - lastCleanupRenderCount;
          let didDrainThisTick = false;
          if (governor) {
            const govState = governor.onTick(metrics);
            currentConcurrency = govState.concurrency;
            if (govState.action === "critical") {
              await drainAndCleanup(false);
              await teardownExtraWorkers();
              didDrainThisTick = true;
              canvasPool.purgeCanvasSlotPool();
              await new Promise((r) => setTimeout(r, 40));
            } else if (govState.action === "warning") {
              if (
                nextPageToRender <= total &&
                renderedSinceCleanup >= warningCleanupCooldownPages
              ) {
                await drainAndCleanup(true);
                didDrainThisTick = true;
              } else {
                await new Promise((r) => setTimeout(r, 15));
              }
            }
          } else if (metrics.isCritical) {
            currentConcurrency = 1;
            await drainAndCleanup(false);
            await teardownExtraWorkers();
            didDrainThisTick = true;
            canvasPool.purgeCanvasSlotPool();
            await new Promise((r) => setTimeout(r, 40));
          } else if (metrics.isWarning) {
            currentConcurrency = Math.max(1, Math.floor(currentConcurrency / 2));
            if (
              nextPageToRender <= total &&
              renderedSinceCleanup >= warningCleanupCooldownPages
            ) {
              await drainAndCleanup(true);
              didDrainThisTick = true;
            } else {
              await new Promise((r) => setTimeout(r, 15));
            }
          }

          // Safety drain only when not already drained this tick (wider cap when heap API is available)
          const safetyFlushInterval = metrics.hasPerformanceMemory
            ? flushInterval
            : Math.min(flushInterval, 100);
          if (
            !didDrainThisTick &&
            nextPageToRender <= total &&
            renderedSinceCleanup >= safetyFlushInterval
          ) {
            await drainAndCleanup(true);
            didDrainThisTick = true;
          }

          // Strict pending buffer limit to prevent RAM accumulation while feeding the pipeline
          const maxPendingBuffer = Math.min(
            hwConfig.maxPendingBuffer || 18,
            Math.max(4, currentConcurrency + 2),
          );

          // 2. Dispatch tasks up to currentConcurrency while buffers are not full (skip lossless copied pages)
          while (
            inFlightRenders.size < currentConcurrency &&
            nextPageToRender <= total &&
            completedPageMap.size < maxPendingBuffer &&
            embeddedPageMap.size < 64
          ) {
            if (copiedPagesMap.has(nextPageToRender)) {
              nextPageToRender++;
              continue;
            }
            const p = nextPageToRender++;
            renderedPagesDispatched++;
            const pPromise = executePageRender(p)
              .then((res) => {
                inFlightRenders.delete(p);
                completedPageMap.set(p, res);
              })
              .catch((err) => {
                inFlightRenders.delete(p);
                throw err;
              });
            inFlightRenders.set(p, pPromise);
          }

          // 3a. Eagerly embed EVERY ready page immediately (prevents head-of-line blocking behind a slow page)
          let didEmbedAny = false;
          if (completedPageMap.size > 0) {
            const readyEntries = Array.from(completedPageMap.entries());
            completedPageMap.clear();
            for (const [readyPageNum, item] of readyEntries) {
              didEmbedAny = true;

              let pageRecord = null;
              if (item.storedInDb && storage) {
                pageRecord = await storage.getRenderedPageFromDB(readyPageNum);
              }
              const blob = pageRecord ? pageRecord.jpegBlob : item.fallbackBlob;
              if (!blob) {
                throw new Error(
                  `Missing rendered JPEG data for page ${readyPageNum}.`,
                );
              }
              const jpegBytes = new Uint8Array(await blob.arrayBuffer());

              const embeddedImg = await newDoc.embedJpg(jpegBytes);
              embeddedPageMap.set(readyPageNum, {
                embeddedImg,
                origViewport: item.origViewport,
              });

              // Clean up DB entry immediately only when spilled to IndexedDB
              if (item.storedInDb && storage) {
                await storage.deleteRenderedPageFromDB(readyPageNum);
              } else {
                pendingBlobBytes = Math.max(0, pendingBlobBytes - item.byteSize);
              }

              // Immediately dereference raw blob buffer so browser GC can reclaim memory
              trackedBytesThisRun = Math.max(
                0,
                trackedBytesThisRun - item.byteSize,
              );
              canvasPool.removeTrackedBytes(item.byteSize);
              pageRecord = null;
              item.fallbackBlob = null;

              const nowEmbed = performance.now();
              if (nowEmbed - lastYieldTime > 16) {
                await new Promise((r) => setTimeout(r, 0));
                lastYieldTime = performance.now();
              }
            }
          }

          // 3b. Add pages to the PDF document in strict ascending order (1, 2, 3...)
          while (
            copiedPagesMap.has(nextPageToEmbed) ||
            embeddedPageMap.has(nextPageToEmbed)
          ) {
            if (copiedPagesMap.has(nextPageToEmbed)) {
              const copiedPage = copiedPagesMap.get(nextPageToEmbed);
              copiedPagesMap.delete(nextPageToEmbed);
              newDoc.addPage(copiedPage);
              pagesProcessedCount++;
              nextPageToEmbed++;
              const pct = Math.round(10 + (pagesProcessedCount / total) * 80);
              ui.updateLoadingProgress(
                pct,
                `Keeping page ${pagesProcessedCount} of ${total} (original quality)…`,
              );
              continue;
            }
            const entry = embeddedPageMap.get(nextPageToEmbed);
            embeddedPageMap.delete(nextPageToEmbed);

            const newPage = newDoc.addPage([
              entry.origViewport.width,
              entry.origViewport.height,
            ]);
            newPage.drawImage(entry.embeddedImg, {
              x: 0,
              y: 0,
              width: entry.origViewport.width,
              height: entry.origViewport.height,
            });

            pagesProcessedCount++;
            nextPageToEmbed++;
            if (governor) {
              currentConcurrency = governor.onPageComplete(metrics);
            }

            const pct = Math.round(10 + (pagesProcessedCount / total) * 80);
            ui.updateLoadingProgress(
              pct,
              `Downsampling page ${pagesProcessedCount} of ${total} (${targetDpi} DPI)…`,
            );

            // Yield if critical to allow GC sweep
            if (metrics.isCritical) {
              await new Promise((r) => setTimeout(r, 40));
            } else if (hwConfig.interPageYieldDelayMs > 0) {
              await new Promise((r) =>
                setTimeout(r, hwConfig.interPageYieldDelayMs),
              );
            }
          }


          // 5. Cooperative event-loop yielding to guarantee UI responsiveness
          const now = performance.now();
          if (now - lastYieldTime > 16) {
            await new Promise((r) => setTimeout(r, 0));
            lastYieldTime = performance.now();
          }

          // 6. Wait for ANY in-flight render to finish when no ready page is waiting to embed
          if (inFlightRenders.size > 0 && completedPageMap.size === 0) {
            await Promise.race(inFlightRenders.values());
          } else if (!didEmbedAny && nextPageToEmbed <= total) {
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        ui.updateLoadingProgress(
          94,
          "Packing PDF object streams and cross-reference table…",
        );
        newDoc.setProducer("PDFMaster (pdfmaster.co.in)");
        newDoc.setCreator("PDFMaster Client Compressor");

        const pdfBytes = await newDoc.save({
          useObjectStreams: true,
          addDefaultPage: false,
        });

        outBlob = new Blob([pdfBytes], { type: "application/pdf" });
      }

      ui.updateLoadingProgress(100, "Compression complete! Preparing results…");

      state.lastCompressedBlob = outBlob;
      state.lastCompressedName = state.fileName.replace(
        /\.pdf$/i,
        "-compressed.pdf",
      );

      const durationMs = Math.max(1, Math.round(performance.now() - startTime));
      ui.showLoadingModal(false);

      // Present Results Card
      ui.renderResults(outBlob, durationMs);

      // Trigger Universal Popup
      if (
        window.PDFMasterPopup &&
        typeof window.PDFMasterPopup.show === "function"
      ) {
        const savedBytes = Math.max(0, state.fileSize - outBlob.size);
        const savedPct = Math.round((savedBytes / state.fileSize) * 100);

        window.PDFMasterPopup.show({
          title: "Thank You for Using PDF<span>Master</span>!",
          desc: `Your PDF was compressed from <strong>${fmtBytes(state.fileSize)}</strong> to <strong>${fmtBytes(outBlob.size)}</strong> (Saved ${savedPct}%). Zero server uploads.`,
          fileName: state.lastCompressedName,
          fileType: "pdf",
          fileDetails: `${state.totalPages} pages • ${fmtBytes(outBlob.size)} • Saved ${savedPct}% • 100% Private`,
          downloadText: "Download Compressed PDF",
          toolName: "Compress PDF",
          durationMs: durationMs,
          blob: outBlob,
          onSecondary: () => {
            const resultsCard = document.getElementById("resultsCard");
            if (resultsCard) {
              resultsCard.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
              });
            }
          },
        });
      }
    } catch (err) {
      console.error("Compression failed:", err);
      ui.showLoadingModal(false);
      showToast(
        "Compression failed: " + (err.message || "Unknown error occurred"),
        "error",
      );
    } finally {
      if (governor) {
        governor.stop();
        state.lastAdaptiveStats = Object.assign(governor.getStats(), {
          cleanups: cleanupCount,
          cleanupMs: Math.round(totalCleanupMs),
          workers: peakWorkerCount,
          pdfjsVersion: window.PDFJS_VERSION || "unknown",
        });
      }
      await teardownExtraWorkers();
      completedPageMap.clear();
      embeddedPageMap.clear();
      copiedPagesMap.clear();
      if (trackedBytesThisRun > 0) {
        canvasPool.removeTrackedBytes(trackedBytesThisRun);
        trackedBytesThisRun = 0;
      }
      canvasPool.purgeCanvasSlotPool();
      if (usedDbSpill && storage && storage.clearRenderedPagesFromDB) {
        await storage.clearRenderedPagesFromDB();
      }
    }
  }

  window.PDFCompressPipeline = {
    runCompression,
  };
})();
