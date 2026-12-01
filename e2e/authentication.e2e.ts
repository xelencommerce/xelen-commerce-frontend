import { createHmac, randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
function totp(secret: string, offset = 0) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.replace(/=+$/, '').toUpperCase()]
    .map((char) => alphabet.indexOf(char).toString(2).padStart(5, '0'))
    .join('');
  const key = Buffer.from(
    (bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const digest = createHmac('sha1', key).update(counter).digest();
  const position = digest[digest.length - 1]! & 15;
  return String(
    (digest.readUInt32BE(position) & 0x7fffffff) % 1000000,
  ).padStart(6, '0');
}
async function enterCode(page: Page, code: string) {
  for (let index = 0; index < 6; index++)
    await page.getByLabel(`Digit ${index + 1} of 6`).fill(code[index]!);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
}
async function inboxToken(page: Page, email: string, purpose: string) {
  const response = await page.request.get(
    `http://127.0.0.1:4010/api/v1/__test/inbox?email=${encodeURIComponent(email)}`,
  );
  expect(response.status()).toBe(200);
  const body = (await response.json()) as {
    data: { purpose: string; token: string }[];
  };
  const token = body.data
    .filter((item) => item.purpose === purpose)
    .at(-1)?.token;
  if (!token) throw new Error('Isolated fixture email did not arrive.');
  return token;
}
test('complete auth contracts, restoration, multi-tab rotation, revocation, and recovery', async ({
  page,
  context,
}, info) => {
  const email = `browser-${randomUUID()}@example.test`;
  const password = 'Browser1!' + randomUUID();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.name));
  await page.goto('/register');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Create password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign up', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email', exact: true }),
  ).toBeVisible();
  expect(
    (await context.cookies()).some((cookie) => cookie.name.includes('refresh')),
  ).toBe(false);
  const verification = await inboxToken(page, email, 'verify-email');
  await page.goto('/verify-email#token=' + verification);
  await expect(
    page.getByRole('heading', { name: 'Verify your email', exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL('/verify-email');
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(
    page.getByRole('button', { name: /Connect your phone/ }),
  ).toBeDisabled();
  await page.getByRole('button', { name: /Set up authenticator app/ }).click();
  await expect(
    page.getByRole('img', { name: /Scan to enroll/ }),
  ).toHaveAttribute('src', /^data:image\/png;base64,/);
  await page.getByRole('button', { name: 'Enter setup key manually' }).click();
  const secret = (await page.locator('.auth-secret-key').innerText()).trim();
  const enrollmentCounter = Math.floor(Date.now() / 30000);
  await page.getByRole('link', { name: 'Continue', exact: true }).click();
  await enterCode(page, totp(secret));
  await expect(
    page.getByRole('heading', { name: 'Save your recovery codes' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Continue', exact: true }),
  ).toBeDisabled();
  const recoveryCode = (
    await page.locator('.auth-recovery-codes code').first().innerText()
  ).trim();
  await page.getByRole('checkbox', { name: /I have saved/ }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  const refreshCookie = (await context.cookies()).find(
    (cookie) => cookie.name === 'xelen_refresh',
  );
  expect(refreshCookie?.httpOnly).toBe(true);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  const other = await context.newPage();
  await other.goto('/merchant');
  await expect(
    other.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  await Promise.all([page.reload(), other.reload()]);
  await expect(
    page.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  await expect(
    other.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await expect(
    other.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await other.close();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Wrong1!');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to sign in');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByRole('button', { name: /Use a recovery code/ }).click();
  await page.getByLabel('Recovery code', { exact: true }).fill(recoveryCode);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByRole('button', { name: /Use a recovery code/ }).click();
  await page.getByLabel('Recovery code', { exact: true }).fill(recoveryCode);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'invalid, expired, or already used',
  );
  await page.getByRole('link', { name: 'Go back', exact: true }).click();
  await page
    .getByRole('button', { name: /Use your authenticator app/ })
    .click();
  const acceptedCodes = new Set([
    totp(secret, -1),
    totp(secret),
    totp(secret, 1),
  ]);
  let invalid = '000000';
  while (acceptedCodes.has(invalid))
    invalid = String(Number(invalid) + 1).padStart(6, '0');
  await enterCode(page, invalid);
  await expect(page.getByRole('alert')).toContainText(
    'invalid, expired, or already used',
  );
  while (Math.floor(Date.now() / 30000) <= enrollmentCounter)
    await page.waitForTimeout(500);
  await enterCode(page, totp(secret));
  await expect(
    page.getByRole('heading', { name: 'Merchant', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Log out all devices' }).click();
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(
    page.getByRole('heading', { name: 'Reset your password', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  const reset = await inboxToken(page, email, 'reset-password');
  await page.goto('/reset-password#token=' + reset);
  const changed = 'Changed1!' + randomUUID();
  await page.getByLabel('Password', { exact: true }).fill(changed);
  await page.getByLabel('Confirm password', { exact: true }).fill(changed);
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('status')).toContainText(
    'password has been changed',
  );
  await page.goto('/reset-password#token=' + reset);
  await page.getByLabel('Password', { exact: true }).fill(changed);
  await page.getByLabel('Confirm password', { exact: true }).fill(changed);
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toContainText(
    'invalid, expired, or already used',
  );
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(changed);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Two-factor authentication' }),
  ).toBeVisible();
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
  await page.waitForTimeout(3700);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await mkdir('test-results', { recursive: true });
  await page.screenshot({
    path: `test-results/auth-${info.project.name}-login.png`,
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test('preserves auth typography and fits desktop, tablet, narrow and short viewports', async ({
  page,
}, info) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 320, height: 640 },
    { width: 1440, height: 600 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { name: 'Welcome back' }),
    ).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page
      .getByRole('complementary', { name: 'Zellen Commerce overview' })
      .scrollIntoViewIfNeeded();
    await page.waitForTimeout(3700);
    await page.evaluate(() => scrollTo(0, 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const heading = page.getByRole('heading', { name: 'Welcome back' });
    expect(
      await heading.evaluate((element) => getComputedStyle(element).fontFamily),
    ).toContain('Geist');
    await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
    await mkdir('test-results', { recursive: true });
    await page.screenshot({
      path: `test-results/auth-${info.project.name}-${viewport.width}x${viewport.height}.png`,
      fullPage: true,
    });
  }
});
