import { randomUUID } from 'node:crypto';
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { enterCode, inboxToken, totp } from './auth';
export async function authenticateWorkspace(
  page: Page,
  request: APIRequestContext,
  operator = false,
) {
  const email = `workspace-${operator ? 'operator-' : 'merchant-'}${randomUUID()}@example.test`;
  const password = 'Workspace1!' + randomUUID();
  if (operator) {
    expect(
      (
        await request.post(
          'http://127.0.0.1:4010/api/v1/__test/admin-invitation',
          { data: { email } },
        )
      ).ok(),
    ).toBe(true);
    const token = await inboxToken(page, email, 'admin-invitation');
    await page.goto('/super-admin/setup#token=' + token);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
  } else {
    await page.goto('/register');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Create password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign up', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Check your email', exact: true }),
    ).toBeVisible();
    const token = await inboxToken(page, email, 'verify-email');
    await page.goto('/verify-email#token=' + token);
    await page
      .getByRole('button', { name: 'Verify email', exact: true })
      .click();
    await page
      .getByRole('link', { name: 'Continue signup in this tab' })
      .click();
    await page
      .getByRole('button', { name: /Set up authenticator app/ })
      .click();
  }
  await expect(page.getByRole('img', { name: /Scan to enroll/ })).toBeVisible();
  await page.getByRole('button', { name: 'Enter setup key manually' }).click();
  const secret = (await page.locator('.auth-secret-key').innerText()).trim();
  await page.getByRole('link', { name: 'Continue', exact: true }).click();
  await enterCode(page, totp(secret));
  await expect(
    page.getByRole('heading', { name: 'Save your recovery codes' }),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: /I have saved/ }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  return email;
}
