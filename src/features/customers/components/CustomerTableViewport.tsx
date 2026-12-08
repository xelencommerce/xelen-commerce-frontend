import {
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
export function CustomerTableViewport({ children }: { children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null),
    id = useId();
  const [scroll, setScroll] = useState({
    offset: 0,
    maximum: 0,
    thumbPercent: 0,
  });
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () =>
      setScroll({
        offset: element.scrollLeft,
        maximum: Math.max(0, element.scrollWidth - element.clientWidth),
        thumbPercent: element.scrollWidth
          ? (element.clientWidth / element.scrollWidth) * 100
          : 0,
      });
    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener('resize', measure);
    element.addEventListener('scroll', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      element.removeEventListener('scroll', measure);
    };
  }, []);
  const style: CSSProperties & { '--customer-scroll-thumb': string } = {
    '--customer-scroll-thumb': `${scroll.thumbPercent}%`,
  };
  return (
    <>
      <div
        ref={viewport}
        id={id}
        className="customer-table-scroll"
        role="region"
        aria-label="Customer list table"
        tabIndex={0}
      >
        {children}
      </div>
      {scroll.maximum > 0 && (
        <input
          className="customer-table-scrollbar"
          type="range"
          min={0}
          max={scroll.maximum}
          step={1}
          value={scroll.offset}
          aria-label="Horizontal customer list scroll"
          aria-controls={id}
          style={style}
          onChange={(event) => {
            const offset = event.target.valueAsNumber;
            setScroll((current) => ({ ...current, offset }));
            if (viewport.current) viewport.current.scrollLeft = offset;
          }}
        />
      )}
    </>
  );
}
