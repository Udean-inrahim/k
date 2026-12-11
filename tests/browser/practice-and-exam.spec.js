import { test, expect } from '@playwright/test';

/**
 * Ensures the page is signed in with a real account.
 * Registers a fresh account (which signs out and asks for email verification),
 * then signs in. Falls back to the current session if registration kept the user signed in.
 */
async function ensureSignedIn(page) {
  const email = `e2e-${Date.now()}@example.test`;
  const password = 'password123456';

  await page.goto('/');
  const signedIn = await page.getByRole('button', { name: 'Keluar dari akun' }).count() > 0;

  if (!signedIn) {
    await page.locator('header').getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByRole('heading', { name: 'Masuk ke akun' })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await page.locator('[role="dialog"] input[type="email"]').fill(email);
    await page.locator('[role="dialog"] input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Buat akun' }).click();
    // Registration signs out and asks for email verification; sign back in.
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 15000 });
    await page.locator('[role="dialog"] input[type="email"]').fill(email);
    await page.locator('[role="dialog"] input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Masuk ke akun' }).click();
  }

  await expect(page.getByRole('button', { name: 'Keluar dari akun' })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  return { email, password };
}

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
  // The dialog overlays home; the home content is still rendered behind it.
  await expect(page.getByRole('heading', { name: 'Mau belajar yang mana?' })).toBeVisible();
});

test('closes the login dialog and leaves home usable when signed out', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('firebase:authUser:techquiz-unconfigured:[DEFAULT]', 'null');
  });
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: null } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Masuk ke akun' })).toBeVisible();
  await page.getByRole('button', { name: 'Tutup' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Masuk' })).toBeVisible();
});

test('authenticated session does not open the login dialog', async ({ page }) => {
  await ensureSignedIn(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Mau belajar yang mana?' })).toBeVisible();
});

test('a full practice round completes and returns to the result screen without reopening the dialog', async ({ page }) => {
  test.setTimeout(240000);
  await ensureSignedIn(page);

  await page.getByRole('button', { name: 'Buka Latihan teknologi' }).click();
  await expect(page.getByText('Pilih tingkat latihan')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Mulai latihan' }).last().click();
  await expect(page.locator('.question-card h2')).toBeVisible({ timeout: 15000 });

  // Play the round out by answering until the result screen appears.
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const enabled = page.locator('.answer-option:not(:disabled)');
    if ((await enabled.count()) === 0) {
      await page.waitForTimeout(1000);
      continue;
    }
    await enabled.first().click();
    await page.waitForTimeout(1400);
    if (await page.locator('.result-card').count()) break;
  }

  await expect(page.locator('.result-card')).toBeVisible({ timeout: 60000 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Keluar dari akun' })).toBeVisible();
});
