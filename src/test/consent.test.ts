import { afterEach, expect, it, vi } from "vitest";

afterEach(async () => {
  vi.restoreAllMocks();
  const consent = await import("@/lib/consent");
  consent.remember("rejected");
  vi.unstubAllEnvs();
  vi.resetModules();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

const frame = () => document.querySelector("iframe");
it("keeps measurement disabled by default even if consent was stored", async () => {
  vi.stubEnv("VITE_MEASUREMENT", "false");
  const { remember } = await import("@/lib/consent");
  remember("accepted");
  expect(frame()).toBeNull();
});

it("requires fresh consent and removes the tag context on withdrawal", async () => {
  vi.stubEnv("VITE_MEASUREMENT", "true");
  localStorage.setItem("cookie_consent", "accepted");
  localStorage.setItem("studio_measurement_v1", "accepted");
  const { remember, syncMeasurement } = await import("@/lib/consent");
  syncMeasurement();
  expect(frame()).toBeNull();
  remember("accepted");
  syncMeasurement();
  expect(document.querySelectorAll("iframe")).toHaveLength(1);
  document.cookie = "_ga_TEST=abc; path=/";
  remember("rejected");
  expect(document.cookie).not.toContain("_ga_TEST");
  expect(frame()).toBeNull();
});

it("fails closed with blocked storage, unapproved pages and URLs", async () => {
  vi.stubEnv("VITE_MEASUREMENT", "true");
  const { remember, syncMeasurement } = await import("@/lib/consent");
  remember("accepted");
  for (const path of ["/login", "/dashboard", "/autovalutazione-231", "/articoli", "/?email=test", "/#private", "/?utm_source=other"]) {
    history.replaceState(null, "", path);
    syncMeasurement();
    expect(frame()).toBeNull();
  }
  history.replaceState(null, "", "/");
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw Error("blocked"); });
  remember("accepted");
  expect(frame()).toBeNull();
});
