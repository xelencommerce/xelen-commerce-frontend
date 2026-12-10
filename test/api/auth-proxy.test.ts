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
  it('allows only the two exact administrator capability POST routes', async () => {
    const upstream = vi
      .fn<typeof fetch>()
      .mockImplementation(() =>
        Promise.resolve(Response.json({ success: true, data: {} })),
      );
    for (const path of ['context', 'accept']) {
      const response = await proxyAuthentication(
        new Request(
          'https://app.example.test/api/v1/auth/admin-setup/' + path,
          {
            method: 'POST',
            headers: {
              Origin: 'https://app.example.test',
              'Content-Type': 'application/json',
            },
            body: '{}',
          },
        ),
        settings,
        upstream,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
    for (const [method, path] of [
      ['GET', 'context'],
      ['POST', 'resend'],
      ['POST', 'provision'],
      ['PATCH', 'accept'],
    ] as const) {
      const response = await proxyAuthentication(
        new Request(
          'https://app.example.test/api/v1/auth/admin-setup/' + path,
          { method },
        ),
        settings,
        upstream,
      );
      expect(response.status).toBe(404);
    }
    expect(upstream).toHaveBeenCalledTimes(2);
  });
  it('forwards approved dashboard parameters and scoped profile PATCH without opening other business routes', async () => {
    const upstream = vi
      .fn<typeof fetch>()
      .mockImplementation(() =>
        Promise.resolve(Response.json({ success: true, data: {} })),
      );
    const result = await proxyAuthentication(
      new Request(
        'https://app.example.test/api/auth-proxy?path=super-admin/dashboard/merchant-activity&period=monthly&page=2&pageSize=10&status=DEMO_SEEDED',
      ),
      settings,
      upstream,
    );
    expect(result.status).toBe(200);
    const url = upstream.mock.calls[0]![0] as URL;
    expect(url.searchParams.get('period')).toBe('monthly');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.has('path')).toBe(false);
    const profile =
      'merchants/4c4f1fc1-f111-4111-8111-123456789abc/business-profile';
    const patched = await proxyAuthentication(
      new Request('https://app.example.test/api/v1/' + profile, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://app.example.test',
          Authorization: 'Bearer fixture',
          Cookie: '__Host-xelen_csrf=fixture',
          'X-CSRF-Token': 'fixture',
        },
        body: '{"businessName":"Fixture","industry":"Other","otherIndustry":"Services"}',
      }),
      settings,
      upstream,
    );
    expect(patched.status).toBe(200);
    expect(upstream.mock.calls[1]?.[1]?.method).toBe('PATCH');
    expect(
      new Headers(upstream.mock.calls[1]?.[1]?.headers).get('authorization'),
    ).toBe('Bearer fixture');
    expect(
      (
        await proxyAuthentication(
          new Request(
            'https://app.example.test/api/v1/super-admin/dashboard/overview?unexpected=1',
          ),
          settings,
          upstream,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await proxyAuthentication(
          new Request('https://app.example.test/api/v1/' + profile, {
            method: 'DELETE',
          }),
          settings,
          upstream,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await proxyAuthentication(
          new Request(
            'https://app.example.test/api/v1/merchants/not-a-uuid/business-profile',
          ),
          settings,
          upstream,
        )
      ).status,
    ).toBe(404);
    expect(upstream).toHaveBeenCalledTimes(2);
  });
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
          new Request('https://app.example.test/api/v1/super-admin/merchants'),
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
