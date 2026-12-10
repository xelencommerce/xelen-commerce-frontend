import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { authenticateWorkspace } from './helpers/workspace';

async function logout(page: Page) {
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  const menu = page.getByRole('button', {
    name: 'Open admin navigation',
    exact: true,
  });
  if (await menu.isVisible()) await menu.click();
  await page.getByLabel('Open administrator profile', { exact: true }).click();
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Welcome back', exact: true }),
  ).toBeVisible();
}

test('password-only staging review opens the dashboard, restores, denies protected APIs and logs out; normal MFA resumes when disabled', async ({
  page,
  request,
}, info) => {
  await request.post('http://127.0.0.1:4010/api/v1/__test/reset-limits', {
    data: {},
  });
  const password = 'Review1!' + randomUUID();
  const email = await authenticateWorkspace(page, request, true, password);
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  await logout(page);
  const configure = async (enabled: boolean) =>
    expect(
      (
        await request.post(
          'http://127.0.0.1:4010/api/v1/__test/review-access',
          { data: { email, enabled } },
        )
      ).ok(),
    ).toBe(true);
  await configure(true);
  const login = async () => {
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
  };
  await login();
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Temporary staging review/)).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/admin-password-review-${info.project.name}.png`,
    fullPage: false,
  });
  await page.goto('/merchant');
  await expect(
    page.getByRole('heading', {
      name: 'Workspace access required',
      exact: true,
    }),
  ).toBeVisible();
  await page.goto('/admin');
  await logout(page);
  await configure(false);
  await login();
  await expect(page).toHaveURL(/\/login\/verify$/);
  await expect(
    page.getByRole('heading', {
      name: 'Two-factor authentication',
      exact: true,
    }),
  ).toBeVisible();
});
