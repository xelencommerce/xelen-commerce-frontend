import { useEffect, type PropsWithChildren } from 'react';
import { useAppActivity } from '@/hooks/use-app-activity';
export function BlockingActivity({
  label,
  children,
}: PropsWithChildren<{ label: string }>) {
  const activity = useAppActivity();
  useEffect(() => activity.begin(label), [activity, label]);
  return children;
}
export function WorkspaceSkeleton() {
  return (
    <div className="workspace-skeleton" aria-hidden="true">
      <div className="workspace-skeleton-brand">Z</div>
      <div className="workspace-skeleton-bar" />
      <div className="workspace-skeleton-grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} />
        ))}
      </div>
    </div>
  );
}
export function ApplicationLoadingScreen() {
  return (
    <BlockingActivity label="Opening Xelen Commerce…">
      <WorkspaceSkeleton />
    </BlockingActivity>
  );
}
