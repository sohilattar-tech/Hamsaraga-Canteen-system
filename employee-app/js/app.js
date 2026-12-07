import { APP_CONFIG } from "./config.js";
import { signupOrLogin, fetchEmployeeProfile, redeemToken } from "./api.js";
import { getMealSvg } from "./mealArt.js";
import { CanteenQrScanner } from "./scanner.js";

const state = {
  authMode: "login", // "login" | "signup"
  activeNav: "home", // "home" | "history" | "profile"
  session: null, // { empId, name, department }
  profile: null, // Full live employee profile from Apps Script
  selectedCategory: "",
  scannedQrCode: "",
  confirmPin: "",
  isSubmittingAuth: false,
  isRefreshing: false,
  isRedeeming: false,
  istTimerId: null,
  successClockTimerId: null,
};

const qrScanner = new CanteenQrScanner("qr-reader");

const els = {
  // Screens
  screenAuth: document.getElementById("screen-auth"),
  screenDashboard: document.getElementById("screen-dashboard"),
  screenScanner: document.getElementById("screen-scanner"),
  screenPinConfirm: document.getElementById("screen-pin-confirm"),
  screenSuccess: document.getElementById("screen-success"),

  // Step 1: Auth
  authCard: document.querySelector(".auth-card"),
  hospitalLogoImg: document.getElementById("hospital-logo-img"),
  hospitalLogoFallback: document.getElementById("hospital-logo-fallback"),
  tabSignin: document.getElementById("tab-signin"),
  tabSignup: document.getElementById("tab-signup"),
  authModeHint: document.getElementById("auth-mode-hint"),
  authErrorBanner: document.getElementById("auth-error-banner"),
  authForm: document.getElementById("auth-form"),
  authEmpId: document.getElementById("auth-emp-id"),
  authPin: document.getElementById("auth-pin"),
  toggleAuthPin: document.getElementById("toggle-auth-pin"),
  confirmPinGroup: document.getElementById("confirm-pin-group"),
  authConfirmPin: document.getElementById("auth-confirm-pin"),
  authSubmitBtn: document.getElementById("auth-submit-btn"),
  forgotPinBtn: document.getElementById("forgot-pin-btn"),
  forgotPinNote: document.getElementById("forgot-pin-note"),

  // Step 2: Dashboard
  dashEmpName: document.getElementById("dash-emp-name"),
  dashEmpId: document.getElementById("dash-emp-id"),
  dashEmpDept: document.getElementById("dash-emp-dept"),
  btnRefresh: document.getElementById("btn-refresh"),
  btnLogout: document.getElementById("btn-logout"),
  dashSyncBanner: document.getElementById("dash-sync-banner"),
  dashIstClock: document.getElementById("dash-ist-clock"),
  dashTokensRemaining: document.getElementById("dash-tokens-remaining"),
  dashMonthlyQuota: document.getElementById("dash-monthly-quota"),
  dashBalanceBar: document.getElementById("dash-balance-bar"),
  windowEnforcementPill: document.getElementById("window-enforcement-pill"),
  mealGrid: document.getElementById("meal-grid"),
  recentActivityList: document.getElementById("recent-activity-list"),
  viewAllHistoryBtn: document.getElementById("view-all-history-btn"),
  panelHome: document.getElementById("panel-home"),
  panelHistory: document.getElementById("panel-history"),
  panelProfile: document.getElementById("panel-profile"),
  historyCountPill: document.getElementById("history-count-pill"),
  fullHistoryList: document.getElementById("full-history-list"),
  profileAvatarInitials: document.getElementById("profile-avatar-initials"),
  profileName: document.getElementById("profile-name"),
  profileMeta: document.getElementById("profile-meta"),
  profileQuotaBreakdown: document.getElementById("profile-quota-breakdown"),
  profileWindowsList: document.getElementById("profile-windows-list"),
  profileLogoutBtn: document.getElementById("profile-logout-btn"),
  navItems: document.querySelectorAll(".nav-item"),

  // Step 3A: Scanner
  scannerMealBadge: document.getElementById("scanner-meal-badge"),
  btnToggleManualQr: document.getElementById("btn-toggle-manual-qr"),
  scannerHelperText: document.getElementById("scanner-helper-text"),
  scannerStatusText: document.getElementById("scanner-status-text"),
  scannerErrorToast: document.getElementById("scanner-error-toast"),
  manualQrForm: document.getElementById("manual-qr-form"),
  manualQrInput: document.getElementById("manual-qr-input"),
  btnCancelScan: document.getElementById("btn-cancel-scan"),

  // Step 3B: PIN Confirm
  pinConfirmSubtitle: document.getElementById("pin-confirm-subtitle"),
  pinConfirmError: document.getElementById("pin-confirm-error"),
  pinDotsRow: document.getElementById("pin-dots-row"),
  pinDots: document.querySelectorAll("#pin-dots-row .pin-dot"),
  keypadButtons: document.querySelectorAll(".numeric-keypad .key-btn"),
  btnConfirmRedeem: document.getElementById("btn-confirm-redeem"),
  btnCancelPin: document.getElementById("btn-cancel-pin"),

  // Step 4: Success
  successMealBadge: document.getElementById("success-meal-badge"),
  successMealVideo: document.getElementById("success-meal-video"),
  successMealFallback: document.getElementById("success-meal-fallback"),
  successMealName: document.getElementById("success-meal-name"),
  successLiveDate: document.getElementById("success-live-date"),
  successLiveTime: document.getElementById("success-live-time"),
  successReceiptChip: document.getElementById("success-receipt-chip"),
  successTokenRatio: document.getElementById("success-token-ratio"),
  btnSuccessDone: document.getElementById("btn-success-done"),
};

