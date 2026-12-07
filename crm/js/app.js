/**
 * Module 1 & Application Shell: Role-Based Login (HR / SUPER_ADMIN),
 * sessionStorage persistence, and modular tab orchestration.
 */
(function () {
  const { getSession, setSession, clearSession, apiPost, showToast } = window.CRM_API;

  const els = {
    loginScreen: document.getElementById("login-screen"),
    crmShell: document.getElementById("crm-shell"),
    loginForm: document.getElementById("login-form"),
    loginUsername: document.getElementById("login-username"),
    loginPassword: document.getElementById("login-password"),
    loginRole: document.getElementById("login-role"),
    togglePasswordBtn: document.getElementById("toggle-password-btn"),
    loginError: document.getElementById("login-error"),
    loginSubmitBtn: document.getElementById("login-submit-btn"),

    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    openSidebarBtn: document.getElementById("open-sidebar-btn"),
    closeSidebarBtn: document.getElementById("close-sidebar-btn"),
    navItems: document.querySelectorAll(".nav-item"),
    navSettingsBtn: document.getElementById("nav-settings-btn"),
    sidebarUserName: document.getElementById("sidebar-user-name"),
    sidebarUserRole: document.getElementById("sidebar-user-role"),
    logoutBtn: document.getElementById("logout-btn"),

    pageTitle: document.getElementById("page-title"),
    pageSubtitle: document.getElementById("page-subtitle"),
    syncStatus: document.getElementById("sync-status"),
    globalRefreshBtn: document.getElementById("global-refresh-btn"),

    tabAnalytics: document.getElementById("tab-analytics"),
    tabStaff: document.getElementById("tab-staff"),
    tabSettings: document.getElementById("tab-settings"),
  };

  const TAB_META = {
    analytics: {
      title: "Live Analytics & Reports",
      subtitle: "Token-only canteen consumption insights",
    },
    staff: {
      title: "Staff Directory & Onboarding",
      subtitle: "Manage staff quotas, allowed meals, PINs, and CSV imports",
    },
    settings: {
      title: "System Settings & Audit Log",
      subtitle: "Meal time windows, strict enforcement, and Audit_Log viewer",
    },
  };

  function showLoginError(msg) {
    if (!msg) {
      els.loginError.textContent = "";
      els.loginError.classList.add("hidden");
      return;
    }
    els.loginError.textContent = msg;
    els.loginError.classList.remove("hidden");
  }

  function setLoginLoading(loading) {
    const label = els.loginSubmitBtn.querySelector(".btn-label");
    const spinner = els.loginSubmitBtn.querySelector(".btn-spinner");
    els.loginSubmitBtn.disabled = loading;
    if (label) label.textContent = loading ? "Signing In..." : "Sign In to CRM";
    if (spinner) spinner.classList.toggle("hidden", !loading);
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarBackdrop.classList.add("hidden");
  }

  function openMobileSidebar() {
    els.sidebar.classList.add("open");
    els.sidebarBackdrop.classList.remove("hidden");
  }

  function switchTab(tabName) {
    const validTabs = ["analytics", "staff", "settings"];
    const targetTab = validTabs.includes(tabName) ? tabName : "analytics";

    els.navItems.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === targetTab);
    });

    els.tabAnalytics.classList.toggle("hidden", targetTab !== "analytics");
    els.tabStaff.classList.toggle("hidden", targetTab !== "staff");
    els.tabSettings.classList.toggle("hidden", targetTab !== "settings");

    const meta = TAB_META[targetTab] || TAB_META.analytics;
    els.pageTitle.textContent = meta.title;
    els.pageSubtitle.textContent = meta.subtitle;

    closeMobileSidebar();
  }

  async function refreshAllModules() {
    const session = getSession();
    if (!session) return;

    els.syncStatus.textContent = "Syncing...";
    els.globalRefreshBtn.disabled = true;

    try {
      const staffRes = await window.CRM_STAFF.load().catch((err) => {
        showToast(`Staff load issue: ${err.message}`, true);
        return null;
      });

      await window.CRM_ANALYTICS.load(staffRes).catch((err) => {
        showToast(`Analytics load issue: ${err.message}`, true);
      });

      await window.CRM_SETTINGS.load().catch((err) => {
        showToast(`Settings load issue: ${err.message}`, true);
      });

      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      els.syncStatus.textContent = `Synced ${timeStr}`;
    } finally {
      els.globalRefreshBtn.disabled = false;
    }
  }

  function enterCrm(session) {
    const roleUpper = String(session.role || "SUPER_ADMIN").toUpperCase();

    els.loginScreen.classList.add("hidden");
    els.crmShell.classList.remove("hidden");

    els.sidebarUserName.textContent = session.name || session.username || "Admin";
    els.sidebarUserRole.textContent = `${roleUpper} • FULL ACCESS`;
    els.navSettingsBtn.classList.remove("hidden");

    switchTab("analytics");
    refreshAllModules();
  }

  function exitCrm() {
    clearSession();
    closeMobileSidebar();
    els.crmShell.classList.add("hidden");
    els.loginScreen.classList.remove("hidden");
    els.loginPassword.value = "";
    showLoginError("");
  }

  // Event Listeners
  els.togglePasswordBtn.addEventListener("click", () => {
    const isPass = els.loginPassword.type === "password";
    els.loginPassword.type = isPass ? "text" : "password";
    els.togglePasswordBtn.textContent = isPass ? "Hide" : "Show";
  });

  els.loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showLoginError("");

    const username = els.loginUsername.value.trim();
    const password = els.loginPassword.value.trim();
    const selectedRole = els.loginRole.value.trim();

    if (!username || !password) {
      showLoginError("Please enter both Admin ID / Username and Password / PIN.");
      return;
    }

    setLoginLoading(true);
    try {
      const payload = {
        username,
        admin_id: username,
        password,
        pin: password,
      };
      if (selectedRole) {
        payload.role = selectedRole;
      }

      const data = await apiPost("crm_login", payload);
      const returnedRole = String(data.role || selectedRole || "SUPER_ADMIN").toUpperCase();

      const session = {
        username: data.username || username,
        adminId: data.admin_id || data.username || username,
        name: data.name || data.admin_name || data.username || username,
        role: returnedRole,
        fullAccess: true,
        token: data.token || data.session_token || "",
      };

      setSession(session);
      enterCrm(session);
      showToast(`Welcome, ${session.name} (${session.role}).`);
    } catch (err) {
      showLoginError(err.message || "Invalid CRM credentials.");
    } finally {
      setLoginLoading(false);
    }
  });

  els.logoutBtn.addEventListener("click", () => {
    exitCrm();
    showToast("Signed out of Hamsaraga CRM.", true);
  });

  els.navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab");
      if (tab) switchTab(tab);
    });
  });

  els.openSidebarBtn.addEventListener("click", openMobileSidebar);
  els.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
  els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  els.globalRefreshBtn.addEventListener("click", () => {
    refreshAllModules();
  });

  // Restore sessionStorage on load
  const existingSession = getSession();
  if (existingSession) {
    enterCrm(existingSession);
  }
})();
