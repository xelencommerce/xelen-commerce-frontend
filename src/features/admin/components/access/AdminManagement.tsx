import photo0 from '@/assets/images/admin/admin-0.jpg';
import photo1 from '@/assets/images/admin/admin-1.png';
import photo2 from '@/assets/images/admin/admin-2.png';
import photo3 from '@/assets/images/admin/admin-3.png';
import photo4 from '@/assets/images/admin/admin-4.png';
import photo5 from '@/assets/images/admin/admin-5.png';
import photo6 from '@/assets/images/admin/admin-6.png';
import photo7 from '@/assets/images/admin/admin-7.png';
import { useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EllipsisVertical, Plus, Menu, Bell } from 'lucide-react';
import { AnchoredPopover } from '@/components/common/AnchoredPopover';
import { RecordsTable } from '@/components/common/RecordsTable';
import { AccessDialog } from './AccessDialog';
import { admins, regions, audit } from './directory';
import { RestrictedPreview } from './RestrictedPreview';
import { initialRegions, updateRegions, type Region } from './regions';

function RowMenu({
  name,
  items,
  choose,
}: {
  name: string;
  items: string[];
  choose: (action: string) => void;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        className="ws-icon"
        ref={anchor}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={'Actions for ' + name}
        onClick={() => setOpen(!open)}
      >
        <EllipsisVertical size={22} />
      </button>
      {open && (
        <AnchoredPopover
          menu
          title={'Actions for ' + name}
          width={218}
          anchor={anchor}
          onClose={close}
          className="ws-options"
        >
          {items.map((item) => (
            <button
              role="menuitem"
              key={item}
              onClick={() => {
                close();
                choose(item);
              }}
            >
              {item}
            </button>
          ))}
        </AnchoredPopover>
      )}
    </>
  );
}
const photos = [photo0, photo1, photo2, photo3, photo4, photo5, photo6, photo7];
const roles = ['Super Admin', 'Operations', 'Sales'];
type Dialog = { action: string; person?: string[]; region?: Region };
export function AdminManagement({ onMenu }: { onMenu: () => void }) {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'admins';
  const area = tab === 'regions',
    log = tab === 'audit',
    preview = tab === 'restricted';
  const [people, setPeople] = useState(admins.slice(1));
  const [areas, setAreas] = useState(initialRegions);
  const [history, setHistory] = useState(audit.slice(1));
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = useCallback(() => setDialog(null), []);
  function change(tab: string) {
    const next = new URLSearchParams(params);
    next.set('tab', tab);
    next.delete('section');
    next.delete('empty');
    setParams(next);
    setNotice('');
  }
  function save(row: string[], countries: string[], target: string) {
    if (!dialog) return;
    const { action, person, region } = dialog;
    if (region || action === 'Create Region') {
      setAreas(updateRegions(areas, region, row[0]!, countries, target));
      if (region && !target)
        setPeople(
          people.map((p) =>
            p.map((v, i) =>
              i === 3
                ? v
                    .split(', ')
                    .map((name) => (name === region.name ? row[0]! : name))
                    .join(', ')
                : v,
            ),
          ),
        );
    } else if (!person) setPeople([...people, row]);
    else if (action === 'Revoke Invitation')
      setPeople(people.filter((p) => p !== person));
    else if (action === 'Edit Admin')
      setPeople(people.map((p) => (p === person ? row : p)));
    else if (action === 'Reactivate' || action === 'Deactivate')
      setPeople(
        people.map((p) =>
          p === person
            ? p.map((v, i) =>
                i === 4
                  ? action === 'Reactivate'
                    ? 'Active'
                    : 'Deactivated'
                  : v,
              )
            : p,
        ),
      );
    setHistory([
      [
        new Date().toLocaleString('en-US'),
        'You',
        action,
        row[0]!,
        target || row[2] || countries.join(', '),
      ],
      ...history,
    ]);
    setNotice(action + ' · ' + row[0] + ' · Local preview only');
    close();
  }
  const regionRows = areas.map((r) => [
    r.name,
    r.countries.join(', '),
    r.merchants,
    String(people.filter((p) => p[3]?.split(', ').includes(r.name)).length),
    r.updated,
  ]);
  if (preview)
    return <RestrictedPreview exit={() => change('regions')} onMenu={onMenu} />;
  return (
    <div className="ws-page ws-directory">
      <header className="ws-heading">
        <button
          className="ws-mobile"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu />
        </button>
        <div>
          <h1>Admin Management</h1>
          <p>
            {area
              ? 'Group countries into regions and decide which admins can see them.'
              : 'Invite admins, manage their roles and regions, and control their access.'}
          </p>
        </div>
        {!log && (
          <button
            className="ws-btn primary"
            onClick={() =>
              setDialog({ action: area ? 'Create Region' : 'Invite Admin' })
            }
          >
            <Plus />
            {area ? 'Create Region' : 'Invite Admin'}
          </button>
        )}
        <Link
          className="ws-btn"
          to="/admin/notifications"
          aria-label="Notifications"
        >
          <Bell size={22} />
        </Link>
      </header>
      <nav className="ws-tabs" aria-label="Admin sections">
        {[
          ['admins', 'Admins'],
          ['regions', 'Regions'],
          ['audit', 'Audit Log'],
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => change(key!)}
          >
            {label}
          </button>
        ))}
      </nav>
      {notice && (
        <p role="status" className="ws-notice">
          {notice}
        </p>
      )}
      {log ? (
        <RecordsTable
          key="audit"
          title="Audit Log"
          description="Every change to admin accounts, who made it and when."
          columns={audit[0]!}
          rows={history}
          filter="Action"
        />
      ) : area ? (
        <RecordsTable
          key="regions"
          title="All Regions"
          description={
            areas.length +
            ' regions · ' +
            areas.reduce((n, r) => n + r.other + r.countries.length, 0) +
            ' countries'
          }
          placeholder="Search by region or country..."
          columns={regions[0]!}
          rows={regionRows}
          tools={
            <button className="ws-btn" onClick={() => change('restricted')}>
              Preview restricted view
            </button>
          }
          renderCell={(row, c) => {
            if (c !== 'Countries') return;
            const r = areas[regionRows.indexOf(row)]!;
            const extra = r.other + Math.max(0, r.countries.length - 3);
            return (
              <span title={row[1]}>
                {r.countries.slice(0, 3).join(', ')}
                {extra > 0 ? ' and ' + extra + ' more' : ''}
              </span>
            );
          }}
          actions={(row) => (
            <RowMenu
              name={row[0]!}
              items={['Edit Region', 'Reassign Countries']}
              choose={(action) =>
                setDialog({ action, region: areas[regionRows.indexOf(row)]! })
              }
            />
          )}
        />
      ) : (
        <RecordsTable
          key="admins"
          title="All Admins"
          tools={
            import.meta.env.DEV && (
              <Link
                className="ws-link"
                target="_blank"
                rel="noopener noreferrer"
                to="?preview=invitation"
              >
                Preview invitation
              </Link>
            )
          }
          description={people.length + ' admins'}
          placeholder="Search by name or email..."
          columns={admins[0]!}
          filter={['Role', 'Assigned regions', 'Status']}
          rows={people}
          renderCell={(p, col) => {
            if (col !== 'Name') return;
            const photo = photos[admins.findIndex((a) => a[1] === p[1]) - 1];
            return (
              <span className="ws-actions">
                {photo && (
                  <img
                    src={photo}
                    width={24}
                    height={24}
                    decoding="async"
                    className="ws-avatar"
                    alt=""
                  />
                )}
                {p[0]}
              </span>
            );
          }}
          actions={(person) => (
            <RowMenu
              name={person[0]!}
              items={
                person[4] === 'Invited'
                  ? ['Edit Admin', 'Resend Invitation', 'Revoke Invitation']
                  : [
                      'Edit Admin',
                      person[4] === 'Active' ? 'Deactivate' : 'Reactivate',
                    ]
              }
              choose={(action) => setDialog({ action, person })}
            />
          )}
        />
      )}
      {dialog && (
        <AccessDialog
          {...dialog}
          people={people}
          roles={roles}
          regions={areas}
          close={close}
          save={save}
        />
      )}
    </div>
  );
}
