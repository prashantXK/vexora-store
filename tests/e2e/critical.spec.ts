import { expect, test } from "@playwright/test";

/**
 * Critical flows, in order: the storefront renders, the catalog is
 * buyable, bundles price as one, auth works, and the admin surface is
 * guarded. The seed database (README demo credentials) backs all of it.
 */

test.describe("storefront", () => {
  test("home renders hero, category rail and honest build status", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/GameVault/);
    await expect(page.getByRole("heading", { name: /Enter the World of Gaming/i }).first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Store categories" })).toBeVisible();
    // Phase 8 roadmap card is live in the honest-status grid
    await expect(page.getByText(/Hardening/i).first()).toBeVisible();
  });

  test("product page shows DB price and add-to-cart updates the badge", async ({ page }) => {
    await page.goto("/p/elden-ring-ps5");
    await expect(page.getByRole("heading", { name: /ELDEN RING/i })).toBeVisible();
    await expect(page.getByText(/₹3,799/).first()).toBeVisible();

    await page.getByRole("button", { name: /add .* to cart/i }).first().click();
    await expect(page.getByRole("button", { name: /Open cart, 1 items?/ })).toBeVisible();
  });

  test("bundle page derives pricing from member prices", async ({ page }) => {
    await page.goto("/bundles/ps5-starter-vault");
    await expect(page.getByRole("heading", { name: /PS5 starter vault/i })).toBeVisible();
    await expect(page.getByText(/6% off the sum/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Add all PS5 starter vault items/ })).toBeVisible();
  });

  test("compare page shows the honest empty state", async ({ page }) => {
    await page.goto("/compare");
    await expect(page.getByText(/Nothing to compare yet/)).toBeVisible();
  });

  test("variant picker prices the edition and carts it separately", async ({ page }) => {
    await page.goto("/p/spider-man-2-ps5");
    // Editions render as radio pills: Standard (base) + 2 seed editions
    await expect(page.getByRole("radio", { name: /Deluxe Edition/ })).toBeVisible();
    await page.getByRole("radio", { name: /Deluxe Edition/ }).click();
    // The price area updates to the selected edition's DB price
    await expect(page.getByText("₹4,999").first()).toBeVisible();
    await page.getByRole("button", { name: /add .* to cart/i }).first().click();
    await expect(page.getByRole("button", { name: /Open cart, 1 items?/ })).toBeVisible();
    // Drawer shows the edition name next to the product
    await page.getByRole("button", { name: /Open cart/ }).click();
    await expect(page.getByText(/Deluxe Edition · /)).toBeVisible();
  });

  test("delivered orders offer a return inside the window", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("aarav.sharma@example.in");
    await page.getByLabel(/password/i).fill("vault-test-2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/account/);
    await page.goto("/orders");
    await page.getByRole("link", { name: /GV-20260903-DEMO1/ }).click();
    await expect(page.getByRole("heading", { name: /Return this order/ })).toBeVisible();
    await expect(page.getByText(/return within 30 days/i)).toBeVisible();
  });

  test("robots and sitemap are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("/bundles");
  });

  test("security headers are present", async ({ request }) => {
    const res = await request.get("/");
    expect(res.headers()["x-frame-options"]).toBe("DENY");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  });
});

test.describe("auth & guarding", () => {
  test("demo customer can sign in and reach the account", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("aarav.sharma@example.in");
    await page.getByLabel(/password/i).fill("vault-test-2026");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/account/);
    await expect(page.getByText(/aarav\.sharma@example\.in/i).first()).toBeVisible();
  });

  test("wrong credentials get the generic, non-enumerating error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("aarav.sharma@example.in");
    await page.getByLabel(/password/i).fill("wrong-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/Invalid email or password\./)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("admin surface redirects signed-out visitors", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("orders page requires a session", async ({ page }) => {
    await page.goto("/orders");
    await expect(page).toHaveURL(/\/login/);
  });
});
