/**
 * PDFMaster - Spoof-Proof Adaptive Runtime Baseline
 * Does not rely on navigator.deviceMemory or navigator.hardwareConcurrency,
 * which privacy-focused browsers may omit or spoof. Starts with a safe baseline
 * and lets the runtime AIMD + frame-watchdog governor tune concurrency live.
 */
(function () {
  "use strict";

  window.PDFCompressDevice = window.PDFCompressDevice || {};

  function detectHardwareCapabilities() {
    // Safe, spoof-proof baseline calibrated by real multi-page pipelining benchmarks:
    // concurrency 10 overlaps PDF.js worker decode + main-thread draw + background JPEG toBlob.
    // Memory pressure scales down automatically to 1 if a low-end device tightens up.
    return {
      estimatedRamGb: null,
      rawCores: null,
      heapLimitMb:
        window.performance && window.performance.memory
          ? Math.round(window.performance.memory.jsHeapSizeLimit / 1048576)
          : 0,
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
    };
  }

  window.PDFCompressDevice.detectHardwareCapabilities =
    detectHardwareCapabilities;
})();
