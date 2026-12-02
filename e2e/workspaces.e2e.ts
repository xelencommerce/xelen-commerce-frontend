import { randomUUID } from 'node:crypto';
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';
import { enterCode, inboxToken, totp } from './helpers/auth';
test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('http://127.0.0.1:4010/api/v1/__test/reset-limits', {
        data: {},
      })
    ).ok(),
  ).toBe(true);
});
async function authenticate(
  page: Page,
  request: APIRequestContext,
  operator = false,
) {
  const email = `workspace-${operator ? 'operator-' : 'merchant-'}${randomUUID()}@example.test`;
  const password = 'Workspace1!' + randomUUID();
  await page.goto('/register');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Create password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email', exact: true }),
  ).toBeVisible();
  if (operator)
    expect(
      (
        await request.post(
          'http://127.0.0.1:4010/api/v1/__test/platform-role',
          { data: { email } },
        )
      ).ok(),
    ).toBe(true);
  const token = await inboxToken(page, email, 'verify-email');
  await page.goto('/verify-email#token=' + token);
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await page.getByRole('link', { name: 'Continue signup in this tab' }).click();
  await page.getByRole('button', { name: /Set up authenticator app/ }).click();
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
test('public forms are immediate and a real submission has an accessible blurred loading state', async ({
  page,
}, info) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/auth/csrf', async (route) => {
    await gate;
    await route.continue();
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let logins = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/auth/login')) logins++;
  });
  await page.goto('/login');
  await page
    .getByLabel('Email', { exact: true })
    .fill(`unknown-${randomUUID()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill('Unknown1!');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Signing in…' });
  await expect(dialog).toBeVisible();
  await expect(page.locator('.app-content')).toHaveAttribute('inert', '');
  expect(logins).toBe(0);
  await expect(dialog).toBeFocused();
  await expect(page.locator('.app-loading-backdrop')).toHaveCSS(
    'backdrop-filter',
    'blur(7px)',
  );
  await page.keyboard.press('Tab');
  await expect(dialog).toBeFocused();
  expect(
    await dialog
      .locator('.app-spinner')
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe('none');
  await page.screenshot({
    path: `test-results/loading-overlay-${info.project.name}.png`,
    fullPage: false,
  });
  release();
  await expect(page.getByRole('alert')).toContainText('Unable to sign in');
  await expect(dialog).not.toBeVisible();
  expect(logins).toBe(1);
});
test('merchant saves a real authorized profile and restores it after reload', async ({
  page,
  request,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  const email = await authenticate(page, request);
  await expect(
    page.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page
    .getByLabel('Business name', { exact: true })
    .fill('Browser Merchant ' + info.project.name);
  await page.getByLabel('Industry', { exact: true }).selectOption('Other');
  await page
    .getByLabel('Describe your industry', { exact: true })
    .fill('Specialty retail services');
  await page
    .getByRole('button', { name: 'Save business profile', exact: true })
    .click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Business profile saved.' }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Business name', { exact: true })).toHaveValue(
    'Browser Merchant ' + info.project.name,
  );
  await expect(page.getByLabel('Industry', { exact: true })).toHaveValue(
    'Other',
  );
  await verifyWorkspaceSizes(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/merchant-workspace-${info.project.name}.png`,
    fullPage: true,
  });
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test('TOTP Super Admin receives the API dashboard with two data requests and working filters', async ({
  page,
  request,
}, info) => {
  const dataRequests: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (request) => {
    if (request.url().includes('/super-admin/dashboard/'))
      dataRequests.push(new URL(request.url()).pathname);
  });
  const email = await authenticate(page, request, true);
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Next merchant page' }),
  ).toBeVisible();
  expect(dataRequests.sort()).toEqual([
    '/api/v1/super-admin/dashboard/merchant-activity',
    '/api/v1/super-admin/dashboard/overview',
  ]);
  await expect(page.locator('.dashboard-profile-text strong')).toHaveText(
    email,
  );
  await expect(
    page.getByText(
      'Payment statistics are unavailable until a payment source is connected.',
    ),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/admin-expanded-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Open admin navigation' }).click();
    await expect(
      page.getByRole('dialog', { name: 'Super Admin navigation' }),
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'Close admin navigation', exact: true })
      .click();
  } else {
    await page
      .getByRole('button', { name: 'Collapse sidebar', exact: true })
      .click();
    await expect(page.locator('.admin-dashboard')).toHaveAttribute(
      'data-sidebar-collapsed',
      'true',
    );
  }
  const weeklyActivity = page.waitForResponse(
    (response) =>
      response.url().includes('/dashboard/merchant-activity?') &&
      new URL(response.url()).searchParams.get('period') === 'weekly' &&
      response.ok(),
  );
  await page.getByRole('button', { name: 'Weekly', exact: true }).click();
  await expect(page).toHaveURL(/period=weekly/);
  await weeklyActivity;
  await page
    .getByLabel('Activity type', { exact: true })
    .selectOption('DEMO_SEEDED');
  await page.getByLabel('Activity sort', { exact: true }).selectOption('name');
  await page.getByLabel('Activity order', { exact: true }).selectOption('asc');
  await expect(page.locator('.dashboard-table-footer strong')).toHaveText('12');
  await expect(
    page.getByText('[STAGING DEMO] Apex Retail Solutions', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Next merchant page' }).click();
  await expect(
    page.getByRole('button', { name: 'Merchant page 2', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await verifyWorkspaceSizes(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/admin-workspace-${info.project.name}.png`,
    fullPage: true,
  });
  await page.goto('/__preview/super-admin/master-dashboard');
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

async function verifyWorkspaceSizes(page: Page) {
  const original = page.viewportSize()!;
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 768, height: 1024 },
    { width: 1440, height: 600 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize(original);
}
