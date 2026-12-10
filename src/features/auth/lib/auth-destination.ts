import { routes } from '@/constants/routes';
import type { CurrentUser } from '../types/api';
export function destination(user: CurrentUser) {
  if (user.roles.includes('SUPER_ADMIN') && user.mfaMethod === 'TOTP')
    return routes.admin;
  if (user.roles.includes('SUPER_ADMIN')) return routes.authAccessDenied;
  if (user.memberships.length) return routes.merchant;
  return routes.authAccessDenied;
}
