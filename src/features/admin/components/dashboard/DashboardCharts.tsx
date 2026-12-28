import { useId, useRef, useState } from 'react';
import { compactMoney, money } from '../../lib/dashboard-format';
import type { DashboardSnapshot } from '../../types/dashboard';

export function GmvLineChart({
  points,
  reference = false,
}: {
  points: DashboardSnapshot['gmvTrend'];
  reference?: boolean;
}) {
  const gradient = useId();
  const [active, setActive] = useState(() =>
    reference ? Math.max(0, points.length - 1) : 0,
  );
  const [inspecting, setInspecting] = useState(false);
  const refs = useRef<(SVGCircleElement | null)[]>([]);
  const selected = points[Math.min(active, points.length - 1)];
  const max = reference
    ? 4500
    : Math.max(1, ...points.map((point) => point.value)) * 1.12;
  const coordinate = (index: number) => ({
    x:
      (reference ? 28 : 60) +
      (index / Math.max(1, points.length - 1)) * (reference ? 692 : 620),
    y:
      (reference ? 310 : 200) -
      ((points[index]?.value ?? 0) / max) * (reference ? 270 : 170),
  });
  let path = points
    .map(
      (_, index) =>
        `${index ? 'L' : 'M'}${coordinate(index).x},${coordinate(index).y}`,
    )
    .join(' ');
  if (reference && points.length) {
    const positions = points.map((_, index) => coordinate(index));
    path = `M${positions[0]!.x},${positions[0]!.y}`;
    for (let i = 0; i < positions.length - 1; i++) {
      const a = positions[Math.max(0, i - 1)]!,
        b = positions[i]!,
        c = positions[i + 1]!,
        d = positions[Math.min(positions.length - 1, i + 2)]!;
      path += ` C${b.x + (c.x - a.x) / 6},${b.y + (c.y - a.y) / 6} ${c.x - (d.x - b.x) / 6},${c.y - (d.y - b.y) / 6} ${c.x},${c.y}`;
    }
  }
  return (
    <div
      className={`dashboard-line-chart${reference ? ' dashboard-line-chart--reference' : ''}`}
      data-inspecting={inspecting}
      onMouseLeave={() => setInspecting(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setInspecting(false);
      }}
    >
      <svg
        viewBox={reference ? '0 0 720 360' : '0 0 720 238'}
        preserveAspectRatio={reference ? 'none' : undefined}
        role="group"
        aria-label="Platform GMV chart. Use arrow keys to inspect values."
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#3cb46e" stopOpacity=".18" />
            <stop offset="1" stopColor="#3cb46e" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((step) => (
          <g key={step} aria-hidden="true">
            <line
              x1={reference ? 28 : 60}
              x2={reference ? 720 : 680}
              y1={(reference ? 40 : 30) + (step * (reference ? 270 : 170)) / 3}
              y2={(reference ? 40 : 30) + (step * (reference ? 270 : 170)) / 3}
              stroke="#e4e4e4"
              strokeDasharray="3 5"
            />
            {!reference && (
              <text x={48} y={34 + (step * 170) / 3} textAnchor="end">
                {compactMoney(max * (1 - step / 3))}
              </text>
            )}
          </g>
        ))}
        {points.length > 0 && (
          <>
            <path
              d={`${path} L${reference ? 720 : 680},${reference ? 310 : 200} L${reference ? 28 : 60},${reference ? 310 : 200} Z`}
              fill={`url(#${gradient})`}
              aria-hidden="true"
            />
            <path
              d={path}
              fill="none"
              stroke="#259d5a"
              strokeWidth="2.5"
              strokeLinejoin="round"
              aria-hidden="true"
            />
            {points.map((point, index) => (
              <circle
                key={point.label}
                ref={(node) => {
                  refs.current[index] = node;
                }}
                cx={coordinate(index).x}
                cy={coordinate(index).y}
                r={index === active ? 5 : 9}
                fill={index === active ? '#259d5a' : 'transparent'}
                tabIndex={index === active ? 0 : -1}
                role="button"
                aria-label={`${point.label}: ${money(point.value)}`}
                onFocus={() => {
                  setActive(index);
                  setInspecting(true);
                }}
                onMouseEnter={() => {
                  setActive(index);
                  setInspecting(true);
                }}
                onClick={() => setActive(index)}
                onKeyDown={(event) => {
                  let next: number;
                  if (event.key === 'ArrowRight')
                    next = Math.min(points.length - 1, index + 1);
                  else if (event.key === 'ArrowLeft')
                    next = Math.max(0, index - 1);
                  else if (event.key === 'Home') next = 0;
                  else if (event.key === 'End') next = points.length - 1;
                  else return;
                  event.preventDefault();
                  setActive(next);
                  refs.current[next]?.focus();
                }}
              />
            ))}
            {!reference &&
              points
                .filter(
                  (_, index) =>
                    index === 0 ||
                    index === points.length - 1 ||
                    index === Math.floor(points.length / 2),
                )
                .map((point) => (
                  <text
                    key={point.label}
                    x={coordinate(points.indexOf(point)).x}
                    y="228"
                    textAnchor="middle"
                    aria-hidden="true"
                  >
                    {point.label}
                  </text>
                ))}
          </>
        )}
      </svg>
      {reference && (
        <>
          <div className="dashboard-chart-y-labels" aria-hidden="true">
            {['4.5k', '3k', '1.5k', '0'].map((label, index) => (
              <span
                key={label}
                style={{ top: `${((40 + index * 90) / 360) * 100}%` }}
              >
                {label}
              </span>
            ))}
          </div>
          {points.length > 0 && (
            <div className="dashboard-chart-x-labels" aria-hidden="true">
              {[
                'Mon 18',
                'Tue 19',
                'Wed 20',
                'Thu 21',
                'Fri 22',
                'Sat 23',
                'Sun 24',
              ].map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          )}
        </>
      )}
      <p className="dashboard-chart-reading">
        {selected
          ? `${selected.label} · ${money(selected.value)}`
          : 'No GMV data for this period'}
      </p>
    </div>
  );
}

