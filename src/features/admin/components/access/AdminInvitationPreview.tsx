import { useState } from 'react';
import { Link } from 'react-router';
import { MerchantInvitationPreview as InvitationScreens } from '@/features/auth';
import '../../styles/add-merchant.css';

// These are the example invitation details in Figma frame 2254:35452.
export function AdminInvitationPreview() {
  const [view, setView] = useState<'email' | 'password' | 'expired'>('email');
  return (
    <>
      <div className="mi-preview-bar" role="note">
        Preview only. No email is sent or account activated.
        <button
          type="button"
          onClick={() => setView(view === 'expired' ? 'email' : 'expired')}
        >
          {view === 'expired' ? 'Invitation email' : 'Expired invitation'}
        </button>
        <Link to="/admin/admin-management">Back to admins</Link>
      </div>
      <InvitationScreens
        key={view}
        fullName="Olivia Martin"
        email="olivia.martin@zellen.com"
        admin={{
          role: 'Sales',
          regions: 'Asia Pacific, Europe',
          expired: view === 'expired',
        }}
        view={view === 'email' ? 'email' : 'password'}
        onPassword={() => setView('password')}
      />
    </>
  );
}
