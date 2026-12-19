import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { storeSectionLabels } from '../../data/products-store';
import type { StoreSection } from '../../types/products-store';
export function StoreTabs({ section }: { section: StoreSection }) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = bar.current;
    if (!nav) return;
    const reveal = () => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active) return;
      const box = nav.getBoundingClientRect(),
        item = active.getBoundingClientRect();
      if (item.left < box.left) nav.scrollLeft -= box.left - item.left;
      else if (item.right > box.right) nav.scrollLeft += item.right - box.right;
    };
    reveal();
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(reveal) : null;
    observer?.observe(nav);
    window.addEventListener('resize', reveal);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', reveal);
    };
  }, [section]);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  return (
    <nav
      ref={bar}
      className="ap-tabs ps-tabs"
      aria-label="Products and store sections"
    >
      {Object.entries(storeSectionLabels).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-current={key === section ? 'page' : undefined}
          onClick={() => {
            const next = new URLSearchParams({ tab: key });
            for (const name of ['store', 'sidebar'])
              if (params.get(name)) next.set(name, params.get(name)!);
            void navigate('/admin/products-store?' + next.toString());
          }}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
