import { createContext } from 'react';
import type { ActivityStore } from './activity-store';
export const ActivityContext = createContext<ActivityStore | null>(null);
