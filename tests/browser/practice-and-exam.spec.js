import { test, expect } from '@playwright/test';

test('requires login before showing TechQuiz content', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('firebase:authUser:techquiz-unconfigured:[DEFAULT]', 'null');
  });
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: null } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Masuk ke akun' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buat akun' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lupa kata sandi?' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mau belajar yang mana?' })).toHaveCount(0);
});
