export type VerificationTier =
  'Unverified' | 'Partially Verified' | 'Fully Verified';
export type ProfileDocument = {
  id: string;
  name: string;
  uploadedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  file: string;
};
export type ProfileUser = {
  name: string;
  email: string;
  role: string;
  lastLogin: string;
};
export type ProfileTicket = {
  id: string;
  subject: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  agent: string;
  opened: string;
  resolved: string | null;
};
export type ProfileMessage = {
  id: string;
  author: string;
  text: string;
  time: string;
  outgoing: boolean;
};
export type MerchantProfileReference = {
  id: string;
  name: string;
  account: string;
  status: string;
  legalName: string;
  tradingName: string;
  businessType: string;
  industry: string;
  address: string;
  taxId: string;
  contact: string;
  email: string;
  phone: string;
  created: string;
  lastActive: string;
  tier: VerificationTier;
  documents: ProfileDocument[];
  users: ProfileUser[];
  tickets: ProfileTicket[];
};
export type ProfileDialog =
  | { type: 'verification' }
  | { type: 'review'; document: ProfileDocument }
  | { type: 'document'; document: ProfileDocument }
  | { type: 'plan-history' }
  | { type: 'plan' }
  | { type: 'disconnect'; channel: string }
  | { type: 'risk' }
  | null;
