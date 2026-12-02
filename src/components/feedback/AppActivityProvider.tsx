import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { createPortal } from 'react-dom';
import { ActivityContext } from '@/lib/activity/activity-context';
import { ActivityStore } from '@/lib/activity/activity-store';
import { Spinner } from './Spinner';
import '@/styles/activity.css';

export function AppActivityProvider({ children }: PropsWithChildren) {
  const [store] = useState(() => new ActivityStore());
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return (
    <ActivityContext value={store}>
      <div
        className="app-content"
        inert={state.count > 0}
        aria-busy={state.count > 0 || undefined}
      >
        {children}
      </div>
      {state.count > 0 && <ActivityOverlay label={state.label} />}
    </ActivityContext>
  );
}
function ActivityOverlay({ label }: { label: string }) {
  const dialog = useRef<HTMLDivElement>(null);
  const title = useId();
  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') event.preventDefault();
    };
    const focus = (event: FocusEvent) => {
      if (
        event.target instanceof Node &&
        !dialog.current?.contains(event.target)
      )
        dialog.current?.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', keydown);
    document.addEventListener('focusin', focus);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('focusin', focus);
      document.body.style.overflow = overflow;
      const target = previous?.isConnected
        ? previous
        : document.querySelector<HTMLElement>('main[tabindex]');
      target?.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div className="app-loading-backdrop" data-testid="app-loading-backdrop">
      <div
        ref={dialog}
        className="app-loading-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title}
        tabIndex={-1}
      >
        <div className="app-loading-mark">
          <Spinner />
          <span>Z</span>
        </div>
        <p id={title} role="status" aria-live="polite">
          {label}
        </p>
        <span className="app-loading-caption">Please wait a moment</span>
      </div>
    </div>,
    document.body,
  );
}
