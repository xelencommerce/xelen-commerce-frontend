import { useCallback, useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { AddMerchantSelect } from '../AddMerchantSelect';
import { invitationCountries } from '../../../data/merchant-invitation';
import '../../../styles/add-merchant.css';
import '@/components/common/workspace.css';
export function CountryRow() {
  const [country, setCountry] = useState('GB');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const close = useCallback(() => setOpen(false), []);
  const current = invitationCountries.find((c) => c.value === country)!;
  return (
    <div>
      <dt>Country</dt>
      <dd>
        {current.label}{' '}
        <button
          className="amp-text-button"
          aria-label="Change Country"
          onClick={() => {
            setSelected('');
            setOpen(true);
          }}
        >
          Change
        </button>
      </dd>
      {open && (
        <Modal
          title="Change Country"
          className="ws-modal"
          description="Correct the country this merchant registered with."
          initialFocus="dialog"
          onClose={close}
        >
          <div className="ws-form">
            <p className="plan-info">
              The country decides which Super Admins can see this merchant. You
              may lose access after the change.
            </p>
            <div className="ws-field">
              Current country<strong>{current.label}</strong>
              <small>
                {country === 'GB'
                  ? 'Selected at sign-up'
                  : 'Changed in this preview'}
              </small>
            </div>
            <AddMerchantSelect
              label="New country"
              value={selected}
              onChange={setSelected}
              options={invitationCountries}
              placeholder="Select a country"
            />
            <small>Changes apply to this preview only.</small>
            <div className="ws-footer">
              <button className="ws-btn" onClick={close}>
                Cancel
              </button>
              <button
                className="ws-btn primary"
                disabled={!selected || selected === country}
                onClick={() => {
                  setCountry(selected);
                  close();
                }}
              >
                Change Country
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
