import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toApiError, type ApiError } from '@/lib/api/api-error';
import { useAppActivity } from '@/hooks/use-app-activity';
/** Secrets exist only for the active request; mutations return no credential-bearing results. */
export function useAuthAction<T>(
  action: (input: T) => Promise<unknown>,
  label = 'Processing your request…',
) {
  const activity = useAppActivity();
  const releases = useRef(new Set<() => void>());
  useEffect(
    () => () => {
      releases.current.forEach((release) => release());
      releases.current.clear();
    },
    [],
  );
  const [error, setError] = useState<ApiError | undefined>();
  const running = useRef(false);
  const lastError = useRef<ApiError | undefined>(undefined);
  const mutation = useMutation({
    mutationFn: async (input: T) => {
      await action(input);
    },
    retry: false,
    gcTime: 0,
    networkMode: 'always',
  });
  async function run(input: T) {
    if (running.current) return false;
    running.current = true;
    const release = activity.begin(label);
    releases.current.add(release);
    setError(undefined);
    lastError.current = undefined;
    try {
      await mutation.mutateAsync(input);
      return true;
    } catch (value) {
      lastError.current = toApiError(value);
      setError(lastError.current);
      return false;
    } finally {
      release();
      releases.current.delete(release);
      running.current = false;
      mutation.reset();
    }
  }
  return {
    run,
    error,
    getError: () => lastError.current,
    pending: mutation.isPending,
    clearError: () => setError(undefined),
  };
}
