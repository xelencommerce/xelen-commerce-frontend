import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
/** Capture links in memory and scrub the URL. A later link starts a fresh form, even on the same path. */
export function useLinkToken() {
  const location = useLocation();
  const navigate = useNavigate();
  const incoming =
    new URLSearchParams(location.hash.slice(1)).get('token') ??
    new URLSearchParams(location.search).get('token');
  const [captured, setCaptured] = useState(() => ({
    token: incoming ?? '',
    previousIncoming: incoming,
    version: 0,
  }));
  if (incoming !== captured.previousIncoming) {
    setCaptured(
      incoming === null
        ? { ...captured, previousIncoming: null }
        : {
            token: incoming,
            previousIncoming: incoming,
            version: captured.version + 1,
          },
    );
  }
  useEffect(() => {
    if (location.search || location.hash)
      void navigate(location.pathname, { replace: true });
  }, [navigate, location.pathname, location.search, location.hash]);
  return {
    token: /^[A-Za-z0-9_-]{43}$/.test(captured.token) ? captured.token : '',
    version: captured.version,
  };
}
