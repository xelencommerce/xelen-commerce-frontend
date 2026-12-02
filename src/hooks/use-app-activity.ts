import { useContext } from 'react';
import { ActivityContext } from '@/lib/activity/activity-context';
export function useAppActivity() {
  const activity = useContext(ActivityContext);
  if (!activity) throw new Error('App activity requires AppActivityProvider.');
  return activity;
}
