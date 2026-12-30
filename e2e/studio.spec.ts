import { expect, test } from "@playwright/test";

test("opens an example, runs it, and shows the rehearsal output", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Prompt Orchestra" })).toBeVisible();
  await page.getByRole("link", { name: /JSON card/ }).click();
  await expect(page.getByRole("button", { name: "Run this score" })).toBeVisible();
  await page.getByRole("button", { name: "Run this score" }).click();
  await expect(page.getByText("Night market")).toBeVisible({ timeout: 20_000 });
});
