import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChartNoAxesCombined,
  ChartPie,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Search,
  Users,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import {
  availableWidgets,
  addWidget,
  defaultLayout,
  moveSection,
  widgetNames,
} from '../../lib/dashboard-layout';
import { Badge, MerchantButton, Toggle } from './Primitives';
import type {
  DashboardSection,
  MerchantView,
  SectionId,
} from '../../types/dashboard';
export function CustomizeDashboard({
  layout,
  view,
  onSave,
  onClose,
}: {
  layout: DashboardSection[];
  view: MerchantView;
  onSave: (layout: DashboardSection[]) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => structuredClone(layout));
  const [expanded, setExpanded] = useState<SectionId | null>('revenue'),
    [filter, setFilter] = useState('All'),
    [search, setSearch] = useState(''),
    [dragged, setDragged] = useState<SectionId | null>(null);
  const changes = draft.reduce(
    (count, section, index) =>
      count +
      (JSON.stringify(section) !== JSON.stringify(layout[index]) ? 1 : 0),
    Math.max(0, layout.length - draft.length),
  );
  const available = availableWidgets.filter(
    (item) =>
      (filter === 'All' || item.category === filter) &&
      widgetNames[item.id].toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <Modal
      title="Customize dashboard"
      description="Show, hide and reorder sections and widgets. Changes apply only to your dashboard."
      onClose={onClose}
      className="md-customize-modal"
    >
      <div className="md-customize-content">
        <section className="md-customize-sections">
          <header>
            <h3>Your sections</h3>
            <span>Drag to reorder</span>
          </header>
          <ol>
            {draft.map((section, index) => (
              <li
                key={section.id}
                data-expanded={expanded === section.id}
                draggable
                onDragStart={(event) => {
                  setDragged(section.id);
                  event.dataTransfer.setData('text/plain', section.id);
                }}
                onDragEnd={() => setDragged(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (!dragged || dragged === section.id) return;
                  setDraft((current) => {
                    const next = current.filter((item) => item.id !== dragged),
                      moving = current.find((item) => item.id === dragged)!;
                    next.splice(index, 0, moving);
                    return next;
                  });
                  setDragged(null);
                }}
              >
                <div className="md-section-editor-row">
                  <GripVertical
                    size={18}
                    className="md-drag-handle"
                    aria-hidden="true"
                  />
                  <span>{section.label}</span>
                  <Badge>
                    {section.widgets.length}{' '}
                    {section.widgets.length === 1 ? 'widget' : 'widgets'}
                  </Badge>
                  <div className="md-reorder-buttons">
                    <button
                      type="button"
                      aria-label={`Move ${section.label} up`}
                      disabled={index === 0}
                      onClick={() =>
                        setDraft((current) =>
                          moveSection(current, section.id, -1),
                        )
                      }
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${section.label} down`}
                      disabled={index === draft.length - 1}
                      onClick={() =>
                        setDraft((current) =>
                          moveSection(current, section.id, 1),
                        )
                      }
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="md-icon-button md-expand-widgets"
                    aria-label={`Edit ${section.label} widgets`}
                    aria-expanded={expanded === section.id}
                    onClick={() =>
                      setExpanded(expanded === section.id ? null : section.id)
                    }
                  >
                    {expanded === section.id ? (
                      <ChevronUp size={20} />
                    ) : (
                      <ChevronDown size={20} />
                    )}
                  </button>
                  <Toggle
                    label={`Show ${section.label}`}
                    checked={section.enabled}
                    onChange={(enabled) =>
                      setDraft((current) =>
                        current.map((item) =>
                          item.id === section.id ? { ...item, enabled } : item,
                        ),
                      )
                    }
                  />
                </div>
                {expanded === section.id && (
                  <ul className="md-widget-list">
                    {section.widgets.map((widget) => (
                      <li key={widget}>
                        <GripVertical size={16} />
                        <span>{widgetNames[widget]}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${widgetNames[widget]}`}
                          onClick={() =>
                            setDraft((current) =>
                              current.map((item) =>
                                item.id === section.id
                                  ? {
                                      ...item,
                                      widgets: item.widgets.filter(
                                        (id) => id !== widget,
                                      ),
                                    }
                                  : item,
                              ),
                            )
                          }
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                    {section.widgets.length === 0 && (
                      <li>No widgets. Add a widget or reset to default.</li>
                    )}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>
        <section className="md-add-widgets">
          <h3>Add widgets</h3>
          <label className="md-widget-search">
            <Search size={20} />
            <input
              aria-label="Search widgets"
              placeholder="Search widgets"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div
            className="md-widget-filters"
            role="group"
            aria-label="Widget categories"
          >
            {['All', 'Sales', 'Bookings', 'CRM', 'Payments', 'Support'].map(
              (category) => (
                <button
                  type="button"
                  key={category}
                  aria-pressed={filter === category}
                  onClick={() => setFilter(category)}
                >
                  {category}
                </button>
              ),
            )}
          </div>
          <div className="md-widget-catalog">
            {available.map((widget, index) => {
              const added = draft.some(
                (section) =>
                  section.enabled && section.widgets.includes(widget.id),
              );
              const Icon =
                widget.id === 'calendar'
                  ? CalendarDays
                  : widget.id === 'conversion-store'
                    ? ChartNoAxesCombined
                    : widget.id === 'segments'
                      ? ChartPie
                      : Users;
              return (
                <article key={widget.id}>
                  <span
                    className="md-widget-icon"
                    data-tone={
                      ['positive', 'info', 'warning', 'negative'][index % 4]
                    }
                  >
                    <Icon size={22} />
                  </span>
                  <div>
                    <h4>{widgetNames[widget.id]}</h4>
                    <p>
                      {widget.description} · {widget.category}
                    </p>
                  </div>
                  <MerchantButton
                    disabled={added}
                    aria-label={`${added ? 'Added' : 'Add'} ${widgetNames[widget.id]}`}
                    onClick={() =>
                      setDraft((current) =>
                        addWidget(current, widget.id, widget.section),
                      )
                    }
                  >
                    {added ? 'Added' : 'Add'}
                  </MerchantButton>
                </article>
              );
            })}
            {available.length === 0 && (
              <p className="md-widget-empty">No matching widgets.</p>
            )}
          </div>
        </section>
      </div>
      <footer className="md-customize-footer">
        <button type="button" onClick={() => setDraft(defaultLayout(view))}>
          Reset to default
        </button>
        <span aria-live="polite">
          {changes} unsaved {changes === 1 ? 'change' : 'changes'}
        </span>
        <MerchantButton onClick={onClose}>Cancel</MerchantButton>
        <MerchantButton variant="primary" onClick={() => onSave(draft)}>
          Save layout
        </MerchantButton>
      </footer>
    </Modal>
  );
}