/* ---------------- Helpers & IST Time Window Logic ---------------- */

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getIstDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = {};
  for (const p of formatter.formatToParts(date)) {
    parts[p.type] = p.value;
  }
  const hour = Number(parts.hour === "24" ? 0 : parts.hour);
  const minute = Number(parts.minute);
  return {
    dateStr: `${parts.day}/${parts.month}/${parts.year}`,
    timeStr: `${String(hour).padStart(2, "0")}:${parts.minute}:${parts.second}`,
    shortTimeStr: `${String(hour).padStart(2, "0")}:${parts.minute}`,
    minutesOfDay: hour * 60 + minute,
  };
}

function parseWindowMinutes(windowStr) {
  const match = String(windowStr || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*[-–to]+\s*(\d{1,2}):(\d{2})$/i);
  if (!match) return null;
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);
  return { start, end };
}

function isWithinMealWindow(categoryId, systemConfig) {
  if (!systemConfig?.enforceMealWindows) return true;
  const rawWindow = systemConfig.windows?.[categoryId];
  const parsed = parseWindowMinutes(rawWindow);
  if (!parsed) return true;
  const { minutesOfDay } = getIstDateParts();
  if (parsed.end >= parsed.start) {
    return minutesOfDay >= parsed.start && minutesOfDay <= parsed.end;
  }
  // Overnight window support (e.g. 22:00-02:00)
  return minutesOfDay >= parsed.start || minutesOfDay <= parsed.end;
}

function setBanner(el, message) {
  const isAuthBanner = el === els.authErrorBanner;
  if (!message) {
    el.textContent = "";
    el.classList.add("hidden");
    if (isAuthBanner && els.authCard) els.authCard.classList.remove("has-error");
    return;
  }
  el.textContent = message;
  el.classList.remove("hidden");
  if (isAuthBanner && els.authCard) els.authCard.classList.add("has-error");
}

function setButtonLoading(btn, isLoading, idleLabel, loadingLabel) {
  btn.disabled = isLoading;
  const labelEl = btn.querySelector(".btn-label");
  const spinnerEl = btn.querySelector(".btn-spinner");
  if (labelEl) labelEl.textContent = isLoading ? loadingLabel : idleLabel;
  if (spinnerEl) spinnerEl.classList.toggle("hidden", !isLoading);
}

