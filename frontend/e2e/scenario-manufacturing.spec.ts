import { expect, test } from "@playwright/test";

test("DEMO manufacturing scenario shows expenditure delta after preset", async ({ page }) => {
  await page.goto("/sectors/manufacturing?scope=DEMO");
  await expect(page.getByRole("heading", { name: "Сценарии" })).toBeVisible({ timeout: 30_000 });

  const preset = page.getByRole("button", { name: /ефективност при постоянен изход/i });
  await expect(preset).toBeVisible({ timeout: 15_000 });
  await preset.click();

  await expect(page.getByText(/Потребление Δ/)).toBeVisible();
  await expect(page.getByRole("cell", { name: "-100" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/неизвестен ефект/i)).toBeVisible();
});