export function PaymentDonut({
  segments,
}: {
  segments: DashboardSnapshot['paymentDistribution'];
}) {
  const [selected, setSelected] = useState(0);
  const segment = segments[selected];
  const counted = segments.some((item) => item.count !== undefined);
  const radius = counted ? 70 : 66;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="dashboard-payment-donut">
      <div className="dashboard-donut-visual">
        <svg
          viewBox="0 0 180 180"
          role="img"
          aria-label={`Payment health: ${segments.map((item) => `${item.label} ${item.value}%`).join(', ')}`}
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={counted ? '#fff' : '#f1f1f1'}
            strokeWidth="20"
          />
          {segments.map((item, index) => {
            const before = segments
              .slice(0, index)
              .reduce((sum, value) => sum + value.value, 0);
            return (
              <circle
                key={item.label}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={
                  item.tone === 'positive'
                    ? '#3cb46e'
                    : item.tone === 'info'
                      ? '#355dbc'
                      : item.tone === 'warning'
                        ? '#e5ae42'
                        : '#e15b5b'
                }
                strokeWidth={20}
                strokeLinecap="round"
                strokeDasharray={`${Math.max(0, (item.value / 100) * circumference - (item.count === undefined ? 3 : 28))} ${circumference}`}
                strokeDashoffset={
                  (-before / 100) * circumference - (counted ? 14 : 0)
                }
                transform="rotate(-90 90 90)"
              />
            );
          })}
          {counted && (
            <circle
              cx="90"
              cy="90"
              r="49"
              fill="#f8f8f8"
              stroke="#e4e4e4"
              strokeDasharray="3 3"
            />
          )}
        </svg>
        <div>
          <strong>{segment?.value}%</strong>
          <span>{segment?.label}</span>
        </div>
      </div>
      <div className="dashboard-donut-legend">
        {segments.map((item, index) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <span data-tone={item.tone} />
            {item.label}
            <strong>
              {item.count === undefined
                ? `${item.value}%`
                : `${item.count} (${money(item.amount ?? 0)})`}
            </strong>
          </button>
        ))}
      </div>
    </div>
  );
}
