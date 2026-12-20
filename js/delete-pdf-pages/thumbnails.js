/**
 * PDFMaster - Delete PDF Pages: Viewport Priority Queue, Scroll Buffer & Lazy Thumbnail Grid
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  // =============================================
  //  VIEWPORT DETECTION & DYNAMIC PRIORITY QUEUE
  // =============================================
  D.getCardViewportPriority = function (el, vh, vw) {
    if (!el || !el.isConnected || el.classList.contains("filter-hidden")) {
      return { tier: 3, dist: Infinity };
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      return { tier: 3, dist: Infinity };
    }
    const viewH =
      vh !== undefined
        ? vh
        : window.innerHeight || document.documentElement.clientHeight;
    const viewW =
      vw !== undefined
        ? vw
        : window.innerWidth || document.documentElement.clientWidth;

    const inViewport =
      rect.bottom > 0 && rect.top < viewH && rect.right > 0 && rect.left < viewW;

    if (inViewport) {
      // Tier 0: Directly on the user's screen right now!
      const elCenter = rect.top + rect.height / 2;
      const screenCenter = viewH / 2;
      return { tier: 0, dist: Math.abs(elCenter - screenCenter) };
    }

    // Tier 1: Near screen (within 400px margin above or below the viewport)
    const isNear = rect.bottom >= -400 && rect.top <= viewH + 400;
    if (isNear) {
      const dist = rect.top >= viewH ? rect.top - viewH : Math.abs(rect.bottom);
      return { tier: 1, dist };
    }

    // Tier 2: Far outside viewport (scrolled past or far ahead)
    const dist = rect.top >= viewH ? rect.top - viewH : Math.abs(rect.bottom);
    return { tier: 2, dist };
  };

  // Precompute viewport priorities once (O(N) layout reads instead of O(N log N) inside comparator)
  D.sortQueueByViewportPriority = function () {
    const queue = D.runtime.renderQueue;
    if (queue.length <= 1) return;

    const vh = window.innerHeight || document.documentElement.clientHeight;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const scored = queue.map((item) => ({
      item,
      prio: D.getCardViewportPriority(item.cardEl, vh, vw),
    }));

    scored.sort((a, b) => {
      if (a.prio.tier !== b.prio.tier) {
        return a.prio.tier - b.prio.tier;
      }
      return a.prio.dist - b.prio.dist;
    });

    for (let i = 0; i < scored.length; i++) {
      queue[i] = scored[i].item;
    }
  };

  // =============================================
  //  HIGH-SPEED SCROLL BUFFER (200MS DEBOUNCE)
  // =============================================
  D.onScrollSettled = function () {
    const R = D.runtime;
    R.isHighSpeedScrolling = false;
    if (!D.dom.pagesGrid || D.state.isDedicatedRendering) {
      return;
    }

    // Fast path when PDF.js handle was released after a large export:
    // reopen lazily ONLY if an unrendered card is actually in or near the viewport.
    if (!D.state.pdfJsDoc) {
      if (
        !D.state.currentBlob ||
        !D.dom.workspace ||
        !D.dom.workspace.classList.contains("active") ||
        R.pdfJsOpenPromise
      ) {
        return;
      }
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const vw = window.innerWidth || document.documentElement.clientWidth;
      let needsReopen = false;
      for (let p = 1; p < R.pageCards.length; p++) {
        const ref = R.pageCards[p];
        if (!ref || !ref.card || ref.card.dataset.rendered === "true") continue;
        const prio = D.getCardViewportPriority(ref.card, vh, vw);
        if (prio.tier <= 1) {
          needsReopen = true;
          break;
        }
      }
      if (needsReopen) {
        const targetBlob = D.state.currentBlob;
        D.ensurePdfJsDocOpen()
          .then((doc) => {
            if (
              doc &&
              !D.state.isDedicatedRendering &&
              D.state.currentBlob === targetBlob
            ) {
              D.resumeUnrenderedThumbnails();
            }
          })
          .catch((err) => {
            console.warn("Could not lazily reopen PDF preview handle:", err);
          });
      }
      return;
    }

    const vh = window.innerHeight || document.documentElement.clientHeight;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const queuedPages = new Set(R.renderQueue.map((item) => item.pageNum));

    // 1. Ensure any unrendered cards CURRENTLY on the user's screen are queued
    for (let p = 1; p < R.pageCards.length; p++) {
      const ref = R.pageCards[p];
      if (!ref || !ref.card || ref.card.dataset.rendered === "true") continue;
      if (queuedPages.has(p) || R.inFlightPages.has(p)) continue;
      const prio = D.getCardViewportPriority(ref.card, vh, vw);
      if (prio.tier === 0) {
        if (R.thumbnailObserver) R.thumbnailObserver.unobserve(ref.card);
        R.renderQueue.push({ pageNum: p, cardEl: ref.card });
        queuedPages.add(p);
      }
    }

    // 2. Prune far off-screen cards (> 400px) that were skipped during fast scroll
    if (R.thumbnailObserver) {
      for (let i = R.renderQueue.length - 1; i >= 0; i--) {
        const item = R.renderQueue[i];
        const prio = D.getCardViewportPriority(item.cardEl, vh, vw);
        if (prio.tier === 2) {
          R.thumbnailObserver.observe(item.cardEl);
          R.renderQueue.splice(i, 1);
        }
      }
    }

    // 3. Sort so that visible screen cards are at the head of the queue
    D.sortQueueByViewportPriority();

    // 4. Start rendering
    D.processThumbnailQueue();
  };

  D.handleWindowScroll = function () {
    const R = D.runtime;
    if (
      (!D.state.pdfJsDoc && !D.state.currentBlob) ||
      D.state.isDedicatedRendering ||
      !D.dom.pagesGrid
    ) {
      return;
    }

    const now = performance.now();
    const dt = Math.max(1, now - R.lastScrollTime);
    const currentScrollY = window.scrollY;
    const deltaY = Math.abs(currentScrollY - R.lastScrollY);
    const velocity = deltaY / dt;

    if (velocity >= D.HIGH_SPEED_SCROLL_THRESHOLD || deltaY >= 80) {
      R.isHighSpeedScrolling = true;
    }

    R.lastScrollY = currentScrollY;
    R.lastScrollTime = now;

    // 200ms buffer in case of high-speed scrolling
    clearTimeout(R.scrollSettleTimer);
    R.scrollSettleTimer = setTimeout(() => {
      D.onScrollSettled();
    }, D.SCROLL_BUFFER_MS);
  };

  // =============================================
  //  LAZY THUMBNAIL GRID (INTERSECTION OBSERVER)
  // =============================================
  D.initLazyThumbnailGrid = function () {
    const { pagesGrid } = D.dom;
    const R = D.runtime;
    if (!pagesGrid || !D.state.pdfJsDoc) return;

    D.stopThumbnailQueue();
    R.renderQueue.length = 0;
    D.revokeThumbnailUrls();
    pagesGrid.innerHTML = "";
    R.pageCards = new Array(D.state.totalPages + 1);

    if (R.thumbnailObserver) {
      R.thumbnailObserver.disconnect();
    }

    // IntersectionObserver ensures thumbnails ONLY render when scrolled into view!
    R.thumbnailObserver = new IntersectionObserver(
      (entries, observer) => {
        let hasNewCards = false;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const card = entry.target;
            if (card.dataset.rendered === "true") {
              observer.unobserve(card);
              return;
            }
            const pageNum = parseInt(card.dataset.page, 10);
            observer.unobserve(card);
            if (
              !R.inFlightPages.has(pageNum) &&
              !R.renderQueue.some((item) => item.pageNum === pageNum)
            ) {
              R.renderQueue.push({ pageNum, cardEl: card });
              hasNewCards = true;
            }
          }
        });

        if (hasNewCards) {
          D.sortQueueByViewportPriority();
          if (!R.isHighSpeedScrolling) {
            D.processThumbnailQueue();
          }
        }
      },
      {
        root: null, // Viewport
        rootMargin: "300px 0px", // Pre-render 300px before scrolling into view
        threshold: 0.01,
      },
    );

    // Create lightweight card shells (takes ~5ms even for 1,000 pages)
    const fragment = document.createDocumentFragment();
    for (let p = 1; p <= D.state.totalPages; p++) {
      const card = D.createPageCard(p);
      fragment.appendChild(card);
      R.thumbnailObserver.observe(card);
    }
    pagesGrid.appendChild(fragment);

    D.applyViewFilter();
  };

  D.createPageCard = function (pageNum) {
    const isDeleted = D.state.deletedPages.has(pageNum);
    const card = document.createElement("div");
    card.className = `page-card${isDeleted ? " deleted" : ""}`;
    card.setAttribute("role", "listitem");
    card.setAttribute("tabindex", "0");
    card.setAttribute(
      "aria-label",
      `Page ${pageNum} ${isDeleted ? "marked for deletion" : "preserved"}`,
    );
    card.dataset.page = String(pageNum);
    card.dataset.rendered = "false";

    card.innerHTML = `
      <div class="page-card__head">
        <span class="page-card__num">Page ${pageNum}</span>
        <button type="button" class="page-card__inspect" title="Zoom / Inspect Page ${pageNum}" aria-label="Zoom page ${pageNum}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            <line x1="11" y1="8" x2="11" y2="14"></line>
            <line x1="8" y1="11" x2="14" y2="11"></line>
          </svg>
        </button>
      </div>
      <div class="page-card__body">
        <div class="page-loading">
          <div class="spinner"></div>
          <span>Page ${pageNum}</span>
        </div>
        <div class="page-card__del-overlay" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="10" y1="11" x2="10" y2="17"></line>
            <line x1="14" y1="11" x2="14" y2="17"></line>
          </svg>
          <span>TO BE DELETED</span>
        </div>
      </div>
      <div class="page-card__footer">
        <button type="button" class="page-action-btn" aria-label="${isDeleted ? "Restore page " + pageNum : "Delete page " + pageNum}">
          <svg class="icon-del" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          <svg class="icon-restore" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
          </svg>
          <span class="page-action-label">${isDeleted ? "Restore Page" : "Delete Page"}</span>
        </button>
      </div>
    `;

    const body = card.querySelector(".page-card__body");
    const btn = card.querySelector(".page-action-btn");
    const label = btn.querySelector(".page-action-label");

    body.addEventListener("click", () => {
      D.togglePageDeletion(pageNum);
    });

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      D.togglePageDeletion(pageNum);
    });

    card.querySelector(".page-card__inspect").addEventListener("click", (e) => {
      e.stopPropagation();
      D.openInspector(pageNum);
    });

    card.addEventListener("keydown", (e) => {
      if (e.target === card && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        D.togglePageDeletion(pageNum);
      }
    });

    D.runtime.pageCards[pageNum] = { card, body, btn, label };
    return card;
  };

  // =============================================
  //  BOUNDED-CONCURRENCY THUMBNAIL WORKERS
  // =============================================
  async function renderThumbnailWorker(myRunId) {
    const R = D.runtime;
    R.activeRenderWorkers++;
    R.isRenderingQueue = true;

    try {
      while (myRunId === R.queueRunId && R.renderQueue.length > 0) {
        if (
          R.isHighSpeedScrolling ||
          D.state.isDedicatedRendering ||
          !D.state.pdfJsDoc ||
          D.isInspectorOpen()
        ) {
          return;
        }

        // Dynamic viewport prioritization (single vh/vw read per pass)
        const vh = window.innerHeight || document.documentElement.clientHeight;
        const vw = window.innerWidth || document.documentElement.clientWidth;
        let bestIdx = 0;
        let bestPrio = D.getCardViewportPriority(
          R.renderQueue[0].cardEl,
          vh,
          vw,
        );

        for (let i = 1; i < R.renderQueue.length; i++) {
          const prio = D.getCardViewportPriority(
            R.renderQueue[i].cardEl,
            vh,
            vw,
          );
          if (
            prio.tier < bestPrio.tier ||
            (prio.tier === bestPrio.tier && prio.dist < bestPrio.dist)
          ) {
            bestIdx = i;
            bestPrio = prio;
          }
        }

        const item = R.renderQueue.splice(bestIdx, 1)[0];
        if (!item || !item.cardEl || !item.cardEl.isConnected) continue;
        if (
          item.cardEl.dataset.rendered === "true" ||
          R.inFlightPages.has(item.pageNum)
        ) {
          continue;
        }

        // If user scrolled far away (> 400px), re-observe to save RAM/CPU
        if (bestPrio.tier === 2 && R.thumbnailObserver) {
          R.thumbnailObserver.observe(item.cardEl);
          continue;
        }

        R.inFlightPages.add(item.pageNum);
        let page = null;

        try {
          page = await D.state.pdfJsDoc.getPage(item.pageNum);
          if (myRunId !== R.queueRunId || !D.state.pdfJsDoc) {
            page.cleanup();
            page = null;
            return;
          }

          const unscaledViewport = page.getViewport({ scale: 1.0 });
          const targetWidth =
            D.state.gridSize === "sm"
              ? 130
              : D.state.gridSize === "lg"
                ? 220
                : 170;
          const scale = targetWidth / unscaledViewport.width;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext("2d", { alpha: false });

          await page.render({
            canvasContext: ctx,
            viewport: viewport,
            intent: "display",
          }).promise;

          // Release page proxy right away while preserving shared document font/image caches
          page.cleanup();
          page = null;

          // Off-thread JPEG blob encoding (compact RAM + instant GPU backing store release)
          const imgResult = await D.canvasToImageUrl(canvas, 0.7);

          if (myRunId !== R.queueRunId || !item.cardEl.isConnected) {
            if (imgResult.isObjectUrl) D.revokeObjectUrlSafe(imgResult.url);
            return;
          }

          if (imgResult.isObjectUrl) {
            R.thumbnailObjectUrls.add(imgResult.url);
          }

          const img = document.createElement("img");
          img.className = "page-canvas";
          img.src = imgResult.url;
          img.alt = `Page ${item.pageNum}`;
          img.decoding = "async";

          const ref = R.pageCards[item.pageNum];
          const body =
            (ref && ref.body) || item.cardEl.querySelector(".page-card__body");
          if (body) {
            const loader = body.querySelector(".page-loading");
            if (loader) loader.remove();
            body.insertBefore(img, body.firstChild);
          }

          item.cardEl.dataset.rendered = "true";
          R.pagesRenderedSinceCleanup++;
        } catch (err) {
          if (page) {
            try {
              page.cleanup();
            } catch (e) {}
          }
          if (myRunId === R.queueRunId) {
            console.warn("Could not render page", item.pageNum, err);
            const ref = R.pageCards[item.pageNum];
            const body =
              (ref && ref.body) ||
              item.cardEl.querySelector(".page-card__body");
            if (body) {
              const loader = body.querySelector(".page-loading");
              if (loader) {
                loader.innerHTML = `<span style="color:var(--text-3);font-size:0.8rem;">Page ${item.pageNum}</span>`;
              }
            }
          }
        } finally {
          R.inFlightPages.delete(item.pageNum);
        }

        // Only run document-level cleanup when zero pages are mid-render
        // (PDF.js startCleanup throws if any page is currently rendering).
        if (
          R.inFlightPages.size === 0 &&
          R.pagesRenderedSinceCleanup >= D.DOC_CLEANUP_INTERVAL &&
          D.state.pdfJsDoc
        ) {
          R.pagesRenderedSinceCleanup = 0;
          try {
            Promise.resolve(D.state.pdfJsDoc.cleanup()).catch(() => {});
          } catch (e) {}
        }

        // Yield to the next animation frame so scrolling/input stay silky smooth
        await D.yieldToFrame();
      }
    } finally {
      R.activeRenderWorkers = Math.max(0, R.activeRenderWorkers - 1);
      R.isRenderingQueue = R.activeRenderWorkers > 0;
      if (
        R.activeRenderWorkers === 0 &&
        R.inFlightPages.size === 0 &&
        R.pagesRenderedSinceCleanup >= D.DOC_CLEANUP_INTERVAL &&
        D.state.pdfJsDoc
      ) {
        R.pagesRenderedSinceCleanup = 0;
        try {
          Promise.resolve(D.state.pdfJsDoc.cleanup()).catch(() => {});
        } catch (e) {}
      }
    }
  }

  D.processThumbnailQueue = function () {
    const R = D.runtime;
    if (
      R.renderQueue.length === 0 ||
      !D.state.pdfJsDoc ||
      D.state.isDedicatedRendering ||
      R.isHighSpeedScrolling ||
      D.isInspectorOpen()
    ) {
      return;
    }

    const myRunId = R.queueRunId;
    const toSpawn = Math.min(
      D.THUMBNAIL_CONCURRENCY - R.activeRenderWorkers,
      R.renderQueue.length,
    );
    for (let i = 0; i < toSpawn; i++) {
      renderThumbnailWorker(myRunId);
    }
  };
})();