/* ---------------- LocalStorage Session ---------------- */

function saveSession(profile) {
  const session = {
    empId: profile.empId,
    name: profile.name,
    department: profile.department,
  };
  state.session = session;
  state.profile = profile;
  localStorage.setItem(
    APP_CONFIG.SESSION_STORAGE_KEY,
    JSON.stringify({ session, profile })
  );
}

function loadSession() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.session?.empId) {
      return parsed;
    }
  } catch {
    // Ignore malformed localStorage
  }
  return null;
}

function clearSession() {
  state.session = null;
  state.profile = null;
  localStorage.removeItem(APP_CONFIG.SESSION_STORAGE_KEY);
}

/* ---------------- Navigation / Screen Switching ---------------- */

function showScreen(screenName) {
  const map = {
    auth: els.screenAuth,
    dashboard: els.screenDashboard,
    scanner: els.screenScanner,
    pinConfirm: els.screenPinConfirm,
    success: els.screenSuccess,
  };

  Object.entries(map).forEach(([key, el]) => {
    el.classList.toggle("hidden", key !== screenName);
  });

  if (screenName !== "scanner") {
    qrScanner.stop();
  }
  if (screenName !== "success") {
    stopSuccessMedia();
  }
}

/* ---------------- Step 1: Auth Mode & Submit ---------------- */

function setAuthMode(mode) {
  state.authMode = mode;
  const isSignup = mode === "signup";
  els.tabSignin.classList.toggle("is-active", !isSignup);
  els.tabSignup.classList.toggle("is-active", isSignup);
  els.tabSignin.setAttribute("aria-selected", String(!isSignup));
  els.tabSignup.setAttribute("aria-selected", String(isSignup));

  els.confirmPinGroup.classList.toggle("hidden", !isSignup);
  els.authConfirmPin.required = isSignup;
  if (!isSignup) els.authConfirmPin.value = "";

  els.authModeHint.textContent = isSignup
    ? "First-time staff activation? Verify your Employee ID and set a 4-digit PIN."
    : "Returning staff? Enter your Employee ID and 4-digit PIN.";

  const labelEl = els.authSubmitBtn.querySelector(".btn-label");
  if (labelEl) {
    labelEl.textContent = isSignup ? "Verify & Activate" : "Verify & Continue";
  }
  setBanner(els.authErrorBanner, "");
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  if (state.isSubmittingAuth) return;

  const empId = els.authEmpId.value.trim().toUpperCase();
  const pin = els.authPin.value.trim();
  const confirmPin = els.authConfirmPin.value.trim();

  setBanner(els.authErrorBanner, "");

  if (!empId) {
    setBanner(els.authErrorBanner, "Please enter your Employee ID (e.g., EMP101).");
    els.authEmpId.focus();
    return;
  }
  if (!/^\d{4}$/.test(pin)) {
    setBanner(els.authErrorBanner, "Please enter a valid 4-digit numeric PIN.");
    els.authPin.focus();
    return;
  }
  if (state.authMode === "signup" && pin !== confirmPin) {
    setBanner(els.authErrorBanner, "PIN and Confirm 4-Digit PIN do not match.");
    els.authConfirmPin.focus();
    return;
  }

  state.isSubmittingAuth = true;
  const isSignup = state.authMode === "signup";
  setButtonLoading(
    els.authSubmitBtn,
    true,
    isSignup ? "Verify & Activate" : "Verify & Continue",
    isSignup ? "Activating..." : "Signing In..."
  );

  try {
    const profile = await signupOrLogin({ mode: state.authMode, empId, pin });
    saveSession(profile);
    els.authForm.reset();
    switchDashboardTab("home");
    renderDashboard();
    showScreen("dashboard");
  } catch (err) {
    setBanner(els.authErrorBanner, err.message || "Authentication failed.");
  } finally {
    state.isSubmittingAuth = false;
    setButtonLoading(
      els.authSubmitBtn,
      false,
      isSignup ? "Verify & Activate" : "Verify & Continue",
      "..."
    );
  }
}

