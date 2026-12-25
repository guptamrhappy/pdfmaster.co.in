/**
 * PDFMaster - Canvas Slot Pool
 * Bounded offscreen canvas context pool for concurrent rendering without GPU texture churn.
 */
(function () {
  "use strict";

  const state = window.PDFCompressState;
  let trackedBytesInFlight = 0;
  const gpuCanvasPool = [];
  const cpuCanvasPool = [];

  function acquireCanvasSlot(width, height, willReadFrequently = false) {
    const needsCpuReadback = Boolean(willReadFrequently);
    const pool = needsCpuReadback ? cpuCanvasPool : gpuCanvasPool;
    let slot;
    if (pool.length > 0) {
      slot = pool.pop();
    } else {
      const canvas = document.createElement("canvas");
      const ctx = needsCpuReadback
        ? canvas.getContext("2d", { willReadFrequently: true })
        : canvas.getContext("2d");
      slot = { canvas, ctx, willReadFrequently: needsCpuReadback };
    }

    if (width && height) {
      // Check if dimension exceeds device profile limit to prevent huge GPU texture allocations
      let targetW = width;
      let targetH = height;
      const maxDim =
        (state.hardwareConfig && state.hardwareConfig.maxCanvasDimension) ||
        3200;

      if (targetW > maxDim || targetH > maxDim) {
        const scaleFactor = Math.min(maxDim / targetW, maxDim / targetH);
        targetW = Math.round(targetW * scaleFactor);
        targetH = Math.round(targetH * scaleFactor);
      }

      if (slot.canvas.width !== targetW || slot.canvas.height !== targetH) {
        slot.canvas.width = targetW;
        slot.canvas.height = targetH;
      }
    }
    return slot;
  }

  function releaseCanvasSlot(slot) {
    if (!slot) return;
    try {
      const maxCapacity =
        (state.hardwareConfig && state.hardwareConfig.maxPoolCapacity) || 8;
      const targetPool = slot.willReadFrequently ? cpuCanvasPool : gpuCanvasPool;
      const otherPool = slot.willReadFrequently ? gpuCanvasPool : cpuCanvasPool;
      const totalPooled = gpuCanvasPool.length + cpuCanvasPool.length;
      if (totalPooled < maxCapacity) {
        targetPool.push(slot);
      } else if (otherPool.length > 0 && targetPool.length === 0) {
        const evicted = otherPool.pop();
        if (evicted && evicted.canvas) {
          evicted.canvas.width = 1;
          evicted.canvas.height = 1;
        }
        targetPool.push(slot);
      } else {
        // Free GPU texture memory
        slot.canvas.width = 1;
        slot.canvas.height = 1;
      }
    } catch (_) {}
  }

  function purgePool(pool) {
    while (pool.length > 0) {
      const slot = pool.pop();
      if (slot && slot.canvas) {
        slot.canvas.width = 1;
        slot.canvas.height = 1;
      }
    }
  }

  function purgeCanvasSlotPool() {
    purgePool(gpuCanvasPool);
    purgePool(cpuCanvasPool);
  }

  function addTrackedBytes(bytes) {
    trackedBytesInFlight += bytes;
  }

  function removeTrackedBytes(bytes) {
    trackedBytesInFlight = Math.max(0, trackedBytesInFlight - bytes);
  }

  function getTrackedBytes() {
    return trackedBytesInFlight;
  }

  window.PDFCompressCanvasPool = {
    acquireCanvasSlot,
    releaseCanvasSlot,
    purgeCanvasSlotPool,
    addTrackedBytes,
    removeTrackedBytes,
    getTrackedBytes,
  };
})();
