import { expect, test, type Page } from "@playwright/test";
import { generateTotpCode } from "../src/server/core/security/mfa";
import { demoAccounts } from "../src/shared/demo-accounts";

const password = "Construct360#Secure2026";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Work email").fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
  await page.getByRole("button", { name: "Sign in" }).click();
  const response = await loginResponse;
  expect(response.status(), `Login API returned HTTP ${response.status()}`).toBe(200);
  const mfaInput = page.getByLabel("Authenticator code");
  if (await mfaInput.isVisible().catch(() => false)) {
    await mfaInput.fill(generateTotpCode("JBSWY3DPEHPK3PXP"));
    const mfaResponse = page.waitForResponse((candidate) => candidate.url().endsWith("/api/v1/auth/login"));
    await page.getByRole("button", { name: "Verify and sign in" }).click();
    const verified = await mfaResponse;
    expect(verified.status(), `MFA login API returned HTTP ${verified.status()}`).toBe(200);
  }
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/, { timeout: 15_000 });
}

test.describe("public and authentication flows", () => {
  test("landing page links to sign in", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("A better view of the work");
    await page.locator("header").getByRole("link", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();
  });

  test("invalid login is rejected and shows an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Work email").fill("nobody@example.invalid");
    await page.locator('input[autocomplete="current-password"]').fill("incorrect-password");
    const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
    await page.getByRole("button", { name: "Sign in" }).click();
    const response = await loginResponse;
    expect(response.status()).toBe(401);
    await expect(page.locator('form [role="alert"]')).toContainText("Invalid email or password");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("protected company routes redirect unauthenticated visitors", async ({ page }) => {
    await page.goto("/app/projects");
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test("unauthenticated API requests are rejected", async ({ request }) => {
    const response = await request.get("/api/v1/projects");
    expect(response.status()).toBe(401);
  });
});

test.describe("seeded role workspaces", () => {
  test("all fourteen demo roles use normal sign-in and reach their role portal", async ({ page, context }) => {
    await page.goto("/login");
    await expect(page.getByRole("region", { name: "Demo accounts" })).toBeVisible();
    for (const account of demoAccounts) {
      await page.getByRole("button", { name: new RegExp(account.role) }).click();
      const destination = account.role === "Super Admin" ? "/super-admin/dashboard"
        : account.role === "Employee" ? "/employee/dashboard"
          : account.role === "Contractor" ? "/contractor/dashboard"
            : account.role === "Client" ? "/client/dashboard" : "/app/dashboard";
      await expect(page).toHaveURL(new RegExp(destination.replaceAll("/", "\\/") + "$"), { timeout: 15_000 });
      await context.clearCookies();
      await page.goto("/login");
      await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();
    }
  });

  test("company administrator can open projects and sign out", async ({ page }) => {
    await signIn(page, "rajesh.menon@apexinfra.com");
    await expect(page).toHaveURL(/\/app\/dashboard$/);
    await page.getByRole("link", { name: "Project portfolio" }).click();
    await expect(page.getByRole("heading", { name: "Project portfolio", exact: true })).toBeVisible();
    await page.getByRole("button", { name: /rajesh menon/i }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("project manager sees project workspace", async ({ page }) => {
    await signIn(page, "suresh.kumar@apexinfra.com");
    await expect(page).toHaveURL(/\/app\/dashboard$/);
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toContainText("Project portfolio");
  });

  test("super administrator is redirected to the platform workspace", async ({ page }) => {
    await signIn(page, "superadmin@construct360.internal");
    await expect(page).toHaveURL(/\/super-admin\/dashboard$/);
    await expect(page.getByText("Platform administration", { exact: true }).first()).toBeVisible();
  });
});

test.describe("responsive buttons and controls", () => {
  test("mobile login is usable and has no pure-black controls", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    await expect(page.getByLabel("Work email")).toBeVisible();
    await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    const backgrounds = await page.locator("button:visible").evaluateAll((buttons) =>
      buttons.map((button) => getComputedStyle(button).backgroundColor),
    );
    expect(backgrounds).not.toContain("rgb(0, 0, 0)");
  });
});
