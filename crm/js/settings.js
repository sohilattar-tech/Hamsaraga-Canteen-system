/**
 * Module 4: System Settings & Audit Log (Unified Full Admin Access)
 * Endpoints: crm_config, crm_update_config, crm_audit_log
 */
window.CRM_SETTINGS = (function () {
  const { apiGet, apiPost, escapeHtml, formatDateTime, showToast } = window.CRM_API;

  let auditEntries = [];
  let initialized = false;

  const els = {
    configForm: document.getElementById("config-form"),
    strictToggle: document.getElementById("cfg-strict-toggle"),
    canteenQr: document.getElementById("cfg-canteen-qr"),
    breakfastStart: document.getElementById("cfg-breakfast-start"),
    breakfastEnd: document.getElementById("cfg-breakfast-end"),
    lunchStart: document.getElementById("cfg-lunch-start"),
    lunchEnd: document.getElementById("cfg-lunch-end"),
    snacksStart: document.getElementById("cfg-snacks-start"),
    snacksEnd: document.getElementById("cfg-snacks-end"),
    dinnerStart: document.getElementById("cfg-dinner-start"),
    dinnerEnd: document.getElementById("cfg-dinner-end"),
    saveConfigBtn: document.getElementById("save-config-btn"),
    auditCountLabel: document.getElementById("audit-count-label"),
    auditSearch: document.getElementById("audit-search"),
    refreshAuditBtn: document.getElementById("refresh-audit-btn"),
    auditTableBody: document.getElementById("audit-table-body"),
  };

  function applyConfigToForm(cfg = {}) {
    const windows = cfg.meal_windows || cfg.windows || cfg;
    const b = windows.Breakfast || windows.breakfast || {};
    const l = windows.Lunch || windows.lunch || {};
    const s = windows["Coffee / Tea"] || windows.Snacks || windows.snacks || windows.coffee || {};
    const d = windows.Dinner || windows.dinner || {};

    els.strictToggle.checked = Boolean(
      cfg.strict_meal_windows ?? cfg.strict_enforcement ?? cfg.enforce_meal_windows ?? false
    );

    if (els.canteenQr) {
      els.canteenQr.value = String(
        cfg.canteen_qr_code || cfg.Canteen_QR_Code || window.CRM_CONFIG?.CANTEEN_QR_CODE || "HOSP_CANTEEN_2026"
      ).trim();
    }

    els.breakfastStart.value = b.start || cfg.breakfast_start || "07:00";
    els.breakfastEnd.value = b.end || cfg.breakfast_end || "10:00";
    els.lunchStart.value = l.start || cfg.lunch_start || "12:00";
    els.lunchEnd.value = l.end || cfg.lunch_end || "15:00";
    els.snacksStart.value = s.start || cfg.snacks_start || cfg.coffee_start || "15:30";
    els.snacksEnd.value = s.end || cfg.snacks_end || cfg.coffee_end || "18:30";
    els.dinnerStart.value = d.start || cfg.dinner_start || "19:00";
    els.dinnerEnd.value = d.end || cfg.dinner_end || "22:00";
  }

  function normalizeAuditRow(raw) {
    return {
      timestamp: raw.timestamp || raw.created_at || raw.date_time || raw.time || "",
      actor: String(raw.actor || raw.admin_id || raw.username || raw.who || raw.user || "--"),
      role: String(raw.role || "--"),
      action: String(raw.action || raw.event || "--"),
      target: String(raw.target || raw.emp_id || raw.entity || "--"),
      details: String(raw.details || raw.changes || raw.summary || raw.note || "--"),
    };
  }

  function renderAuditLog() {
    const q = els.auditSearch.value.trim().toLowerCase();
    const filtered = auditEntries.filter((row) => {
      if (!q) return true;
      const hay = `${row.actor} ${row.role} ${row.action} ${row.target} ${row.details}`.toLowerCase();
      return hay.includes(q);
    });

    els.auditCountLabel.textContent = `${filtered.length} entries`;

    if (filtered.length === 0) {
      els.auditTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-cell">No Audit_Log entries found.</td>
        </tr>`;
      return;
    }

    els.auditTableBody.innerHTML = filtered
      .map(
        (row) => `
        <tr>
          <td>${escapeHtml(formatDateTime(row.timestamp))}</td>
          <td><strong>${escapeHtml(row.actor)}</strong></td>
          <td><span class="badge-navy">${escapeHtml(row.role)}</span></td>
          <td>${escapeHtml(row.action)}</td>
          <td>${escapeHtml(row.target)}</td>
          <td>${escapeHtml(row.details)}</td>
        </tr>`
      )
      .join("");
  }

  async function handleSaveConfig(e) {
    e.preventDefault();

    const payload = {
      strict_meal_windows: els.strictToggle.checked,
      canteen_qr_code: els.canteenQr ? els.canteenQr.value.trim() : "",
      meal_windows: {
        Breakfast: { start: els.breakfastStart.value, end: els.breakfastEnd.value },
        Lunch: { start: els.lunchStart.value, end: els.lunchEnd.value },
        "Coffee / Tea": { start: els.snacksStart.value, end: els.snacksEnd.value },
        Dinner: { start: els.dinnerStart.value, end: els.dinnerEnd.value },
      },
    };

    els.saveConfigBtn.disabled = true;
    els.saveConfigBtn.textContent = "Saving...";
    try {
      await apiPost("crm_update_config", payload);
      showToast("Meal window configuration saved to Audit_Log.");
      await loadAuditLog();
    } catch (err) {
      showToast(err.message || "Failed to save configuration.", true);
    } finally {
      els.saveConfigBtn.disabled = false;
      els.saveConfigBtn.textContent = "Save Configuration";
    }
  }

  async function loadAuditLog() {
    const data = await apiGet("crm_audit_log");
    const rawList = data.audit_log || data.logs || data.entries || data.data || [];
    auditEntries = Array.isArray(rawList) ? rawList.map(normalizeAuditRow) : [];
    renderAuditLog();
  }

  function bindEvents() {
    if (initialized) return;
    initialized = true;

    els.configForm.addEventListener("submit", handleSaveConfig);
    els.auditSearch.addEventListener("input", renderAuditLog);
    els.refreshAuditBtn.addEventListener("click", async () => {
      try {
        await loadAuditLog();
        showToast("Audit_Log refreshed.");
      } catch (err) {
        showToast(err.message || "Could not refresh Audit_Log.", true);
      }
    });
  }

  async function load() {
    bindEvents();

    const [cfgRes, auditRes] = await Promise.allSettled([
      apiGet("crm_config"),
      apiGet("crm_audit_log"),
    ]);

    if (cfgRes.status === "fulfilled") {
      const cfg = cfgRes.value.config || cfgRes.value;
      applyConfigToForm(cfg);
      if (Array.isArray(cfgRes.value.audit_log) && auditRes.status !== "fulfilled") {
        auditEntries = cfgRes.value.audit_log.map(normalizeAuditRow);
        renderAuditLog();
      }
    } else {
      applyConfigToForm({});
    }

    if (auditRes.status === "fulfilled") {
      const rawList =
        auditRes.value.audit_log ||
        auditRes.value.logs ||
        auditRes.value.entries ||
        auditRes.value.data ||
        [];
      auditEntries = Array.isArray(rawList) ? rawList.map(normalizeAuditRow) : [];
      renderAuditLog();
    }
  }

  return {
    load,
  };
})();
