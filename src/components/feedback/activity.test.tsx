import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { useAppActivity } from '@/hooks/use-app-activity';
import type { ActivityStore } from '@/lib/activity/activity-store';
import { AppActivityProvider } from './AppActivityProvider';
import { BlockingActivity } from './BlockingActivity';
let store: ActivityStore;
function Harness() {
  const activity = useAppActivity();
  useEffect(() => {
    store = activity;
  }, [activity]);
  return <button onClick={() => activity.begin('Saving…')}>Submit</button>;
}
describe('application activity overlay', () => {
  it('covers the page, contains focus, counts overlapping operations and restores interaction', () => {
    render(
      <AppActivityProvider>
        <Harness />
      </AppActivityProvider>,
    );
    const button = screen.getByRole('button');
    button.focus();
    let first!: () => void;
    let second!: () => void;
    act(() => {
      first = store.begin('Saving…');
      second = store.begin('Opening…');
    });
    const dialog = screen.getByRole('dialog', { name: 'Opening…' });
    expect(dialog).toHaveFocus();
    expect(button.closest('.app-content')).toHaveAttribute('inert');
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(dialog).toHaveFocus();
    act(() => {
      second();
      second();
    });
    expect(screen.getByRole('dialog', { name: 'Saving…' })).toBeVisible();
    act(() => first());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button.closest('.app-content')).not.toHaveAttribute('inert');
    expect(button).toHaveFocus();
  });
  it('cleans up mounted loading operations under Strict Mode', () => {
    const view = render(
      <StrictMode>
        <AppActivityProvider>
          <Harness />
          <BlockingActivity label="Opening…" />
        </AppActivityProvider>
      </StrictMode>,
    );
    expect(store.getSnapshot().count).toBe(1);
    view.unmount();
    expect(store.getSnapshot().count).toBe(0);
    expect(document.body.style.overflow).not.toBe('hidden');
  });
});
