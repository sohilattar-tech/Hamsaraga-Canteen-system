import { APP_CONFIG } from "./config.js";

/**
 * Normalizes truthy/falsy sheet values ("TRUE", true, 1, "yes") into strict booleans.
 */
function toBool(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const clean = value.trim().toLowerCase();
    if (["true", "1", "yes", "y", "active"].includes(clean)) return true;
    if (["false", "0", "no", "n", "inactive"].includes(clean)) return false;
  }
  return fallback;
}

function toNum(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

async function postToAppsScript(payload) {
  const url = APP_CONFIG.APPS_SCRIPT_URL;
  if (!url) {
    throw new Error("Apps Script URL is not configured (VITE_APPS_SCRIPT_URL).");
  }

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Network error reaching canteen server. Please check your connection.");
  }

  const rawText = await response.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error("Unexpected response from canteen server. Please try again.");
  }

  if (
    !data ||
    data.ok === false ||
    data.success === false ||
    data.status === "error" ||
    data.error
  ) {
    throw new Error(data?.error || data?.message || "Request failed. Please try again.");
  }

  return data;
}

/**
 * Normalizes backend profile payload into a strict frontend model.
 */
export function normalizeProfilePayload(raw) {
  const emp = raw.employee || raw.profile || raw;
  const permsRaw = raw.permissions || emp.permissions || {};
  const quotasRaw = raw.quotas || {};
  const usedRaw = raw.used_by_category || raw.usage || {};
  const cfgRaw = raw.system_config || raw.config || {};

  const quotas = {
    Breakfast: toNum(quotasRaw.Breakfast ?? emp.Quota_Breakfast ?? raw.Quota_Breakfast, 0),
    Lunch: toNum(quotasRaw.Lunch ?? emp.Quota_Lunch ?? raw.Quota_Lunch, 0),
    Dinner: toNum(quotasRaw.Dinner ?? emp.Quota_Dinner ?? raw.Quota_Dinner, 0),
    "Coffee / Tea": toNum(
      quotasRaw["Coffee / Tea"] ?? emp.Quota_Coffee_Tea ?? raw.Quota_Coffee_Tea,
      0
    ),
  };

  const used = {
    Breakfast: toNum(usedRaw.Breakfast ?? emp.Used_Breakfast ?? raw.Used_Breakfast, 0),
    Lunch: toNum(usedRaw.Lunch ?? emp.Used_Lunch ?? raw.Used_Lunch, 0),
    Dinner: toNum(usedRaw.Dinner ?? emp.Used_Dinner ?? raw.Used_Dinner, 0),
    "Coffee / Tea": toNum(
      usedRaw["Coffee / Tea"] ?? emp.Used_Coffee_Tea ?? raw.Used_Coffee_Tea,
      0
    ),
  };

  const permissions = {
    Breakfast: toBool(
      permsRaw.Allow_Breakfast ?? permsRaw.Breakfast ?? raw.Allow_Breakfast,
      true
    ),
    Lunch: toBool(permsRaw.Allow_Lunch ?? permsRaw.Lunch ?? raw.Allow_Lunch, true),
    Dinner: toBool(permsRaw.Allow_Dinner ?? permsRaw.Dinner ?? raw.Allow_Dinner, true),
    "Coffee / Tea": toBool(
      permsRaw.Allow_Coffee_Tea ?? permsRaw["Coffee / Tea"] ?? raw.Allow_Coffee_Tea,
      true
    ),
  };

  const monthlyQuota = toNum(
    emp.Monthly_Quota ?? raw.monthly_quota ?? raw.Monthly_Quota,
    quotas.Breakfast + quotas.Lunch + quotas.Dinner + quotas["Coffee / Tea"]
  );
  const tokensUsed = toNum(
    emp.Tokens_Used ?? raw.tokens_used ?? raw.Tokens_Used,
    used.Breakfast + used.Lunch + used.Dinner + used["Coffee / Tea"]
  );
  const tokensRemaining = toNum(
    emp.Tokens_Remaining ?? raw.tokens_remaining ?? raw.Tokens_Remaining,
    Math.max(0, monthlyQuota - tokensUsed)
  );

  const systemConfig = {
    enforceMealWindows: toBool(
      cfgRaw.Enforce_Meal_Windows ?? cfgRaw.enforce_meal_windows,
      false
    ),
    windows: {
      Breakfast: String(
        cfgRaw.Meal_Window_Breakfast || cfgRaw.breakfast || "07:00-10:00"
      ).trim(),
      Lunch: String(cfgRaw.Meal_Window_Lunch || cfgRaw.lunch || "12:00-15:00").trim(),
      "Coffee / Tea": String(
        cfgRaw.Meal_Window_Snacks || cfgRaw.snacks || "15:30-18:30"
      ).trim(),
      Dinner: String(cfgRaw.Meal_Window_Dinner || cfgRaw.dinner || "19:00-22:00").trim(),
    },
  };

  const transactions = Array.isArray(raw.transactions)
    ? raw.transactions.map((t) => ({
        receiptId: String(t.Receipt_ID ?? t.receipt_id ?? t.txn_id ?? "TXN"),
        category: String(t.Category ?? t.category ?? "Meal"),
        timestamp: String(t.Timestamp ?? t.timestamp ?? ""),
        printStatus: String(t.Print_Status ?? t.print_status ?? "DIGITAL_VERIFIED"),
      }))
    : [];

  return {
    empId: String(emp.Emp_ID ?? raw.emp_id ?? "").trim().toUpperCase(),
    name: String(emp.Name ?? raw.name ?? "Staff Member").trim(),
    department: String(emp.Department ?? raw.department ?? "Hospital Staff").trim(),
    status: String(emp.Status ?? raw.status ?? "ACTIVE").trim().toUpperCase(),
    monthlyQuota,
    tokensUsed,
    tokensRemaining,
    quotas,
    used,
    permissions,
    systemConfig,
    transactions,
  };
}

export async function signupOrLogin({ mode, empId, pin }) {
  const data = await postToAppsScript({
    action: "signup_or_login",
    mode,
    emp_id: empId.trim().toUpperCase(),
    pin: String(pin).trim(),
  });
  return normalizeProfilePayload(data);
}

export async function fetchEmployeeProfile(empId) {
  const data = await postToAppsScript({
    action: "get_profile",
    emp_id: empId.trim().toUpperCase(),
  });
  return normalizeProfilePayload(data);
}

export async function redeemToken({ empId, pin, category, qrCode }) {
  const data = await postToAppsScript({
    action: "redeem_token",
    emp_id: empId.trim().toUpperCase(),
    pin: String(pin).trim(),
    category,
    qr_code: qrCode,
  });

  return {
    receiptId: String(data.receipt_id ?? data.Receipt_ID ?? "TXN-VERIFIED"),
    category: String(data.category ?? category),
    timestamp: String(data.timestamp ?? ""),
    categoryRemaining: toNum(data.category_remaining ?? data.remaining, 0),
    categoryQuota: toNum(data.category_quota ?? data.quota, 0),
    tokensRemaining: toNum(data.tokens_remaining ?? data.Tokens_Remaining, 0),
    monthlyQuota: toNum(data.monthly_quota ?? data.Monthly_Quota, 0),
    profile: data.employee || data.quotas ? normalizeProfilePayload(data) : null,
  };
}
