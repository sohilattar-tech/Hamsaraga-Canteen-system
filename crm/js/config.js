/**
 * Hamsaraga Hospital Canteen Management - HR & Admin CRM Configuration
 * Reads Netlify-injected VITE_APPS_SCRIPT_URL & VITE_CANTEEN_QR_CODE from window.__ENV__
 * while preserving defaults for zero-build Netlify Drop hosting.
 */
const runtimeEnv = (typeof window !== "undefined" && window.__ENV__) || {};

window.CRM_CONFIG = {
  APPS_SCRIPT_URL:
    runtimeEnv.VITE_APPS_SCRIPT_URL ||
    "https://script.google.com/macros/s/AKfycbzWqIu-kb_V6vMNs2ExcD6bOwDSGse29Ky2bHJK1FirqcrI9G3hlCeAl2gL5Sr-cAme/exec",

  CANTEEN_QR_CODE: runtimeEnv.VITE_CANTEEN_QR_CODE || "HOSP_CANTEEN_2026",
  SESSION_KEY: "hamsaraga_crm_session_v2",
  CATEGORIES: ["Breakfast", "Lunch", "Dinner", "Coffee / Tea"],
  BRAND_COLORS: {
    navy: "#384798",
    gold: "#d5a54c",
    slate: "#808080",
    white: "#ffffff",
  },
};
