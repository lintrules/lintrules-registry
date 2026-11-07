import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("server HTML has the mark, the wordmark and self-hosted font preloads", async ({ request }) => {
  const res = await request.get("/");
  const html = await res.text();
  expect(html).toContain('src="/logo.svg"');
  expect(html).toMatch(/lintrules<span[^>]*>\.sh<\/span>/);
  // A static page preloads its fonts in the HTML; a server-rendered one, as / now is, in a Link header.
  const inHeader = (res.headers().link ?? "").split(",").filter((l) => l.includes(".woff2") && l.includes("rel=preload"));
  const inHtml = html.match(/<link[^>]*rel="preload"[^>]*\.woff2[^>]*>/g) ?? [];
  expect(inHeader.length + inHtml.length).toBe(2);
  expect(html).not.toContain("fonts.googleapis.com");
});

test("loads with no console errors and no request to Google Fonts", async ({ page }) => {
  const errors: string[] = [];
  const hosts = new Set<string>();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => hosts.add(new URL(r.url()).host));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("lintrules.sh");
  expect(errors).toEqual([]);
  expect([...hosts].filter((h) => h.includes("google"))).toEqual([]);
});

test("the toggle switches paper to night soil and the choice survives a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(253, 248, 246)");
  await page.getByRole("button", { name: "Switch between paper and night soil" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(26, 26, 31)");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(26, 26, 31)");
});

test("follows the system theme by default", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("has no horizontal scroll at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

for (const scheme of ["light", "dark"] as const) {
  test(`has no axe violations in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
}
