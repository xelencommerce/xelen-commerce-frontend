import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import lock from '@/assets/icons/add-merchant/lock.svg';
import eye from '@/assets/icons/add-merchant/eye.svg';
import { AuthField } from './AuthField';
import { PasswordRequirements } from './PasswordRequirements';
import { AuthVisualPanel } from './marketing/AuthVisualPanel';
import { resetPasswordSchema } from '../schemas/auth-schemas';
import '../styles/auth.css';
import '../styles/merchant-invitation.css';

type InvitationProps = {
  fullName: string;
  email: string;
  view: 'email' | 'password';
  onPassword: () => void;
} & (
  | { businessName: string; plan: string; admin?: never }
  | {
      admin: { role: string; regions: string; expired: boolean };
      businessName?: never;
      plan?: never;
    }
);

export function MerchantInvitationPreview({
  businessName,
  fullName,
  email,
  plan,
  admin,
  view,
  onPassword,
}: InvitationProps) {
  const firstName = fullName.trim().split(/\s+/)[0];
  const rows = admin
    ? [
        ['Email', email],
        ['Role', admin.role],
        ['Assigned regions', admin.regions],
      ]
    : [
        ['Business name', businessName],
        ['Email', email],
        ['Plan', plan],
      ];
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const id = useId();
  const valid = resetPasswordSchema.safeParse({
    password,
    confirmPassword: confirmation,
  }).success;
  const brand = (
    <div className="auth-brand">
      <span className="auth-brand-mark">Z</span>
      <span>Zellen</span>
    </div>
  );
  return view === 'email' ? (
    <main className="mi-email auth-theme">
      <section className="mi-email-card">
        {brand}
        <div className="mi-heading">
          <h1>You’re invited to Zellen</h1>
          <p>
            {admin
              ? `Hi ${firstName}, Olaf Rivera invited you to join Zellen as an admin.`
              : `Hi, ${firstName}! Olaf Rivera added ${businessName} to Zellen.`}{' '}
            Set your password to activate your account.
          </p>
        </div>
        <dl className="mi-details">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Button className="mi-button" onClick={onPassword}>
          Set Password
        </Button>
        <p className="mi-email-footnote">
          If you weren’t expecting this invitation, you can ignore this email.
        </p>
      </section>
    </main>
  ) : (
    <div className="auth-theme auth-shell mi-password">
      <div className="auth-form-panel">
        <header className="auth-brand-row">{brand}</header>
        <main className="auth-main">
          <section className="mi-password-form">
            {admin?.expired ? (
              <>
                <div className="mi-heading">
                  <h1>This invitation is no longer valid</h1>
                  <p>
                    It was revoked or already used.
                    <br />
                    Ask a Super Admin to send you a new one.
                  </p>
                </div>
                <a
                  className="mi-button flex justify-center items-center"
                  href="/login"
                >
                  Go to Log In
                </a>
              </>
            ) : (
              <>
                <div className="mi-heading">
                  <h1>Set your password</h1>
                  <p>
                    You’re joining Zellen as{' '}
                    {admin
                      ? `a ${admin.role} admin`
                      : `the owner of ${businessName}`}
                    . Set a password to activate your account.
                  </p>
                </div>
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (valid) {
                      setPassword('');
                      setConfirmation('');
                      setError(
                        'Account activation is unavailable in this design preview.',
                      );
                    }
                  }}
                >
                  <div className="mi-password-fields">
                    <div className="mi-password-group">
                      <AuthField
                        label="Password"
                        kind="password"
                        leadingIcon={
                          <img className="auth-input-icon" src={lock} alt="" />
                        }
                        passwordToggleIcon={<img src={eye} alt="" />}
                        autoComplete="new-password"
                        placeholder="Enter your password"
                        value={password}
                        aria-describedby={id}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError('');
                        }}
                      />
                      <PasswordRequirements password={password} id={id} />
                    </div>
                    <AuthField
                      label="Confirm password"
                      kind="password"
                      leadingIcon={
                        <img className="auth-input-icon" src={lock} alt="" />
                      }
                      passwordToggleIcon={<img src={eye} alt="" />}
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                      value={confirmation}
                      onChange={(e) => {
                        setConfirmation(e.target.value);
                        setError('');
                      }}
                      error={
                        confirmation && confirmation !== password
                          ? 'Passwords must match.'
                          : undefined
                      }
                    />
                  </div>
                  {error && (
                    <p role="status" className="am-error">
                      {error}
                    </p>
                  )}
                  <Button type="submit" className="mi-button" disabled={!valid}>
                    Set Password
                  </Button>
                </form>
              </>
            )}
          </section>
        </main>
        <footer className="auth-footer">
          <span>© 2026 Zellen Commerce</span>
          <span>Privacy · Terms</span>
        </footer>
      </div>
      <AuthVisualPanel />
    </div>
  );
}
