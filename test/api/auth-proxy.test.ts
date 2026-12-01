// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { proxyAuthentication } from '../../api/auth-proxy';
const settings = {
  BACKEND_API_ORIGIN: 'https://backend.example.test',
  AUTH_PROXY_SECRET: 'p'.repeat(64),
  NODE_ENV: 'production',
  VERCEL: '1',
};
describe('same-origin auth proxy', () => {
  it('preserves credential transport and separate Set-Cookie values without exposing server secrets', async () => {
    const headers = new Headers({
      'content-type': 'application/json',
      'Retry-After': '45',
    });
    headers.append(
      'Set-Cookie',
      '__Host-xelen_refresh=fixture; HttpOnly; Secure; Path=/; SameSite=Lax',
    );
    headers.append(
      'Set-Cookie',
      '__Host-xelen_csrf=fixture; Secure; Path=/; SameSite=Lax',
    );
    const upstream = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ success: true, data: {} }), { headers }),
      );
    const response = await proxyAuthentication(
      new Request('https://app.example.test/api/v1/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://app.example.test',
          Cookie: '__Host-xelen_refresh=fixture; analytics=unrelated',
          'X-CSRF-Token': 'fixture',
          'X-Xelen-Client-IP': 'attacker-value',
          'X-Vercel-Forwarded-For': '203.0.113.5',
        },
        body: '{}',
      }),
      settings,
      upstream,
    );
    expect(response.headers.getSetCookie()).toHaveLength(2);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('retry-after')).toBe('45');
    const [url, options] = upstream.mock.calls[0]!;
    expect(url instanceof URL ? url.href : '').toBe(
      'https://backend.example.test/api/v1/auth/refresh',
    );
    const sent = new Headers(options?.headers);
    expect(sent.get('origin')).toBe('https://app.example.test');
    expect(sent.get('cookie')).toBe('__Host-xelen_refresh=fixture');
    expect(sent.get('x-xelen-client-ip')).toBe('203.0.113.5');
    expect(sent.get('x-xelen-proxy-key')).toBe(settings.AUTH_PROXY_SECRET);
    expect(await response.text()).not.toContain(settings.AUTH_PROXY_SECRET);
  });
  it('rejects foreign origins, missing configuration, business APIs and oversized bodies before upstream activity', async () => {
    const upstream = vi.fn<typeof fetch>();
    expect(
      (
        await proxyAuthentication(
          new Request('https://app.example.test/api/v1/auth/login', {
            method: 'POST',
            headers: { Origin: 'https://attacker.test' },
          }),
          settings,
          upstream,
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await proxyAuthentication(
          new Request('https://app.example.test/api/v1/auth/me'),
          {},
          upstream,
        )
      ).status,
    ).toBe(503);
    expect(
      (
        await proxyAuthentication(
          new Request(
            'https://app.example.test/api/v1/super-admin/dashboard/overview',
          ),
          settings,
          upstream,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await proxyAuthentication(
          new Request('https://app.example.test/api/v1/auth/login', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: 'x'.repeat(65537),
          }),
          settings,
          upstream,
        )
      ).status,
    ).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
  });
  it('does not follow redirects or expose upstream diagnostics', async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('private server detail', {
        status: 302,
        headers: { Location: 'https://attacker.test' },
      }),
    );
    const response = await proxyAuthentication(
      new Request('https://app.example.test/api/auth-proxy?path=auth/me'),
      settings,
      upstream,
    );
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('private server detail');
    expect(upstream.mock.calls[0]?.[1]?.redirect).toBe('manual');
  });
  it('allows only the two UUID registration routes and forwards the restricted signup cookie', async () => {
    const id = '4c4f1fc1-f111-4111-8111-123456789abc';
    const upstream = vi.fn<typeof fetch>().mockImplementation(() =>
      Promise.resolve(
        new Response('{"success":true,"data":{}}', {
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    for (const [method, tail] of [
      ['GET', 'status'],
      ['POST', 'claim'],
    ] as const) {
      const response = await proxyAuthentication(
        new Request(
          `https://app.example.test/api/v1/auth/registration/${id}/${tail}`,
          {
            method,
            headers: {
              'Content-Type': 'application/json',
              Cookie: '__Host-xelen_registration=fixture; unrelated=private',
              'X-CSRF-Token': 'signed-fixture',
              Origin: 'https://app.example.test',
            },
            ...(method === 'POST' ? { body: '{}' } : {}),
          },
        ),
        settings,
        upstream,
      );
      expect(response.status).toBe(200);
      const sent = new Headers(upstream.mock.calls.at(-1)?.[1]?.headers);
      expect(sent.get('cookie')).toBe('__Host-xelen_registration=fixture');
      expect(sent.get('x-csrf-token')).toBe('signed-fixture');
    }
    for (const path of [`${id}/status`, 'not-a-uuid/claim', `${id}/delete`]) {
      const result = await proxyAuthentication(
        new Request(
          `https://app.example.test/api/v1/auth/registration/${path}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
          },
        ),
        settings,
        upstream,
      );
      expect(result.status).toBe(404);
    }
    expect(upstream).toHaveBeenCalledTimes(2);
  });
});
