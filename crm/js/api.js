/**
 * Shared API client, sessionStorage manager, and IST-safe date helpers for Hamsaraga CRM.
 * Uses text/plain;charset=utf-8 POST requests + redirect:"follow" for Google Apps Script Web Apps.
 */
window.CRM_API = (function () {
  function getConfig() {
    return window.CRM_CONFIG || {};
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(getConfig().SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.username || parsed.adminId)) {
        return parsed;
      }
    } catch {
      // Ignore corrupted sessionStorage
    }
    return null;
  }

  function setSession(session) {
    sessionStorage.setItem(getConfig().SESSION_KEY, JSON.stringify(session));
  }

  function clearSession() {
    sessionStorage.removeItem(getConfig().SESSION_KEY);
  }

  function parseApiError(data, fallbackMessage) {
    if (!data || typeof data !== "object") return fallbackMessage;
    if (
      data.success === false ||
      data.ok === false ||
      data.valid === false ||
      data.status === "error"
    ) {
      return data.error || data.message || data.reason || fallbackMessage;
    }
    if (data.error) {
      return data.error;
    }
    return null;
  }

  function buildAuthParams() {
    const session = getSession();
    if (!session) return {};
    const auth = {};
    if (session.token) auth.token = session.token;
    if (session.adminId) auth.admin_id = session.adminId;
    if (session.username) auth.username = session.username;
    if (session.role) auth.role = session.role;
    return auth;
  }

  async function apiGet(action, params = {}) {
    const baseUrl = getConfig().APPS_SCRIPT_URL;
    const query = new URLSearchParams({
      action,
      ...buildAuthParams(),
      ...params,
      _ts: String(Date.now()),
    });

    const response = await fetch(`${baseUrl}?${query.toString()}`, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Invalid JSON response from Google Apps Script.");
    }

    const errMsg = parseApiError(data, `Request "${action}" failed.`);
    if (errMsg) {
      throw new Error(errMsg);
    }
    return data;
  }

  async function apiPost(action, payload = {}) {
    const baseUrl = getConfig().APPS_SCRIPT_URL;
    const body = {
      action,
      ...buildAuthParams(),
      ...payload,
    };

    const response = await fetch(baseUrl, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(body),
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Invalid JSON response from Google Apps Script.");
    }

    const errMsg = parseApiError(data, `Action "${action}" failed.`);
    if (errMsg) {
      throw new Error(errMsg);
    }
    return data;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Parses DD/MM/YYYY[ HH:mm[:ss]] (IST sheet timestamps) or ISO timestamps safely.
   */
  function parseDateSafe(value) {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

    const str = String(value).trim();
    const dmyMatch = str.match(
      /^(\d{2})\/(\d{2})\/(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
    );
    if (dmyMatch) {
      const day = Number(dmyMatch[1]);
      const month = Number(dmyMatch[2]) - 1;
      const year = Number(dmyMatch[3]);
      const hour = Number(dmyMatch[4] || 0);
      const min = Number(dmyMatch[5] || 0);
      const sec = Number(dmyMatch[6] || 0);
      const d = new Date(year, month, day, hour, min, sec);
      return Number.isNaN(d.getTime()) ? null : d;
    }

    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatDateTime(value) {
    if (!value) return "--";
    const d = parseDateSafe(value);
    if (!d) return String(value);
    return d.toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }

  function showToast(message, isMuted = false) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = isMuted ? "toast toast-muted" : "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  return {
    getSession,
    setSession,
    clearSession,
    apiGet,
    apiPost,
    escapeHtml,
    parseDateSafe,
    formatDateTime,
    showToast,
  };
})();