/* ---------------- Step 2: Dashboard Rendering ---------------- */

function updateIstClockDisplay() {
  const { shortTimeStr } = getIstDateParts();
  els.dashIstClock.textContent = `IST ${shortTimeStr}`;
}

function switchDashboardTab(tabName) {
  state.activeNav = tabName;
  els.panelHome.classList.toggle("hidden", tabName !== "home");
  els.panelHistory.classList.toggle("hidden", tabName !== "history");
  els.panelProfile.classList.toggle("hidden", tabName !== "profile");

  els.navItems.forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-nav") === tabName);
  });
}

function renderActivityItems(container, transactions, limit = null) {
  const list = limit ? transactions.slice(0, limit) : transactions;
  if (!list.length) {
    container.innerHTML = `<div class="empty-activity">No token redemptions recorded yet.</div>`;
    return;
  }

  container.innerHTML = list
    .map(
      (txn) => `
      <div class="activity-item">
        <div class="activity-left">
          <div class="activity-icon">${getMealSvg(txn.category)}</div>
          <div class="activity-meta">
            <div class="activity-title">${escapeHtml(txn.category)}</div>
            <div class="activity-time">${escapeHtml(txn.timestamp || "Verified")}</div>
          </div>
        </div>
        <span class="activity-receipt">${escapeHtml(txn.receiptId)}</span>
      </div>`
    )
    .join("");
}

function renderDashboard() {
  const profile = state.profile;
  if (!profile) return;

  updateIstClockDisplay();

  // Header & Balance
  els.dashEmpName.textContent = profile.name;
  els.dashEmpId.textContent = profile.empId;
  els.dashEmpDept.textContent = profile.department;

  els.dashTokensRemaining.textContent = String(profile.tokensRemaining);
  els.dashMonthlyQuota.textContent = String(profile.monthlyQuota);
  const pct =
    profile.monthlyQuota > 0
      ? Math.min(100, Math.max(0, (profile.tokensRemaining / profile.monthlyQuota) * 100))
      : 0;
  els.dashBalanceBar.style.width = `${pct}%`;

  const enforceWindows = Boolean(profile.systemConfig?.enforceMealWindows);
  els.windowEnforcementPill.classList.toggle("hidden", !enforceWindows);

  // 2x2 Meal Category Grid
  els.mealGrid.innerHTML = APP_CONFIG.CATEGORIES.map((cat) => {
    const quota = profile.quotas[cat.id] ?? 0;
    const used = profile.used[cat.id] ?? 0;
    const remaining = Math.max(0, quota - used);
    const permitted = profile.permissions[cat.id] !== false;
    const windowOpen = isWithinMealWindow(cat.id, profile.systemConfig);
    const windowStr = profile.systemConfig?.windows?.[cat.id] || cat.defaultWindow;

    let lockedReason = "";
    let statusClass = "";
    if (!permitted) {
      lockedReason = "Not Permitted";
      statusClass = "is-denied";
    } else if (remaining <= 0) {
      lockedReason = "0 Tokens Left";
      statusClass = "is-denied";
    } else if (!windowOpen) {
      lockedReason = "Window Closed";
      statusClass = "is-closed";
    }

    const isLocked = Boolean(lockedReason);
    const statusLabel = lockedReason || (enforceWindows ? `Open (${windowStr})` : "Tap to Scan");

    return `
      <button
        class="meal-tile ${isLocked ? "is-locked" : ""}"
        type="button"
        role="listitem"
        data-category="${escapeHtml(cat.id)}"
        ${isLocked ? "disabled aria-disabled='true'" : ""}
      >
        <div class="meal-tile-art">${getMealSvg(cat.id)}</div>
        <div class="meal-tile-title">${escapeHtml(cat.label)}</div>
        <div class="meal-tile-remaining">${remaining} / ${quota} left</div>
        <div class="meal-tile-status ${statusClass}">${escapeHtml(statusLabel)}</div>
      </button>
    `;
  }).join("");

  // Bind click handlers for eligible meal tiles
  els.mealGrid.querySelectorAll(".meal-tile:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      const category = btn.getAttribute("data-category");
      if (category) startQrScanStep(category);
    });
  });

  // Recent Activity & History Tab
  renderActivityItems(els.recentActivityList, profile.transactions, 4);
  els.historyCountPill.textContent = `${profile.transactions.length} entries`;
  renderActivityItems(els.fullHistoryList, profile.transactions, null);

  // Profile Tab
  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "HS";
  els.profileAvatarInitials.textContent = initials;
  els.profileName.textContent = profile.name;
  els.profileMeta.textContent = `${profile.empId} • ${profile.department}`;

  els.profileQuotaBreakdown.innerHTML = APP_CONFIG.CATEGORIES.map((cat) => {
    const quota = profile.quotas[cat.id] ?? 0;
    const used = profile.used[cat.id] ?? 0;
    const remaining = Math.max(0, quota - used);
    const allowed = profile.permissions[cat.id] !== false;
    return `
      <div class="breakdown-row">
        <span><strong>${escapeHtml(cat.label)}</strong></span>
        <span>${allowed ? `${remaining} left (${used}/${quota} used)` : "Locked"}</span>
      </div>`;
  }).join("");

  els.profileWindowsList.innerHTML = APP_CONFIG.CATEGORIES.map((cat) => {
    const win = profile.systemConfig?.windows?.[cat.id] || cat.defaultWindow;
    return `
      <div class="breakdown-row">
        <span><strong>${escapeHtml(cat.label)}</strong></span>
        <span>${escapeHtml(win)} IST</span>
      </div>`;
  }).join("");
}

