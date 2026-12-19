import type { ReactNode } from 'react';
export function StoreCard({
  title,
  aside,
  children,
  className = '',
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={'dashboard-card ps-detail-card ' + className}>
      {title && (
        <header>
          <h2>{title}</h2>
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
export function StoreFacts({
  rows,
  columns = false,
}: {
  rows: [string, ReactNode][];
  columns?: boolean;
}) {
  return (
    <dl className={columns ? 'ps-facts ps-facts-columns' : 'ps-facts'}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
