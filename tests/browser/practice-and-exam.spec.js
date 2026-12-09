import { test, expect } from '@playwright/test';

test('shows two practice modes and one real exam mode', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('firebase:authUser:techquiz-unconfigured:[DEFAULT]', 'null');
  });
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: null } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Mau belajar yang mana?' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Latihan teknologi' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Latihan istilah' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ujian logika algoritma' })).toBeVisible();
});