async function refreshDashboardData({ silent = false } = {}) {
  if (!state.session?.empId || state.isRefreshing) return;
  state.isRefreshing = true;
  els.btnRefresh.classList.add("is-spinning");
  if (!silent) setBanner(els.dashSyncBanner, "");

  try {
    const fresh = await fetchEmployeeProfile(state.session.empId);
    if (fresh.status !== "ACTIVE") {
      clearSession();
      showScreen("auth");
      setBanner(els.authErrorBanner, "Your staff account is INACTIVE. Contact HR.");
      return;
    }
    saveSession(fresh);
    renderDashboard();
  } catch (err) {
    if (!silent) {
      setBanner(els.dashSyncBanner, `Sync notice: ${err.message}`);
    }
  } finally {
    state.isRefreshing = false;
    els.btnRefresh.classList.remove("is-spinning");
  }
}

/* ---------------- Step 3A: Live QR Scanner ---------------- */

function showScannerToast(msg) {
  els.scannerErrorToast.textContent = msg;
  els.scannerErrorToast.classList.remove("hidden");
  setTimeout(() => {
    els.scannerErrorToast.classList.add("hidden");
  }, 2600);
}

function validateQrPayload(payload) {
  const clean = String(payload || "").trim();
  const expected = String(APP_CONFIG.CANTEEN_QR_CODE || "HOSP_CANTEEN_2026").trim();
  if (!clean) {
    showScannerToast("Empty QR code scanned.");
    return false;
  }
  if (clean.toUpperCase() !== expected.toUpperCase()) {
    showScannerToast(`Invalid Counter QR ("${clean}"). Scan Hamsaraga Canteen QR.`);
    return false;
  }

  state.scannedQrCode = clean;
  openPinConfirmStep();
  return true;
}

