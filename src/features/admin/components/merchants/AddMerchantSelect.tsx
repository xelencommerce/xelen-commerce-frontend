import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import chevron from '@/assets/icons/add-merchant/select-chevron.svg';
import searchIcon from '@/assets/icons/add-merchant/search.svg';
import phoneChevron from '@/assets/icons/add-merchant/phone-chevron.svg';

export function AddMerchantSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  help,
  compact = false,
  disabled = false,
}: {
  label: string;
  value: string;
  options: readonly {
    value: string;
    label: string;
    flag?: string | undefined;
    flagEmoji?: string;
    selectedLabel?: string;
    searchText?: string;
  }[];
  onChange: (value: string) => void;
  placeholder?: string;
  help?: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [width, setWidth] = useState(452);
  const close = useCallback(() => setOpen(false), []);
  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) =>
    `${o.label} ${o.value} ${o.searchText ?? ''}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => search.current?.focus(), 0);
      return () => clearTimeout(timer);
    }
  }, [open]);
  return (
    <div className={`am-field${compact ? ' am-phone-country' : ''}`}>
      {!compact && <label id={id}>{label}</label>}
      <button
        ref={anchor}
        type="button"
        disabled={disabled}
        className="am-select"
        aria-label={compact ? label : undefined}
        aria-labelledby={compact ? undefined : id}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-describedby={help ? `${id}-help` : undefined}
        data-empty={!value}
        onClick={(e) => {
          setWidth(
            compact ? 280 : e.currentTarget.getBoundingClientRect().width,
          );
          setQuery('');
          setOpen((v) => !v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setWidth(
              compact ? 280 : e.currentTarget.getBoundingClientRect().width,
            );
            setOpen(true);
          }
        }}
      >
        <span>{selected?.selectedLabel ?? selected?.label ?? placeholder}</span>
        <img src={compact ? phoneChevron : chevron} alt="" />
      </button>
      {help && (
        <p id={`${id}-help`} className="am-help">
          {help}
        </p>
      )}
      {open && (
        <AnchoredPopover
          anchor={anchor}
          title={`${label} options`}
          width={width}
          menu
          portal={false}
          onClose={close}
          className={`am-options${options.some((o) => o.flag) ? ' am-options--countries' : ''}`}
        >
          <label className="am-search">
            <img src={searchIcon} alt="" />
            <input
              ref={search}
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder="Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  e.stopPropagation();
                  const panel = e.currentTarget.closest(
                    '[data-anchored-popover]',
                  );
                  const items = panel?.querySelectorAll<HTMLButtonElement>(
                    '[role="menuitemradio"]',
                  );
                  (e.key === 'ArrowDown'
                    ? items?.[0]
                    : items?.[items.length - 1]
                  )?.focus();
                }
              }}
            />
          </label>
          <div className="am-options-list">
            {filtered.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={value === option.value}
                onClick={() => {
                  onChange(option.value);
                  close();
                }}
              >
                {option.flag ? (
                  <img src={option.flag} alt="" />
                ) : option.flagEmoji ? (
                  <span className="am-country-flag" aria-hidden="true">
                    {option.flagEmoji}
                  </span>
                ) : null}
                <span>{option.label}</span>
              </button>
            ))}
            {!filtered.length && (
              <p className="am-empty-options">No matches found.</p>
            )}
          </div>
        </AnchoredPopover>
      )}
    </div>
  );
}
