import { createHmac } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
export function totp(secret: string, offset = 0) {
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
export async function enterCode(page: Page, code: string) {
  for (let index = 0; index < 6; index++)
    await page.getByLabel(`Digit ${index + 1} of 6`).fill(code[index]!);
  await page.getByRole('button', { name: 'Verify', exact: true }).click();
}
export async function inboxToken(page: Page, email: string, purpose: string) {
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
