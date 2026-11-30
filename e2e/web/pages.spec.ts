import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { GARDEN } from "./stack/garden";

const RULE = "/lintrules/lintrules/prefer-stub-env";
const UNVERIFIED_RULE = "/weedy/garden/no-em-dash";
const OWNER = "/lintrules";
const ROUTES = ["/", RULE, OWNER] as const;

test.describe("server HTML", () => {
  test("home lists the planted rules with their counts and the garden totals", async ({ request }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const html = await res.text();
    for (const rule of GARDEN.verified.rules) expect(html).toContain(`href="/lintrules/lintrules/${rule}"`);
    expect(html).toContain('href="/weedy/garden/no-em-dash"');
    expect(html).toContain("rules in the garden");
    expect(html).toMatch(/>5<\/p><p[^>]*>rules planted this week/);
    expect(html).toMatch(/>3<\/p><p[^>]*>rules in the garden/);
  });

  test("the rule page has its summary, install command, fixtures, activity, checks and versions", async ({ request }) => {
    const res = await request.get(RULE);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain("Change env vars in tests only with vi.stubEnv");
    expect(html).toContain("$ npx @lintrules/cli add lintrules/lintrules/prefer-stub-env");
    expect(html).toContain("Weeds it pulls");
    expect(html).toContain("invalid/assign.test.ts");
    expect(html).toContain("after autofix");
    expect(html).toContain("Installs per day over the last 26 weeks");
    expect(html).toContain("Fixtures in ESLint");
    expect(html).toContain("Fixtures in Oxlint");
    expect(html).toContain('alt="Verified gardener"');
  });

  test("the owner page lists the owner's rules", async ({ request }) => {
    const res = await request.get(OWNER);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain("A verified gardener.");
    for (const rule of GARDEN.verified.rules) expect(html).toContain(`href="/lintrules/lintrules/${rule}"`);
  });

  test("an unverified owner's rule shows no check and notes the second question", async ({ request }) => {
    const html = await (await request.get(UNVERIFIED_RULE)).text();
    expect(html).toContain("weedy is not a verified gardener");
    expect(html).not.toContain('alt="Verified gardener"');
  });

  for (const path of ["/nobody/nothing/none", "/lintrules/lintrules/nope", "/nobody", "/Not_A_Login/x/y"])
    test(`${path} is a garden 404`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(404);
      expect(await res.text()).toContain("Nothing grows here");
    });

  test("the rule's OpenGraph image is a PNG", async ({ request }) => {
    const res = await request.get(`${RULE}/opengraph-image`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("hydrated", () => {
  for (const path of [...ROUTES, UNVERIFIED_RULE])
    test(`${path} loads under the CSP with no console errors`, async ({ page, request }) => {
      expect((await request.get(path)).headers()["content-security-policy"]).toContain("default-src 'self'");
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await page.addInitScript(() =>
        document.addEventListener("securitypolicyviolation", (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`)),
      );
      await page.goto(path, { waitUntil: "networkidle" });
      // The growth chart only draws once its tab opens.
      if (path.split("/").length === 4) await page.getByRole("tab", { name: "Growth" }).click();
      expect(errors).toEqual([]);
    });
  for (const path of ROUTES)
    test(`${path} hydrates from the server's data without calling the API`, async ({ page }) => {
      const calls: string[] = [];
      page.on("request", (r) => r.url().includes("/api/trpc") && calls.push(r.url()));
      await page.goto(path, { waitUntil: "networkidle" });
      expect(calls).toEqual([]);
    });

  test("home: typing searches as you type and the URL follows", async ({ page }) => {
    await page.goto("/");
    const rows = page.getByRole("table", { name: "Rules" }).getByRole("row");
    await expect(rows).toHaveCount(4);
    await page.getByRole("searchbox", { name: "Search rules" }).fill("dash");
    await expect(page).toHaveURL(/\?q=dash$/);
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(1)).toContainText("no-em-dash");
    await page.getByRole("searchbox", { name: "Search rules" }).fill("nothing-matches-this");
    await expect(page.getByText("No rules match. Nothing to weed here yet.")).toBeVisible();
  });

  test("rule: the Prompt tab swaps the command for an agent prompt, and copy copies it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(RULE);
    await page.getByRole("tab", { name: "Prompt" }).click();
    const prompt = page.getByTestId("install-prompt");
    await expect(prompt).toHaveText(/^Add the lintrules\/lintrules\/prefer-stub-env lint rule to this repo with `npx @lintrules\/cli add/);
    await page.getByRole("button", { name: "Copy prompt" }).click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await prompt.textContent());
  });

  test("owner: a rule link navigates in the client without a reload", async ({ page }) => {
    await page.goto(OWNER);
    await page.evaluate(() => Object.assign(window, { stayedOnPage: true }));
    await page.getByRole("link", { name: "no-em-dash" }).click();
    await expect(page).toHaveURL(/\/lintrules\/lintrules\/no-em-dash$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("no-em-dash");
    expect(await page.evaluate(() => "stayedOnPage" in window)).toBe(true);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("search and the sort tabs are plain links and forms", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Search rules" }).fill("stub");
    await page.getByRole("searchbox", { name: "Search rules" }).press("Enter");
    await expect(page).toHaveURL(/\?q=stub$/);
    await expect(page.getByRole("table", { name: "Rules" }).getByRole("row")).toHaveCount(2);
    await page.getByRole("link", { name: "Trending" }).click();
    await expect(page).toHaveURL(/\?q=stub&sort=trending$/);
    await expect(page.getByRole("link", { name: "Trending" })).toHaveAttribute("aria-current", "page");
  });

  test("the rule page shows all of its content", async ({ page }) => {
    await page.goto(RULE);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("prefer-stub-env");
    await expect(page.getByTestId("install-command")).toHaveText("$ npx @lintrules/cli add lintrules/lintrules/prefer-stub-env");
    for (const name of ["Weeds it pulls", "Activity", "About", "Versions"]) await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByRole("img", { name: /Installs per day/ })).toBeVisible();
  });
});

for (const path of [...ROUTES, UNVERIFIED_RULE, "/nobody/nothing/none"])
  test(`${path} has no page scroll at 375px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

for (const scheme of ["light", "dark"] as const)
  for (const path of [...ROUTES, "/nobody/nothing/none"])
    test(`${path} has no serious axe violations in ${scheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await page.getByRole("heading", { level: 1 }).waitFor();
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`)).toEqual([]);
    });
