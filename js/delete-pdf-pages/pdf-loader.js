/**
 * PDFMaster - Delete PDF Pages: PDF.js Streaming Loader, URL Lifecycle & Dedicated Render Mode
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  D.isInspectorOpen = function () {
    const { inspectModalOverlay } = D.dom;
    return !!(
      inspectModalOverlay && inspectModalOverlay.classList.contains("open")
    );
  };

  D.revokeObjectUrlSafe = function (url) {
    if (url && typeof url === "string" && url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(url);
      } catch (e) {}
    }
  };

  D.revokeThumbnailUrls = function () {
    D.runtime.thumbnailObjectUrls.forEach((url) => D.revokeObjectUrlSafe(url));
    D.runtime.thumbnailObjectUrls.clear();
  };

  D.clearInspectCache = function () {
    D.runtime.inspectCache.forEach((url) => D.revokeObjectUrlSafe(url));
    D.runtime.inspectCache.clear();
  };

  D.canvasToImageUrl = function (canvas, quality = 0.7) {
    return new Promise((resolve) => {
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              // Deallocate canvas GPU/VRAM backing store AFTER encoding completes
              canvas.width = 0;
              canvas.height = 0;
              resolve({ url, isObjectUrl: true });
            } else {
              const dataUrl = canvas.toDataURL("image/jpeg", quality);
              canvas.width = 0;
              canvas.height = 0;
              resolve({ url: dataUrl, isObjectUrl: false });
            }
          },
          "image/jpeg",
          quality,
        );
      } else {
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        canvas.width = 0;
        canvas.height = 0;
        resolve({ url: dataUrl, isObjectUrl: false });
      }
    });
  };

  D.openPdfJsDocument = async function (url) {
    const loadingTask = D.pdfjsLib.getDocument({
      url,
      disableAutoFetch: true, // Stream only requested byte ranges
      disableStream: false,
      rangeChunkSize: D.PDFJS_RANGE_CHUNK_SIZE, // 256 KB chunks
      maxImageSize: 2 * 1024 * 1024,
      cMapPacked: true,
    });
    return loadingTask.promise;
  };

  D.ensurePdfJsDocOpen = async function () {
    const R = D.runtime;
    if (D.state.pdfJsDoc) return D.state.pdfJsDoc;
    if (!D.state.currentBlob) return null;

    if (R.pdfJsOpenPromise) return R.pdfJsOpenPromise;

    const targetBlob = D.state.currentBlob;
    if (!D.state.currentBlobUrl) {
      D.state.currentBlobUrl = URL.createObjectURL(targetBlob);
    }
    const targetUrl = D.state.currentBlobUrl;

    const openPromise = D.openPdfJsDocument(targetUrl)
      .then((doc) => {
        // Guard against reset or file switch while PDF.js was reopening
        if (D.state.currentBlob !== targetBlob || D.state.isDedicatedRendering) {
          try {
            doc.destroy();
          } catch (e) {}
          return null;
        }
        D.state.pdfJsDoc = doc;
        return doc;
      })
      .finally(() => {
        if (R.pdfJsOpenPromise === openPromise) {
          R.pdfJsOpenPromise = null;
        }
      });

    R.pdfJsOpenPromise = openPromise;
    return openPromise;
  };

  D.stopThumbnailQueue = function () {
    const R = D.runtime;
    R.queueRunId++;
    R.activeRenderWorkers = 0;
    R.isRenderingQueue = false;
    R.inFlightPages.clear();
  };

  D.destroyCurrentDoc = function () {
    const R = D.runtime;
    D.cancelScheduledDBSave();
    if (R.idlePersistHandle !== null) {
      if (
        R.idlePersistIsIdleCallback &&
        typeof window.cancelIdleCallback === "function"
      ) {
        window.cancelIdleCallback(R.idlePersistHandle);
      } else {
        clearTimeout(R.idlePersistHandle);
      }
      R.idlePersistHandle = null;
      R.idlePersistIsIdleCallback = false;
    }
    if (R.scrollSettleTimer) {
      clearTimeout(R.scrollSettleTimer);
      R.scrollSettleTimer = null;
    }
    R.isHighSpeedScrolling = false;

    if (R.thumbnailObserver) {
      R.thumbnailObserver.disconnect();
      R.thumbnailObserver = null;
    }
    R.renderQueue.length = 0;
    D.stopThumbnailQueue();
    R.pdfJsOpenPromise = null;
    R.pagesRenderedSinceCleanup = 0;

    if (R.currentInspectRenderTask) {
      try {
        R.currentInspectRenderTask.cancel();
      } catch (e) {}
      R.currentInspectRenderTask = null;
    }

    if (R.currentInspectPageProxy) {
      try {
        R.currentInspectPageProxy.cleanup();
      } catch (e) {}
      R.currentInspectPageProxy = null;
    }
    D.clearInspectCache();
    D.revokeThumbnailUrls();
    R.pageCards = [];

    if (D.state.pdfJsDoc) {
      try {
        D.state.pdfJsDoc.destroy();
      } catch (e) {}
      D.state.pdfJsDoc = null;
    }

    if (D.state.currentBlobUrl) {
      URL.revokeObjectURL(D.state.currentBlobUrl);
      D.state.currentBlobUrl = null;
    }

    R.lastGeneratedBlob = null;
    R.lastGeneratedName = "";
    D.state.currentBlob = null;
    D.state.hasPersistedBlob = false;
  };

  // =============================================
  //  DEDICATED RESOURCE CONTROL (FOR EXPORT)
  // =============================================
  D.enterDedicatedRenderMode = function () {
    const R = D.runtime;
    D.state.isDedicatedRendering = true;
    document.body.classList.add("rendering-mode");

    // 1. Immediately disconnect and halt thumbnail observer & rendering queue
    if (R.thumbnailObserver) {
      R.thumbnailObserver.disconnect();
    }
    R.renderQueue.length = 0;
    D.stopThumbnailQueue();
    R.pdfJsOpenPromise = null;
    R.pagesRenderedSinceCleanup = 0;

    // 2. Immediately stop any preview / inspector tasks & clear cache
    if (R.currentInspectRenderTask) {
      try {
        R.currentInspectRenderTask.cancel();
      } catch (e) {}
      R.currentInspectRenderTask = null;
    }
    if (R.currentInspectPageProxy) {
      try {
        R.currentInspectPageProxy.cleanup();
      } catch (e) {}
      R.currentInspectPageProxy = null;
    }
    if (D.isInspectorOpen()) {
      D.closeInspector();
    }
    D.clearInspectCache();

    // 3. Halt background persistence & scroll timers
    D.cancelScheduledDBSave();
    if (R.scrollSettleTimer) {
      clearTimeout(R.scrollSettleTimer);
      R.scrollSettleTimer = null;
    }
    if (R.toastTimer) {
      clearTimeout(R.toastTimer);
      R.toastTimer = null;
    }

    // 4. Instruct PDF.js to release all cached glyphs, images, and fonts
    if (D.state.pdfJsDoc) {
      try {
        Promise.resolve(D.state.pdfJsDoc.cleanup()).catch(() => {});
      } catch (e) {}
    }
  };

  D.resumeUnrenderedThumbnails = function () {
    const { pagesGrid, workspace } = D.dom;
    const R = D.runtime;
    if (
      !D.state.pdfJsDoc ||
      !pagesGrid ||
      !workspace ||
      !workspace.classList.contains("active")
    ) {
      return;
    }
    if (R.pageCards.length === 0) {
      D.initLazyThumbnailGrid();
      return;
    }
    if (!R.thumbnailObserver) return;
    for (let p = 1; p < R.pageCards.length; p++) {
      const ref = R.pageCards[p];
      if (ref && ref.card && ref.card.dataset.rendered !== "true") {
        R.thumbnailObserver.observe(ref.card);
      }
    }
    D.onScrollSettled();
  };

  D.exitDedicatedRenderMode = function () {
    D.state.isDedicatedRendering = false;
    document.body.classList.remove("rendering-mode");

    // Preserve already-rendered thumbnails instead of wiping and re-rendering the entire grid!
    if (D.state.pdfJsDoc) {
      D.resumeUnrenderedThumbnails();
    }
  };

  // =============================================
  //  ZERO-RAM FILE UPLOAD & STREAMING PIPELINE
  // =============================================
  D.handleFile = async function (file) {
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      D.showToast("Please select a valid PDF file.", "error");
      return;
    }

    // Load PDF first so all CPU/RAM resources are dedicated to parsing and rendering pages
    await D.loadPdfFromBlob(file, file.name);

    // Persist File/Blob to IndexedDB only when system is completely idle
    const targetBlob = D.state.currentBlob;
    const targetName = D.state.fileName;
    const idlePersist = () => {
      D.runtime.idlePersistHandle = null;
      D.runtime.idlePersistIsIdleCallback = false;
      if (
        targetBlob &&
        D.state.currentBlob === targetBlob &&
        !D.state.hasPersistedBlob
      ) {
        D.persistBlobToDB(targetBlob, targetName);
      }
    };
    if (window.requestIdleCallback) {
      D.runtime.idlePersistIsIdleCallback = true;
      D.runtime.idlePersistHandle = window.requestIdleCallback(idlePersist, {
        timeout: 4000,
      });
    } else {
      D.runtime.idlePersistIsIdleCallback = false;
      D.runtime.idlePersistHandle = setTimeout(idlePersist, 2000);
    }
  };

  D.loadPdfFromBlob = async function (
    blob,
    fileName,
    initialDeletedPages = [],
  ) {
    const { uploadZone, workspace, resultsCard } = D.dom;
    D.destroyCurrentDoc();

    D.state.fileName = fileName;
    D.state.fileSize = blob.size;
    D.state.currentBlob = blob;
    D.state.deletedPages = new Set(initialDeletedPages);
    D.state.history = [];
    D.state.future = [];

    D.showLoadingModal(
      true,
      "Opening PDF Document…",
      `Reading "${D.truncateFilename(fileName, 28)}" (${D.fmtBytes(blob.size)})…`,
      25,
      "⚡ Low-RAM Streaming Mode Active",
    );

    try {
      // Create a blob URL for PDF.js to stream chunks via native range requests
      D.state.currentBlobUrl = URL.createObjectURL(blob);

      // PDF.js configured for low RAM streaming with 256 KB range chunks
      D.state.pdfJsDoc = await D.openPdfJsDocument(D.state.currentBlobUrl);
      D.state.totalPages = D.state.pdfJsDoc.numPages;

      if (D.state.totalPages === 0) {
        throw new Error("This PDF contains 0 pages or is damaged.");
      }

      // Sanitize restored deletion indices so corrupt/stale DB entries cannot skew page counts
      const validDeleted = new Set();
      D.state.deletedPages.forEach((p) => {
        const n = Number(p);
        if (Number.isInteger(n) && n >= 1 && n <= D.state.totalPages) {
          validDeleted.add(n);
        }
      });
      D.state.deletedPages = validDeleted;

      D.updateLoadingProgress(80, "Building document workspace…");
      await new Promise((r) => setTimeout(r, 20));

      D.updateFileInfo();
      uploadZone.style.display = "none";
      workspace.classList.add("active");
      if (resultsCard) resultsCard.classList.remove("active");

      D.showLoadingModal(false);

      // Initialize virtualized lazy thumbnail grid with IntersectionObserver
      D.initLazyThumbnailGrid();
      D.updateSummary();
      D.updateHistoryButtons();
      D.scheduleDBSave();

      D.showToast(`Loaded "${fileName}" (${D.state.totalPages} pages)`);
    } catch (err) {
      D.showLoadingModal(false);
      console.error(err);
      D.showToast(
        "Could not open PDF: " + (err.message || "Encrypted or corrupted file"),
        "error",
        5000,
      );
    }
  };

  D.updateFileInfo = function () {
    const { fileNameEl, fileSizeEl, ramBadgeEl } = D.dom;
    if (fileNameEl) fileNameEl.textContent = D.state.fileName;
    if (fileSizeEl) {
      fileSizeEl.innerHTML = `<span>${D.fmtBytes(D.state.fileSize)}</span> · <span id="totalCount">${D.state.totalPages}</span> total pages`;
    }
    if (ramBadgeEl) {
      ramBadgeEl.className = "badge-low-ram";
      ramBadgeEl.textContent = "⚡ Low-RAM Active";
      ramBadgeEl.title =
        "Low-RAM Architecture Active: Blob streaming & virtualized on-demand thumbnail rendering.";
    }
  };
})();
