import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { enterCode, inboxToken, totp } from './helpers/auth';

test('independent administrator invitation reuses the complete secure setup and normal login flow', async ({
  page,
  request,
}, info) => {
  await request.post('http://127.0.0.1:4010/api/v1/__test/reset-limits', {
    data: {},
  });
  const email = `workspace-operator-${randomUUID()}@example.test`;
  const password = 'Independent1!' + randomUUID();
  expect(
    (
      await request.post(
        'http://127.0.0.1:4010/api/v1/__test/admin-invitation',
        { data: { email } },
      )
    ).ok(),
  ).toBe(true);
  const token = await inboxToken(page, email, 'admin-invitation');
  let accepted = 0;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (request) => {
    if (request.url().endsWith('/admin-setup/accept')) accepted++;
  });
  await page.goto('/super-admin/setup#token=' + token);
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  expect(accepted).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  // Empty fixture form only; QR, codes, passwords and capability links are never captured.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.auth-visual-panel')).toHaveAttribute(
    'data-animation-state',
    'complete',
  );
  await page.screenshot({
    path: `test-results/admin-invitation-${info.project.name}.png`,
    fullPage: true,
  });
  await page.reload();
  await expect(
    page.getByText(/Reopen your administrator setup email/),
  ).toBeVisible();
  await page.goto('/super-admin/setup#token=' + token);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('img', { name: /Scan to enroll/ })).toBeVisible();
  expect(accepted).toBe(1);
  await page.getByRole('button', { name: 'Enter setup key manually' }).click();
  const secret = (await page.locator('.auth-secret-key').innerText()).trim();
  await page.getByRole('link', { name: 'Continue', exact: true }).click();
  await enterCode(page, totp(secret));
  await expect(
    page.getByRole('heading', { name: 'Save your recovery codes' }),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: /I have saved/ }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  if (info.project.name === 'mobile')
    await page.getByRole('button', { name: 'Open admin navigation' }).click();
  await page.getByLabel('Open administrator profile', { exact: true }).click();
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page
    .getByRole('button', { name: /Use your authenticator app/ })
    .click();
  await enterCode(page, totp(secret, 1));
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
