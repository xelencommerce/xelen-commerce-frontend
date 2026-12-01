import { ApiError } from '@/lib/api/api-error';

const key = 'xelen.auth.registration-flow';
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Only a non-secret selector survives refresh. The authorization proof is HttpOnly. */
export function readRegistrationId(): string | undefined {
  try {
    const value = sessionStorage.getItem(key);
    return value && uuid.test(value) ? value : undefined;
  } catch {
    return undefined;
  }
}
export function saveRegistrationId(id?: string) {
  try {
    if (id && uuid.test(id)) sessionStorage.setItem(key, id);
    else sessionStorage.removeItem(key);
  } catch {
    if (id)
      throw new ApiError(
        'Allow temporary tab storage to continue signup safely.',
        'configuration',
      );
  }
}
