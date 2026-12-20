/**
 * PDFMaster - Delete PDF Pages: High-Resolution Page Inspector Modal
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  D.openInspector = async function (pageNum) {
    const { inspectModalOverlay, inspectModalTitle } = D.dom;
    if (
      (!D.state.pdfJsDoc && !D.state.currentBlob) ||
      !inspectModalOverlay ||
      D.state.isDedicatedRendering
    ) {
      return;
    }

    // Halt background thumbnail rendering immediately so 100% resources are dedicated to preview!
    D.stopThumbnailQueue();

    D.state.inspectingPage = pageNum;
    inspectModalOverlay.classList.add("open");

    if (inspectModalTitle) {
      inspectModalTitle.textContent = `Page ${pageNum} of ${D.state.totalPages}`;
    }

    D.updateInspectorToggleBtn();
    await D.ensurePdfJsDocOpen();
    if (D.state.inspectingPage === pageNum && D.isInspectorOpen()) {
      D.renderInspectorPage(pageNum);
    }
  };

  D.closeInspector = function () {
    const { inspectModalOverlay, inspectModalBody } = D.dom;
    const R = D.runtime;

    if (inspectModalOverlay) inspectModalOverlay.classList.remove("open");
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
    if (inspectModalBody) inspectModalBody.innerHTML = "";
    if (D.state.pdfJsDoc) {
      try {
        Promise.resolve(D.state.pdfJsDoc.cleanup()).catch(() => {});
      } catch (e) {}
    }

    // Resume thumbnail rendering if not in dedicated export mode and items are queued
    if (!D.state.isDedicatedRendering && R.renderQueue.length > 0) {
      D.processThumbnailQueue();
    }
  };

  D.updateInspectorToggleBtn = function () {
    const { inspectToggleBtn } = D.dom;
    if (!inspectToggleBtn) return;
    const isDel = D.state.deletedPages.has(D.state.inspectingPage);
    inspectToggleBtn.className = isDel
      ? "btn-secondary"
      : "btn-primary btn-danger";
    inspectToggleBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        ${
          isDel
            ? `<polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>`
            : `<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>`
        }
      </svg>
      <span>${isDel ? "Restore This Page" : "Mark Page for Deletion"}</span>
    `;
  };

  D.renderInspectorPage = async function (pageNum) {
    const { inspectModalBody, inspectPrevBtn, inspectNextBtn } = D.dom;
    const R = D.runtime;
    if (!inspectModalBody || !D.state.pdfJsDoc) return;

    // 1. Instantly cancel previous in-flight inspector render task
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

    if (inspectPrevBtn) inspectPrevBtn.disabled = pageNum <= 1;
    if (inspectNextBtn) inspectNextBtn.disabled = pageNum >= D.state.totalPages;

    // 2. Check LRU preview cache (0ms instant load)
    if (R.inspectCache.has(pageNum)) {
      const cachedUrl = R.inspectCache.get(pageNum);
      inspectModalBody.innerHTML = "";
      const img = document.createElement("img");
      img.className = "inspect-canvas";
      img.src = cachedUrl;
      img.alt = `Page ${pageNum} Preview`;
      inspectModalBody.appendChild(img);
      return;
    }

    // 3. Instant thumbnail bridge: show existing grid thumbnail while high-res renders
    const gridRef = R.pageCards[pageNum];
    const gridCard = gridRef && gridRef.card;
    const existingThumb = gridCard
      ? gridCard.querySelector("img.page-canvas")
      : null;

    if (existingThumb && existingThumb.src) {
      inspectModalBody.innerHTML = `
        <div class="inspect-container" style="position:relative;display:flex;justify-content:center;align-items:center;width:100%;">
          <img class="inspect-canvas inspect-thumb-bridge" src="${existingThumb.src}" alt="Page ${pageNum}" style="filter:blur(0.5px);opacity:0.92;transition:filter 0.2s,opacity 0.2s;" />
          <div class="inspect-badge" style="position:absolute;bottom:12px;right:12px;background:rgba(20,24,33,0.75);color:#fff;font-size:0.75rem;padding:4px 10px;border-radius:20px;backdrop-filter:blur(4px);pointer-events:none;display:flex;align-items:center;gap:6px;">
            <div class="spinner" style="width:10px;height:10px;border-width:1.5px;border-top-color:#fff;"></div>
            <span>Optimizing preview…</span>
          </div>
        </div>
      `;
    } else {
      inspectModalBody.innerHTML = `
        <div class="page-loading">
          <div class="spinner"></div>
          <span>Loading Page ${pageNum}…</span>
        </div>
      `;
    }

    try {
      const page = await D.state.pdfJsDoc.getPage(pageNum);
      if (D.state.inspectingPage !== pageNum) {
        page.cleanup();
        return;
      }
      R.currentInspectPageProxy = page;

      // 4. Adaptive scale: fit container without over-rendering oversized canvases
      const unscaled = page.getViewport({ scale: 1.0 });
      const modalW = inspectModalBody.clientWidth || 640;
      const modalH = inspectModalBody.clientHeight || 500;
      const targetW = Math.max(300, Math.min(modalW - 40, 720));
      const targetH = Math.max(300, Math.min(modalH - 40, 650));
      const fitScale = Math.min(
        targetW / unscaled.width,
        targetH / unscaled.height,
      );
      const optimalScale = Math.min(
        Math.max(fitScale * (window.devicePixelRatio > 1 ? 1.25 : 1.0), 0.75),
        1.4,
      );

      const viewport = page.getViewport({ scale: optimalScale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext("2d", { alpha: false });

      const renderTask = page.render({
        canvasContext: ctx,
        viewport,
        intent: "display",
      });
      R.currentInspectRenderTask = renderTask;

      await renderTask.promise;
      R.currentInspectRenderTask = null;

      if (D.state.inspectingPage !== pageNum) {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
        return;
      }

      const imgResult = await D.canvasToImageUrl(canvas, 0.85);

      if (D.state.inspectingPage !== pageNum || !D.isInspectorOpen()) {
        if (imgResult.isObjectUrl) D.revokeObjectUrlSafe(imgResult.url);
        page.cleanup();
        return;
      }

      // Cache the result (LRU max 12 items), revoking evicted object URLs
      if (R.inspectCache.has(pageNum)) {
        D.revokeObjectUrlSafe(R.inspectCache.get(pageNum));
        R.inspectCache.delete(pageNum);
      } else if (R.inspectCache.size >= 12) {
        const firstKey = R.inspectCache.keys().next().value;
        D.revokeObjectUrlSafe(R.inspectCache.get(firstKey));
        R.inspectCache.delete(firstKey);
      }
      R.inspectCache.set(pageNum, imgResult.url);

      const finalImg = document.createElement("img");
      finalImg.className = "inspect-canvas";
      finalImg.src = imgResult.url;
      finalImg.alt = `Page ${pageNum} Preview`;
      finalImg.decoding = "async";

      inspectModalBody.innerHTML = "";
      inspectModalBody.appendChild(finalImg);

      page.cleanup();
    } catch (err) {
      if (err && err.name === "RenderingCancelledException") {
        return;
      }
      console.warn("Inspector render error:", err);
      if (D.state.inspectingPage === pageNum) {
        inspectModalBody.innerHTML = `<p style="color:var(--delete-red);">Failed to render preview: ${err.message || err}</p>`;
      }
    }
  };
})();
