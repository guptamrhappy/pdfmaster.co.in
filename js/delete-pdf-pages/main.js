/**
 * PDFMaster - Delete PDF Pages: Entry Point & Event Bindings
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;
  const dom = D.dom;

  // 1. Initialize global UI shell (theme, side menu, back-to-top, FAQ)
  D.initUiShell();

  // 2. Session recovery button & inline banner above upload zone
  if (dom.recoveryBtn) {
    dom.recoveryBtn.addEventListener("click", () => {
      D.loadSessionFromDB(true);
    });
  }
  if (dom.recoveryBannerRestoreBtn) {
    dom.recoveryBannerRestoreBtn.addEventListener("click", () => {
      D.loadSessionFromDB(true);
    });
  }
  if (dom.recoveryBannerDiscardBtn) {
    dom.recoveryBannerDiscardBtn.addEventListener("click", async () => {
      await D.clearSessionFromDB();
      D.showToast("Saved session discarded.", "info");
    });
  }

  // 3. Upload zone & drag-and-drop
  dom.uploadZone.addEventListener("click", (e) => {
    if (e.target !== dom.browseBtn) dom.fileInput.click();
  });

  dom.uploadZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") dom.fileInput.click();
  });

  dom.browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dom.fileInput.click();
  });

  dom.fileInput.addEventListener("change", () => {
    if (dom.fileInput.files[0]) D.handleFile(dom.fileInput.files[0]);
    dom.fileInput.value = "";
  });

  dom.uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dom.uploadZone.classList.add("drag-over");
  });

  dom.uploadZone.addEventListener("dragleave", () => {
    dom.uploadZone.classList.remove("drag-over");
  });

  dom.uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dom.uploadZone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file) D.handleFile(file);
  });

  // 4. Scroll & resize listeners for lazy thumbnail queue
  window.addEventListener("scroll", D.handleWindowScroll, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      if (
        (!D.state.pdfJsDoc && !D.state.currentBlob) ||
        D.state.isDedicatedRendering ||
        !dom.pagesGrid
      ) {
        return;
      }
      clearTimeout(D.runtime.scrollSettleTimer);
      D.runtime.scrollSettleTimer = setTimeout(D.onScrollSettled, 150);
    },
    { passive: true },
  );

  // 5. Filter tabs & grid sizing
  dom.filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      dom.filterTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      D.state.currentFilter = tab.dataset.filter;
      D.applyViewFilter();
    });
  });

  if (dom.gridSmBtn)
    dom.gridSmBtn.addEventListener("click", () => D.setGridSize("sm"));
  if (dom.gridMdBtn)
    dom.gridMdBtn.addEventListener("click", () => D.setGridSize("md"));
  if (dom.gridLgBtn)
    dom.gridLgBtn.addEventListener("click", () => D.setGridSize("lg"));

  // 6. Undo & redo (buttons + keyboard shortcuts)
  if (dom.undoBtn) {
    dom.undoBtn.addEventListener("click", () => {
      if (!D.state.history.length) return;
      D.state.future.push(new Set(D.state.deletedPages));
      D.state.deletedPages = D.state.history.pop();
      D.updateAllCardVisuals();
      D.updateHistoryButtons();
      D.scheduleDBSave();
      D.showToast("Undone last deletion change.", "info");
    });
  }

  if (dom.redoBtn) {
    dom.redoBtn.addEventListener("click", () => {
      if (!D.state.future.length) return;
      D.state.history.push(new Set(D.state.deletedPages));
      D.state.deletedPages = D.state.future.pop();
      D.updateAllCardVisuals();
      D.updateHistoryButtons();
      D.scheduleDBSave();
      D.showToast("Redone deletion change.", "info");
    });
  }

  document.addEventListener("keydown", (e) => {
    const active = document.activeElement;
    const tag = active && active.tagName ? active.tagName.toUpperCase() : "";
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      (active && active.isContentEditable)
    ) {
      return;
    }

    if (D.state.isDedicatedRendering) return;

    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "z" &&
      !e.shiftKey
    ) {
      if (dom.undoBtn && !dom.undoBtn.disabled) {
        e.preventDefault();
        dom.undoBtn.click();
      }
    } else if (
      ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") ||
      ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z")
    ) {
      if (dom.redoBtn && !dom.redoBtn.disabled) {
        e.preventDefault();
        dom.redoBtn.click();
      }
    }
  });

  // 7. Batch selection controls
  if (dom.selectAllBtn) {
    dom.selectAllBtn.addEventListener("click", () => {
      D.pushHistory();
      for (let p = 1; p <= D.state.totalPages; p++) {
        D.state.deletedPages.add(p);
      }
      D.updateAllCardVisuals();
      D.scheduleDBSave();
      D.showToast(
        `Marked all ${D.state.totalPages} pages for deletion. (Keep at least 1 to download)`,
        "warning",
      );
    });
  }

  if (dom.keepAllBtn) {
    dom.keepAllBtn.addEventListener("click", () => {
      if (D.state.deletedPages.size === 0) return;
      D.pushHistory();
      D.state.deletedPages.clear();
      D.updateAllCardVisuals();
      D.scheduleDBSave();
      D.showToast("Reset all pages to kept state.", "success");
    });
  }

  if (dom.invertBtn) {
    dom.invertBtn.addEventListener("click", () => {
      D.pushHistory();
      const newDel = new Set();
      for (let p = 1; p <= D.state.totalPages; p++) {
        if (!D.state.deletedPages.has(p)) newDel.add(p);
      }
      D.state.deletedPages = newDel;
      D.updateAllCardVisuals();
      D.scheduleDBSave();
      D.showToast("Inverted page selection.", "info");
    });
  }

  if (dom.oddPagesBtn) {
    dom.oddPagesBtn.addEventListener("click", () => {
      D.pushHistory();
      for (let p = 1; p <= D.state.totalPages; p++) {
        if (p % 2 !== 0) D.state.deletedPages.add(p);
      }
      D.updateAllCardVisuals();
      D.scheduleDBSave();
      D.showToast("Marked odd pages for deletion.", "info");
    });
  }

  if (dom.evenPagesBtn) {
    dom.evenPagesBtn.addEventListener("click", () => {
      D.pushHistory();
      for (let p = 1; p <= D.state.totalPages; p++) {
        if (p % 2 === 0) D.state.deletedPages.add(p);
      }
      D.updateAllCardVisuals();
      D.scheduleDBSave();
      D.showToast("Marked even pages for deletion.", "info");
    });
  }

  if (dom.resetAllBtn) {
    dom.resetAllBtn.addEventListener("click", () => {
      if (D.state.deletedPages.size === 0) {
        D.showToast("No deletions to reset.", "info");
        return;
      }
      D.pushHistory();
      D.state.deletedPages.clear();
      D.updateAllCardVisuals();
      D.scheduleDBSave();
      D.showToast("Reset all page deletions.", "success");
    });
  }

  // 8. Range input controls
  if (dom.applyRangeBtn && dom.rangeInput) {
    dom.applyRangeBtn.addEventListener("click", () => D.applyRangeInput());
    dom.rangeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") D.applyRangeInput();
    });
  }

  // 9. Page inspector modal controls
  if (dom.inspectCloseBtn) {
    dom.inspectCloseBtn.addEventListener("click", D.closeInspector);
  }
  if (dom.inspectModalOverlay) {
    dom.inspectModalOverlay.addEventListener("click", (e) => {
      if (e.target === dom.inspectModalOverlay) D.closeInspector();
    });
  }

  if (dom.inspectPrevBtn) {
    dom.inspectPrevBtn.addEventListener("click", () => {
      if (D.state.inspectingPage > 1) {
        D.state.inspectingPage--;
        if (dom.inspectModalTitle) {
          dom.inspectModalTitle.textContent = `Page ${D.state.inspectingPage} of ${D.state.totalPages}`;
        }
        D.updateInspectorToggleBtn();
        D.renderInspectorPage(D.state.inspectingPage);
      }
    });
  }

  if (dom.inspectNextBtn) {
    dom.inspectNextBtn.addEventListener("click", () => {
      if (D.state.inspectingPage < D.state.totalPages) {
        D.state.inspectingPage++;
        if (dom.inspectModalTitle) {
          dom.inspectModalTitle.textContent = `Page ${D.state.inspectingPage} of ${D.state.totalPages}`;
        }
        D.updateInspectorToggleBtn();
        D.renderInspectorPage(D.state.inspectingPage);
      }
    });
  }

  if (dom.inspectToggleBtn) {
    dom.inspectToggleBtn.addEventListener("click", () => {
      D.togglePageDeletion(D.state.inspectingPage);
      D.updateInspectorToggleBtn();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (D.isInspectorOpen()) {
      if (e.key === "Escape") D.closeInspector();
      if (
        e.key === "ArrowLeft" &&
        dom.inspectPrevBtn &&
        !dom.inspectPrevBtn.disabled
      ) {
        dom.inspectPrevBtn.click();
      }
      if (
        e.key === "ArrowRight" &&
        dom.inspectNextBtn &&
        !dom.inspectNextBtn.disabled
      ) {
        dom.inspectNextBtn.click();
      }
    }
  });

  // 10. Export, download, modify further & reset
  if (dom.deletePdfBtn) {
    dom.deletePdfBtn.addEventListener("click", () => D.generateModifiedPdf());
  }

  if (dom.downloadResultBtn) {
    dom.downloadResultBtn.addEventListener("click", () => {
      if (D.runtime.lastGeneratedBlob && D.runtime.lastGeneratedName) {
        D.downloadBlob(
          D.runtime.lastGeneratedBlob,
          D.runtime.lastGeneratedName,
        );
        D.showToast(
          `Downloading "${D.truncateFilename(D.runtime.lastGeneratedName, 16)}"…`,
          "info",
        );
      }
    });
  }

  if (dom.deleteMoreBtn) {
    dom.deleteMoreBtn.addEventListener("click", async () => {
      if (dom.resultsCard) dom.resultsCard.classList.remove("active");
      if (dom.workspace) dom.workspace.scrollIntoView({ behavior: "smooth" });
      if (!D.state.pdfJsDoc && D.state.currentBlob) {
        try {
          await D.ensurePdfJsDocOpen();
          D.resumeUnrenderedThumbnails();
        } catch (err) {
          console.warn("Could not reopen PDF preview handle:", err);
        }
      }
    });
  }

  if (dom.startOverBtn || dom.changeFileBtn) {
    const handler = () => {
      dom.uploadZone.style.display = "";
      dom.workspace.classList.remove("active");
      if (dom.resultsCard) dom.resultsCard.classList.remove("active");

      D.destroyCurrentDoc();

      D.state.totalPages = 0;
      D.state.deletedPages.clear();
      D.state.history = [];
      D.state.future = [];
      dom.pagesGrid.innerHTML = "";

      dom.fileInput.value = "";
      if (dom.rangeInput) dom.rangeInput.value = "";
      D.clearSessionFromDB();
      D.showToast("Reset workspace for a new file.", "info");
    };

    if (dom.startOverBtn) dom.startOverBtn.addEventListener("click", handler);
    if (dom.changeFileBtn) dom.changeFileBtn.addEventListener("click", handler);
  }

  // 11. Check stored session on startup
  D.checkStoredSessionAvailable(true);
})();
