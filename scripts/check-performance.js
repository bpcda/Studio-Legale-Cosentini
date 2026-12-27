// Local diagnostic only. This is not a Lighthouse run or a field measurement.
import { chromium } from "@playwright/test";

const port = Number(process.argv[2] || 8808);
const baseURL = new URL("http://127.0.0.1:" + port).origin;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const path of ["/", "/articoli/modello-231-e-reati-d574aaf1d6"]) {
    for (const width of [390, 1440]) {
      for (let run = 0; run < 3; run++) {
        const page = await browser.newPage({ baseURL, viewport: {width, height: 900} });
        await page.route("**/*", route => route.request().url().startsWith(baseURL + "/")
          ? route.continue() : route.abort());
        await page.routeWebSocket("**/*", () => {});
        await page.addInitScript(() => {
          const metrics = window.lab = { cls: 0, blocking: 0 };
          for (const type of ["largest-contentful-paint", "layout-shift", "longtask"]) {
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                if (type === "largest-contentful-paint") metrics.lcp = entry.startTime;
                if (type === "layout-shift" && !entry.hadRecentInput) metrics.cls += entry.value;
                if (type === "longtask") metrics.blocking += Math.max(0, entry.duration - 50);
              }
            }).observe({type, buffered:true});
          }
        });
        const response = await page.goto(path);
        if (!response.ok()) throw Error(path + " HTTP " + response.status());
        await page.waitForTimeout(1700);
        console.log(path, width, JSON.stringify(await page.evaluate(() => window.lab)));
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
