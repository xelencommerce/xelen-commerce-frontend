import { useEffect, useState } from 'react';
const COOLDOWN_SECONDS = 45;
export function useResendCooldown(initialSeconds: number) {
  const [countdown, setCountdown] = useState(() => ({
    seconds: initialSeconds,
    deadline: Date.now() + initialSeconds * 1000,
  }));
  useEffect(() => {
    if (countdown.seconds === 0) return;
    const timeout = window.setTimeout(
      () =>
        setCountdown((value) => ({
          ...value,
          seconds: Math.max(0, Math.ceil((value.deadline - Date.now()) / 1000)),
        })),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [countdown]);
  return {
    seconds: countdown.seconds,
    restart: (value = COOLDOWN_SECONDS) => {
      const seconds = Math.max(0, Math.ceil(value));
      setCountdown({ seconds, deadline: Date.now() + seconds * 1000 });
    },
  };
}
