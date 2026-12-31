import { useState } from 'react';
import { MerchantInvitationPreview as InvitationScreens } from '@/features/auth';
import { invitationPlans } from '../../data/merchant-invitation';
import type { MerchantInvitationDraft } from '../../types/merchant-invitation';

const invitationPreviewDraft: MerchantInvitationDraft = {
  businessName: 'Northwind Goods LLC',
  industry: 'Electronics & Gadgets',
  country: 'GB',
  fullName: 'Emma Wilson',
  email: 'emma.wilson@northwindgoods.com',
  phoneCountry: 'GB',
  phone: '+44 7700 900456',
  plan: 'pro',
};

export function MerchantInvitationPreview({
  initialView,
  draft = invitationPreviewDraft,
  onBack,
}: {
  initialView: 'email' | 'password';
  draft?: MerchantInvitationDraft;
  onBack: () => void;
}) {
  const [view, setView] = useState(initialView);
  return (
    <>
      <div className="mi-preview-bar" role="note">
        Design preview — no invitation is sent and no account is activated.
        <button type="button" onClick={onBack}>
          Back to merchants
        </button>
      </div>
      <InvitationScreens
        {...draft}
        plan={invitationPlans.find((p) => p.id === draft.plan)?.label ?? ''}
        view={view}
        onPassword={() => setView('password')}
      />
    </>
  );
}
