/**
 * PDFMaster - Delete PDF Pages: Shared State, Constants, DOM Cache & Utilities
 */
(function () {
  "use strict";

  window.PDFDeletePages = window.PDFDeletePages || {};
  const D = window.PDFDeletePages;

  // =============================================
  //  PDF.js CONFIGURATION
  // =============================================
  const pdfjsLib = window["pdfjs-dist/build/pdf"] || window.pdfjsLib;
  if (pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/assets/vendor/pdf.worker.min.js";
  }
  D.pdfjsLib = pdfjsLib;

  // =============================================
  //  CONSTANTS & CONFIG
  // =============================================
  D.DB_NAME = "pdfmaster_delete_db";
  D.DB_VERSION = 1;
  D.THEME_KEY = "pdfmaster-theme";
  D.PDFJS_RANGE_CHUNK_SIZE = 262144; // 256 KB chunks (4× fewer worker round-trips than 64 KB)
  // Adaptive hardware limits so older/low-RAM devices stay smooth without stalling
  const hwCores =
    typeof navigator !== "undefined" && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  const hwMemory =
    typeof navigator !== "undefined" && navigator.deviceMemory
      ? navigator.deviceMemory
      : 4;
  const isConstrainedDevice = hwCores <= 2 || hwMemory <= 2;
  const isLowRamDevice = hwMemory <= 4;

  D.IS_CONSTRAINED_DEVICE = isConstrainedDevice;
  D.DOC_CLEANUP_INTERVAL = isConstrainedDevice ? 12 : 32; // Earlier cache release on low-RAM hardware
  D.LARGE_PDF_RELEASE_BYTES =
    (isLowRamDevice ? 40 : 100) * 1024 * 1024; // Release PDF.js handle earlier on <=4 GB devices
  D.THUMBNAIL_CONCURRENCY = isConstrainedDevice ? 1 : 2; // Single worker on dual-core/low-RAM devices
  D.MAIN_THREAD_BUDGET_MS = 24; // Stay comfortably under web.dev's 50ms Long Task threshold
  D.HIGH_SPEED_SCROLL_THRESHOLD = 0.5; // px / ms velocity threshold
  D.SCROLL_BUFFER_MS = 200; // 200ms buffer for high-speed scrolling

  // =============================================
  //  APPLICATION STATE
  // =============================================
  D.state = {
    fileName: "document.pdf",
    fileSize: 0,
    totalPages: 0,
    currentBlob: null, // Active File or Blob (zero-heap descriptor)
    currentBlobUrl: null, // Object URL for streaming range requests
    hasPersistedBlob: false,
    deletedPages: new Set(), // 1-based page numbers marked for deletion
    history: [], // Undo stack
    future: [], // Redo stack
    currentFilter: "all", // "all" | "keep" | "delete"
    gridSize: "md", // "sm" | "md" | "lg"
    pdfJsDoc: null,
    inspectingPage: 1,
    isDedicatedRendering: false, // True when full CPU & RAM are dedicated to active PDF export
  };

  // Mutable runtime handles shared across modules
  D.runtime = {
    dbPromise: null,
    dbSaveTimer: null,
    idlePersistHandle: null,
    idlePersistIsIdleCallback: false,
    toastTimer: null,
    summaryRAF: null,
    thumbnailObserver: null,
    renderQueue: [],
    isRenderingQueue: false,
    activeRenderWorkers: 0,
    queueRunId: 0, // Monotonic token to prevent stale async queue loops from colliding
    pagesRenderedSinceCleanup: 0,
    currentInspectPageProxy: null,
    currentInspectRenderTask: null,
    inspectCache: new Map(), // Fast LRU preview cache: pageNum -> objectUrl (or dataUrl fallback)
    thumbnailObjectUrls: new Set(), // Tracked for guaranteed URL.revokeObjectURL cleanup
    inFlightPages: new Set(), // Pages currently being rasterized by active workers
    pdfJsOpenPromise: null, // In-flight deduplication promise for lazy PDF.js reopening
    pageCards: [], // 1-based lookup array: pageCards[pageNum] -> { card, body, btn, label }
    scrollSettleTimer: null,
    isHighSpeedScrolling: false,
    lastScrollY: typeof window !== "undefined" ? window.scrollY : 0,
    lastScrollTime: performance.now(),
    lastGeneratedBlob: null,
    lastGeneratedName: "",
  };

  // =============================================
  //  DOM ELEMENTS
  // =============================================
  D.dom = {
    uploadZone: document.getElementById("uploadZone"),
    fileInput: document.getElementById("fileInput"),
    browseBtn: document.getElementById("browseBtn"),
    workspace: document.getElementById("workspace"),
    fileNameEl: document.getElementById("fileName"),
    fileSizeEl: document.getElementById("fileSize"),
    changeFileBtn: document.getElementById("changeFileBtn"),
    resetAllBtn: document.getElementById("resetAllBtn"),

    // Controls & Inputs
    rangeInput: document.getElementById("rangeInput"),
    applyRangeBtn: document.getElementById("applyRangeBtn"),
    selectAllBtn: document.getElementById("selectAllBtn"),
    keepAllBtn: document.getElementById("keepAllBtn"),
    invertBtn: document.getElementById("invertBtn"),
    oddPagesBtn: document.getElementById("oddPagesBtn"),
    evenPagesBtn: document.getElementById("evenPagesBtn"),
    undoBtn: document.getElementById("undoBtn"),
    redoBtn: document.getElementById("redoBtn"),
    filterTabs: document.querySelectorAll(".filter-tab"),
    gridSmBtn: document.getElementById("gridSmBtn"),
    gridMdBtn: document.getElementById("gridMdBtn"),
    gridLgBtn: document.getElementById("gridLgBtn"),

    // Summary Banner
    summaryBanner: document.getElementById("summaryBanner"),
    deletedCountEl: document.getElementById("deletedCount"),
    keptCountEl: document.getElementById("keptCount"),
    totalCountEl: document.getElementById("totalCount"),

    // Grid & Action Bar
    pagesGrid: document.getElementById("pagesGrid"),
    deletePdfBtn: document.getElementById("deletePdfBtn"),
    actionSummaryText: document.getElementById("actionSummaryText"),

    // Modal: Loading Progress
    loadingModalOverlay: document.getElementById("loadingModalOverlay"),
    loadingModalTitle: document.getElementById("loadingModalTitle"),
    loadingModalSub: document.getElementById("loadingModalSub"),
    loadingBarFill: document.getElementById("loadingBarFill"),
    loadingStatusText: document.getElementById("loadingStatusText"),
    loadingPct: document.getElementById("loadingPct"),

    // Recovery Banner (above upload zone)
    recoveryBanner: document.getElementById("recoveryBanner"),
    recoveryBannerMeta: document.getElementById("recoveryBannerMeta"),
    recoveryBannerRestoreBtn: document.getElementById(
      "recoveryBannerRestoreBtn",
    ),
    recoveryBannerDiscardBtn: document.getElementById(
      "recoveryBannerDiscardBtn",
    ),

    // Modal: Page Inspector
    inspectModalOverlay: document.getElementById("inspectModalOverlay"),
    inspectModalTitle: document.getElementById("inspectModalTitle"),
    inspectModalBody: document.getElementById("inspectModalBody"),
    inspectCloseBtn: document.getElementById("inspectCloseBtn"),
    inspectPrevBtn: document.getElementById("inspectPrevBtn"),
    inspectNextBtn: document.getElementById("inspectNextBtn"),
    inspectToggleBtn: document.getElementById("inspectToggleBtn"),

    // Results Section
    resultsCard: document.getElementById("resultsCard"),
    origPagesStat: document.getElementById("origPagesStat"),
    newPagesStat: document.getElementById("newPagesStat"),
    newSizeStat: document.getElementById("newSizeStat"),
    downloadResultBtn: document.getElementById("downloadResultBtn"),
    deleteMoreBtn: document.getElementById("deleteMoreBtn"),
    startOverBtn: document.getElementById("startOverBtn"),

    // Global UI
    themeToggle: document.getElementById("themeToggle"),
    sunIcon: document.getElementById("sunIcon"),
    moonIcon: document.getElementById("moonIcon"),
    recoveryBtn: document.getElementById("recoveryBtn"),
    recoveryBadge: document.getElementById("recoveryBadge"),
    hamburgerBtn: document.getElementById("hamburgerBtn"),
    sideMenu: document.getElementById("sideMenu"),
    sideOverlay: document.getElementById("sideOverlay"),
    closeMenuBtn: document.getElementById("closeMenuBtn"),
    backTop: document.getElementById("backTop"),
    toastEl: document.getElementById("toast"),
    toastMsg: document.getElementById("toastMsg"),
    toastIcon: document.getElementById("toastIcon"),
  };

  // =============================================
  //  SHARED UTILITIES
  // =============================================
  D.fmtBytes = function (bytes) {
    if (!bytes || bytes === 0) return "0 KB";
    const k = 1024;
    if (bytes < k * k) {
      return (bytes / k).toFixed(0) + " KB";
    }
    return (bytes / (k * k)).toFixed(1) + " MB";
  };

  D.truncateFilename = function (name, max = 28) {
    if (!name || name.length <= max) return name;
    const dotIdx = name.lastIndexOf(".");
    const ext = dotIdx !== -1 ? name.slice(dotIdx) : "";
    const nameWithout = dotIdx !== -1 ? name.slice(0, dotIdx) : name;
    const avail = max - ext.length - 3;
    if (avail <= 4) return name.slice(0, max - 3) + "…";
    return nameWithout.slice(0, avail) + "…" + ext;
  };

  // web.dev recommended main-thread yield: uses scheduler.yield() when available
  // to preserve continuation priority, with setTimeout(0) fallback otherwise.
  D.yieldToMain = function () {
    if (
      typeof globalThis !== "undefined" &&
      globalThis.scheduler &&
      typeof globalThis.scheduler.yield === "function"
    ) {
      return globalThis.scheduler.yield();
    }
    return new Promise((resolve) => setTimeout(resolve, 0));
  };

  D.yieldToFrame = function () {
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      if (typeof requestAnimationFrame === "function" && !document.hidden) {
        requestAnimationFrame(done);
        setTimeout(done, 32); // Fallback if compositor frame stalls
      } else {
        setTimeout(done, 0);
      }
    });
  };

  D.downloadBlob = function (blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  D.showToast = function (
    msg,
    type = "info",
    dur = 3500,
    onClick = null,
    actionText = null,
  ) {
    const { toastEl, toastMsg, toastIcon } = D.dom;
    if (!toastEl) return;
    clearTimeout(D.runtime.toastTimer);
    toastMsg.textContent = msg;

    if (toastIcon) {
      if (type === "success") {
        toastIcon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
      } else if (type === "error") {
        toastIcon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
      } else if (type === "warning") {
        toastIcon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
      } else {
        toastIcon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
      }
    }

    const existingBtn = toastEl.querySelector(".toast-btn");
    if (existingBtn) existingBtn.remove();

    if (actionText && typeof onClick === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-btn";
      btn.textContent = actionText;
      btn.onclick = (e) => {
        e.stopPropagation();
        toastEl.classList.remove("show");
        onClick();
      };
      toastEl.appendChild(btn);
    }

    toastEl.className = `toast ${type}`;
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    D.runtime.toastTimer = setTimeout(
      () => toastEl.classList.remove("show"),
      dur,
    );
  };
})();
