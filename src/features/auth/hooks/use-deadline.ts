import { useEffect, useState } from 'react';
/** Countdown derives from the server deadline and catches up after background-tab throttling. */
export function useDeadline(deadline: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);
  return {
    seconds: Math.max(0, Math.ceil((deadline - now) / 1000)),
    expired: deadline > 0 && deadline <= now,
  };
}
