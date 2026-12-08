import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { authenticateWorkspace } from './helpers/workspace';
async function geometry(page: Page, name: string) {
  const values = await page.evaluate(() =>
    [
      '.customer-list-card',
      '.customer-toolbar',
      '.customer-table-scroll',
      '.customer-table-scrollbar',
      '.customer-table tbody tr',
      '.customer-details',
      '.customer-notes',
      '.customer-value',
      '.customer-purchases',
      '.customer-clv-chart',
    ].flatMap((selector) => {
      const element = document.querySelector(selector);
      if (!element) return [];
      const rect = element.getBoundingClientRect();
      return [
        {
          selector,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
        },
      ];
    }),
  );
  await writeFile(
    `.design-cache/verification/customers/${name}.json`,
    JSON.stringify(values, null, 2) + '\n',
  );
}
test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('http://127.0.0.1:4010/api/v1/__test/reset-limits', {
        data: {},
      })
    ).ok(),
  ).toBe(true);
});
test('customer list, filters, segments, export and profile follow the approved references', async ({
  page,
  request,
}, info) => {
  const calls: string[] = [],
    errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (
      url.pathname.includes('/api/v1/') &&
      !url.pathname.includes('/auth/') &&
      !url.pathname.includes('/__test/')
    )
      calls.push(`${request.method()} ${url.pathname}`);
  });
  await authenticateWorkspace(page, request);
  const output = '.design-cache/verification/customers';
  await mkdir(output, { recursive: true });
  await page.goto('/merchant?type=digital');
  await page.getByRole('button', { name: 'Subscription', exact: true }).click();
  const plan = page.getByRole('dialog', { name: 'Change plan', exact: true });
  await expect(
    plan.getByRole('radio', { name: 'Premium', exact: true }),
  ).toBeChecked();
  await page.screenshot({
    path: `${output}/merchant-change-plan-${info.project.name}.png`,
    fullPage: false,
  });
  await plan.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.goto('/merchant/customers');
  await expect(
    page.getByRole('heading', { name: 'Customer Management', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Sarah Johnson', { exact: true })).toBeVisible();
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 900 });
  const horizontalScroll = page.getByRole('slider', {
    name: 'Horizontal customer list scroll',
    exact: true,
  });
  await horizontalScroll.focus();
  await page.keyboard.press('End');
  expect(
    await page
      .getByRole('region', { name: 'Customer list table', exact: true })
      .evaluate((element) => element.scrollLeft),
  ).toBeGreaterThan(0);
  await page.keyboard.press('Home');
  await expect
    .poll(() =>
      page
        .getByRole('region', { name: 'Customer list table', exact: true })
        .evaluate((element) => element.scrollLeft),
    )
    .toBe(0);
  await horizontalScroll.evaluate((element) => element.blur());
  await page.screenshot({
    path: `${output}/customer-list-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name === 'desktop') await geometry(page, 'list-geometry');
  await page
    .getByRole('checkbox', { name: 'Select Sarah Johnson', exact: true })
    .check();
  await page
    .getByRole('checkbox', { name: 'Select Emma Williams', exact: true })
    .check();
  await page
    .getByRole('checkbox', { name: 'Select Alex Rivera', exact: true })
    .check();
  await page
    .getByRole('checkbox', { name: 'Select Lisa Park', exact: true })
    .check();
  await page
    .getByRole('checkbox', { name: 'Select Rachel Green', exact: true })
    .check();
  await expect(page.getByText('5 selected', { exact: true })).toBeVisible();
  await page.screenshot({
    path: `${output}/customer-bulk-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 928 });
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  const filters = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(filters).toBeVisible();
  await page.screenshot({
    path: `${output}/customer-filters-${info.project.name}.png`,
    fullPage: true,
  });
  await filters
    .getByRole('combobox', { name: 'Location', exact: true })
    .selectOption('Austin, TX');
  await filters.getByRole('button', { name: 'Apply', exact: true }).click();
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByText('Emma Williams', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Sarah Johnson', { exact: true }),
  ).not.toBeVisible();
  await page
    .getByRole('checkbox', { name: 'Show Selected', exact: true })
    .click();
  await expect(
    page.getByRole('checkbox', { name: 'Show Selected', exact: true }),
  ).toBeChecked();
  await page.screenshot({
    path: `${output}/customer-filtered-${info.project.name}.png`,
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'Clear filters', exact: true })
    .click();
  await page.getByRole('button', { name: 'Segments', exact: true }).click();
  const segments = page.getByRole('dialog', {
    name: 'Customer Segment',
    exact: true,
  });
  await segments
    .getByRole('button', { name: 'Add Segment', exact: true })
    .click();
  await segments
    .getByRole('button', { name: 'Segment 2 rule', exact: true })
    .click();
  await expect(
    page.getByRole('menuitemradio', { name: 'Spent over', exact: true }),
  ).toBeFocused();
  await page.screenshot({
    path: `${output}/customer-segments-${info.project.name}.png`,
    fullPage: true,
  });
  await page.keyboard.press('Escape');
  await expect(segments).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const exported = page.getByRole('dialog', {
    name: 'Export customer database',
    exact: true,
  });
  await expect(exported).toBeVisible();
  await page.screenshot({
    path: `${output}/customer-export-${info.project.name}.png`,
    fullPage: true,
  });
  await exported.getByRole('radio', { name: 'CSV', exact: true }).check();
  const downloadPromise = page.waitForEvent('download');
  await exported.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('xelen-sample-customers.csv');
  await page
    .getByRole('textbox', { name: 'Search customers', exact: true })
    .fill('Emma Wilson');
  await page
    .getByRole('button', { name: 'Actions for Emma Wilson', exact: true })
    .click();
  const rowMenu = page.getByRole('menu', {
    name: 'Actions for Emma Wilson',
    exact: true,
  });
  await expect(
    rowMenu.getByRole('menuitem', { name: 'View', exact: true }),
  ).toBeFocused();
  await rowMenu.screenshot({
    path: `${output}/customer-row-actions-${info.project.name}.png`,
  });
  await page.getByRole('menuitem', { name: 'View', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Customer Details', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('emma.wilson@email.com', { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 1164 });
  await page.screenshot({
    path: `${output}/customer-profile-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name === 'desktop') await geometry(page, 'profile-geometry');
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 900 });
  await page
    .getByRole('button', { name: 'Open Segment Tags History', exact: true })
    .click();
  await expect(
    page.getByRole('dialog', {
      name: 'Segment Membership History',
      exact: true,
    }),
  ).toBeVisible();
  await page.screenshot({
    path: `${output}/customer-history-${info.project.name}.png`,
    fullPage: false,
  });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Add Note', exact: true }).click();
  const note = page.getByRole('dialog', { name: 'Add Note', exact: true });
  await note.getByLabel('Note', { exact: true }).fill('Browser sample note.');
  await note.getByRole('button', { name: 'Add Note', exact: true }).click();
  await expect(
    page.getByText('Browser sample note.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Weekly', exact: true }).click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  const calendar = page.getByRole('dialog', {
    name: 'Choose date range',
    exact: true,
  });
  await expect(calendar).toBeVisible();
  const calendarBox = await calendar.boundingBox();
  expect(calendarBox!.x).toBeGreaterThanOrEqual(0);
  expect(calendarBox!.x + calendarBox!.width).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await calendar.getByRole('button', { name: 'Apply', exact: true }).click();
  await page.getByRole('link', { name: 'Go back', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Search customers', exact: true }),
  ).toHaveValue('Emma Wilson');
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
});
test('Super Admin can review customers through a separate read-only operator route', async ({
  page,
  request,
}, info) => {
  await authenticateWorkspace(page, request, true);
  await page.goto('/admin/merchant-dashboard/customers?q=Emma+Wilson');
  await expect(
    page.getByRole('heading', { name: 'Customer Management', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add Customer', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Segments', exact: true }),
  ).toBeDisabled();
  const profileLink = page.getByRole('link', {
    name: 'Emma Wilson',
    exact: true,
  });
  await expect(profileLink).toHaveAttribute(
    'href',
    '/admin/merchant-dashboard/customers/CUS-10482',
  );
  await profileLink.click();
  await expect(
    page.getByRole('heading', { name: 'Customer Details', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add Note', exact: true }),
  ).toBeDisabled();
  await page.screenshot({
    path: `test-results/customer-operator-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('link', { name: 'Go back', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Search customers', exact: true }),
  ).toHaveValue('Emma Wilson');
  await page.goto('/admin/merchant-dashboard?type=digital');
  await expect(
    page.getByRole('heading', { name: 'Dashboard', exact: true }),
  ).toBeVisible();
});
