export type MerchantInvitationDraft = {
  businessName: string;
  industry: string;
  country: string;
  fullName: string;
  email: string;
  phone: string;
  phoneCountry: 'GB' | 'AE' | 'US';
  plan: string;
};

export const emptyMerchantInvitation: MerchantInvitationDraft = {
  businessName: '',
  industry: '',
  country: '',
  fullName: '',
  email: '',
  phone: '',
  phoneCountry: 'GB',
  plan: '',
};

/** The presentation layer only reports delivery after this boundary confirms it. */
export type MerchantInvitationGateway = {
  checkEmail: (email: string, signal: AbortSignal) => Promise<boolean>;
  send: (
    draft: MerchantInvitationDraft,
    signal: AbortSignal,
  ) => Promise<{ id: string }>;
};

export class MerchantEmailConflict extends Error {
  constructor() {
    super('A merchant with this email already exists.');
  }
}
