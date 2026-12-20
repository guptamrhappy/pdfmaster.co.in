/**
 * PDFMaster - Delete PDF Pages: IndexedDB Session Recovery & Low-RAM Storage
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  D.openDB = function () {
    if (D.runtime.dbPromise) return D.runtime.dbPromise;
    D.runtime.dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(D.DB_NAME, D.DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings");
        }
        if (!db.objectStoreNames.contains("delete_data")) {
          db.createObjectStore("delete_data");
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    });
    return D.runtime.dbPromise;
  };

  // Persists the raw File/Blob ONCE. IndexedDB stores Blobs natively on disk without holding them in JS heap.
  D.persistBlobToDB = async function (blob, name) {
    try {
      const db = await D.openDB();
      const tx = db.transaction(["delete_data"], "readwrite");
      tx.objectStore("delete_data").put(
        {
          fileName: name,
          fileSize: blob.size,
          blob: blob, // Natively stored as disk-backed Blob!
          timestamp: Date.now(),
        },
        "file",
      );
      await new Promise((res, rej) => {
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
      });
      D.state.hasPersistedBlob = true;
      return true;
    } catch (err) {
      console.warn("Blob persist error:", err);
      return false;
    }
  };

  D.cancelScheduledDBSave = function () {
    if (D.runtime.dbSaveTimer) {
      clearTimeout(D.runtime.dbSaveTimer);
      D.runtime.dbSaveTimer = null;
    }
  };

  D.scheduleDBSave = function () {
    D.cancelScheduledDBSave();
    D.runtime.dbSaveTimer = setTimeout(() => {
      D.runtime.dbSaveTimer = null;
      D.saveSessionToDB();
    }, 300);
  };

  // Only saves lightweight metadata (deleted page numbers) on every action — NO HEAVY BLOB REWRITING!
  D.saveSessionToDB = async function () {
    if (
      !D.state.fileName ||
      (!D.state.currentBlob && !D.state.hasPersistedBlob)
    ) {
      return false;
    }
    try {
      const db = await D.openDB();
      const tx = db.transaction(["settings"], "readwrite");
      const settingsStore = tx.objectStore("settings");

      const sessionData = {
        timestamp: Date.now(),
        fileName: D.state.fileName,
        fileSize: D.state.fileSize,
        totalPages: D.state.totalPages,
        deletedPages: Array.from(D.state.deletedPages),
      };
      settingsStore.put(sessionData, "session");

      await new Promise((res, rej) => {
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
      });

      D.updateRecoveryBadge(true);
      return true;
    } catch (err) {
      console.warn("IndexedDB save failed:", err);
      return false;
    }
  };

  D.loadSessionFromDB = async function (isManual = false) {
    try {
      const db = await D.openDB();
      const tx = db.transaction(["settings", "delete_data"], "readonly");
      const settingsReq = tx.objectStore("settings").get("session");
      const dataReq = tx.objectStore("delete_data").get("file");

      const [session, data] = await Promise.all([
        new Promise((res) => {
          settingsReq.onsuccess = () => res(settingsReq.result);
          settingsReq.onerror = () => res(null);
        }),
        new Promise((res) => {
          dataReq.onsuccess = () => res(dataReq.result);
          dataReq.onerror = () => res(null);
        }),
      ]);

      if (!data || (!data.blob && !data.bytes)) {
        D.updateRecoveryBadge(false);
        if (isManual) {
          D.showToast("No stored session found in recovery storage.", "error");
        }
        return false;
      }

      // Reconstruct Blob reference (handles both native Blob and legacy ArrayBuffer if any)
      const blob =
        data.blob ||
        (data.bytes
          ? new Blob([data.bytes], { type: "application/pdf" })
          : null);
      if (!blob) return false;

      const delPages =
        session && Array.isArray(session.deletedPages)
          ? session.deletedPages
          : [];

      await D.loadPdfFromBlob(blob, data.fileName || "document.pdf", delPages);

      if (isManual) {
        D.showToast(
          `Restored "${D.state.fileName}" with ${D.state.deletedPages.size} page(s) marked for deletion!`,
          "success",
        );
      }
      return true;
    } catch (err) {
      D.showLoadingModal(false);
      console.error("IndexedDB restore error:", err);
      if (isManual) {
        D.showToast("Failed to restore session: " + err.message, "error");
      }
      return false;
    }
  };

  D.clearSessionFromDB = async function () {
    D.cancelScheduledDBSave();
    try {
      const db = await D.openDB();
      const tx = db.transaction(["settings", "delete_data"], "readwrite");
      tx.objectStore("settings").clear();
      tx.objectStore("delete_data").clear();
      await new Promise((res, rej) => {
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
      });
      D.updateRecoveryBadge(false);
    } catch (err) {
      console.warn("IndexedDB clear failed:", err);
    }
  };

  D.checkStoredSessionAvailable = async function (notifyOnFound = false) {
    try {
      const db = await D.openDB();
      const tx = db.transaction(["delete_data"], "readonly");
      const req = tx.objectStore("delete_data").get("file");
      const data = await new Promise((res) => {
        req.onsuccess = () => res(req.result);
        req.onerror = () => res(null);
      });

      const hasData = !!(data && (data.blob || data.bytes));
      D.updateRecoveryBadge(hasData);

      if (hasData && notifyOnFound && !D.state.pdfJsDoc) {
        const name = data.fileName || "PDF document";
        D.showToast(
          `Previous session ("${D.truncateFilename(name, 22)}") is available.`,
          "info",
          8000,
          () => D.loadSessionFromDB(true),
          "Restore",
        );
      }
      return hasData;
    } catch {
      D.updateRecoveryBadge(false);
      return false;
    }
  };

  D.updateRecoveryBadge = function (hasData) {
    if (D.dom.recoveryBadge) {
      D.dom.recoveryBadge.style.display = hasData ? "block" : "none";
    }
  };
})();
