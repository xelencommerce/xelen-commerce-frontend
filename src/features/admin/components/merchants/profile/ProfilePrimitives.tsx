import type { ReactNode } from 'react';
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import { CircleAlert, CircleCheck, Mail } from 'lucide-react';
import { DashboardCard } from '../../dashboard/DashboardPrimitives';
import { verificationChecks } from '../../../data/merchant-profile';
import whatsapp from '@/assets/images/merchant/whatsapp.png';
import instagram from '@/assets/images/merchant/instagram.png';
import tiktok from '@/assets/images/merchant/tiktok.png';

export function ProfileCard({
  title,
  action,
  className = '',
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <DashboardCard className={`amp-card ${className}`}>
      {title && (
        <header className="amp-card-heading">
          <h2>{title}</h2>
          {action}
        </header>
      )}
      {children}
    </DashboardCard>
  );
}
export function ProfileBadge({
  children,
  tone = 'gray',
}: {
  children: ReactNode;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'gray';
}) {
  const tones: Record<typeof tone, StatusTone> = {
    green: 'positive',
    amber: 'warning',
    red: 'negative',
    blue: 'info',
    gray: 'neutral',
  };
  return (
    <StatusBadge className="amp-badge" tone={tones[tone]} data-tone={tone}>
      {children}
    </StatusBadge>
  );
}
export function VerificationChecks() {
  return (
    <ul className="amp-verification-list">
      {verificationChecks.map((check) => (
        <li key={check.text} data-verified={check.verified}>
          {check.verified ? (
            <CircleCheck size={20} aria-hidden />
          ) : (
            <CircleAlert size={20} aria-hidden />
          )}
          <span>{check.text}</span>
        </li>
      ))}
    </ul>
  );
}
export function ChannelIcon({ channel }: { channel: string }) {
  const image =
    channel === 'WhatsApp'
      ? whatsapp
      : channel === 'Instagram'
        ? instagram
        : channel === 'TikTok'
          ? tiktok
          : null;
  return image ? (
    <img className="amp-channel-icon" src={image} alt="" />
  ) : (
    <Mail className="amp-channel-icon" aria-hidden />
  );
}
