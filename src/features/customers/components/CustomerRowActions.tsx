import { useCallback, useRef, useState } from 'react';
import { Eye, Download, Tags } from 'lucide-react';
import { Link } from 'react-router';
import { CustomerPopover } from './CustomerPopover';
import type { Customer } from '../types/customer';
import { useCustomerWorkspace } from '../lib/use-customer-workspace';
export function CustomerRowActions({
  customer,
  from,
  onExport,
  onTag,
}: {
  customer: Customer;
  from: string;
  onExport: () => void;
  onTag: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { basePath, readOnly } = useCustomerWorkspace();
  const anchor = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="md-icon-button"
        aria-label={`Actions for ${customer.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Eye size={20} />
      </button>
      {open && (
        <CustomerPopover
          anchor={anchor}
          title={`Actions for ${customer.name}`}
          width={242}
          onClose={close}
          menu
          className="customer-row-actions"
        >
          <Link
            role="menuitem"
            to={`${basePath}/${encodeURIComponent(customer.id)}`}
            state={{ from }}
            onClick={close}
          >
            <Eye size={20} />
            View
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={readOnly}
            onClick={() => {
              close();
              onExport();
            }}
          >
            <Download size={20} />
            Export Customer
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={readOnly}
            onClick={() => {
              close();
              onTag();
            }}
          >
            <Tags size={20} />
            Apply Segment Tag
          </button>
        </CustomerPopover>
      )}
    </>
  );
}
