import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { authenticateWorkspace } from './helpers/workspace';
const output = '.design-cache/verification/merchant-profile';

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('http://127.0.0.1:4010/api/v1/__test/reset-limits', {
        data: {},
      })
    ).ok(),
  ).toBe(true);
});
test('Merchant Profile reproduces approved states with secure navigation and local sample interactions', async ({
  page,
  request,
}, info) => {
  const businessRequests: string[] = [],
    errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (
      path.includes('/api/v1/') &&
      !path.includes('/auth/') &&
      !path.includes('/__test/')
    )
      businessRequests.push(path);
  });
  const email = await authenticateWorkspace(page, request, true);
  await page.goto('/admin/merchants?q=Apex');
  await page
    .getByRole('button', { name: 'Apex Retail Solutions', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Merchant Details', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Apex Retail Solutions', exact: true }),
  ).toBeVisible();
  await mkdir(output, { recursive: true });
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 2313 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `${output}/verified-profile-${info.project.name}.png`,
    fullPage: true,
  });
  if (info.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 900 });
  await page
    .getByRole('button', { name: 'Manual override', exact: true })
    .click();
  let dialog = page.getByRole('dialog', {
    name: 'Manual Override',
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-override-${info.project.name}.png`,
  });
  await dialog
    .getByRole('button', { name: 'New verification status', exact: true })
    .click();
  await expect(
    page.getByRole('menu', { name: 'New verification status' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole('button', { name: 'Apply override', exact: true })
    .click();
  await expect(dialog.getByRole('alert')).toContainText('Enter a reason');
  await dialog
    .getByRole('textbox', { name: 'Justification note' })
    .fill('Isolated sample review');
  await dialog
    .getByRole('button', { name: 'Apply override', exact: true })
    .click();
  await expect(page.getByText('Fully Verified', { exact: true })).toBeVisible();
  await page
    .getByRole('button', { name: 'Dismiss profile notification' })
    .click();
  await page
    .getByRole('button', {
      name: 'Actions for Certificate of Incorporation',
      exact: true,
    })
    .click();
  await page
    .getByRole('menuitem', { name: 'Open document', exact: true })
    .click();
  dialog = page.getByRole('dialog', { name: 'Document Details', exact: true });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-document-${info.project.name}.png`,
  });
  await expect(
    dialog.getByText('Figma sample · not an actual certificate'),
  ).toBeAttached();
  await dialog.getByRole('button', { name: 'Reject', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Add a note');
  await dialog
    .getByRole('textbox', { name: 'Note for the merchant' })
    .fill('Sample note');
  await dialog.getByRole('button', { name: 'Reject', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('No KYC decision');
  await page
    .getByRole('button', { name: 'Dismiss profile notification' })
    .click();
  await page
    .getByRole('button', {
      name: 'Actions for Certificate of Incorporation',
      exact: true,
    })
    .click();
  await page
    .getByRole('menuitem', { name: 'Review history', exact: true })
    .click();
  dialog = page.getByRole('dialog', { name: 'Review History', exact: true });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-review-${info.project.name}.png`,
  });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  dialog = page.getByRole('dialog', {
    name: 'Plan Change History',
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-plan-history-${info.project.name}.png`,
  });
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Change Plan', exact: true }).click();
  dialog = page.getByRole('dialog', {
    name: 'Manual Plan Override',
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-plan-${info.project.name}.png`,
  });
  await dialog
    .getByRole('textbox', { name: 'Override reason' })
    .fill('Sample plan review');
  await dialog
    .getByRole('button', { name: 'Apply override', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Dismiss profile notification' })
    .click();
  await page
    .getByRole('button', { name: 'Disconnect WhatsApp', exact: true })
    .click();
  dialog = page.getByRole('dialog', {
    name: 'Disconnect Channel',
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-disconnect-${info.project.name}.png`,
  });
  await dialog
    .getByRole('button', { name: 'Disconnect reason', exact: true })
    .click();
  await page.screenshot({
    path: `${output}/verified-disconnect-reasons-${info.project.name}.png`,
  });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await dialog
    .getByRole('textbox', { name: 'Additional notes' })
    .fill('Sample disconnect review');
  await dialog
    .getByRole('button', { name: 'Disconnect channel', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Connect WhatsApp', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Dismiss profile notification' })
    .click();
  await page.getByRole('button', { name: 'Flag risk', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Flag Risk', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Flagged by' })).toHaveValue(
    `${email} · Super Admin`,
  );
  await page.screenshot({
    path: `${output}/verified-risk-${info.project.name}.png`,
  });
  await dialog.getByRole('radio', { name: 'High', exact: true }).check();
  await dialog
    .getByRole('textbox', { name: 'Flag note' })
    .fill('Sample risk review');
  await dialog
    .getByRole('button', { name: 'Apply risk flag', exact: true })
    .click();
  await expect(
    page.getByText('Sample flag: High', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Dismiss profile notification' })
    .click();
  await page
    .getByRole('button', { name: 'Next support page', exact: true })
    .click();
  await expect(
    page.getByText('Sample support ticket 1', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('combobox', { name: 'Support history page size' })
    .selectOption('25');
  await expect(
    page.getByRole('button', { name: 'Next support page' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Reply', exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-chat-${info.project.name}.png`,
  });
  await page
    .getByRole('textbox', { name: 'Reply', exact: true })
    .fill('Local sample reply');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('No message was sent');
  await page
    .getByRole('button', { name: 'Internal Notes', exact: true })
    .click();
  await expect(
    page.getByRole('textbox', { name: 'Internal note', exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `${output}/verified-notes-${info.project.name}.png`,
  });
  await page
    .getByRole('textbox', { name: 'Internal note', exact: true })
    .fill('Local sample note');
  await page.getByRole('button', { name: 'Add note', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Nothing was saved');
  await page.reload();
  await expect(
    page.getByRole('textbox', { name: 'Internal note', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Local sample note', { exact: true }),
  ).not.toBeAttached();
  await page.getByRole('button', { name: 'Subscription', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Subscription Plan', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'General', exact: true }).click();
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(
      page.getByRole('heading', { name: 'Merchant Details' }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole('button', { name: 'Manual override', exact: true })
      .click();
    const box = await page
      .getByRole('dialog', { name: 'Manual Override', exact: true })
      .boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    await page.keyboard.press('Escape');
  }
  await page.getByRole('link', { name: 'Back to merchants' }).click();
  await expect(
    page.getByRole('searchbox', { name: 'Search merchants' }),
  ).toHaveValue('Apex');
  expect(businessRequests).toEqual([]);
  expect(errors).toEqual([]);
  await writeFile(
    `${output}/verified-${info.project.name}.json`,
    JSON.stringify(
      {
        businessRequests,
        errors,
        authentication:
          'Real isolated xelen_test invitation and TOTP; no staging account used.',
      },
      null,
      2,
    ),
  );
});
test('Merchant accounts cannot open Super Admin Merchant Profile URLs', async ({
  page,
  request,
}) => {
  await authenticateWorkspace(page, request);
  await page.goto('/admin/merchants/REF-MERCHANT-0001');
  await expect(
    page.getByRole('heading', {
      name: 'Workspace access required',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText('sarah@apexretail.com', { exact: true }),
  ).not.toBeVisible();
});
