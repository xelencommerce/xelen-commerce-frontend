import { routes } from '@/constants/routes';
import type { CurrentUser } from '../types/api';
export function canReviewAdmin(user: CurrentUser) {
  return (
    user.roles.includes('SUPER_ADMIN') &&
    ((user.mfaVerified && user.mfaMethod === 'TOTP') ||
      (!user.mfaVerified &&
        user.mfaMethod === null &&
        Boolean(user.stagingReview) &&
        Date.parse(user.stagingReview!.expiresAt) > Date.now()))
  );
}
export function destination(user: CurrentUser) {
  if (canReviewAdmin(user)) return routes.admin;
  if (user.roles.includes('SUPER_ADMIN')) return routes.authAccessDenied;
  if (user.memberships.length) return routes.merchant;
  return routes.authAccessDenied;
}
