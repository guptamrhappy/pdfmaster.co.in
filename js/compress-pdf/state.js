/**
 * PDFMaster - Application State, Presets & Core Utilities
 * Central state store, compression presets, theme controller, and UI toast helpers.
 */
(function () {
  "use strict";

  // PDF.js Worker Configuration (only set legacy fallback if module loader isn't active)
  const pdfjsLib = window["pdfjs-dist/build/pdf"] || window.pdfjsLib;
  if (pdfjsLib && pdfjsLib.GlobalWorkerOptions && !window.__pdfJsReady) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/assets/vendor/pdf.worker.min.js";
  }

  async function getPdfJsLib() {
    if (window.__pdfJsReady) {
      return await window.__pdfJsReady;
    }
    return window["pdfjs-dist/build/pdf"] || window.pdfjsLib;
  }

  /**
   * Zero-duplication Blob-backed PDFDataRangeTransport.
   * Lets one or more PDF.js workers read byte ranges on demand from a File/Blob
   * without duplicating a multi-hundred-MB ArrayBuffer into RAM per worker.
   */
  async function createBlobRangeTransport(blob, lib) {
    const initialSize = Math.min(65536, blob.size);
    const initialData = new Uint8Array(
      await blob.slice(0, initialSize).arrayBuffer(),
    );

    class BlobRangeTransport extends lib.PDFDataRangeTransport {
      constructor(length, initBytes) {
        super(length, initBytes);
        this._aborted = false;
      }
      requestDataRange(begin, end) {
        if (this._aborted) return;
        const clampedEnd = Math.min(end, blob.size);
        if (begin >= clampedEnd) return;
        blob
          .slice(begin, clampedEnd)
          .arrayBuffer()
          .then((buf) => {
            if (!this._aborted) {
              this.onDataRange(begin, new Uint8Array(buf));
            }
          })
          .catch((err) => {
            console.warn("Blob range read error:", begin, end, err);
          });
      }
      abort() {
        this._aborted = true;
      }
    }

    return new BlobRangeTransport(blob.size, initialData);
  }

  async function createPdfDocumentParams(blob, lib, opts = {}) {
    const params = {
      cMapUrl: "/assets/vendor/cmaps/",
      cMapPacked: true,
      enableXfa: false,
    };
    if (window.PDFJS_WASM_URL) {
      params.wasmUrl = window.PDFJS_WASM_URL;
    }
    if (window.PDFJS_STANDARD_FONTS_URL) {
      params.standardFontDataUrl = window.PDFJS_STANDARD_FONTS_URL;
    }
    if (opts.worker) {
      params.worker = opts.worker;
    }
    // Use Blob range transport for >= 2 MB files to avoid duplicating large buffers in RAM
    if (
      blob.size >= 2 * 1024 * 1024 &&
      lib &&
      typeof lib.PDFDataRangeTransport === "function"
    ) {
      params.range = await createBlobRangeTransport(blob, lib);
      params.rangeChunkSize = 262144;
      params.disableAutoFetch = true;
      params.disableStream = true;
    } else {
      params.data = new Uint8Array(await blob.arrayBuffer());
      params.disableAutoFetch = true;
      params.disableStream = false;
    }
    return params;
  }

  // Database & Cache Constants
  const DB_NAME = "pdfmaster_compress_db";
  const DB_VERSION = 2;
  const THEME_KEY = "pdfmaster-theme";

  // Presets Configuration
  const PRESETS = {
    recommended: {
      name: "Recommended",
      dpi: 144,
      quality: 0.72,
      grayscale: false,
      isLossless: false,
      desc: "Good quality, good compression. Ideal for everyday sharing, email, and web.",
      badge: "Best Value",
    },
    extreme: {
      name: "Extreme",
      dpi: 96,
      quality: 0.45,
      grayscale: false,
      isLossless: false,
      desc: "Maximum compression, lower quality. Perfect for strict upload caps or storage limits.",
      badge: "Smallest Size",
    },
    low: {
      name: "Low Compression",
      dpi: 200,
      quality: 0.85,
      grayscale: false,
      isLossless: false,
      desc: "High quality, minimal compression. Best for presentation decks and archival.",
      badge: "High Quality",
    },
    custom: {
      name: "Custom",
      dpi: 144,
      quality: 0.75,
      grayscale: false,
      isLossless: false,
      desc: "Manually adjust resolution, JPEG quality, or grayscale to target exact size.",
      badge: "Manual",
    },
    lossless: {
      name: "Lossless (Structure Only)",
      dpi: 0,
      quality: 1.0,
      grayscale: false,
      isLossless: true,
      desc: "100% preservation of images and vectors. Cleans metadata, optimizes object streams.",
      badge: "No Quality Loss",
    },
  };

  // Central Application State
  const state = {
    file: null,
    fileName: "document.pdf",
    fileSize: 0,
    totalPages: 0,
    currentBlob: null,
    currentBlobUrl: null,
    pdfJsDoc: null,
    activePreset: "recommended",
    dpi: 144,
    quality: 0.72,
    grayscale: false,
    isLossless: false,
    targetSizeBytes: null,
    pageRange: "all",
    zoomLevel: 1.0,
    previewPageNum: 1,
    isUpdatingPreview: false,
    lastCompressedBlob: null,
    lastCompressedName: "",
    hardwareConfig: null,
  };

  // Byte Formatting Helper
  function fmtBytes(bytes) {
    if (!bytes || isNaN(bytes) || bytes <= 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  // Toast Notification Helper
  function showToast(msg, type = "info", dur = 4000) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.className = `toast show ${type}`;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove("show");
    }, dur);
  }

  // Theme Controller
  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
    const sunIcon = document.getElementById("sunIcon");
    const moonIcon = document.getElementById("moonIcon");
    if (sunIcon && moonIcon) {
      sunIcon.style.display = next === "dark" ? "block" : "none";
      moonIcon.style.display = next === "dark" ? "none" : "block";
    }
    const themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        next === "dark" ? "Switch to light mode" : "Switch to dark mode",
      );
    }
  }

  window.PDFMasterApplyTheme = applyTheme;

  function initTheme() {
    const initial =
      document.documentElement.getAttribute("data-theme") ||
      localStorage.getItem(THEME_KEY) ||
      "light";
    applyTheme(initial);
  }

  // Expose namespace
  window.PDFCompressState = state;
  window.PDFCompressConstants = {
    DB_NAME,
    DB_VERSION,
    THEME_KEY,
    PRESETS,
  };
  window.PDFCompressUtils = {
    fmtBytes,
    showToast,
    applyTheme,
    initTheme,
    getPdfJsLib,
    createBlobRangeTransport,
    createPdfDocumentParams,
  };
})();
