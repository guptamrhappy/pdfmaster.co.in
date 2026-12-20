/**
 * PDFMaster - Delete PDF Pages: Export Engine
 * (In-Place Page Unlinking + Reachability Mark-and-Sweep GC + Object Streams)
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  // Iterative (recursion-free), time-budgeted mark-and-sweep GC for pdf-lib contexts.
  // Removes orphaned page nodes, images, content streams, and unshared resources after removePage().
  D.pruneUnreachableObjects = async function (pdfDoc, deletedPageRefs) {
    const { PDFName, PDFDict, PDFArray, PDFStream, PDFRef, PDFNull } = PDFLib;
    const context = pdfDoc && pdfDoc.context;
    if (
      !context ||
      !context.indirectObjects ||
      !context.trailerInfo ||
      !context.trailerInfo.Root ||
      !PDFName ||
      !PDFDict ||
      !PDFArray ||
      !PDFStream ||
      !PDFRef ||
      !PDFNull
    ) {
      return 0;
    }

    const nowFn =
      typeof performance !== "undefined" && typeof performance.now === "function"
        ? () => performance.now()
        : () => Date.now();
    const budgetMs = D.MAIN_THREAD_BUDGET_MS || 24;
    const yieldFn =
      typeof D.yieldToMain === "function"
        ? D.yieldToMain
        : () => new Promise((r) => setTimeout(r, 0));
    let lastYield = nowFn();
    let ops = 0;

    // Remove top-level AcroForm field widgets that live directly on deleted pages
    // so their appearance streams (/AP) are also eligible for garbage collection.
    const acroForm = pdfDoc.catalog.lookupMaybe(
      PDFName.of("AcroForm"),
      PDFDict,
    );
    if (acroForm) {
      const fields = acroForm.lookupMaybe(PDFName.of("Fields"), PDFArray);
      if (fields) {
        for (let i = fields.size() - 1; i >= 0; i--) {
          const fieldDict = context.lookupMaybe(fields.get(i), PDFDict);
          if (!fieldDict) continue;
          const pageRef = fieldDict.get(PDFName.of("P"));
          if (pageRef instanceof PDFRef && deletedPageRefs.has(pageRef.tag)) {
            fields.remove(i);
          }
        }
      }
    }

    // Never traverse into deletedPageRefs so bookmarks (/Outlines), link
    // annotations (/Annots), /StructTreeRoot, /Dests, or /AcroForm widgets
    // cannot resurrect deleted pages and their embedded images/streams.
    const reachable = new Set();
    const visitedDirect = new Set();
    const stack = [];

    const enqueue = (obj) => {
      if (!obj) return;
      if (obj instanceof PDFRef) {
        if (deletedPageRefs.has(obj.tag) || reachable.has(obj.tag)) return;
        reachable.add(obj.tag);
        const target = context.lookup(obj);
        if (target) stack.push(target);
      } else if (
        obj instanceof PDFDict ||
        obj instanceof PDFArray ||
        obj instanceof PDFStream
      ) {
        if (visitedDirect.has(obj)) return;
        visitedDirect.add(obj);
        stack.push(obj);
      }
    };

    enqueue(context.trailerInfo.Root);
    enqueue(context.trailerInfo.Info);
    enqueue(context.trailerInfo.Encrypt);

    while (stack.length > 0) {
      const cur = stack.pop();
      if (cur instanceof PDFDict) {
        const entries = cur.entries();
        for (let i = 0; i < entries.length; i++) {
          const [key, val] = entries[i];
          if (val instanceof PDFRef && deletedPageRefs.has(val.tag)) {
            cur.delete(key);
          } else {
            enqueue(val);
          }
        }
      } else if (cur instanceof PDFArray) {
        for (let i = 0; i < cur.size(); i++) {
          const val = cur.get(i);
          if (val instanceof PDFRef && deletedPageRefs.has(val.tag)) {
            cur.set(i, PDFNull);
          } else {
            enqueue(val);
          }
        }
      } else if (cur instanceof PDFStream) {
        enqueue(cur.dict);
      }

      // Check elapsed budget only every 64 nodes (near-zero overhead, avoids >50ms Long Tasks)
      if ((++ops & 63) === 0 && nowFn() - lastYield >= budgetMs) {
        await yieldFn();
        lastYield = nowFn();
      }
    }

    if (reachable.size === 0) return 0;

    let removedCount = 0;
    const allRefs = Array.from(context.indirectObjects.keys());
    for (let i = 0; i < allRefs.length; i++) {
      const ref = allRefs[i];
      if (!reachable.has(ref.tag)) {
        context.delete(ref);
        removedCount++;
      }
      if ((i & 255) === 255 && nowFn() - lastYield >= budgetMs) {
        await yieldFn();
        lastYield = nowFn();
      }
    }
    return removedCount;
  };

  D.generateModifiedPdf = async function () {
    const { resultsCard, origPagesStat, newPagesStat, newSizeStat } = D.dom;
    if (D.state.isDedicatedRendering) return;

    const delCount = D.state.deletedPages.size;
    const keepCount = D.state.totalPages - delCount;

    if (delCount === 0) {
      D.showToast(
        "No pages are marked for deletion. Please select pages to remove.",
        "warning",
      );
      return;
    }

    if (keepCount === 0) {
      D.showToast(
        "You cannot delete all pages. At least 1 page must remain in the document.",
        "error",
      );
      return;
    }

    const deleteStartTime = performance.now();
    if (D.dom.deletePdfBtn) {
      D.dom.deletePdfBtn.disabled = true;
      D.dom.deletePdfBtn.blur();
    }
    D.enterDedicatedRenderMode();

    D.showLoadingModal(
      true,
      "Deleting Pages & Generating PDF…",
      "Please wait while we remove the selected pages and optimize your PDF…",
      15,
      "⚡ 100% Dedicated Render Mode",
      "Preparing document…",
    );
    // Guarantee the browser paints the modal + spinning indicator before heavy work starts
    await D.yieldToFrame();

    try {
      // 1. Retrieve Blob
      let blob = D.state.currentBlob;
      if (!blob) {
        D.updateLoadingProgress(20, "Retrieving document from local storage…");
        const db = await D.openDB();
        const tx = db.transaction(["delete_data"], "readonly");
        const req = tx.objectStore("delete_data").get("file");
        const record = await new Promise((res, rej) => {
          req.onsuccess = () => res(req.result);
          req.onerror = () => rej(req.error);
        });
        if (record && record.blob) {
          blob = record.blob;
        } else if (record && record.bytes) {
          blob = new Blob([record.bytes], { type: "application/pdf" });
        } else {
          throw new Error("Could not retrieve document from local storage.");
        }
      }

      // For huge PDFs (>100 MB), release the PDF.js worker/document handle while
      // pdf-lib holds the full document in memory; it reopens lazily if needed.
      if (D.state.fileSize > D.LARGE_PDF_RELEASE_BYTES && D.state.pdfJsDoc) {
        try {
          D.state.pdfJsDoc.destroy();
        } catch (e) {}
        D.state.pdfJsDoc = null;
      }

      D.updateLoadingProgress(30, "Preparing dedicated memory buffer…");
      await new Promise((r) => setTimeout(r, 60));

      let srcBuffer = await blob.arrayBuffer();

      D.updateLoadingProgress(45, "Loading PDF catalog…");
      await new Promise((r) => setTimeout(r, 20));

      // Use Fast (1500) on standard hardware, Medium (500) on older/low-RAM hardware
      // so the progress spinner keeps updating smoothly during large PDF parses.
      const parseSpeed = D.IS_CONSTRAINED_DEVICE
        ? PDFLib.ParseSpeeds && PDFLib.ParseSpeeds.Medium
          ? PDFLib.ParseSpeeds.Medium
          : 500
        : PDFLib.ParseSpeeds && PDFLib.ParseSpeeds.Fast
          ? PDFLib.ParseSpeeds.Fast
          : 1500;
      let pdfDoc = await PDFLib.PDFDocument.load(srcBuffer, {
        ignoreEncryption: true,
        parseSpeed,
        updateMetadata: false,
      });

      // Release original ArrayBuffer immediately from JS heap
      srcBuffer = null;

      // 2. Compute 0-based page indices to delete in DESCENDING order
      const toDeleteDesc = Array.from(D.state.deletedPages)
        .map((p) => p - 1)
        .sort((a, b) => b - a);

      const totalToDelete = toDeleteDesc.length;
      const allPages = pdfDoc.getPages();
      const deletedPageRefs = new Set();
      for (let i = 0; i < totalToDelete; i++) {
        const page = allPages[toDeleteDesc[i]];
        if (page && page.ref && page.ref.tag) {
          deletedPageRefs.add(page.ref.tag);
        }
      }

      D.updateLoadingProgress(
        60,
        `Unlinking ${totalToDelete} page nodes from document catalog…`,
      );
      await D.yieldToMain();

      // 3. In-place catalog leaf-node unlinking with time-budgeted yielding (~24ms chunks)
      const budgetMs = D.MAIN_THREAD_BUDGET_MS || 24;
      let lastYield = performance.now();
      for (let i = 0; i < totalToDelete; i++) {
        pdfDoc.removePage(toDeleteDesc[i]);
        if (performance.now() - lastYield >= budgetMs) {
          const pct = 60 + Math.round(((i + 1) / totalToDelete) * 15);
          D.updateLoadingProgress(
            pct,
            `Deleted ${i + 1} of ${totalToDelete} pages…`,
          );
          await D.yieldToMain();
          lastYield = performance.now();
        }
      }

      // 4. Garbage-collect orphaned indirect objects (deleted page images, streams, fonts, etc.)
      D.updateLoadingProgress(
        78,
        "Removing orphaned page data & optimizing file size…",
      );
      await D.yieldToMain();
      await D.pruneUnreachableObjects(pdfDoc, deletedPageRefs);

      // 5. Serialize with compressed object streams & XRef stream
      // (PDFStream objects like images/content streams are NOT re-buffered into ObjStm!)
      D.updateLoadingProgress(86, "Finalizing and serializing PDF structure…");
      await D.yieldToMain();

      let outputBytes = await pdfDoc.save({
        useObjectStreams: true,
        objectsPerTick: D.IS_CONSTRAINED_DEVICE ? 80 : 150,
      });

      // Release PDFDocument AST immediately
      pdfDoc = null;

      D.updateLoadingProgress(98, "Preparing download file…");
      await new Promise((r) => setTimeout(r, 20));

      const outBlob = new Blob([outputBytes], { type: "application/pdf" });
      outputBytes = null;
      D.runtime.lastGeneratedBlob = outBlob;

      const baseName = D.state.fileName.replace(/\.[^/.]+$/, "");
      D.runtime.lastGeneratedName = `${baseName}-pages-removed.pdf`;

      D.updateLoadingProgress(100, "Done! Ready for download.");
      await new Promise((r) => setTimeout(r, 150));

      D.showLoadingModal(false);

      if (resultsCard) {
        resultsCard.classList.add("active");
        if (origPagesStat)
          origPagesStat.textContent = `${D.state.totalPages} pages`;
        if (newPagesStat)
          newPagesStat.textContent = `${keepCount} pages (${delCount} removed)`;
        if (newSizeStat) newSizeStat.textContent = D.fmtBytes(outBlob.size);
        resultsCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      if (
        window.PDFMasterPopup &&
        typeof window.PDFMasterPopup.show === "function"
      ) {
        window.PDFMasterPopup.show({
          title: "Thank You for Using PDF<span>Master</span>!",
          desc: `Your selected ${delCount} page(s) have been removed. Everything was processed right on your device for <strong>100% privacy</strong>.`,
          fileName: D.runtime.lastGeneratedName,
          fileType: "pdf",
          fileDetails: `${keepCount} pages remaining • ${D.fmtBytes(outBlob.size)} • 100% Private`,
          downloadText: "Download Clean PDF",
          toolName: "Delete PDF Pages",
          durationMs: Math.max(
            1,
            Math.round(performance.now() - deleteStartTime),
          ),
          blob: outBlob,
          onSecondary: () => {
            if (resultsCard)
              resultsCard.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
              });
          },
        });
      } else {
        D.downloadBlob(outBlob, D.runtime.lastGeneratedName);
        D.showToast(
          `Success! Deleted ${delCount} page(s) and downloaded "${D.runtime.lastGeneratedName}"`,
          "success",
          5000,
        );
      }
    } catch (err) {
      D.showLoadingModal(false);
      console.error("PDF modification error:", err);
      D.showToast(
        "Failed to generate modified PDF: " + (err.message || err),
        "error",
        5000,
      );
    } finally {
      D.exitDedicatedRenderMode();
      D.updateSummary();
    }
  };
})();
