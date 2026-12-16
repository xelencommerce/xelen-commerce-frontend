import { useCallback, useRef, useState } from 'react';
import { MoreVertical, type LucideIcon } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';

export type PaymentMenuOption<Action extends string> = {
  action: Action;
  label: string;
  icon: LucideIcon;
};
export function PaymentRowMenu<Action extends string>({
  id,
  options,
  onAction,
}: {
  id: string;
  options: readonly PaymentMenuOption<Action>[];
  onAction: (action: Action) => void;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="ap-icon-button"
        aria-label={`Actions for ${id}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreVertical size={20} />
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title={`Actions for ${id}`}
          width={242}
          offset={0}
          onClose={close}
          menu
          className="ap-popover ap-row-menu"
        >
          {options.map(({ action, label, icon: Icon }) => (
            <button
              key={action}
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                onAction(action);
              }}
            >
              <Icon size={20} strokeWidth={1.5} aria-hidden />
              {label}
            </button>
          ))}
        </AnchoredPopover>
      )}
    </>
  );
}
