import { useCallback, useRef, useState } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { CustomerPopover } from './CustomerPopover';
import type { SegmentRule } from '../types/customer';
export function CustomerRuleSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SegmentRule;
  onChange: (value: SegmentRule) => void;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="customer-rule-button"
        data-empty={!value}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{value || 'Rule'}</span>
        <ChevronsUpDown size={20} />
      </button>
      {open && (
        <CustomerPopover
          anchor={anchor}
          title={`${label} options`}
          width={240}
          menu
          portal={false}
          align="start"
          onClose={close}
          className="customer-rule-options"
        >
          {(['Spent over', 'Purchased category', 'Inactive for'] as const).map(
            (rule) => (
              <button
                key={rule}
                type="button"
                role="menuitemradio"
                aria-checked={value === rule}
                onClick={() => {
                  onChange(rule);
                  close();
                }}
              >
                {rule}
              </button>
            ),
          )}
        </CustomerPopover>
      )}
    </>
  );
}
