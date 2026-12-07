import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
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
    page.getByRole('heading', { name: 'Dashboard', exact: true }),
  ).toBeVisible();
  await page.goto('/merchant/account');
  await expect(
    page.locator('.merchant-account').getByText(email, { exact: true }),
  ).toBeVisible();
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
test('TOTP Super Admin uses fixed Figma figures and both layouts with zero dashboard requests', async ({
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
  await expect(page.getByText('Sample data', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Dashboard data')).toHaveCount(0);
  await expect(page.locator('.dashboard-environment')).toHaveCount(0);
  await expect(page.locator('.dashboard-profile-text strong')).toHaveText(
    email,
  );
  await expect(page.getByText('$1.24M', { exact: true })).toBeVisible();
  await expect(page.getByText('4,821', { exact: true })).toBeVisible();
  await expect(
    page.locator('.dashboard-activity .dashboard-table-footer strong'),
  ).toHaveText('136');
  await expect(
    page.getByText('Apex Retail Solutions', { exact: true }),
  ).toBeVisible();
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 1531 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/admin-v1-${info.project.name}.png`,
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
    await page.screenshot({
      path: 'test-results/admin-v1-collapsed.png',
      fullPage: true,
    });
  }
  await page.getByRole('button', { name: 'Weekly', exact: true }).click();
  await expect(page).toHaveURL(/period=weekly/);
  await expect(page.getByText('$1.24M', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  const calendar = page.getByRole('dialog', { name: 'Choose date range' });
  await calendar
    .getByRole('button', { name: 'Previous month', exact: true })
    .click();
  await calendar
    .getByRole('button', { name: 'Next month', exact: true })
    .click();
  await calendar.getByRole('button', { name: 'Clear', exact: true }).click();
  const days = calendar.locator('button[data-outside="false"]');
  await days.nth(0).click();
  await days.nth(2).click();
  await calendar.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(calendar).not.toBeVisible();
  await expect(page).toHaveURL(/period=custom/);
  await expect(page.getByText('$1.24M', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next merchant page' }).click();
  await expect(
    page.getByRole('button', { name: 'Merchant page 2', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'V2 — Bento layout' }).click();
  await expect(
    page.getByRole('button', { name: 'V2 — Bento layout' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('button', { name: 'Merchant page 2', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.dashboard-gmv-value strong')).toHaveText(
    '$1.24M',
  );
  await page.getByRole('button', { name: 'Next risk alerts' }).click();
  await expect(
    page.getByRole('heading', { name: 'Sample risk alert 9', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Previous risk alerts' }).click();
  await page
    .getByRole('button', {
      name: 'View alert Merchant: GlobalTech Inc.',
      exact: true,
    })
    .click();
  await expect(page.getByRole('dialog')).toContainText('mock risk alert');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: /Processing\s*67/ }).click();
  await expect(page.locator('.dashboard-donut-visual strong')).toHaveText(
    '32%',
  );
  await page.getByRole('button', { name: /Pending\s*142/ }).click();
  const chart = page.getByRole('group', { name: /Platform GMV chart/ });
  const activePoint = chart.locator('circle[tabindex="0"]');
  const before = await activePoint.getAttribute('aria-label');
  await activePoint.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(chart.locator('circle[tabindex="0"]')).toBeFocused();
  expect(
    await chart.locator('circle[tabindex="0"]').getAttribute('aria-label'),
  ).not.toBe(before);
  await page.keyboard.press('End');
  await page
    .getByRole('heading', { name: 'Master dashboard', exact: true })
    .click();
  await verifyWorkspaceSizes(page);
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page
    .getByRole('button', { name: 'Merchant page 1', exact: true })
    .click();
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1440, height: 1877 });
    await page
      .getByRole('button', { name: 'Expand sidebar', exact: true })
      .click();
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/admin-bento-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('button', { name: 'V1 — List layout' }).click();
  await page.goBack();
  await expect(
    page.getByRole('button', { name: 'V2 — Bento layout' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'V2 — Bento layout' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.dashboard-gmv-value strong')).toHaveText(
    '$1.24M',
  );
  await page.goto('/__preview/super-admin/master-dashboard');
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
  expect(dataRequests).toEqual([]);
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
    const size = await page.evaluate(() => ({
      viewport: innerWidth,
      width: document.documentElement.scrollWidth,
      overflow: [...document.querySelectorAll<HTMLElement>('main *')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 10)
        .map((el) => ({
          tag: el.tagName,
          cls: el.className,
          right: el.getBoundingClientRect().right,
          width: el.getBoundingClientRect().width,
        })),
    }));
    if (size.width > size.viewport)
      await page.screenshot({
        path: `test-results/workspace-overflow-${viewport.width}.png`,
        fullPage: true,
      });
    expect(
      size.width,
      JSON.stringify({ requestedViewport: viewport, ...size }),
    ).toBeLessThanOrEqual(size.viewport);
  }
  await page.setViewportSize(original);
}

test('merchant dashboard matches all references with customization, comparison and protected operator state', async ({
  page,
  request,
}, info) => {
  const errors: string[] = [];
  const analyticsRequests: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (/\/api\/v1\/(?:merchants\/|super-admin\/)/.test(request.url()))
      analyticsRequests.push(new URL(request.url()).pathname);
  });
  await authenticate(page, request);
  await expect(
    page.getByRole('heading', { name: 'Dashboard', exact: true }),
  ).toBeVisible();
  for (const [view, height, value] of [
    ['retail', 5197, '$48,234.50'],
    ['bookings', 3583, '$18,420.00'],
    ['digital', 3327, '$22,960.00'],
  ] as const) {
    await page.goto(`/merchant?type=${view}`);
    await expect(page.getByText(value, { exact: true })).toBeVisible();
    await expect(page.getByText('Sample data', { exact: true })).toBeVisible();
    await verifyWorkspaceSizes(page);
    if (info.project.name === 'desktop')
      await page.setViewportSize({ width: 1440, height });
    await page.evaluate(async () => {
      await document.fonts.ready;
      scrollTo(0, 0);
    });
    if (info.project.name === 'desktop') {
      const metrics = await page
        .locator('.md-main .md-card')
        .evaluateAll((elements) =>
          elements.map((element) => ({
            title: element.querySelector('h2,h3')?.textContent,
            className: element.getAttribute('class'),
            x: element.getBoundingClientRect().x,
            y: element.getBoundingClientRect().y,
            width: element.getBoundingClientRect().width,
            height: element.getBoundingClientRect().height,
          })),
        );
      await writeFile(
        `test-results/merchant-${view}-geometry.json`,
        JSON.stringify(metrics, null, 2),
      );
    }
    await page.screenshot({
      path: `test-results/merchant-${view}-${info.project.name}.png`,
      fullPage: true,
      scale: 'css',
    });
  }
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('switch', { name: 'Compare reporting periods' }).click();
  await expect(
    page.getByRole('region', { name: 'Comparison periods' }),
  ).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/merchant-compare-${info.project.name}.png`,
    scale: 'css',
  });
  await page.getByRole('button', { name: 'Monthly', exact: true }).click();
  await expect(page.getByText('$22,960.00', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  const calendar = page.getByRole('dialog', { name: 'Choose date range' });
  await calendar.getByRole('button', { name: 'Clear', exact: true }).click();
  const days = calendar.locator('button[data-outside="false"]');
  await days.nth(1).click();
  await days.nth(4).click();
  await calendar.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page).toHaveURL(/period=custom/);
  await page.getByRole('switch', { name: 'Compare reporting periods' }).click();
  await page.getByRole('button', { name: 'Weekly', exact: true }).click();
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  const customize = page.getByRole('dialog', { name: 'Customize dashboard' });
  await expect(customize).toBeVisible();
  await page.screenshot({
    path: `test-results/merchant-customize-${info.project.name}.png`,
    scale: 'css',
  });
  await customize.getByRole('switch', { name: 'Show Revenue' }).click();
  await customize.getByRole('button', { name: 'Save layout' }).click();
  await expect(page.getByText('$22,960.00', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await customize
    .getByRole('button', { name: 'Reset to default', exact: true })
    .click();
  await customize.getByRole('button', { name: 'Save layout' }).click();
  await expect(page.getByText('$22,960.00', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next Top offers page' }).click();
  await expect(
    page.getByText('Sample offer 11', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Top offers page 1' }).click();
  const chart = page.getByRole('group', {
    name: 'Revenue over time',
    exact: true,
  });
  await chart.locator('circle[tabindex="0"]').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(chart.locator('circle[tabindex="0"]')).toBeFocused();
  await page.bringToFront();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: 'http://127.0.0.1:5180',
  });
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Sample store link copied.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'QR code', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: 'Sample store QR code' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Add product', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText(
    'has not been connected',
  );
  await page.keyboard.press('Escape');
  if (info.project.name === 'mobile') {
    await page
      .getByRole('button', { name: 'Open merchant navigation' })
      .click();
    await expect(
      page.getByRole('dialog', { name: 'Merchant navigation' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
  }
  expect(analyticsRequests).toEqual([]);
  await page.goto('/admin/merchant-dashboard');
  await expect(
    page.getByRole('heading', { name: 'Workspace access required' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('TOTP Super Admin sees the disabled merchant operator reference without impersonation', async ({
  page,
  request,
}, info) => {
  await authenticate(page, request, true);
  await page.goto('/admin/merchant-dashboard');
  await expect(
    page.getByText('Operator read view · Apex Retail Solutions'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Customize', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Subscription', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Add product', exact: true }),
  ).toHaveCount(0);
  await verifyWorkspaceSizes(page);
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/merchant-operator-${info.project.name}.png`,
    scale: 'css',
  });
  await page.getByRole('link', { name: 'Back to Operator Dashboard' }).click();
  await expect(
    page.getByRole('heading', { name: 'Master dashboard', exact: true }),
  ).toBeVisible();
});