async function startQrScanStep(category) {
  state.selectedCategory = category;
  state.scannedQrCode = "";

  els.scannerMealBadge.textContent = category;
  els.scannerHelperText.textContent = `Scan Canteen Counter QR for ${category}`;
  els.scannerErrorToast.classList.add("hidden");
  els.manualQrForm.classList.add("hidden");
  els.manualQrInput.value = "";

  showScreen("scanner");

  await qrScanner.start({
    onDecode: (text) => validateQrPayload(text),
    onStatus: (msg) => {
      els.scannerStatusText.textContent = msg;
    },
    onError: (errMsg) => {
      showScannerToast(errMsg);
      els.manualQrForm.classList.remove("hidden");
    },
  });
}

/* ---------------- Step 3B: 4-Digit PIN Keypad Confirmation ---------------- */

function updatePinDotsDisplay() {
  const len = state.confirmPin.length;
  els.pinDots.forEach((dot, idx) => {
    dot.classList.toggle("is-filled", idx < len);
  });
  els.btnConfirmRedeem.disabled = len !== 4 || state.isRedeeming;
}

function openPinConfirmStep() {
  state.confirmPin = "";
  setBanner(els.pinConfirmError, "");
  els.pinConfirmSubtitle.textContent = `Confirm Redemption: 1 ${state.selectedCategory} Token`;
  updatePinDotsDisplay();
  showScreen("pinConfirm");
}

function handleKeypadDigit(digit) {
  if (state.isRedeeming || state.confirmPin.length >= 4) return;
  state.confirmPin += digit;
  setBanner(els.pinConfirmError, "");
  updatePinDotsDisplay();
}

function handleKeypadAction(action) {
  if (state.isRedeeming) return;
  if (action === "clear") {
    state.confirmPin = "";
  } else if (action === "backspace") {
    state.confirmPin = state.confirmPin.slice(0, -1);
  }
  setBanner(els.pinConfirmError, "");
  updatePinDotsDisplay();
}

async function submitRedemption() {
  if (state.isRedeeming || state.confirmPin.length !== 4) return;
  state.isRedeeming = true;
  setBanner(els.pinConfirmError, "");
  setButtonLoading(
    els.btnConfirmRedeem,
    true,
    "Confirm & Redeem (1 Token)",
    "Redeeming..."
  );

  try {
    const result = await redeemToken({
      empId: state.session.empId,
      pin: state.confirmPin,
      category: state.selectedCategory,
      qrCode: state.scannedQrCode || APP_CONFIG.CANTEEN_QR_CODE,
    });

    if (result.profile) {
      saveSession(result.profile);
    } else if (state.profile) {
      // Optimistically update local profile until Done refreshes live sheet
      const cat = state.selectedCategory;
      state.profile.used[cat] = (state.profile.used[cat] || 0) + 1;
      state.profile.tokensUsed = (state.profile.tokensUsed || 0) + 1;
      state.profile.tokensRemaining = result.tokensRemaining;
      saveSession(state.profile);
    }

    openSuccessStep(result);
  } catch (err) {
    state.confirmPin = "";
    updatePinDotsDisplay();
    els.pinDotsRow.classList.remove("is-shake");
    void els.pinDotsRow.offsetWidth;
    els.pinDotsRow.classList.add("is-shake");
    setBanner(els.pinConfirmError, err.message || "Unable to redeem token.");
  } finally {
    state.isRedeeming = false;
    setButtonLoading(
      els.btnConfirmRedeem,
      false,
      "Confirm & Redeem (1 Token)",
      "Redeeming..."
    );
    updatePinDotsDisplay();
  }
}

/* ---------------- Step 4: GPay-Style Live Success Screen ---------------- */

let successChimeAudio = null;

function playSuccessChime() {
  try {
    if (!successChimeAudio) {
      successChimeAudio = new Audio("assets/success-chime.mp3");
      successChimeAudio.preload = "auto";
    }
    successChimeAudio.currentTime = 0;
    const playPromise = successChimeAudio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  } catch (e) {
    // Ignore audio playback errors so UI and navigation are never blocked
  }
}

