import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { authenticateWorkspace } from './helpers/workspace';
const output = '.design-cache/verification/admin-merchants';
test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('http://127.0.0.1:4010/api/v1/__test/reset-limits', {
        data: {},
      })
    ).ok(),
  ).toBe(true);
});
test('Super Admin Merchant List matches all four states with working local interactions', async ({
  page,
  request,
}, info) => {
  const businessRequests: string[] = [],
    errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (
      url.pathname.includes('/api/v1/') &&
      !url.pathname.includes('/auth/') &&
      !url.pathname.includes('/__test/')
    )
      businessRequests.push(request.method() + ' ' + url.pathname);
  });
  await authenticateWorkspace(page, request, true);
  if (info.project.name === 'mobile')
    await page
      .getByRole('button', { name: 'Open admin navigation', exact: true })
      .click();
  await page
    .getByRole('link', { name: 'Merchant Management', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Merchant Management', exact: true }),
  ).toBeVisible();
  await mkdir(output, { recursive: true });
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 907 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `${output}/merchant-list-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name === 'desktop') {
    await writeFile(
      `${output}/expanded-geometry.json`,
      JSON.stringify(
        await page.evaluate(() =>
          [
            '.aml-card',
            '.aml-card-heading',
            '.aml-toolbar',
            '.aml-table',
            '.aml-table tbody tr',
            '.aml-pagination',
          ].map((selector) => {
            const rect = document
              .querySelector(selector)!
              .getBoundingClientRect();
            return {
              selector,
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
            };
          }),
        ),
        null,
        2,
      ) + '\n',
    );
    await page
      .getByRole('button', { name: 'Collapse sidebar', exact: true })
      .click();
    await page.setViewportSize({ width: 1440, height: 903 });
  } else await page.goto('/admin/merchants?sidebar=collapsed');
  await page
    .getByRole('button', {
      name: 'Actions for Apex Retail Solutions',
      exact: true,
    })
    .click();
  const menu = page.getByRole('menu', {
    name: 'Actions for Apex Retail Solutions',
    exact: true,
  });
  await expect(
    menu.getByRole('menuitem', { name: 'View', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(
    menu.getByRole('menuitem', { name: 'Export Merchant Data', exact: true }),
  ).toBeFocused();
  await page.screenshot({
    path: `${output}/merchant-row-actions-${info.project.name}.png`,
    fullPage: true,
  });
  await page.keyboard.press('Escape');
  for (const name of [
    'Apex Retail Solutions',
    'CloudStream Media',
    'Zenith Gadgets',
    'Titan Logistics',
  ])
    await page
      .getByRole('checkbox', { name: `Select ${name}`, exact: true })
      .check();
  await expect(page.getByText('4 selected', { exact: true })).toBeVisible();
  await page.screenshot({
    path: `${output}/merchant-bulk-${info.project.name}.png`,
    fullPage: true,
  });
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Export Selected', exact: true })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('xelen-sample-merchants.csv');
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv).toContain('Apex Retail Solutions');
  expect(csv).toContain('Sample data');
  expect(csv).not.toContain('GlobalTech Inc.');
  await page
    .getByRole('button', { name: 'Dismiss merchant notification', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Flag for Review', exact: true })
    .click();
  const confirmation = page.getByRole('dialog', {
    name: 'Flag for Review',
    exact: true,
  });
  await expect(confirmation).toContainText('No real merchant');
  await confirmation
    .getByRole('button', { name: 'Flag for Review', exact: true })
    .click();
  await expect(page.getByRole('status')).toContainText(
    '4 sample merchants flagged',
  );
  await expect(
    page.getByRole('row', { name: /Select Apex Retail Solutions/ }),
  ).toContainText('Verified');
  const query = new URLSearchParams({
    sidebar: 'collapsed',
    status: 'Verified,Pending,Suspended,Under Review',
    plan: 'Basic,Pro,Scale,Enterprise',
    channels: '1,2,3,4',
  });
  await page.goto('/admin/merchants?' + query.toString());
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 951 });
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  const filters = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(filters).toBeVisible();
  await page.screenshot({
    path: `${output}/merchant-filters-${info.project.name}.png`,
    fullPage: true,
  });
  const filterBox = await filters.boundingBox();
  expect(filterBox!.x).toBeGreaterThanOrEqual(0);
  expect(filterBox!.x + filterBox!.width).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  await filters
    .getByRole('button', { name: 'Verification Status', exact: true })
    .click();
  for (const status of ['Pending', 'Suspended', 'Under Review'])
    await page
      .getByRole('menuitemcheckbox', { name: status, exact: true })
      .click();
  await page.keyboard.press('Escape');
  await expect(filters).toBeVisible();
  await filters
    .getByRole('spinbutton', { name: 'Risk Score Range', exact: true })
    .fill('3.0');
  await filters
    .getByRole('button', { name: 'Merchant joined date range', exact: true })
    .click();
  const calendar = page.getByRole('dialog', {
    name: 'Choose date range',
    exact: true,
  });
  await expect(calendar).toBeVisible();
  const calendarBox = await calendar.boundingBox();
  expect(calendarBox!.x).toBeGreaterThanOrEqual(0);
  expect(calendarBox!.y).toBeGreaterThanOrEqual(0);
  expect(calendarBox!.y + calendarBox!.height).toBeLessThanOrEqual(
    page.viewportSize()!.height,
  );
  await page.keyboard.press('Escape');
  await expect(calendar).not.toBeVisible();
  await expect(filters).toBeVisible();
  await filters.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(
    page.getByRole('button', {
      name: 'Remove Verification status (1) filter',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('searchbox', { name: 'Search merchants', exact: true })
    .fill('Apex');
  await expect(
    page.getByRole('button', { name: 'Apex Retail Solutions', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('GlobalTech Inc.', { exact: true }),
  ).not.toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('searchbox', { name: 'Search merchants', exact: true }),
  ).toHaveValue('Apex');
  await page
    .getByRole('searchbox', { name: 'Search merchants', exact: true })
    .fill('no-such-merchant');
  await expect(
    page.getByRole('heading', { name: 'No merchants found', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Clear search and filters', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Next merchant list page', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Sample merchant 0011', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('combobox', { name: 'Merchant list page size', exact: true })
    .selectOption('25');
  await expect(
    page.getByRole('button', { name: 'Apex Retail Solutions', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Apex Retail Solutions', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Merchant Details', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'Back to merchants', exact: true })
    .click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: 'Choose date range', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('dialog', { name: 'Choose date range', exact: true })
    .getByRole('button', { name: 'Apply', exact: true })
    .click();
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(businessRequests).toEqual([]);
  expect(errors).toEqual([]);
});
test('Merchant users cannot open the Super Admin merchant list', async ({
  page,
  request,
}) => {
  await authenticateWorkspace(page, request);
  await page.goto('/admin/merchants');
  await expect(
    page.getByRole('heading', {
      name: 'Workspace access required',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Merchant Management', exact: true }),
  ).not.toBeVisible();
});
