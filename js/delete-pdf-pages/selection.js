/**
 * PDFMaster - Delete PDF Pages: Selection State, Undo/Redo, Filters, Grid Size & Range Parser
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  // =============================================
  //  DELETION TOGGLING & STATE SYNC
  // =============================================
  D.pushHistory = function () {
    D.state.history.push(new Set(D.state.deletedPages));
    if (D.state.history.length > 30) D.state.history.shift();
    D.state.future = [];
    D.updateHistoryButtons();
  };

  D.togglePageDeletion = function (pageNum) {
    D.pushHistory();
    if (D.state.deletedPages.has(pageNum)) {
      D.state.deletedPages.delete(pageNum);
    } else {
      D.state.deletedPages.add(pageNum);
    }
    D.updateCardVisual(pageNum);
    D.updateSummary();
    if (D.state.currentFilter !== "all") {
      D.updateSingleCardFilter(pageNum);
    }
    D.scheduleDBSave();
  };

  D.updateSingleCardFilter = function (pageNum) {
    const ref = D.runtime.pageCards[pageNum];
    if (!ref || !ref.card) return;
    const isDeleted = D.state.deletedPages.has(pageNum);
    const shouldHide =
      (D.state.currentFilter === "keep" && isDeleted) ||
      (D.state.currentFilter === "delete" && !isDeleted);
    ref.card.classList.toggle("filter-hidden", shouldHide);
    if (!shouldHide && ref.card.dataset.rendered !== "true") {
      D.onScrollSettled();
    }
  };

  D.updateCardVisual = function (pageNum) {
    const ref = D.runtime.pageCards[pageNum];
    if (!ref || !ref.card) return;

    const isDeleted = D.state.deletedPages.has(pageNum);
    ref.card.classList.toggle("deleted", isDeleted);
    ref.card.setAttribute(
      "aria-label",
      `Page ${pageNum} ${isDeleted ? "marked for deletion" : "preserved"}`,
    );

    if (ref.btn) {
      ref.btn.setAttribute(
        "aria-label",
        isDeleted ? "Restore page " + pageNum : "Delete page " + pageNum,
      );
    }
    if (ref.label) {
      ref.label.textContent = isDeleted ? "Restore Page" : "Delete Page";
    }
  };

  D.updateAllCardVisuals = function () {
    for (let p = 1; p <= D.state.totalPages; p++) {
      D.updateCardVisual(p);
    }
    D.updateSummary();
    if (D.state.currentFilter !== "all") {
      D.applyViewFilter();
    }
  };

  D.updateSummary = function () {
    const {
      deletedCountEl,
      keptCountEl,
      summaryBanner,
      actionSummaryText,
      deletePdfBtn,
    } = D.dom;
    if (D.state.isDedicatedRendering) return;
    if (D.runtime.summaryRAF) cancelAnimationFrame(D.runtime.summaryRAF);

    D.runtime.summaryRAF = requestAnimationFrame(() => {
      const delCount = D.state.deletedPages.size;
      const keepCount = D.state.totalPages - delCount;

      if (deletedCountEl) deletedCountEl.textContent = delCount;
      if (keptCountEl) keptCountEl.textContent = keepCount;

      const tabAll = document.querySelector('.filter-tab[data-filter="all"]');
      const tabKeep = document.querySelector('.filter-tab[data-filter="keep"]');
      const tabDelete = document.querySelector(
        '.filter-tab[data-filter="delete"]',
      );
      if (tabAll) tabAll.textContent = `All Pages (${D.state.totalPages})`;
      if (tabKeep) tabKeep.textContent = `To Keep (${keepCount})`;
      if (tabDelete) tabDelete.textContent = `To Delete (${delCount})`;

      if (summaryBanner) {
        summaryBanner.classList.toggle("has-deletions", delCount > 0);
        summaryBanner.classList.toggle("all-deleted", keepCount === 0);
      }

      if (actionSummaryText) {
        if (keepCount === 0) {
          actionSummaryText.innerHTML = `<span style="color:var(--delete-red);font-weight:700;">⚠️ Cannot delete all pages. Please keep at least 1 page.</span>`;
        } else if (delCount === 0) {
          actionSummaryText.textContent =
            "Select pages above to delete them from your PDF";
        } else {
          actionSummaryText.innerHTML = `Ready — <strong class="summary-badge-del">${delCount} page${delCount !== 1 ? "s" : ""}</strong> will be removed, <strong class="summary-badge-keep">${keepCount} page${keepCount !== 1 ? "s" : ""}</strong> preserved`;
        }
      }

      if (deletePdfBtn) {
        deletePdfBtn.disabled = delCount === 0 || keepCount === 0;
      }
    });
  };

  // =============================================
  //  VIEW FILTERS & GRID DISPLAY SIZES
  // =============================================
  D.applyViewFilter = function () {
    const { pagesGrid } = D.dom;
    const { pageCards } = D.runtime;
    if (!pagesGrid) return;

    for (let p = 1; p < pageCards.length; p++) {
      const ref = pageCards[p];
      if (!ref || !ref.card) continue;
      const isDeleted = D.state.deletedPages.has(p);

      if (D.state.currentFilter === "keep") {
        ref.card.classList.toggle("filter-hidden", isDeleted);
      } else if (D.state.currentFilter === "delete") {
        ref.card.classList.toggle("filter-hidden", !isDeleted);
      } else {
        ref.card.classList.remove("filter-hidden");
      }
    }

    D.onScrollSettled();
  };

  D.setGridSize = function (size) {
    const { gridSmBtn, gridMdBtn, gridLgBtn, pagesGrid } = D.dom;
    D.state.gridSize = size;
    [gridSmBtn, gridMdBtn, gridLgBtn].forEach(
      (btn) => btn && btn.classList.remove("active"),
    );
    pagesGrid.classList.remove("grid-sm", "grid-lg");

    if (size === "sm") {
      pagesGrid.classList.add("grid-sm");
      if (gridSmBtn) gridSmBtn.classList.add("active");
    } else if (size === "lg") {
      pagesGrid.classList.add("grid-lg");
      if (gridLgBtn) gridLgBtn.classList.add("active");
    } else {
      if (gridMdBtn) gridMdBtn.classList.add("active");
    }

    D.onScrollSettled();
  };

  // =============================================
  //  UNDO & REDO
  // =============================================
  D.updateHistoryButtons = function () {
    const { undoBtn, redoBtn } = D.dom;
    if (undoBtn) undoBtn.disabled = D.state.history.length === 0;
    if (redoBtn) redoBtn.disabled = D.state.future.length === 0;
  };

  // =============================================
  //  PAGE RANGE INPUT PARSER
  // =============================================
  D.applyRangeInput = function () {
    const { rangeInput } = D.dom;
    const raw = rangeInput.value.trim();
    if (!raw) {
      D.showToast(
        "Please enter page numbers or ranges (e.g. 1, 3-5, 8).",
        "warning",
      );
      return;
    }

    const matchedPages = D.parseRangeString(raw, D.state.totalPages);
    if (!matchedPages.length) {
      D.showToast("No valid page numbers found in the range.", "error");
      return;
    }

    D.pushHistory();
    let newlyMarked = 0;
    matchedPages.forEach((p) => {
      if (!D.state.deletedPages.has(p)) {
        D.state.deletedPages.add(p);
        newlyMarked++;
      }
    });

    D.updateAllCardVisuals();
    D.scheduleDBSave();
    rangeInput.value = "";
    D.showToast(
      `Marked ${matchedPages.length} page(s) for deletion. (${newlyMarked} newly added)`,
      "success",
    );
  };

  D.parseRangeString = function (str, maxPages) {
    const pages = new Set();
    const parts = str.split(",");

    parts.forEach((part) => {
      const clean = part.trim();
      if (!clean) return;

      if (clean.includes("-")) {
        const [startStr, endStr] = clean.split("-").map((s) => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end)) {
          const from = Math.max(1, Math.min(start, end));
          const to = Math.min(maxPages, Math.max(start, end));
          for (let i = from; i <= to; i++) {
            pages.add(i);
          }
        }
      } else {
        const p = parseInt(clean, 10);
        if (!isNaN(p) && p >= 1 && p <= maxPages) {
          pages.add(p);
        }
      }
    });

    return Array.from(pages).sort((a, b) => a - b);
  };
})();
