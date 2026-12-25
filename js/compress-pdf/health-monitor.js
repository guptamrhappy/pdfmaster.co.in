/**
 * PDFMaster - System Health & Heap Memory Monitor
 * Tracks real-time JavaScript heap memory headroom and system health metrics to prevent browser tab crashes.
 */
(function () {
  "use strict";

  const state = window.PDFCompressState;
  const canvasPool = window.PDFCompressCanvasPool;

  function sampleHealthMetrics() {
    let usedMb = 0;
    let limitMb = 0;
    let headroomFraction = 1.0;
    let hasPerformanceMemory = false;

    if (window.performance && window.performance.memory) {
      hasPerformanceMemory = true;
      usedMb = Math.round(window.performance.memory.usedJSHeapSize / 1048576);
      limitMb = Math.round(window.performance.memory.jsHeapSizeLimit / 1048576);
      if (limitMb > 0) {
        headroomFraction = Math.max(0, 1 - usedMb / limitMb);
      }
    } else {
      // Fallback for browsers without performance.memory (Firefox/Safari)
      const devMemGb = navigator.deviceMemory || 4;
      limitMb = Math.round(devMemGb * 512);
      const trackedBytes = canvasPool ? canvasPool.getTrackedBytes() : 0;
      usedMb = Math.round(trackedBytes / 1048576) + 40;
      headroomFraction = Math.max(0.1, 1 - usedMb / limitMb);
    }

    const remainingPct = Math.round(headroomFraction * 100);
    const isCritical = headroomFraction <= 0.2; // <= 20% free RAM
    const isWarning = headroomFraction <= 0.35 && !isCritical; // 20% - 35% free RAM

    return {
      usedMb,
      limitMb,
      headroomFraction,
      remainingPct,
      isCritical,
      isWarning,
      hasPerformanceMemory,
    };
  }

  /**
   * Adaptive Runtime Governor (Memory-Headroom AIMD + Throughput Ceiling).
   * Starts at the empirically fast pipelining sweet spot (10), scales down
   * immediately on real memory pressure (down to 1 on critical), and recovers
   * cleanly once memory stabilizes. Lightweight rAF stats are recorded for
   * diagnostics without sabotaging batch-compression throughput.
   */
  function createAdaptiveGovernor(options = {}) {
    const minConcurrency = Math.max(1, options.minConcurrency || 1);
    const maxConcurrency = Math.max(
      minConcurrency,
      options.maxConcurrency || 16,
    );
    const baseConcurrency = Math.min(
      maxConcurrency,
      Math.max(minConcurrency, options.startConcurrency || 10),
    );
    let concurrency = baseConcurrency;
    let effectiveMax = maxConcurrency;
    let peakConcurrency = concurrency;

    // rAF telemetry (diagnostic only; does not throttle batch compression)
    const frameDropMs = options.frameDropMs || 100;
    let rafId = null;
    let running = false;
    let lastRafTs = 0;
    let overallMaxFrameMs = 0;
    let totalDroppedFrames = 0;

    // AIMD + throughput saturation state
    let windowStartMs = performance.now();
    let lastBackoffMs = 0;
    let pagesSinceChange = 0;
    let prevConcurrency = null;
    let lastRate = 0;
    let totalAdjustments = 0;

    function resetWindow(now = performance.now()) {
      windowStartMs = now;
      pagesSinceChange = 0;
    }

    function markPause() {
      // Discard elapsed wall time across cleanup drains so pipeline pauses
      // never distort throughput measurements or trigger false saturation rollbacks.
      resetWindow();
    }

    function onFrame(ts) {
      if (!running) return;
      if (!document.hidden && lastRafTs > 0) {
        const delta = ts - lastRafTs;
        if (delta > 0 && delta < 2000) {
          if (delta > overallMaxFrameMs) overallMaxFrameMs = delta;
          if (delta > frameDropMs) totalDroppedFrames++;
        }
      }
      lastRafTs = ts;
      rafId = requestAnimationFrame(onFrame);
    }

    function start() {
      if (running) return;
      running = true;
      lastRafTs = 0;
      resetWindow();
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(onFrame);
      }
    }

    function stop() {
      running = false;
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
    }

    function onTick(metrics) {
      const now = performance.now();

      if (metrics && metrics.isCritical) {
        if (concurrency > minConcurrency) {
          concurrency = minConcurrency;
          totalAdjustments++;
        }
        prevConcurrency = null;
        lastBackoffMs = now;
        resetWindow(now);
        return { concurrency, action: "critical" };
      }

      if (metrics && metrics.isWarning) {
        if (now - lastBackoffMs > 150) {
          const next = Math.max(
            minConcurrency,
            Math.floor(concurrency / 2),
          );
          if (next < concurrency) {
            concurrency = next;
            totalAdjustments++;
          }
          prevConcurrency = null;
          lastBackoffMs = now;
          resetWindow(now);
        }
        return { concurrency, action: "warning" };
      }

      return { concurrency, action: "hold" };
    }

    function onPageComplete(metrics) {
      pagesSinceChange++;
      if (metrics && (metrics.isWarning || metrics.isCritical)) {
        return concurrency;
      }

      const minWindowPages = Math.max(6, Math.min(16, concurrency));
      if (pagesSinceChange < minWindowPages) return concurrency;

      const now = performance.now();
      const elapsedSec = Math.max(0.05, (now - windowStartMs) / 1000);
      const rate = pagesSinceChange / elapsedSec;

      if (prevConcurrency !== null && concurrency > prevConcurrency) {
        // Only lock throughput ceiling above baseConcurrency when stepping up adds <5% speedup
        if (
          prevConcurrency >= baseConcurrency &&
          lastRate > 0 &&
          rate < lastRate * 1.05
        ) {
          effectiveMax = Math.max(baseConcurrency, prevConcurrency);
          concurrency = effectiveMax;
          totalAdjustments++;
        }
        prevConcurrency = null;
      } else if (concurrency < baseConcurrency) {
        // Recover smoothly after a transient memory pressure backoff
        prevConcurrency = null;
        concurrency = Math.min(baseConcurrency, concurrency + 2);
        if (concurrency > peakConcurrency) peakConcurrency = concurrency;
        totalAdjustments++;
      } else if (concurrency < effectiveMax) {
        prevConcurrency = concurrency;
        lastRate = rate;
        concurrency = Math.min(effectiveMax, concurrency + 2);
        if (concurrency > peakConcurrency) peakConcurrency = concurrency;
        totalAdjustments++;
      }

      resetWindow(now);
      return concurrency;
    }

    function getStats() {
      return {
        startConcurrency: baseConcurrency,
        finalConcurrency: concurrency,
        peakConcurrency,
        effectiveMax,
        minConcurrency,
        maxConcurrency,
        droppedFrames: totalDroppedFrames,
        maxFrameMs: Math.round(overallMaxFrameMs),
        adjustments: totalAdjustments,
      };
    }

    return { start, stop, onTick, onPageComplete, markPause, getStats };
  }

  window.PDFCompressHealth = {
    sampleHealthMetrics,
    createAdaptiveGovernor,
  };
})();
