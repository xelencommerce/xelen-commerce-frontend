import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
export function AnchoredPopover({
  anchor,
  title,
  width = 400,
  onClose,
  children,
  className = '',
  menu = false,
  portal = true,
  align = 'end',
  closeButtonClassName = '',
  offset = 8,
}: {
  anchor: RefObject<HTMLElement | null>;
  title: string;
  width?: number;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  menu?: boolean;
  portal?: boolean;
  align?: 'start' | 'end';
  closeButtonClassName?: string;
  offset?: number;
}) {
  const panel = useRef<HTMLDivElement>(null),
    id = useId();
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);
  const positioned = position !== null;
  useLayoutEffect(() => {
    const place = () => {
      const bounds = anchor.current?.getBoundingClientRect();
      if (!bounds) return;
      const actualWidth = Math.min(width, window.innerWidth - 24);
      const actualHeight = panel.current?.getBoundingClientRect().height ?? 0;
      const next = {
        left: Math.max(
          12,
          Math.min(
            align === 'start' ? bounds.left : bounds.right - actualWidth,
            window.innerWidth - actualWidth - 12,
          ),
        ),
        top: Math.max(
          12,
          Math.min(
            bounds.bottom + offset,
            window.innerHeight - actualHeight - 12,
          ),
        ),
        width: actualWidth,
      };
      setPosition((previous) =>
        previous &&
        previous.left === next.left &&
        previous.top === next.top &&
        previous.width === next.width
          ? previous
          : next,
      );
    };
    place();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    if (panel.current) observer?.observe(panel.current);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      observer?.disconnect();
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor, width, align, offset]);
  useEffect(() => {
    if (!positioned) return;
    const element = panel.current,
      previous =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    element
      ?.querySelector<HTMLElement>(
        menu ? '[role^=menuitem]:not(:disabled)' : 'button,input,select',
      )
      ?.focus();
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !element?.contains(event.target) &&
        !anchor.current?.contains(event.target)
      )
        onClose();
    };
    const key = (event: KeyboardEvent) => {
      const focused = document.activeElement?.closest(
        '[data-anchored-popover], [role="dialog"]',
      );
      if (focused && focused !== element) return;
      if (menu && event.key === 'Tab') onClose();
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
      if (menu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const items = [
          ...(element?.querySelectorAll<HTMLElement>(
            '[role^=menuitem]:not(:disabled)',
          ) ?? []),
        ];
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? items.length - 1
              : (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) %
                items.length;
        items[next]?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
      if (
        element?.contains(document.activeElement) ||
        document.activeElement === document.body
      )
        previous?.focus();
    };
  }, [anchor, menu, onClose, positioned]);
  const content = (
    <div
      ref={panel}
      data-anchored-popover
      role={menu ? 'menu' : 'dialog'}
      aria-label={menu ? title : undefined}
      aria-labelledby={menu ? undefined : id}
      className={className}
      style={{
        position: 'fixed',
        zIndex: 80,
        left: position?.left ?? 12,
        top: position?.top ?? 12,
        width: position?.width ?? Math.min(width, 1000),
        visibility: position ? 'visible' : 'hidden',
      }}
    >
      {!menu && (
        <header>
          <h2 id={id}>{title}</h2>
          <button
            type="button"
            className={closeButtonClassName}
            aria-label={`Close ${title}`}
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </header>
      )}
      {children}
    </div>
  );
  return portal ? createPortal(content, document.body) : content;
}
