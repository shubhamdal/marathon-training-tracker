/* Target Half Marathon — Private Lock Screen Controller */

(function () {
  "use strict";

  const THEME_STORAGE_KEY = "hm_tracker_theme_v1";
  let csrfToken = "";

  function applySavedTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        document.documentElement.setAttribute("data-theme", saved);
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
          metaTheme.setAttribute("content", saved === "light" ? "#f4f2ec" : "#090a0d");
        }
      }
    } catch (_err) {
      // Ignore storage access errors
    }
  }

  function showError(message) {
    const el = document.getElementById("lock-error");
    if (!el) return;
    if (!message) {
      el.textContent = "";
      el.classList.add("hidden");
      return;
    }
    el.textContent = message;
    el.classList.remove("hidden");
  }

  async function fetchAuthStatus() {
    const res = await window.fetch("/api/auth/status", {
      method: "GET",
      credentials: "same-origin",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && typeof data.csrfToken === "string") {
      csrfToken = data.csrfToken;
    }
    if (data && (data.authenticated || !data.authRequired)) {
      window.location.replace("/");
    }
    return data;
  }

  document.addEventListener("DOMContentLoaded", () => {
    applySavedTheme();
    fetchAuthStatus().catch(() => {});

    const form = document.getElementById("login-form");
    const input = document.getElementById("passphrase-input");
    const btnUnlock = document.getElementById("btn-unlock");
    const btnToggleVis = document.getElementById("btn-toggle-visibility");

    if (btnToggleVis && input) {
      btnToggleVis.addEventListener("click", () => {
        const isPassword = input.type === "password";
        input.type = isPassword ? "text" : "password";
        btnToggleVis.textContent = isPassword ? "Hide" : "Show";
        btnToggleVis.setAttribute("aria-label", isPassword ? "Hide passphrase" : "Show passphrase");
        btnToggleVis.setAttribute("aria-pressed", String(isPassword));
        input.focus();
      });
    }

    if (form && input && btnUnlock) {
      form.addEventListener("submit", async (evt) => {
        evt.preventDefault();
        showError("");

        const password = input.value;
        if (!password) {
          showError("Please enter your passphrase.");
          input.focus();
          return;
        }

        btnUnlock.disabled = true;
        btnUnlock.textContent = "Unlocking...";

        try {
          if (!csrfToken) {
            await fetchAuthStatus();
          }
          const res = await window.fetch("/api/auth/login", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-Token": csrfToken,
            },
            body: JSON.stringify({ password }),
          });

          const payload = await res.json().catch(() => ({}));
          if (res.ok && payload.ok) {
            btnUnlock.textContent = "Unlocked!";
            window.location.replace("/");
            return;
          }

          if (res.status === 403) {
            await fetchAuthStatus();
            showError("Session refreshed. Please submit again.");
          } else {
            showError(payload.error || "Incorrect passphrase.");
          }
          input.value = "";
          input.focus();
        } catch (_err) {
          showError("Network error. Please try again.");
        } finally {
          btnUnlock.disabled = false;
          btnUnlock.textContent = "Unlock Studio →";
        }
      });
    }
  });
})();
