import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  localStorage.clear();
  document.getElementById("studio-gtm")?.remove();
  delete window.dataLayer;
});

it("keeps measurement disabled by default even if consent was stored", async () => {
  vi.stubEnv("VITE_MEASUREMENT", "false");
  const { remember, startMeasurement, recordRequest } = await import("@/lib/consent");
  remember("accepted");
  startMeasurement();
  recordRequest();
  expect(window.dataLayer).toBeUndefined();
  expect(document.getElementById("studio-gtm")).toBeNull();
});

it("requires fresh consent, loads GTM once and records only the event", async () => {
  vi.stubEnv("VITE_MEASUREMENT", "true");
  localStorage.setItem("cookie_consent", "accepted");
  const { remember, startMeasurement, recordRequest } = await import("@/lib/consent");
  startMeasurement();
  expect(window.dataLayer).toBeUndefined();
  remember("accepted");
  startMeasurement();
  startMeasurement();
  recordRequest();
  remember("rejected");
  recordRequest();
  expect(window.dataLayer).toHaveLength(2);
  expect(window.dataLayer?.[1]).toEqual({ event: "generate_lead" });
});
