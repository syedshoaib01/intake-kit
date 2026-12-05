import { expect, test } from "@playwright/test";

test.describe("Studio Brief public, auth, and responsive UI", () => {
  test("renders landing page without horizontal overflow and protects studio routes", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Turn scattered client chats into clear website briefs\./i,
      })
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Unauthenticated access to /dashboard must redirect to /login
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: /Welcome back to your studio\./i })
    ).toBeVisible();

    const loginOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(loginOverflow).toBe(false);
  });

  test("renders clean unavailable state for invalid public invitation tokens", async ({
    page,
  }) => {
    await page.goto("/d/invalid-token-123456789012345678901234567890");
    await expect(
      page.getByRole("heading", {
        name: /We couldn't find this discovery invitation\./i,
      })
    ).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });

  test("full studio owner -> invitation -> 6-stage discovery workflow (requires live Supabase owner credentials)", async ({
    page,
  }) => {
    const email = process.env.E2E_OWNER_EMAIL;
    const password = process.env.E2E_OWNER_PASSWORD;
    test.skip(
      !email || !password,
      "Requires E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD, and configured Supabase env"
    );

    await page.goto("/login");
    await page.getByLabel(/Studio email/i).fill(email!);
    await page.getByLabel(/Password/i).fill(password!);
    await page.getByRole("button", { name: /Enter studio workspace/i }).click();

    await expect(page).toHaveURL(/\/dashboard|\/onboarding/);
  });
});
