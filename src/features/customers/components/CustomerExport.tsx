import { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { CustomerButton, CustomerCheck } from './CustomerUi';
import {
  exportCustomerFile,
  type ExportSections,
} from '../lib/customer-export';
import type { Customer } from '../types/customer';
export function CustomerExport({
  customers,
  onClose,
  onDone,
}: {
  customers: Customer[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [sections, setSections] = useState<ExportSections>({
    details: true,
    financial: true,
    segments: false,
  });
  const [format, setFormat] = useState<'CSV' | 'PDF'>('PDF'),
    [email, setEmail] = useState(''),
    [period, setPeriod] = useState('2027-07'),
    [error, setError] = useState('');
  const available = Object.values(sections).some(Boolean);
  return (
    <Modal
      title="Export customer database"
      description="Full financial summary, customer rankings, spent totals etc."
      onClose={onClose}
      className="customer-export-modal"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setError('');
          if (email.trim()) {
            setError(
              'Email delivery is not available yet. Clear the address to download CSV or print a sample PDF. No email was sent.',
            );
            return;
          }
          const rows =
            period === 'all'
              ? customers
              : customers.filter((customer) =>
                  customer.lastPurchase.startsWith(period),
                );
          try {
            exportCustomerFile(rows, sections, format);
            onDone(
              format === 'CSV'
                ? 'Sample CSV downloaded. No customer records were changed.'
                : 'Sample report opened. Choose Save as PDF in the print dialog.',
            );
            onClose();
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : 'The sample export could not be opened.',
            );
          }
        }}
      >
        <label>
          Date range
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          >
            <option value="2027-07">July 2027</option>
            <option value="2027-06">June 2027</option>
            <option value="all">All Dates</option>
          </select>
        </label>
        <fieldset>
          <legend>Include sections</legend>
          {(
            [
              ['details', 'Customer Details'],
              ['financial', 'Financial Summary'],
              ['segments', 'Assigned Segment'],
            ] as const
          ).map(([key, label]) => (
            <label className="customer-export-check" key={key}>
              <CustomerCheck
                label={label}
                checked={sections[key]}
                onChange={(value) =>
                  setSections((current) => ({ ...current, [key]: value }))
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Export format</legend>
          {(['CSV', 'PDF'] as const).map((value) => (
            <label
              className="customer-export-format"
              data-selected={format === value}
              key={value}
            >
              <input
                type="radio"
                name="format"
                value={value}
                checked={format === value}
                onChange={() => setFormat(value)}
              />
              <span>{value}</span>
            </label>
          ))}
        </fieldset>
        <label>
          Send to email
          <input
            type="email"
            maxLength={320}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError('');
            }}
            placeholder="Enter your email"
          />
        </label>
        <p className="sr-only">
          Leave empty for a local sample export. PDF uses the print dialog;
          email delivery is not connected.
        </p>
        {error && (
          <p role="alert" className="customer-error">
            {error}
          </p>
        )}
        <footer>
          <CustomerButton onClick={onClose}>Cancel</CustomerButton>
          <CustomerButton
            type="submit"
            variant="primary"
            disabled={!available || !customers.length}
          >
            Export
          </CustomerButton>
        </footer>
      </form>
    </Modal>
  );
}
