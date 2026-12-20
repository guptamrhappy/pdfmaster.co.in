/**
 * PDFMaster - Delete PDF Pages: UI Shell (Theme, Mobile Menu, Back-to-Top, FAQ, Loading Modal)
 */
(function () {
  "use strict";

  const D = window.PDFDeletePages;

  // =============================================
  //  THEME CONTROLLER
  // =============================================
  D.applyTheme = function (theme) {
    const { sunIcon, moonIcon } = D.dom;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(D.THEME_KEY, theme);
    if (sunIcon && moonIcon) {
      sunIcon.style.display = theme === "dark" ? "block" : "none";
      moonIcon.style.display = theme === "dark" ? "none" : "block";
    }
  };

  D.initUiShell = function () {
    const {
      themeToggle,
      hamburgerBtn,
      sideMenu,
      sideOverlay,
      closeMenuBtn,
      backTop,
    } = D.dom;

    window.PDFMasterApplyTheme = D.applyTheme;

    let savedTheme = "light";
    try {
      const festRaw = localStorage.getItem("pdfmaster_festival_theme");
      const fest = festRaw ? JSON.parse(festRaw) : null;
      const userToggled = sessionStorage.getItem("pdfmaster_user_toggled_theme");
      const isScheduleActive = (f) => {
        if (!f || !f.active || !f.theme || f.theme === "none") return false;
        const now = Date.now();
        if (f.startDate) {
          const s = new Date(f.startDate).getTime();
          if (!isNaN(s) && s > now) return false;
        }
        if (f.endDate) {
          const e = new Date(f.endDate).getTime();
          if (!isNaN(e) && e < now) return false;
        }
        return true;
      };
      const isFestActive = isScheduleActive(fest);
      if (!isFestActive) {
        document.documentElement.removeAttribute("data-festival");
      }
      if (
        !userToggled &&
        isFestActive &&
        (fest.initialThemeMode === "dark" || fest.initialThemeMode === "light")
      ) {
        savedTheme = fest.initialThemeMode;
      } else {
        savedTheme = localStorage.getItem(D.THEME_KEY) || "light";
      }
    } catch (_) {
      savedTheme = localStorage.getItem(D.THEME_KEY) || "light";
    }
    D.applyTheme(savedTheme);

    if (themeToggle) {
      themeToggle.addEventListener("click", () => {
        sessionStorage.setItem("pdfmaster_user_toggled_theme", "true");
        const current =
          document.documentElement.getAttribute("data-theme") === "dark"
            ? "light"
            : "dark";
        D.applyTheme(current);
      });
    }

    // Mobile side menu
    function openSideMenu() {
      if (sideMenu) sideMenu.classList.add("open");
      if (sideOverlay) sideOverlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closeSideMenu() {
      if (sideMenu) sideMenu.classList.remove("open");
      if (sideOverlay) sideOverlay.classList.remove("open");
      document.body.style.overflow = "";
    }

    if (hamburgerBtn) hamburgerBtn.addEventListener("click", openSideMenu);
    if (closeMenuBtn) closeMenuBtn.addEventListener("click", closeSideMenu);
    if (sideOverlay) sideOverlay.addEventListener("click", closeSideMenu);
    if (sideMenu) {
      sideMenu
        .querySelectorAll("a")
        .forEach((a) => a.addEventListener("click", closeSideMenu));
    }

    // Back to top
    if (backTop) {
      window.addEventListener(
        "scroll",
        () => {
          backTop.classList.toggle("visible", window.scrollY > 400);
        },
        { passive: true },
      );
      backTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // FAQ accordion
    document.querySelectorAll(".faq-q").forEach((q) => {
      q.addEventListener("click", () => {
        const item = q.parentElement;
        const isOpen = item.classList.contains("open");
        document.querySelectorAll(".faq-item.open").forEach((i) => {
          i.classList.remove("open");
          const headerBtn = i.querySelector(".faq-q");
          if (headerBtn) headerBtn.setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          item.classList.add("open");
          q.setAttribute("aria-expanded", "true");
        }
      });
      q.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          q.click();
        }
      });
    });
  };

  // =============================================
  //  LOADING PROGRESS POPUP
  // =============================================
  D.showLoadingModal = function (
    show,
    title = "Processing…",
    sub = "",
    pct = 0,
    modeText = "",
    statusText = "Starting…",
  ) {
    const {
      loadingModalOverlay,
      loadingModalTitle,
      loadingModalSub,
      loadingStatusText,
      loadingPct,
      loadingBarFill,
      loadingModeTag,
    } = D.dom;
    if (!loadingModalOverlay) return;
    if (show) {
      if (loadingModalTitle) loadingModalTitle.textContent = title;
      if (loadingModalSub) loadingModalSub.textContent = sub;
      if (loadingStatusText) loadingStatusText.textContent = statusText;
      if (loadingPct) loadingPct.textContent = `${Math.round(pct)}%`;
      if (loadingBarFill) loadingBarFill.style.width = `${Math.round(pct)}%`;
      if (loadingModeTag) {
        if (modeText) {
          loadingModeTag.textContent = modeText;
          loadingModeTag.style.display = "inline-block";
        } else {
          loadingModeTag.style.display = "none";
        }
      }
      loadingModalOverlay.classList.add("open");
    } else {
      loadingModalOverlay.classList.remove("open");
    }
  };

  D.updateLoadingProgress = function (pct, statusText = "") {
    const { loadingPct, loadingBarFill, loadingStatusText } = D.dom;
    if (loadingPct) loadingPct.textContent = `${Math.round(pct)}%`;
    if (loadingBarFill) loadingBarFill.style.width = `${Math.round(pct)}%`;
    if (loadingStatusText && statusText) {
      loadingStatusText.textContent = statusText;
    }
  };
})();
