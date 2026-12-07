/**
 * Module 2: Live Analytics & Reports Dashboard (Token-Only, No Money/Rates)
 */
window.CRM_ANALYTICS = (function () {
  const { apiGet, escapeHtml, parseDateSafe, formatDateTime, showToast } = window.CRM_API;

  let allTransactions = [];
  let filteredTransactions = [];
  let staffSnapshot = [];
  let mealChart = null;
  let deptChart = null;
  let initialized = false;

  const els = {
    todayTokens: document.getElementById("kpi-today-tokens"),
    splitBreakfast: document.getElementById("kpi-split-breakfast"),
    splitLunch: document.getElementById("kpi-split-lunch"),
    splitSnacks: document.getElementById("kpi-split-snacks"),
    splitDinner: document.getElementById("kpi-split-dinner"),
    activeStaff: document.getElementById("kpi-active-staff"),
    totalStaffSub: document.getElementById("kpi-total-staff-sub"),
    monthlyTokens: document.getElementById("kpi-monthly-tokens"),
    startDate: document.getElementById("tx-start-date"),
    endDate: document.getElementById("tx-end-date"),
    deptFilter: document.getElementById("tx-dept-filter"),
    categoryFilter: document.getElementById("tx-category-filter"),
    searchInput: document.getElementById("tx-search"),
    resetBtn: document.getElementById("tx-reset-filters-btn"),
    exportBtn: document.getElementById("export-csv-btn"),
    printBtn: document.getElementById("print-report-btn"),
    printMetaLine: document.getElementById("print-meta-line"),
    txCountLabel: document.getElementById("tx-count-label"),
    txTableBody: document.getElementById("tx-table-body"),
    mealCanvas: document.getElementById("chart-meal-distribution"),
    deptCanvas: document.getElementById("chart-dept-consumption"),
  };

  function normalizeCategory(raw) {
    const val = String(raw || "").trim().toLowerCase();
    if (val.includes("breakfast")) return "Breakfast";
    if (val.includes("lunch")) return "Lunch";
    if (val.includes("dinner")) return "Dinner";
    if (val.includes("coffee") || val.includes("tea") || val.includes("snack")) return "Coffee / Tea";
    return raw ? String(raw) : "Meal";
  }

  function normalizeTransaction(raw) {
    const timestamp =
      raw.timestamp || raw.created_at || raw.date_time || raw.datetime || raw.date || "";
    const validDate = parseDateSafe(timestamp);

    return {
      receiptId: String(raw.receipt_id || raw.receiptId || raw.id || "--"),
      timestamp,
      dateObj: validDate,
      dateKey: validDate ? getLocalDateKey(validDate) : "",
      empId: String(raw.emp_id || raw.empId || raw.employee_id || "--"),
      empName: String(raw.emp_name || raw.employee_name || raw.name || "Staff Member"),
      department: String(raw.department || raw.dept || "Unassigned"),
      category: normalizeCategory(raw.category || raw.meal || raw.item),
      tokens: Number(raw.tokens ?? raw.qty ?? 1) || 1,
      tokensLeft: raw.tokens_left !== undefined && raw.tokens_left !== null ? Number(raw.tokens_left) : "--",
      printStatus: String(raw.print_status || raw.Print_Status || "DIGITAL_VERIFIED").trim() || "DIGITAL_VERIFIED",
    };
  }

  function getTodayLocalKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getLocalDateKey(dateObj) {
    if (!dateObj) return "";
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function renderKpis(serverKpis = null) {
    const todayKey = getTodayLocalKey();
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    let todayCount = 0;
    let monthlyCount = 0;
    const todaySplit = {
      Breakfast: 0,
      Lunch: 0,
      "Coffee / Tea": 0,
      Dinner: 0,
    };

    for (const tx of allTransactions) {
      const localKey = getLocalDateKey(tx.dateObj) || tx.dateKey;
      if (localKey === todayKey) {
        todayCount += tx.tokens;
        if (todaySplit[tx.category] !== undefined) {
          todaySplit[tx.category] += tx.tokens;
        }
      }
      if (
        tx.dateObj &&
        tx.dateObj.getFullYear() === currentYear &&
        tx.dateObj.getMonth() === currentMonth
      ) {
        monthlyCount += tx.tokens;
      }
    }

    const activeCount = staffSnapshot.filter(
      (s) => String(s.status || "Active").toLowerCase() === "active"
    ).length;

    els.todayTokens.textContent = String(serverKpis?.today_tokens ?? todayCount);
    els.splitBreakfast.textContent = String(serverKpis?.today_breakfast ?? todaySplit.Breakfast);
    els.splitLunch.textContent = String(serverKpis?.today_lunch ?? todaySplit.Lunch);
    els.splitSnacks.textContent = String(
      serverKpis?.today_snacks ?? serverKpis?.today_coffee ?? todaySplit["Coffee / Tea"]
    );
    els.splitDinner.textContent = String(serverKpis?.today_dinner ?? todaySplit.Dinner);

    els.activeStaff.textContent = String(serverKpis?.active_staff ?? activeCount);
    els.totalStaffSub.textContent = `Total directory: ${serverKpis?.total_staff ?? staffSnapshot.length}`;
    els.monthlyTokens.textContent = String(serverKpis?.monthly_tokens ?? monthlyCount);
  }

  function populateDepartmentFilter() {
    const current = els.deptFilter.value;
    const depts = new Set();
    allTransactions.forEach((tx) => {
      if (tx.department && tx.department !== "--") depts.add(tx.department);
    });
    staffSnapshot.forEach((emp) => {
      if (emp.department && emp.department !== "--") depts.add(emp.department);
    });

    const sorted = Array.from(depts).sort((a, b) => a.localeCompare(b));
    els.deptFilter.innerHTML = `<option value="">All Departments</option>`;
    sorted.forEach((dept) => {
      const opt = document.createElement("option");
      opt.value = dept;
      opt.textContent = dept;
      els.deptFilter.appendChild(opt);
    });
    if (sorted.includes(current)) {
      els.deptFilter.value = current;
    }
  }

  function applyFilters() {
    const start = els.startDate.value;
    const end = els.endDate.value;
    const dept = els.deptFilter.value;
    const cat = els.categoryFilter.value;
    const q = els.searchInput.value.trim().toLowerCase();

    filteredTransactions = allTransactions.filter((tx) => {
      const txDay = getLocalDateKey(tx.dateObj) || tx.dateKey;
      if (start && (!txDay || txDay < start)) return false;
      if (end && (!txDay || txDay > end)) return false;
      if (dept && tx.department !== dept) return false;
      if (cat && tx.category !== cat) return false;
      if (q) {
        const hay = `${tx.receiptId} ${tx.empId} ${tx.empName} ${tx.department} ${tx.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    renderTransactionsTable();
    renderCharts();
  }

  function renderTransactionsTable() {
    els.txCountLabel.textContent = `Showing ${filteredTransactions.length} of ${allTransactions.length} records`;

    if (filteredTransactions.length === 0) {
      els.txTableBody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-cell">No token transactions match the selected filters.</td>
        </tr>`;
      return;
    }

    els.txTableBody.innerHTML = filteredTransactions
      .map(
        (tx) => `
        <tr>
          <td><strong>${escapeHtml(tx.receiptId)}</strong></td>
          <td>${escapeHtml(formatDateTime(tx.timestamp))}</td>
          <td>${escapeHtml(tx.empId)}</td>
          <td>${escapeHtml(tx.empName)}</td>
          <td>${escapeHtml(tx.department)}</td>
          <td><span class="badge-navy">${escapeHtml(tx.category)}</span></td>
          <td><strong>${escapeHtml(tx.tokensLeft)}</strong></td>
          <td><span class="badge-active">${escapeHtml(tx.printStatus)}</span></td>
        </tr>`
      )
      .join("");
  }

  function renderCharts() {
    if (typeof window.Chart === "undefined") return;
    const colors = window.CRM_CONFIG.BRAND_COLORS;

    const mealCounts = {
      Breakfast: 0,
      Lunch: 0,
      "Coffee / Tea": 0,
      Dinner: 0,
    };

    const deptCounts = {};
    for (const tx of filteredTransactions) {
      mealCounts[tx.category] = (mealCounts[tx.category] || 0) + tx.tokens;
      deptCounts[tx.department] = (deptCounts[tx.department] || 0) + tx.tokens;
    }

    const mealLabels = Object.keys(mealCounts);
    const mealValues = mealLabels.map((k) => mealCounts[k]);

    if (mealChart) mealChart.destroy();
    mealChart = new window.Chart(els.mealCanvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: mealLabels,
        datasets: [
          {
            data: mealValues,
            backgroundColor: [colors.navy, colors.gold, colors.slate, "rgba(56, 71, 152, 0.55)"],
            borderColor: colors.white,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: colors.navy,
              font: { weight: "600" },
            },
          },
        },
      },
    });

    const sortedDepts = Object.entries(deptCounts).sort((a, b) => b[1] - a[1]);
    const deptLabels = sortedDepts.length ? sortedDepts.map((d) => d[0]) : ["No Data"];
    const deptValues = sortedDepts.length ? sortedDepts.map((d) => d[1]) : [0];

    if (deptChart) deptChart.destroy();
    deptChart = new window.Chart(els.deptCanvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: deptLabels,
        datasets: [
          {
            label: "Tokens Redeemed",
            data: deptValues,
            backgroundColor: deptLabels.map((_, idx) =>
              idx % 2 === 0 ? colors.navy : colors.gold
            ),
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: colors.slate },
            grid: { color: "rgba(128, 128, 128, 0.18)" },
          },
          x: {
            ticks: { color: colors.navy, font: { weight: "600" } },
            grid: { display: false },
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    });
  }

  function exportCsv() {
    if (filteredTransactions.length === 0) {
      showToast("No filtered transactions to export.", true);
      return;
    }

    const headers = [
      "Receipt_ID",
      "Date_Time",
      "Emp_ID",
      "Employee_Name",
      "Department",
      "Meal_Category",
      "Tokens_Left",
      "Verification_Status",
    ];
    const rows = filteredTransactions.map((tx) => [
      tx.receiptId,
      formatDateTime(tx.timestamp),
      tx.empId,
      tx.empName,
      tx.department,
      tx.category,
      tx.tokensLeft,
      tx.printStatus,
    ]);

    const csvLine = (arr) =>
      arr
        .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
        .join(",");

    const csvContent = "\uFEFF" + [csvLine(headers), ...rows.map(csvLine)].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `hamsaraga-canteen-tokens-${getTodayLocalKey()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredTransactions.length} records to CSV.`);
  }

  function printReport() {
    const start = els.startDate.value || "All";
    const end = els.endDate.value || "Today";
    const dept = els.deptFilter.value || "All Departments";
    els.printMetaLine.textContent = `Generated: ${new Date().toLocaleString()} | Range: ${start} to ${end} | Department: ${dept} | Records: ${filteredTransactions.length}`;
    window.print();
  }

  function bindEvents() {
    if (initialized) return;
    initialized = true;

    [els.startDate, els.endDate, els.deptFilter, els.categoryFilter].forEach((el) => {
      el.addEventListener("change", applyFilters);
    });
    els.searchInput.addEventListener("input", applyFilters);

    els.resetBtn.addEventListener("click", () => {
      els.startDate.value = "";
      els.endDate.value = "";
      els.deptFilter.value = "";
      els.categoryFilter.value = "";
      els.searchInput.value = "";
      applyFilters();
    });

    els.exportBtn.addEventListener("click", exportCsv);
    els.printBtn.addEventListener("click", printReport);
  }

  async function load(staffList = null) {
    bindEvents();
    if (Array.isArray(staffList)) {
      staffSnapshot = staffList;
    }

    const data = await apiGet("crm_dashboard");
    const rawTx =
      data.transactions || data.logs || data.history || data.redemptions || data.data || [];
    allTransactions = Array.isArray(rawTx) ? rawTx.map(normalizeTransaction) : [];

    if (!staffList && Array.isArray(data.staff || data.employees)) {
      staffSnapshot = data.staff || data.employees;
    }

    populateDepartmentFilter();
    renderKpis(data.kpis || data.summary || null);
    applyFilters();
  }

  function updateStaffSnapshot(staffList) {
    staffSnapshot = Array.isArray(staffList) ? staffList : [];
    populateDepartmentFilter();
    renderKpis(null);
  }

  return {
    load,
    updateStaffSnapshot,
  };
})();
