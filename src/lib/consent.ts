export const measurementEnabled = import.meta.env.VITE_MEASUREMENT === "true";
const key = measurementEnabled ? "studio_measurement_v2" : "cookie_consent";
const lifetime = 180 * 86400000;
let denied = false;

export function preference() {
  try {
    const raw = localStorage.getItem(key);
    if (!measurementEnabled) return raw;
    if (denied) return "rejected";
    if (!raw) return null;
    const { choice, time } = JSON.parse(raw);
    const age = Date.now() - time;
    if (typeof time === "number" && age >= 0 && age < lifetime &&
        (choice === "accepted" || choice === "rejected")) return choice;
  } catch { /* Missing or unusable storage gives no permission. */ }
  return null;
}

export function remember(choice: "accepted" | "rejected") {
  denied = choice === "rejected";
  try {
    localStorage.setItem(key, measurementEnabled ? JSON.stringify({ choice, time: Date.now() }) : choice);
  } catch {
    denied = true;
    try { localStorage.removeItem(key); } catch { /* storage disabled */ }
  }
  syncMeasurement();
}

const pages = new Map([
  ["/", "Studio Legale Cosentini"], ["/lo-studio", "Lo Studio"],
  ["/contatti", "Contatti"], ["/consulenza", "Consulenza"],
]);
const campaign = "?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile";
function eligible() {
  const { pathname, search, hash } = location;
  return measurementEnabled && preference() === "accepted" && pages.has(pathname) &&
    !hash && (!search || (pathname === "/" && search === campaign)) &&
    !document.querySelector("[data-assessment-draft]");
}

type TagWindow = Window & { dataLayer?: unknown[]; "ga-disable-G-FBVKGX13FD"?: boolean };
let frame: HTMLIFrameElement | undefined;
let current = "";
let pending = false;
let expiry: number | undefined;
const recorded = new Set<string>();

function stop() {
  clearInterval(expiry);
  const target: TagWindow | null | undefined = frame?.contentWindow;
  if (target) target["ga-disable-G-FBVKGX13FD"] = true;
  frame?.remove();
  frame = undefined;
  pending = false;
  current = "";
}

function clearCookies() {
  try {
    for (const pair of document.cookie.split(";")) {
      const name = pair.split("=")[0].trim();
      if (!/^_ga(?:_[a-z0-9]+)?$/i.test(name)) continue;
      for (const domain of ["", "; Domain=cosentini.it", "; Domain=www.cosentini.it"]) {
        document.cookie = name + "=; Max-Age=0; Path=/" + domain;
      }
    }
  } catch { /* Browser blocks cookie access. */ }
}

function deliver() {
  const target: TagWindow | null | undefined = frame?.contentWindow;
  if (pending && target?.dataLayer && current === location.href && eligible()) {
    pending = false;
    target.dataLayer.push({ event: "generate_lead" });
  }
}

// A fixed, referrer-free document keeps GTM away from router history and form listeners.
// Destroy its browsing context on route change or withdrawal, including in other tabs.
export function syncMeasurement() {
  if (!measurementEnabled) return;
  if (!eligible()) {
    stop();
    if (preference() !== "accepted") clearCookies();
    return;
  }
  if (current === location.href && frame) return;
  stop();
  current = location.href;
  const element = document.createElement("iframe");
  frame = element;
  element.hidden = true;
  element.title = "Misurazione facoltativa";
  element.referrerPolicy = "no-referrer";
  element.src = "/measurement.html";
  element.onload = () => {
    if (frame !== element || current !== location.href || !eligible()) return;
    const target: TagWindow | null = element.contentWindow;
    const doc = element.contentDocument;
    if (!target || !doc?.getElementById("measurement") || target.dataLayer) return;
    const layer: unknown[] = [];
    target.dataLayer = layer;
    // Google expects an Arguments object for Consent Mode commands.
    function gtag(...args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params -- gtag consumes IArguments, not an array.
      if (args.length) layer.push(arguments);
    }
    const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
    gtag("consent", "default", { ...ads, analytics_storage: "denied" });
    gtag("consent", "update", { ...ads, analytics_storage: "granted" });
    layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    layer.push({
      event: "studio_page_view", page_title: pages.get(location.pathname),
      page_location: "https://www.cosentini.it" + location.pathname + (location.search ? campaign : ""),
      page_referrer: "",
    });
    deliver();
    const script = doc.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-K4DXL52W";
    doc.head.appendChild(script);
  };
  document.body.appendChild(element);
  // Check again on long-lived tabs, even without navigation.
  expiry = window.setInterval(() => { if (!eligible()) syncMeasurement(); }, 60000);
}

export function watchMeasurement() {
  if (!measurementEnabled) { clearCookies(); return; }
  const storage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      denied = false;
      syncMeasurement();
    }
  };
  window.addEventListener("storage", storage);
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", syncMeasurement);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener("pagehide", stop);
    window.removeEventListener("pageshow", syncMeasurement);
    stop();
  };
}

export function recordRequest(id: string) {
  if (!id || recorded.has(id) || !["/consulenza", "/contatti"].includes(location.pathname) ||
      !eligible() || !frame || current !== location.href) return;
  recorded.add(id);
  pending = true;
  deliver();
}