function showSuccessVideoFallback() {
  if (els.successMealVideo) {
    els.successMealVideo.classList.add("hidden");
  }
  if (els.successMealFallback) {
    els.successMealFallback.classList.remove("hidden");
  }
}

function stopSuccessMedia() {
  if (state.successClockTimerId) {
    clearInterval(state.successClockTimerId);
    state.successClockTimerId = null;
  }
  if (els.successMealVideo) {
    try {
      els.successMealVideo.pause();
      els.successMealVideo.currentTime = 0;
    } catch {
      // Ignore media reset errors if metadata is not yet loaded
    }
  }
  if (successChimeAudio) {
    try {
      successChimeAudio.pause();
      successChimeAudio.currentTime = 0;
    } catch (e) {
      // Ignore audio reset errors
    }
  }
}

function updateSuccessLiveClock() {
  const { dateStr, timeStr } = getIstDateParts();
  els.successLiveDate.textContent = `Date: ${dateStr}`;
  els.successLiveTime.textContent = `Time: ${timeStr}`;
}

function openSuccessStep(result) {
  const category = result.category || state.selectedCategory;
  if (els.successMealFallback) {
    els.successMealFallback.innerHTML = getMealSvg(category);
  }
  els.successMealName.textContent = category;

  const remaining = String(result.categoryRemaining).padStart(2, "0");
  const quota = String(result.categoryQuota).padStart(2, "0");
  els.successTokenRatio.textContent = `${remaining}/${quota}`;
  els.successReceiptChip.textContent = `${result.receiptId} • DIGITAL VERIFIED`;

  updateSuccessLiveClock();
  if (state.successClockTimerId) clearInterval(state.successClockTimerId);
  state.successClockTimerId = setInterval(updateSuccessLiveClock, 1000);

  showScreen("success");
  playSuccessChime();

  const videoEl = els.successMealVideo;
  if (!videoEl || videoEl.error || videoEl.dataset.failed === "true") {
    showSuccessVideoFallback();
    return;
  }

  videoEl.classList.remove("hidden");
  videoEl.loop = true;
  if (els.successMealFallback) {
    els.successMealFallback.classList.add("hidden");
  }

  try {
    videoEl.currentTime = 0;
  } catch {
    // Ignore seek error before metadata loads
  }

  const playAttempt = videoEl.play();
  if (playAttempt && typeof playAttempt.catch === "function") {
    playAttempt.catch(() => {
      showSuccessVideoFallback();
    });
  }
}

/* ---------------- Event Listeners & App Boot ---------------- */

