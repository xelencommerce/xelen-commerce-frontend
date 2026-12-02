import { useState } from 'react';
import { Clock3 } from 'lucide-react';
import { Spinner } from '@/components/feedback/Spinner';
import { useResendCooldown } from '../hooks/use-resend-cooldown';

interface ResendControlProps {
  label: string;
  initialSeconds: number;
  onResend: () => void | number | Promise<void | number>;
  disabled?: boolean;
}

export function ResendControl({
  label,
  initialSeconds,
  onResend,
  disabled = false,
}: ResendControlProps) {
  const [pending, setPending] = useState(false);
  const { seconds, restart } = useResendCooldown(initialSeconds);
  const time = `00:${String(seconds).padStart(2, '0')}`;

  return (
    <div className="auth-resend">
      <button
        type="button"
        disabled={seconds > 0 || pending || disabled}
        onClick={() => {
          const result = onResend();
          if (result instanceof Promise) {
            setPending(true);
            void result
              .then((value) => restart(value ?? 45))
              .catch(() => undefined)
              .finally(() => setPending(false));
          } else restart(result ?? 45);
        }}
      >
        {pending && <Spinner className="mr-2 size-3" />}
        {label}
      </button>
      <span className="auth-resend-time">
        <Clock3 size={24} strokeWidth={1.5} aria-hidden="true" />
        <span
          role="timer"
          aria-label={`Resend available in ${seconds} seconds`}
        >
          {time}
        </span>
      </span>
    </div>
  );
}
