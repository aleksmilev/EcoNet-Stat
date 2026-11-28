import { expect, test } from "@playwright/test";

test("manufacturing workspace shows topology and preset proof", async ({ page }) => {
  await page.goto("/sectors/manufacturing");
  await expect(page.getByRole("heading", { name: /Промишлено|производство|Производство/i })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/Топология на междусекторните потоци/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Нулирай параметрите/i })).toBeVisible();

  const opt = page.getByRole("button", { name: /Доказано непрехвърляне/i }).first();
  await expect(opt).toBeVisible({ timeout: 15_000 });
  await opt.click();
  await expect(page.getByText(/Няма прехвърляне|Доказано/i).first()).toBeVisible({ timeout: 10_000 });
});
