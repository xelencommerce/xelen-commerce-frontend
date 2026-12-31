import type { MerchantInvitationGateway } from '../types/merchant-invitation';

/** No invitation API exists in this clone. Do not invent endpoints or claim email delivery. */
export const merchantInvitationGateway: MerchantInvitationGateway = {
  checkEmail: (_email, signal) => {
    signal.throwIfAborted();
    // Availability will be verified by the server once its contract is integrated.
    return Promise.resolve(false);
  },
  send: (_draft, signal) => {
    signal.throwIfAborted();
    return Promise.reject(
      new Error(
        'Invitations are currently unavailable. Please try again later.',
      ),
    );
  },
};
