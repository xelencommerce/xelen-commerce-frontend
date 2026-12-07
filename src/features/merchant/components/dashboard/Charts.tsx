import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ChartPoint, ChartSegment } from '../../types/dashboard';

function smooth(points: { x: number; y: number }[]): string {
  if (!points.length) return '';
  let path = `M${points[0]!.x},${points[0]!.y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)]!,
      b = points[i]!,
      c = points[i + 1]!,
      d = points[Math.min(points.length - 1, i + 2)]!;
    path += ` C${b.x + (c.x - a.x) / 6},${b.y + (c.y - a.y) / 6} ${c.x - (d.x - b.x) / 6},${c.y - (d.y - b.y) / 6} ${c.x},${c.y}`;
  }
  return path;
}
function useChartSize(defaultHeight: number) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 730, height: defaultHeight });
  useEffect(() => {
    const measure = () => {
      const element = container.current;
      if (!element?.clientWidth || !element.clientHeight) return;
      const width = element.clientWidth,
        height = element.clientHeight;
      setSize((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height },
      );
    };
    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    if (container.current) observer?.observe(container.current);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return { container, ...size };
}
export function LineChart({
  label,
  points,
  max = 10000,
  labels,
  color = 'green',
  percent = false,
  compact = false,
}: {
  label: string;
  points: ChartPoint[];
  max?: number;
  labels: string[];
  color?: 'green' | 'blue';
  percent?: boolean;
  compact?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const [selected, setSelected] = useState<number | null>(null);
  const [active, setActive] = useState(points.length - 1);
  const controls = useRef(new Map<number, SVGCircleElement>());
  const { container, width, height } = useChartSize(compact ? 168 : 240);
  const base = height - 32,
    top = 12;
  const left = 42,
    right = Math.max(left + 1, width - 10),
    plotWidth = right - left;
  const coordinates = points.map((point, i) => ({
    x: left + i * (plotWidth / Math.max(1, points.length - 1)),
    y: base - (point.value / max) * (base - top),
  }));
  const line = smooth(coordinates),
    stroke = color === 'blue' ? '#355dbc' : '#3cb46e';
  const activePoint = selected === null ? null : points[selected];
  function navigate(event: KeyboardEvent<SVGCircleElement>, index: number) {
    const next =
      event.key === 'ArrowRight'
        ? Math.min(points.length - 1, index + 1)
        : event.key === 'ArrowLeft'
          ? Math.max(0, index - 1)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? points.length - 1
              : undefined;
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
      setSelected(next);
      controls.current.get(next)?.focus();
    }
  }
  return (
    <div
      ref={container}
      className={`md-line-chart ${compact ? 'md-line-chart--compact' : ''}`}
      role="group"
      aria-label={label}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${label}. Use Tab and arrow keys to inspect sample points.`}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.11" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.11" />
          </linearGradient>
        </defs>
        {Array.from(
          { length: max === 300 || max === 6 ? 4 : 5 },
          (_, index) => index / (max === 300 || max === 6 ? 3 : 4),
        ).map((fraction) => (
          <g key={fraction} aria-hidden="true">
            <line
              x1="42"
              x2={right}
              y1={base - fraction * (base - top)}
              y2={base - fraction * (base - top)}
              stroke="#dedede"
              strokeDasharray="3 5"
            />
            <text x="0" y={base - fraction * (base - top) + 4}>
              {percent
                ? `${fraction * max}%`
                : fraction * max >= 1000
                  ? `${(fraction * max) / 1000}k`
                  : fraction * max}
            </text>
          </g>
        ))}
        <path
          d={`${line} L${right},${base} L42,${base} Z`}
          fill={`url(#${id})`}
        />
        <path d={line} fill="none" stroke={stroke} strokeWidth="2.2" />
        {points.map((point, i) => (
          <circle
            key={i}
            ref={(node) => {
              if (node) controls.current.set(i, node);
              else controls.current.delete(i);
            }}
            cx={coordinates[i]!.x}
            cy={coordinates[i]!.y}
            r={selected === i || i === points.length - 1 ? 4 : 5}
            fill={
              selected === i || i === points.length - 1 ? stroke : 'transparent'
            }
            stroke={selected === i || i === points.length - 1 ? '#fff' : 'none'}
            strokeWidth="2"
            role="button"
            tabIndex={active === i ? 0 : -1}
            aria-label={`${point.label}: ${point.value.toLocaleString('en-US')}${percent ? '%' : ''}`}
            onFocus={() => {
              setSelected(i);
              setActive(i);
            }}
            onBlur={() => setSelected(null)}
            onMouseEnter={() => setSelected(i)}
            onMouseLeave={() => setSelected(null)}
            onKeyDown={(event) => navigate(event, i)}
            onClick={() => {
              setActive(i);
              setSelected(i);
            }}
          />
        ))}
        {labels.map((text, i) => (
          <text
            key={text}
            x={left + i * (plotWidth / Math.max(1, labels.length - 1))}
            y={height - 4}
            textAnchor={
              i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'
            }
            aria-hidden="true"
          >
            {text}
          </text>
        ))}
      </svg>
      {activePoint && (
        <output className="md-chart-tooltip">
          {activePoint.label} · {activePoint.value.toLocaleString('en-US')}
          {percent ? '%' : ''}
        </output>
      )}
    </div>
  );
}
export function BarChart({
  label,
  points,
  max = 4500,
  compact = false,
}: {
  label: string;
  points: ChartPoint[];
  max?: number;
  compact?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const { container, width, height } = useChartSize(compact ? 168 : 264);
  const left = compact ? 0 : 34,
    base = height - 28,
    plot = base - 12,
    plotWidth = width - left;
  return (
    <div
      ref={container}
      className={`md-bar-chart ${compact ? 'md-bar-chart--compact' : ''}`}
      role="group"
      aria-label={label}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${label}. Sample values.`}
      >
        {!compact &&
          [0, 1500, 3000, 4500].map((value) => (
            <g key={value} aria-hidden="true">
              <text x="0" y={base + 4 - (value / max) * plot}>
                {value === 0 ? '0' : `${value / 1000}k`}
              </text>
              <line
                x1="34"
                x2={width}
                y1={base - (value / max) * plot}
                y2={base - (value / max) * plot}
                stroke="#e4e4e4"
                strokeDasharray="3 5"
              />
            </g>
          ))}
        {points.map((point, i) => {
          return (
            <g key={point.label}>
              <rect
                x={left + i * (plotWidth / points.length)}
                y={base - (point.value / max) * plot}
                width={Math.max(1, plotWidth / points.length - 8)}
                height={(point.value / max) * plot}
                rx="4"
                fill={i === points.length - 1 ? '#3cb46e' : '#e4e4e4'}
                tabIndex={0}
                role="button"
                aria-label={`${point.label}: ${point.value}`}
                onFocus={() => setSelected(i)}
                onBlur={() => setSelected(null)}
                onMouseEnter={() => setSelected(i)}
                onMouseLeave={() => setSelected(null)}
              />
              <text
                x={
                  left +
                  i * (plotWidth / points.length) +
                  plotWidth / points.length / 2 -
                  4
                }
                y={base + 22}
                textAnchor="middle"
                aria-hidden="true"
              >
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
      {selected !== null && (
        <output className="md-chart-tooltip">
          {points[selected]!.label} ·{' '}
          {points[selected]!.value.toLocaleString('en-US')}
        </output>
      )}
    </div>
  );
}
export function Donut({
  label,
  segments,
  center,
  subtitle,
  illustrative = false,
}: {
  label: string;
  segments: ChartSegment[];
  center?: string;
  subtitle?: string;
  illustrative?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const drawing = illustrative
    ? [
        { label: 'Reference green arc', value: 68, color: '#3cb46e' },
        { label: 'Reference blue arc', value: 32, color: '#355dbc' },
      ]
    : segments;
  const radius = 70,
    circumference = 2 * Math.PI * radius;
  return (
    <div className={`md-donut ${center ? 'md-donut--centered' : ''}`}>
      <div className="md-donut-drawing">
        <svg
          viewBox="0 0 180 180"
          role="img"
          aria-label={`${label}. ${segments.map((part) => `${part.label} ${part.value}%`).join(', ')}${illustrative ? '. Illustrative arcs match the Figma reference.' : ''}`}
        >
          {center && (
            <circle
              cx="90"
              cy="90"
              r="54"
              fill="#f8f8f8"
              stroke="#dfe4f2"
              strokeDasharray="3 4"
            />
          )}
          {drawing.map((part, index) => {
            const before = drawing
              .slice(0, index)
              .reduce((sum, other) => sum + other.value, 0);
            return (
              <circle
                key={part.label}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={part.color}
                strokeWidth="18"
                strokeLinecap="round"
                strokeDasharray={`${Math.max(0, (part.value / 100) * circumference - 27)} ${circumference}`}
                strokeDashoffset={(-before / 100) * circumference}
                transform="rotate(-90 90 90)"
              />
            );
          })}
        </svg>
        {center && (
          <div className="md-donut-center">
            <strong>
              {selected === null ? center : `${segments[selected]!.value}%`}
            </strong>
            <span>
              {selected === null ? subtitle : segments[selected]!.label}
            </span>
          </div>
        )}
      </div>
      {!center && (
        <div className="md-category-legend">
          {segments.map((part, i) => (
            <button
              type="button"
              key={part.label}
              aria-pressed={selected === i}
              onClick={() => setSelected(selected === i ? null : i)}
            >
              <span style={{ background: part.color }} />
              {part.label}
              <strong>{part.value}%</strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Gauge({ value }: { value: string }) {
  return (
    <div className="md-gauge">
      <svg
        viewBox="0 0 144 80"
        role="img"
        aria-label={`Store conversion ${value}`}
      >
        <path
          d="M8 72 A64 64 0 0 1 136 72"
          pathLength="100"
          fill="none"
          stroke="#e4e4e4"
          strokeWidth="14"
        />
        <path
          d="M8 72 A64 64 0 0 1 136 72"
          pathLength="100"
          fill="none"
          stroke="#3cb46e"
          strokeWidth="14"
          strokeDasharray="24 100"
        />
      </svg>
      <div>
        <strong>{value}</strong>
        <span>Low risk</span>
      </div>
    </div>
  );
}