function bindEvents() {
  // Step 1
  els.tabSignin.addEventListener("click", () => setAuthMode("login"));
  els.tabSignup.addEventListener("click", () => setAuthMode("signup"));
  els.authForm.addEventListener("submit", handleAuthSubmit);

  els.toggleAuthPin.addEventListener("click", () => {
    const isPassword = els.authPin.type === "password";
    els.authPin.type = isPassword ? "text" : "password";
    els.authConfirmPin.type = isPassword ? "text" : "password";
  });

  els.forgotPinBtn.addEventListener("click", () => {
    els.forgotPinNote.classList.toggle("hidden");
  });

  // Clear inline auth error styling as user edits inputs
  [els.authEmpId, els.authPin, els.authConfirmPin].forEach((input) => {
    input.addEventListener("input", () => {
      if (!els.authErrorBanner.classList.contains("hidden")) {
        setBanner(els.authErrorBanner, "");
      }
    });
  });

  // Restrict PIN inputs to numeric digits only
  [els.authPin, els.authConfirmPin].forEach((input) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 4);
    });
  });

  // Step 2
  els.btnRefresh.addEventListener("click", () => refreshDashboardData({ silent: false }));
  const doLogout = () => {
    clearSession();
    setAuthMode("login");
    showScreen("auth");
  };
  els.btnLogout.addEventListener("click", doLogout);
  els.profileLogoutBtn.addEventListener("click", doLogout);

  els.navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-nav");
      if (tab) switchDashboardTab(tab);
    });
  });

  els.viewAllHistoryBtn.addEventListener("click", () => switchDashboardTab("history"));

  // Step 3A
  els.btnCancelScan.addEventListener("click", async () => {
    await qrScanner.stop();
    renderDashboard();
    showScreen("dashboard");
  });

  els.btnToggleManualQr.addEventListener("click", () => {
    els.manualQrForm.classList.toggle("hidden");
    if (!els.manualQrForm.classList.contains("hidden")) {
      els.manualQrInput.focus();
    }
  });

  els.manualQrForm.addEventListener("submit", (e) => {
    e.preventDefault();
    validateQrPayload(els.manualQrInput.value);
  });

  // Step 3B
  els.keypadButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const digit = btn.getAttribute("data-digit");
      const action = btn.getAttribute("data-action");
      if (digit !== null) handleKeypadDigit(digit);
      if (action) handleKeypadAction(action);
    });
  });

  els.btnConfirmRedeem.addEventListener("click", submitRedemption);
  els.btnCancelPin.addEventListener("click", () => {
    state.confirmPin = "";
    renderDashboard();
    showScreen("dashboard");
  });

  // Keyboard convenience on Step 3B
  window.addEventListener("keydown", (e) => {
    if (els.screenPinConfirm.classList.contains("hidden")) return;
    if (/^[0-9]$/.test(e.key)) {
      handleKeypadDigit(e.key);
    } else if (e.key === "Backspace") {
      handleKeypadAction("backspace");
    } else if (e.key === "Escape") {
      els.btnCancelPin.click();
    } else if (e.key === "Enter" && state.confirmPin.length === 4) {
      submitRedemption();
    }
  });

  // Step 1 logo & Step 4 media fallbacks
  if (els.hospitalLogoImg) {
    const activateLogoFallback = () => {
      els.hospitalLogoImg.classList.add("hidden");
      if (els.hospitalLogoFallback) els.hospitalLogoFallback.classList.remove("hidden");
    };
    els.hospitalLogoImg.addEventListener("error", activateLogoFallback);
    if (els.hospitalLogoImg.complete && els.hospitalLogoImg.naturalWidth === 0) {
      activateLogoFallback();
    }
  }

  if (els.successMealVideo) {
    els.successMealVideo.addEventListener("error", () => {
      els.successMealVideo.dataset.failed = "true";
      showSuccessVideoFallback();
    });
  }

  // Step 4
  els.btnSuccessDone.addEventListener("click", async () => {
    stopSuccessMedia();
    renderDashboard();
    showScreen("dashboard");
    await refreshDashboardData({ silent: true });
  });
}

function init() {
  bindEvents();

  // Keep IST clock fresh on dashboard
  state.istTimerId = setInterval(() => {
    if (!els.screenDashboard.classList.contains("hidden")) {
      updateIstClockDisplay();
    }
  }, 15000);

  const saved = loadSession();
  if (saved?.session?.empId) {
    state.session = saved.session;
    state.profile = saved.profile || {
      empId: saved.session.empId,
      name: saved.session.name,
      department: saved.session.department,
      status: "ACTIVE",
      monthlyQuota: 0,
      tokensUsed: 0,
      tokensRemaining: 0,
      quotas: { Breakfast: 0, Lunch: 0, Dinner: 0, "Coffee / Tea": 0 },
      used: { Breakfast: 0, Lunch: 0, Dinner: 0, "Coffee / Tea": 0 },
      permissions: { Breakfast: true, Lunch: true, Dinner: true, "Coffee / Tea": true },
      systemConfig: { enforceMealWindows: false, windows: {} },
      transactions: [],
    };
    renderDashboard();
    showScreen("dashboard");
    refreshDashboardData({ silent: true });
  } else {
    setAuthMode("login");
    showScreen("auth");
  }
}

init();
