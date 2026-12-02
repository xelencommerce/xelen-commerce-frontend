import { cn } from '@/utils/cn';
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('app-spinner', className)} />;
}
