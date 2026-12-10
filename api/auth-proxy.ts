import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
const getPaths = new Set([
  'auth/csrf',
  'auth/me',
  'health/live',
  'health/ready',
  ...[
    'overview',
    'metrics',
    'gmv',
    'payment-health',
    'risk-alerts',
    'settlements',
    'merchant-activity',
  ].map((section) => `super-admin/dashboard/${section}`),
]);
const postPaths = new Set([
  'auth/admin-setup/context',
  'auth/admin-setup/accept',
  'auth/register',
  'auth/verify-email',
  'auth/verify-email/resend',
  'auth/login',
  'auth/mfa/challenge',
  'auth/mfa/verify',
  'auth/mfa/resend',
  'auth/mfa/totp/setup',
  'auth/mfa/totp/confirm',
  'auth/refresh',
  'auth/logout',
  'auth/logout-all',
  'auth/forgot-password',
  'auth/reset-password',
]);
function failure(
  status: number,
  code: string,
  message: string,
  requestId: string,
) {
  return Response.json(
    { success: false, error: { code, message }, requestId },
    {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
    },
  );
}
/** Fixed API upstream with exact endpoint/method allowlists. Never enters the browser bundle. */
export async function proxyAuthentication(
  request: Request,
  settings = process.env,
  upstream: typeof fetch = fetch,
) {
  const requestId = randomUUID();
  const url = new URL(request.url);
  const path = url.pathname.startsWith('/api/v1/')
    ? url.pathname.slice('/api/v1/'.length)
    : (url.searchParams.get('path') ?? '');
  const allowed =
    request.method === 'GET'
      ? getPaths
      : request.method === 'POST'
        ? postPaths
        : undefined;
  const registrationPath =
    /^auth\/registration\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/(status|claim)$/i.exec(
      path,
    );
  const registrationAllowed =
    registrationPath &&
    ((request.method === 'GET' && registrationPath[1] === 'status') ||
      (request.method === 'POST' && registrationPath[1] === 'claim'));
  const profileAllowed =
    /^(merchants)\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/business-profile$/i.test(
      path,
    ) && ['GET', 'PATCH'].includes(request.method);
  if (!allowed?.has(path) && !registrationAllowed && !profileAllowed)
    return failure(
      404,
      'NOT_FOUND',
      'The requested resource was not found.',
      requestId,
    );
  let origin: URL;
  try {
    origin = new URL(settings.BACKEND_API_ORIGIN ?? '');
    const local =
      settings.NODE_ENV !== 'production' &&
      ['localhost', '127.0.0.1'].includes(origin.hostname);
    if (
      (origin.protocol !== 'https:' && !local) ||
      origin.username ||
      origin.password ||
      origin.pathname !== '/' ||
      origin.search ||
      origin.hash ||
      (settings.AUTH_PROXY_SECRET?.length ?? 0) < 64
    )
      throw new Error();
  } catch {
    return failure(
      503,
      'API_UNAVAILABLE',
      'Authentication is not configured on this deployment.',
      requestId,
    );
  }
  const browserOrigin = request.headers.get('origin');
  if (browserOrigin && browserOrigin !== url.origin)
    return failure(
      403,
      'ORIGIN_REJECTED',
      'This request origin is not permitted.',
      requestId,
    );
  const headers = new Headers({
    accept: 'application/json',
    'X-Request-Id': requestId,
    'X-Xelen-Proxy-Key': settings.AUTH_PROXY_SECRET ?? '',
  });
  for (const name of [
    'authorization',
    'x-csrf-token',
    'origin',
    'user-agent',
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookies = request.headers
    .get('cookie')
    ?.split(';')
    .filter((cookie) =>
      /^(?:__Host-)?xelen_(?:refresh|csrf|registration)=/.test(cookie.trim()),
    )
    .join(';');
  if (cookies) headers.set('cookie', cookies);
  const platformIp =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-forwarded-for');
  if (settings.VERCEL === '1' && platformIp && isIP(platformIp))
    headers.set('X-Xelen-Client-IP', platformIp);
  let body: string | undefined;
  if (request.method === 'POST' || request.method === 'PATCH') {
    if (
      !request.headers
        .get('content-type')
        ?.toLowerCase()
        .startsWith('application/json')
    )
      return failure(
        415,
        'JSON_REQUIRED',
        'Use application/json request bodies.',
        requestId,
      );
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    if (reader) {
      for (;;) {
        const item = await reader.read();
        if (item.done) break;
        const chunk: unknown = item.value;
        if (!(chunk instanceof Uint8Array))
          return failure(
            400,
            'VALIDATION_ERROR',
            'The request contains invalid data.',
            requestId,
          );
        length += chunk.byteLength;
        if (length > 65536) {
          await reader.cancel();
          return failure(
            413,
            'PAYLOAD_TOO_LARGE',
            'The request payload is too large.',
            requestId,
          );
        }
        chunks.push(chunk);
      }
    }
    body = Buffer.concat(chunks).toString('utf8');
    headers.set('content-type', 'application/json');
  }
  const target = new URL(`/api/v1/${path}`, origin);
  const dashboardParameters = new Set([
    'period',
    'start',
    'end',
    'page',
    'pageSize',
    'sort',
    'direction',
    'status',
    'currency',
  ]);
  for (const [key, value] of url.searchParams) {
    if (key === 'path') continue;
    if (
      request.method !== 'GET' ||
      !path.startsWith('super-admin/dashboard/') ||
      !dashboardParameters.has(key)
    )
      return failure(
        400,
        'VALIDATION_ERROR',
        'The request contains invalid parameters.',
        requestId,
      );
    target.searchParams.append(key, value);
  }
  try {
    const response = await upstream(target, {
      method: request.method,
      headers,
      ...(body !== undefined ? { body } : {}),
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    if (
      (response.status >= 300 && response.status < 400) ||
      !response.headers.get('content-type')?.includes('application/json')
    ) {
      await response.body?.cancel();
      return failure(
        502,
        'API_UNAVAILABLE',
        'Authentication is temporarily unavailable.',
        requestId,
      );
    }
    const output = new Headers({
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json',
      'X-Request-Id': response.headers.get('x-request-id') ?? requestId,
    });
    const retry = response.headers.get('retry-after');
    if (retry) output.set('Retry-After', retry);
    for (const cookie of response.headers.getSetCookie())
      output.append('Set-Cookie', cookie);
    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: output,
    });
  } catch {
    return failure(
      502,
      'API_UNAVAILABLE',
      'Authentication is temporarily unavailable. Please try again.',
      requestId,
    );
  }
}
export default { fetch: (request: Request) => proxyAuthentication(request) };
