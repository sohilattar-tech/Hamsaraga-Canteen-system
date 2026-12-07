/**
 * Module 3: Staff Directory & Onboarding Manager
 * Endpoints: crm_staff, crm_manage_employee, crm_reset_pin, crm_bulk_upsert
 */
window.CRM_STAFF = (function () {
  const { apiGet, apiPost, escapeHtml, showToast } = window.CRM_API;

  let allStaff = [];
  let parsedCsvRows = [];
  let initialized = false;

  const els = {
    countLabel: document.getElementById("staff-count-label"),
    searchInput: document.getElementById("staff-search"),
    deptFilter: document.getElementById("staff-dept-filter"),
    statusFilter: document.getElementById("staff-status-filter"),
    tableBody: document.getElementById("staff-table-body"),
    openAddBtn: document.getElementById("open-add-emp-btn"),
    openBulkBtn: document.getElementById("open-bulk-csv-btn"),

    // Add/Edit Modal
    empModal: document.getElementById("employee-modal"),
    empModalTitle: document.getElementById("emp-modal-title"),
    closeEmpModalBtn: document.getElementById("close-emp-modal-btn"),
    cancelEmpModalBtn: document.getElementById("cancel-emp-modal-btn"),
    empForm: document.getElementById("employee-form"),
    empMode: document.getElementById("emp-mode"),
    empIdField: document.getElementById("emp-id-field"),
    empNameField: document.getElementById("emp-name-field"),
    empDeptField: document.getElementById("emp-dept-field"),
    empStatusField: document.getElementById("emp-status-field"),
    empPinField: document.getElementById("emp-pin-field"),
    empPinNote: document.getElementById("emp-pin-note"),
    empTotalQuotaField: document.getElementById("emp-total-quota-field"),
    permBreakfast: document.getElementById("perm-breakfast"),
    permLunch: document.getElementById("perm-lunch"),
    permDinner: document.getElementById("perm-dinner"),
    permCoffee: document.getElementById("perm-coffee"),
    quotaBreakfast: document.getElementById("quota-breakfast"),
    quotaLunch: document.getElementById("quota-lunch"),
    quotaDinner: document.getElementById("quota-dinner"),
    quotaCoffee: document.getElementById("quota-coffee"),
    empModalError: document.getElementById("emp-modal-error"),
    saveEmpBtn: document.getElementById("save-emp-btn"),

    // Reset PIN Modal
    resetPinModal: document.getElementById("reset-pin-modal"),
    closeResetPinBtn: document.getElementById("close-reset-pin-btn"),
    cancelResetPinBtn: document.getElementById("cancel-reset-pin-btn"),
    resetPinForm: document.getElementById("reset-pin-form"),
    resetPinDesc: document.getElementById("reset-pin-desc"),
    resetPinEmpId: document.getElementById("reset-pin-emp-id"),
    resetPinValue: document.getElementById("reset-pin-value"),
    generatePinBtn: document.getElementById("generate-pin-btn"),
    resetPinError: document.getElementById("reset-pin-error"),
    confirmResetPinBtn: document.getElementById("confirm-reset-pin-btn"),

    // Bulk CSV Modal
    bulkModal: document.getElementById("bulk-csv-modal"),
    closeBulkBtn: document.getElementById("close-bulk-csv-btn"),
    cancelBulkBtn: document.getElementById("cancel-bulk-csv-btn"),
    bulkFileInput: document.getElementById("bulk-csv-file"),
    downloadSampleBtn: document.getElementById("download-sample-csv-btn"),
    bulkSummary: document.getElementById("bulk-csv-summary"),
    bulkPreviewBody: document.getElementById("bulk-csv-preview-body"),
    bulkError: document.getElementById("bulk-csv-error"),
    submitBulkBtn: document.getElementById("submit-bulk-csv-btn"),
  };

  function normalizeEmployee(raw) {
    const perms = raw.permissions || {};
    const quotas = raw.quotas || {};
    const remainingObj = raw.remaining && typeof raw.remaining === "object" ? raw.remaining : null;

    const permissions = {
      Breakfast: perms.Breakfast ?? raw.breakfast_allowed ?? raw.allow_breakfast ?? true,
      Lunch: perms.Lunch ?? raw.lunch_allowed ?? raw.allow_lunch ?? true,
      Dinner: perms.Dinner ?? raw.dinner_allowed ?? raw.allow_dinner ?? true,
      "Coffee / Tea": perms["Coffee / Tea"] ?? raw.coffee_allowed ?? raw.allow_coffee ?? true,
    };

    Object.keys(permissions).forEach((k) => {
      const v = permissions[k];
      permissions[k] = v === true || v === "true" || v === "TRUE" || v === 1 || v === "1";
    });

    const mealQuotas = {
      Breakfast: Number(quotas.Breakfast ?? raw.breakfast_quota ?? 0) || 0,
      Lunch: Number(quotas.Lunch ?? raw.lunch_quota ?? 0) || 0,
      Dinner: Number(quotas.Dinner ?? raw.dinner_quota ?? 0) || 0,
      "Coffee / Tea": Number(quotas["Coffee / Tea"] ?? raw.coffee_quota ?? 0) || 0,
    };

    const quotaSum =
      (permissions.Breakfast ? mealQuotas.Breakfast : 0) +
      (permissions.Lunch ? mealQuotas.Lunch : 0) +
      (permissions.Dinner ? mealQuotas.Dinner : 0) +
      (permissions["Coffee / Tea"] ? mealQuotas["Coffee / Tea"] : 0);

    const monthlyQuota = Number(raw.monthly_quota ?? raw.quota ?? raw.total ?? (quotaSum || 30));

    let remainingBalance;
    if (remainingObj) {
      remainingBalance =
        (permissions.Breakfast ? Number(remainingObj.Breakfast || 0) : 0) +
        (permissions.Lunch ? Number(remainingObj.Lunch || 0) : 0) +
        (permissions.Dinner ? Number(remainingObj.Dinner || 0) : 0) +
        (permissions["Coffee / Tea"] ? Number(remainingObj["Coffee / Tea"] || 0) : 0);
    } else if (raw.remaining !== undefined && raw.remaining !== null) {
      remainingBalance = Number(raw.remaining);
    } else if (raw.balance !== undefined && raw.balance !== null) {
      remainingBalance = Number(raw.balance);
    } else {
      const used = Number(raw.used ?? raw.monthly_used ?? 0) || 0;
      remainingBalance = Math.max(0, monthlyQuota - used);
    }

    const statusRaw = String(raw.status ?? (raw.active === false ? "Inactive" : "Active")).trim();
    const status = statusRaw.toLowerCase() === "inactive" ? "Inactive" : "Active";

    return {
      empId: String(raw.emp_id || raw.Emp_ID || raw.empId || "").trim().toUpperCase(),
      name: String(raw.name || raw.emp_name || raw.employee_name || "Staff Member").trim(),
      department: String(raw.department || raw.dept || "General").trim(),
      monthlyQuota,
      remainingBalance,
      status,
      permissions,
      mealQuotas,
    };
  }

  function populateDeptFilter() {
    const current = els.deptFilter.value;
    const depts = Array.from(new Set(allStaff.map((s) => s.department).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b)
    );
    els.deptFilter.innerHTML = `<option value="">All Departments</option>`;
    depts.forEach((dept) => {
      const opt = document.createElement("option");
      opt.value = dept;
      opt.textContent = dept;
      els.deptFilter.appendChild(opt);
    });
    if (depts.includes(current)) {
      els.deptFilter.value = current;
    }
  }

  function renderTable() {
    const q = els.searchInput.value.trim().toLowerCase();
    const dept = els.deptFilter.value;
    const status = els.statusFilter.value;

    const filtered = allStaff.filter((emp) => {
      if (dept && emp.department !== dept) return false;
      if (status && emp.status !== status) return false;
      if (q) {
        const hay = `${emp.empId} ${emp.name} ${emp.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    els.countLabel.textContent = `Showing ${filtered.length} of ${allStaff.length} employees`;

    if (filtered.length === 0) {
      els.tableBody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-cell">No employees match the current search or filter.</td>
        </tr>`;
      return;
    }

    const shortLabel = {
      Breakfast: "B",
      Lunch: "L",
      Dinner: "D",
      "Coffee / Tea": "C/T",
    };

    els.tableBody.innerHTML = filtered
      .map((emp) => {
        const mealChips = window.CRM_CONFIG.CATEGORIES.map((cat) => {
          const allowed = emp.permissions[cat];
          const qty = emp.mealQuotas[cat];
          const cls = allowed ? "meal-chip" : "meal-chip meal-chip-off";
          const label = allowed ? `${shortLabel[cat]}:${qty}` : `${shortLabel[cat]}:Off`;
          return `<span class="${cls}">${escapeHtml(label)}</span>`;
        }).join("");

        const statusBadge =
          emp.status === "Active"
            ? `<span class="badge-active">Active</span>`
            : `<span class="badge-inactive">Inactive</span>`;

        return `
          <tr>
            <td><strong>${escapeHtml(emp.empId)}</strong></td>
            <td>${escapeHtml(emp.name)}</td>
            <td>${escapeHtml(emp.department)}</td>
            <td><div class="meal-chips">${mealChips}</div></td>
            <td><strong>${escapeHtml(emp.monthlyQuota)}</strong></td>
            <td><strong>${escapeHtml(emp.remainingBalance)}</strong></td>
            <td>${statusBadge}</td>
            <td>
              <div class="btn-group">
                <button class="btn btn-outline btn-sm" type="button" data-action="edit" data-emp-id="${escapeHtml(emp.empId)}">Edit</button>
                <button class="btn btn-gold btn-sm" type="button" data-action="reset-pin" data-emp-id="${escapeHtml(emp.empId)}">Reset PIN</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  function showBox(el, msg) {
    if (!msg) {
      el.textContent = "";
      el.classList.add("hidden");
      return;
    }
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function syncTotalQuotaFromMeals() {
    const sum =
      (els.permBreakfast.checked ? Number(els.quotaBreakfast.value) || 0 : 0) +
      (els.permLunch.checked ? Number(els.quotaLunch.value) || 0 : 0) +
      (els.permDinner.checked ? Number(els.quotaDinner.value) || 0 : 0) +
      (els.permCoffee.checked ? Number(els.quotaCoffee.value) || 0 : 0);
    els.empTotalQuotaField.value = String(sum);
  }

  function openEmployeeModal(mode, emp = null) {
    showBox(els.empModalError, "");
    els.empMode.value = mode;

    if (mode === "edit" && emp) {
      els.empModalTitle.textContent = `Edit Employee — ${emp.empId}`;
      els.empIdField.value = emp.empId;
      els.empIdField.readOnly = true;
      els.empNameField.value = emp.name;
      els.empDeptField.value = emp.department;
      els.empStatusField.value = emp.status;
      els.empPinField.value = "";
      els.empPinNote.textContent = "(Leave blank to keep existing PIN)";
      els.empTotalQuotaField.value = String(emp.monthlyQuota);

      els.permBreakfast.checked = emp.permissions.Breakfast;
      els.permLunch.checked = emp.permissions.Lunch;
      els.permDinner.checked = emp.permissions.Dinner;
      els.permCoffee.checked = emp.permissions["Coffee / Tea"];

      els.quotaBreakfast.value = String(emp.mealQuotas.Breakfast);
      els.quotaLunch.value = String(emp.mealQuotas.Lunch);
      els.quotaDinner.value = String(emp.mealQuotas.Dinner);
      els.quotaCoffee.value = String(emp.mealQuotas["Coffee / Tea"]);
    } else {
      els.empModalTitle.textContent = "Add New Employee";
      els.empIdField.value = "";
      els.empIdField.readOnly = false;
      els.empNameField.value = "";
      els.empDeptField.value = "";
      els.empStatusField.value = "Active";
      els.empPinField.value = "";
      els.empPinNote.textContent = "(4 digits, required for new staff)";
      els.permBreakfast.checked = true;
      els.permLunch.checked = true;
      els.permDinner.checked = false;
      els.permCoffee.checked = true;
      els.quotaBreakfast.value = "15";
      els.quotaLunch.value = "15";
      els.quotaDinner.value = "0";
      els.quotaCoffee.value = "30";
      syncTotalQuotaFromMeals();
    }

    els.empModal.classList.remove("hidden");
  }

  function closeEmployeeModal() {
    els.empModal.classList.add("hidden");
  }

  async function handleEmployeeSubmit(e) {
    e.preventDefault();
    showBox(els.empModalError, "");

    const mode = els.empMode.value;
    const empId = els.empIdField.value.trim().toUpperCase();
    const name = els.empNameField.value.trim();
    const department = els.empDeptField.value.trim();
    const status = els.empStatusField.value;
    const pin = els.empPinField.value.trim();
    const monthlyQuota = Number(els.empTotalQuotaField.value) || 0;

    if (!empId || !name || !department) {
      showBox(els.empModalError, "Emp_ID, Full Name, and Department are required.");
      return;
    }
    if (mode === "add" && !/^\d{4}$/.test(pin)) {
      showBox(els.empModalError, "Please enter a 4-digit numeric PIN for the new employee.");
      return;
    }
    if (pin && !/^\d{4}$/.test(pin)) {
      showBox(els.empModalError, "PIN must be exactly 4 digits.");
      return;
    }

    const permissions = {
      Breakfast: els.permBreakfast.checked,
      Lunch: els.permLunch.checked,
      Dinner: els.permDinner.checked,
      "Coffee / Tea": els.permCoffee.checked,
    };
    const quotas = {
      Breakfast: permissions.Breakfast ? Number(els.quotaBreakfast.value) || 0 : 0,
      Lunch: permissions.Lunch ? Number(els.quotaLunch.value) || 0 : 0,
      Dinner: permissions.Dinner ? Number(els.quotaDinner.value) || 0 : 0,
      "Coffee / Tea": permissions["Coffee / Tea"] ? Number(els.quotaCoffee.value) || 0 : 0,
    };

    const payload = {
      operation: mode,
      emp_id: empId,
      name,
      department,
      status,
      monthly_quota: monthlyQuota,
      permissions,
      quotas,
    };
    if (pin) payload.pin = pin;

    els.saveEmpBtn.disabled = true;
    els.saveEmpBtn.textContent = "Saving...";
    try {
      await apiPost("crm_manage_employee", payload);
      closeEmployeeModal();
      showToast(mode === "add" ? `Onboarded ${empId} (${name}).` : `Updated ${empId} (${name}).`);
      await load();
      if (window.CRM_ANALYTICS) {
        window.CRM_ANALYTICS.updateStaffSnapshot(allStaff);
      }
    } catch (err) {
      showBox(els.empModalError, err.message || "Failed to save employee.");
    } finally {
      els.saveEmpBtn.disabled = false;
      els.saveEmpBtn.textContent = "Save Employee";
    }
  }

  function generateRandomPin() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function openResetPinModal(emp) {
    showBox(els.resetPinError, "");
    els.resetPinEmpId.value = emp.empId;
    els.resetPinDesc.textContent = `Reset 4-digit canteen PIN for ${emp.name} (${emp.empId}).`;
    els.resetPinValue.value = generateRandomPin();
    els.resetPinModal.classList.remove("hidden");
  }

  function closeResetPinModal() {
    els.resetPinModal.classList.add("hidden");
  }

  async function handleResetPinSubmit(e) {
    e.preventDefault();
    showBox(els.resetPinError, "");

    const empId = els.resetPinEmpId.value.trim().toUpperCase();
    const newPin = els.resetPinValue.value.trim();
    if (!/^\d{4}$/.test(newPin)) {
      showBox(els.resetPinError, "New PIN must be exactly 4 numeric digits.");
      return;
    }

    els.confirmResetPinBtn.disabled = true;
    els.confirmResetPinBtn.textContent = "Resetting...";
    try {
      const res = await apiPost("crm_reset_pin", { emp_id: empId, new_pin: newPin, pin: newPin });
      const returnedPin = res.new_pin || res.pin || newPin;
      closeResetPinModal();
      showToast(`PIN reset for ${empId}. New PIN: ${returnedPin}`);
    } catch (err) {
      showBox(els.resetPinError, err.message || "Unable to reset PIN.");
    } finally {
      els.confirmResetPinBtn.disabled = false;
      els.confirmResetPinBtn.textContent = "Confirm Reset PIN";
    }
  }

  // CSV Parser (RFC-4180 compliant for quoted cells)
  function parseCsvText(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some((v) => v !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
    row.push(cell.trim());
    if (row.some((v) => v !== "")) rows.push(row);
    return rows;
  }

  function mapCsvRows(rawRows) {
    if (rawRows.length < 2) {
      throw new Error("CSV must include a header row and at least one employee row.");
    }

    const headers = rawRows[0].map((h) => h.toLowerCase().replace(/\s+/g, "_"));
    const idx = (names) => {
      for (const n of names) {
        const i = headers.indexOf(n);
        if (i !== -1) return i;
      }
      return -1;
    };

    const empIdx = idx(["emp_id", "empid", "id"]);
    const nameIdx = idx(["name", "full_name", "emp_name", "employee_name"]);
    const deptIdx = idx(["department", "dept"]);
    const statusIdx = idx(["status"]);
    const pinIdx = idx(["pin"]);
    const monthlyIdx = idx(["monthly_quota", "quota", "total_quota"]);
    const bIdx = idx(["breakfast_quota", "breakfast"]);
    const lIdx = idx(["lunch_quota", "lunch"]);
    const dIdx = idx(["dinner_quota", "dinner"]);
    const cIdx = idx(["coffee_quota", "coffee_tea_quota", "snacks_quota", "coffee"]);
    const allowedIdx = idx(["allowed_meals", "permissions"]);

    if (empIdx === -1 || nameIdx === -1) {
      throw new Error("CSV headers must contain at least 'emp_id' and 'name'.");
    }

    const mapped = [];
    for (let r = 1; r < rawRows.length; r++) {
      const cols = rawRows[r];
      const empId = String(cols[empIdx] || "").trim().toUpperCase();
      const name = String(cols[nameIdx] || "").trim();
      if (!empId && !name) continue;

      const department = deptIdx !== -1 ? String(cols[deptIdx] || "General").trim() : "General";
      const statusRaw = statusIdx !== -1 ? String(cols[statusIdx] || "Active").trim() : "Active";
      const status = statusRaw.toLowerCase() === "inactive" ? "Inactive" : "Active";
      const pin = pinIdx !== -1 ? String(cols[pinIdx] || "").trim() : "";

      const bq = bIdx !== -1 ? Number(cols[bIdx] || 0) : 0;
      const lq = lIdx !== -1 ? Number(cols[lIdx] || 0) : 0;
      const dq = dIdx !== -1 ? Number(cols[dIdx] || 0) : 0;
      const cq = cIdx !== -1 ? Number(cols[cIdx] || 0) : 0;

      let permissions;
      if (allowedIdx !== -1 && cols[allowedIdx]) {
        const rawAllowed = cols[allowedIdx].toLowerCase();
        permissions = {
          Breakfast: rawAllowed.includes("breakfast"),
          Lunch: rawAllowed.includes("lunch"),
          Dinner: rawAllowed.includes("dinner"),
          "Coffee / Tea":
            rawAllowed.includes("coffee") || rawAllowed.includes("tea") || rawAllowed.includes("snack"),
        };
      } else {
        permissions = {
          Breakfast: bIdx !== -1 ? bq > 0 : true,
          Lunch: lIdx !== -1 ? lq > 0 : true,
          Dinner: dIdx !== -1 ? dq > 0 : false,
          "Coffee / Tea": cIdx !== -1 ? cq > 0 : true,
        };
      }

      const quotas = {
        Breakfast: permissions.Breakfast ? bq : 0,
        Lunch: permissions.Lunch ? lq : 0,
        Dinner: permissions.Dinner ? dq : 0,
        "Coffee / Tea": permissions["Coffee / Tea"] ? cq : 0,
      };
      const quotaSum = quotas.Breakfast + quotas.Lunch + quotas.Dinner + quotas["Coffee / Tea"];
      const monthlyQuota =
        monthlyIdx !== -1 && cols[monthlyIdx] !== ""
          ? Number(cols[monthlyIdx]) || 0
          : quotaSum || 30;

      mapped.push({
        emp_id: empId,
        name,
        department,
        status,
        ...(pin ? { pin } : {}),
        monthly_quota: monthlyQuota,
        permissions,
        quotas,
      });
    }

    if (mapped.length === 0) {
      throw new Error("No valid employee rows found in the uploaded CSV.");
    }
    return mapped;
  }

  function openBulkModal() {
    parsedCsvRows = [];
    els.bulkFileInput.value = "";
    els.submitBulkBtn.disabled = true;
    showBox(els.bulkSummary, "");
    showBox(els.bulkError, "");
    els.bulkPreviewBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-cell">Choose a CSV file to preview records before uploading.</td>
      </tr>`;
    els.bulkModal.classList.remove("hidden");
  }

  function closeBulkModal() {
    els.bulkModal.classList.add("hidden");
  }

  function handleCsvFileSelected(e) {
    showBox(els.bulkError, "");
    showBox(els.bulkSummary, "");
    parsedCsvRows = [];
    els.submitBulkBtn.disabled = true;

    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rawRows = parseCsvText(String(reader.result || ""));
        parsedCsvRows = mapCsvRows(rawRows);

        const activeCnt = parsedCsvRows.filter((r) => r.status === "Active").length;
        const inactiveCnt = parsedCsvRows.length - activeCnt;
        showBox(
          els.bulkSummary,
          `Ready to upload ${parsedCsvRows.length} employees (${activeCnt} Active, ${inactiveCnt} Inactive).`
        );

        els.bulkPreviewBody.innerHTML = parsedCsvRows
          .map(
            (r, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td><strong>${escapeHtml(r.emp_id)}</strong></td>
              <td>${escapeHtml(r.name)}</td>
              <td>${escapeHtml(r.department)}</td>
              <td>${escapeHtml(r.monthly_quota)}</td>
              <td>${r.quotas.Breakfast} / ${r.quotas.Lunch} / ${r.quotas.Dinner} / ${r.quotas["Coffee / Tea"]}</td>
              <td><span class="${r.status === "Active" ? "badge-active" : "badge-inactive"}">${escapeHtml(r.status)}</span></td>
            </tr>`
          )
          .join("");

        els.submitBulkBtn.disabled = false;
      } catch (err) {
        showBox(els.bulkError, err.message || "Could not parse CSV file.");
      }
    };
    reader.readAsText(file);
  }

  function downloadSampleCsv() {
    const sample = [
      "emp_id,name,department,status,pin,monthly_quota,breakfast_quota,lunch_quota,dinner_quota,coffee_quota",
      "EMP201,Dr. Meera Nair,Cardiology,Active,1234,60,15,15,0,30",
      "EMP202,Ravi Kumar,Nursing,Active,5678,45,0,15,0,30",
      "EMP105,Former Staff,Pharmacy,Inactive,,0,0,0,0,0",
    ].join("\r\n");

    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hamsaraga-staff-bulk-template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleBulkSubmit() {
    if (parsedCsvRows.length === 0) return;
    showBox(els.bulkError, "");
    els.submitBulkBtn.disabled = true;
    els.submitBulkBtn.textContent = "Uploading...";

    try {
      await apiPost("crm_bulk_upsert", { employees: parsedCsvRows });
      closeBulkModal();
      showToast(`Bulk upsert completed for ${parsedCsvRows.length} staff records.`);
      await load();
      if (window.CRM_ANALYTICS) {
        window.CRM_ANALYTICS.updateStaffSnapshot(allStaff);
      }
    } catch (err) {
      showBox(els.bulkError, err.message || "Bulk upload failed.");
    } finally {
      els.submitBulkBtn.disabled = false;
      els.submitBulkBtn.textContent = "Upload to Canteen Sheet";
    }
  }

  function bindEvents() {
    if (initialized) return;
    initialized = true;

    els.searchInput.addEventListener("input", renderTable);
    els.deptFilter.addEventListener("change", renderTable);
    els.statusFilter.addEventListener("change", renderTable);

    els.openAddBtn.addEventListener("click", () => openEmployeeModal("add"));
    els.closeEmpModalBtn.addEventListener("click", closeEmployeeModal);
    els.cancelEmpModalBtn.addEventListener("click", closeEmployeeModal);
    els.empForm.addEventListener("submit", handleEmployeeSubmit);

    [
      els.permBreakfast,
      els.permLunch,
      els.permDinner,
      els.permCoffee,
      els.quotaBreakfast,
      els.quotaLunch,
      els.quotaDinner,
      els.quotaCoffee,
    ].forEach((input) => {
      input.addEventListener("input", syncTotalQuotaFromMeals);
      input.addEventListener("change", syncTotalQuotaFromMeals);
    });

    els.tableBody.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const empId = btn.getAttribute("data-emp-id");
      const emp = allStaff.find((s) => s.empId === empId);
      if (!emp) return;

      const action = btn.getAttribute("data-action");
      if (action === "edit") {
        openEmployeeModal("edit", emp);
      } else if (action === "reset-pin") {
        openResetPinModal(emp);
      }
    });

    els.closeResetPinBtn.addEventListener("click", closeResetPinModal);
    els.cancelResetPinBtn.addEventListener("click", closeResetPinModal);
    els.generatePinBtn.addEventListener("click", () => {
      els.resetPinValue.value = generateRandomPin();
    });
    els.resetPinValue.addEventListener("input", () => {
      els.resetPinValue.value = els.resetPinValue.value.replace(/\D/g, "").slice(0, 4);
    });
    els.empPinField.addEventListener("input", () => {
      els.empPinField.value = els.empPinField.value.replace(/\D/g, "").slice(0, 4);
    });
    els.resetPinForm.addEventListener("submit", handleResetPinSubmit);

    els.openBulkBtn.addEventListener("click", openBulkModal);
    els.closeBulkBtn.addEventListener("click", closeBulkModal);
    els.cancelBulkBtn.addEventListener("click", closeBulkModal);
    els.bulkFileInput.addEventListener("change", handleCsvFileSelected);
    els.downloadSampleBtn.addEventListener("click", downloadSampleCsv);
    els.submitBulkBtn.addEventListener("click", handleBulkSubmit);
  }

  async function load() {
    bindEvents();
    const data = await apiGet("crm_staff");
    const rawStaff = data.staff || data.employees || data.data || [];
    allStaff = Array.isArray(rawStaff) ? rawStaff.map(normalizeEmployee) : [];
    populateDeptFilter();
    renderTable();
    return allStaff;
  }

  return {
    load,
    getStaff: () => allStaff,
  };
})();
