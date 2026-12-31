import { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { invitationCountries } from '../../data/merchant-invitation';
import type { Region } from './regions';
type Props = {
  action: string;
  person?: string[] | undefined;
  region?: Region | undefined;
  regions: Region[];
  people: string[][];
  roles: string[];
  close: () => void;
  save: (row: string[], countries: string[], target: string) => void;
};
export function AccessDialog({
  action,
  person,
  region,
  regions,
  people,
  roles,
  close,
  save,
}: Props) {
  const moving = action === 'Reassign Countries';
  const area = action.includes('Region') || moving;
  const inviting = action.startsWith('Invite ');
  const editing = action.startsWith('Edit ');
  const [name, setName] = useState(region?.name ?? person?.[0] ?? '');
  const [email, setEmail] = useState(person?.[1] ?? '');
  const [role, setRole] = useState(person?.[2] ?? '');
  const [choices, setChoices] = useState<string[]>(
    moving ? [] : (region?.countries ?? person?.[3]?.split(', ') ?? []),
  );
  const [target, setTarget] = useState('');
  const [term, setTerm] = useState('');
  const [error, setError] = useState('');
  const fields = area || inviting || editing;
  const candidates = moving
    ? region!.countries
    : [
        ...(!area ? ['All regions', ...regions.map((r) => r.name)] : []),
        ...invitationCountries.map((c) => c.label),
      ];
  const list = candidates.filter((c) =>
    c.toLowerCase().includes(term.trim().toLowerCase()),
  );
  const isSelf = person === people[0];
  const sole =
    person?.[2] === roles[0] &&
    person?.[4] === 'Active' &&
    people.filter((p) => p[2] === roles[0] && p[4] === 'Active').length === 1;
  const protectedAccount = isSelf || sole;
  const confirm = inviting
    ? 'Send Invitation'
    : editing
      ? 'Save Changes'
      : moving
        ? 'Reassign'
        : action;
  const warning = regions.filter(
    (r) => r !== region && r.countries.some((c) => choices.includes(c)),
  );
  function toggle(value: string) {
    setChoices((current) =>
      current.includes(value)
        ? current.filter((x) => x !== value)
        : value === 'All regions'
          ? [value]
          : [...current.filter((x) => x !== 'All regions'), value],
    );
  }
  return (
    <Modal
      title={action}
      onClose={close}
      className="ws-modal"
      initialFocus="dialog"
    >
      <form
        className="ws-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (fields && (!name.trim() || !choices.length))
            return setError(
              area
                ? 'Enter a region name and select countries.'
                : 'Enter a name and assign access.',
            );
          if (
            area &&
            !moving &&
            regions.some(
              (r) =>
                r !== region &&
                r.name.toLowerCase() === name.trim().toLowerCase(),
            )
          )
            return setError('A region with this name already exists.');
          if (
            inviting &&
            people.some(
              (p) => p[1]?.toLowerCase() === email.trim().toLowerCase(),
            )
          )
            return setError('This email is already in use.');
          if (
            protectedAccount &&
            (action === 'Deactivate' || role !== person?.[2])
          )
            return;
          save(
            [
              name.trim(),
              email.trim(),
              role,
              choices.join(', '),
              person?.[4] ?? 'Invited',
              person?.[5] ?? '–',
            ],
            choices,
            target,
          );
        }}
      >
        {fields ? (
          <>
            {!area && (
              <label className="ws-field">
                Email
                <input
                  type="email"
                  placeholder="name@company.com"
                  required
                  disabled={editing}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            {moving ? (
              <p>Current region · {region!.name}</p>
            ) : (
              <label className="ws-field">
                {area ? 'Region name' : 'Full name'}
                <input
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={area ? 'Enter region name' : 'Enter full name'}
                />
              </label>
            )}
            {!area && (
              <label className="ws-field">
                Role
                <select
                  required
                  disabled={protectedAccount}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="">Select a role</option>
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="ws-field">
              {area
                ? moving
                  ? 'Countries to move'
                  : 'Countries'
                : 'Assigned regions'}{' '}
              · {choices.length} selected
              <input
                type="search"
                placeholder={
                  area
                    ? 'Search countries...'
                    : 'Search regions or countries...'
                }
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <div className="ws-checklist">
              {list.map((c) => (
                <label key={c} className="ws-check">
                  <input
                    type="checkbox"
                    checked={choices.includes(c)}
                    onChange={() => toggle(c)}
                  />
                  {c}
                  {area &&
                    !moving &&
                    regions.find((r) => r !== region && r.countries.includes(c))
                      ?.name &&
                    ' · ' + regions.find((r) => r.countries.includes(c))?.name}
                </label>
              ))}
              {!list.length && 'No matches found.'}
            </div>
            {area && !moving && warning.length > 0 && (
              <p>
                These countries will move from{' '}
                {warning.map((r) => r.name).join(', ')}. A country can belong to
                one region only.
              </p>
            )}
            {moving && (
              <label className="ws-field">
                Move to
                <select
                  required
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                >
                  <option value="">Select a region</option>
                  {regions
                    .filter((r) => r !== region)
                    .map((r) => (
                      <option key={r.name}>{r.name}</option>
                    ))}
                </select>
              </label>
            )}
          </>
        ) : (
          <p>
            {action} {name}?
          </p>
        )}
        {protectedAccount && (editing || action === 'Deactivate') && (
          <p>
            {isSelf
              ? 'You can’t deactivate your own account or change your own role.'
              : 'Assign another ' + roles[0] + ' before changing this account.'}
          </p>
        )}
        {error && (
          <span role="alert" className="ws-error">
            {error}
          </span>
        )}
        <small>
          {inviting || action.includes('Invitation')
            ? 'Local preview only. No email will be sent.'
            : 'Changes apply to this view only.'}
        </small>
        <footer className="ws-footer">
          <button type="button" className="ws-btn" onClick={close}>
            Cancel
          </button>
          <button
            className="ws-btn primary"
            disabled={protectedAccount && action === 'Deactivate'}
          >
            {confirm}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
