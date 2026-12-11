import { useCallback, useId, useRef, useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';

export function ProfileSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option…',
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(400);
  const anchor = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="amp-field">
      <label id={id}>{label}</label>
      <button
        type="button"
        className="amp-select"
        aria-labelledby={id}
        ref={anchor}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          setWidth(event.currentTarget.getBoundingClientRect().width);
          setOpen((value) => !value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setWidth(e.currentTarget.getBoundingClientRect().width);
            setOpen(true);
          }
        }}
      >
        <span data-placeholder={!value}>{value || placeholder}</span>
        <ChevronsUpDown size={20} aria-hidden />
      </button>
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title={label}
          onClose={close}
          width={width}
          menu
          className="aml-popover aml-options amp-select-options"
        >
          {options.map((option) => (
            <button
              type="button"
              key={option}
              role="menuitemradio"
              aria-checked={option === value}
              onClick={() => {
                onChange(option);
                close();
              }}
            >
              {option}
              <Check
                size={18}
                aria-hidden
                style={{ visibility: option === value ? 'visible' : 'hidden' }}
              />
            </button>
          ))}
        </AnchoredPopover>
      )}
    </div>
  );
}
