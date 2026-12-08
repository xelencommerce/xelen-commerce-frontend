import { useCallback, useRef, useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
export function MerchantMultiSelect({
  label,
  values,
  selected,
  onChange,
  allLabel,
}: {
  label: string;
  values: { value: string; label: string }[];
  selected: string[];
  onChange: (values: string[]) => void;
  allLabel?: string;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="aml-multi-select">
      <button
        ref={anchor}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>
          {allLabel && selected.length === values.length
            ? allLabel
            : `${selected.length} selected`}
        </span>
        <ChevronsUpDown size={22} aria-hidden />
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title={`${label} options`}
          menu
          portal={false}
          width={358}
          onClose={close}
          className="aml-popover aml-options"
        >
          {values.map((option) => (
            <button
              type="button"
              key={option.value}
              role="menuitemcheckbox"
              aria-checked={selected.includes(option.value)}
              onClick={() =>
                onChange(
                  selected.includes(option.value)
                    ? selected.filter((value) => value !== option.value)
                    : [...selected, option.value],
                )
              }
            >
              <span
                className="aml-option-check"
                data-selected={selected.includes(option.value)}
              >
                <Check size={16} aria-hidden />
              </span>
              {option.label}
            </button>
          ))}
        </AnchoredPopover>
      )}
    </div>
  );
}
