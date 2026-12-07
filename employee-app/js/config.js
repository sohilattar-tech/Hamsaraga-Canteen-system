/**
 * Runtime configuration for Hamsaraga Hospital Canteen Employee App.
 * Reads Netlify-injected VITE_APPS_SCRIPT_URL & VITE_CANTEEN_QR_CODE from window.__ENV__,
 * falling back to safe defaults for zero-build Netlify Drop hosting.
 */
const runtimeEnv = (typeof window !== "undefined" && window.__ENV__) || {};

export const APP_CONFIG = {
  APPS_SCRIPT_URL:
    runtimeEnv.VITE_APPS_SCRIPT_URL ||
    "https://script.google.com/macros/s/AKfycbxApR6cMnKS9kfroqT9Xj_BFOzT7Eq0EWkswy5yDfl0NwELDfz7Bqmadju6_gNs02BS/exec",
  CANTEEN_QR_CODE: runtimeEnv.VITE_CANTEEN_QR_CODE || "HOSP_CANTEEN_2026",
  SESSION_STORAGE_KEY: "hamsaraga_employee_session_v2",
  CATEGORIES: [
    {
      id: "Breakfast",
      label: "Breakfast",
      permKey: "Allow_Breakfast",
      quotaKey: "Quota_Breakfast",
      usedKey: "Used_Breakfast",
      windowKey: "Meal_Window_Breakfast",
      defaultWindow: "07:00-10:00",
    },
    {
      id: "Lunch",
      label: "Lunch",
      permKey: "Allow_Lunch",
      quotaKey: "Quota_Lunch",
      usedKey: "Used_Lunch",
      windowKey: "Meal_Window_Lunch",
      defaultWindow: "12:00-15:00",
    },
    {
      id: "Dinner",
      label: "Dinner",
      permKey: "Allow_Dinner",
      quotaKey: "Quota_Dinner",
      usedKey: "Used_Dinner",
      windowKey: "Meal_Window_Dinner",
      defaultWindow: "19:00-22:00",
    },
    {
      id: "Coffee / Tea",
      label: "Coffee / Tea",
      permKey: "Allow_Coffee_Tea",
      quotaKey: "Quota_Coffee_Tea",
      usedKey: "Used_Coffee_Tea",
      windowKey: "Meal_Window_Snacks",
      defaultWindow: "15:30-18:30",
    },
  ],
};
