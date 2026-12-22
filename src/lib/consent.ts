// The original notice covered technical cookies only. Never reuse that acceptance.
const key = "studio_measurement_v1";
export const measurementEnabled = import.meta.env.VITE_MEASUREMENT === "true";

export function preference() {
  try {
    return localStorage.getItem(measurementEnabled ? key : "cookie_consent");
  } catch {
    return null;
  }
}

export function remember(value: "accepted" | "rejected") {
  try {
    localStorage.setItem(measurementEnabled ? key : "cookie_consent", value);
  } catch {
    // When storage is blocked keep optional scripts off.
  }
}

declare global {
  interface Window { dataLayer?: Record<string, unknown>[] }
}

export function startMeasurement() {
  if (!measurementEnabled || preference() !== "accepted" || document.getElementById("studio-gtm")) return;
  (window.dataLayer ??= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.id = "studio-gtm";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-K4DXL52W";
  document.head.appendChild(script);
}

export function recordRequest() {
  if (measurementEnabled && preference() === "accepted") {
    window.dataLayer?.push({ event: "generate_lead" });
  }
}
