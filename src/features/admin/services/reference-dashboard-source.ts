import {
  fixedBentoSnapshot,
  fixedMerchantActivity,
  fixedV1Snapshot,
} from '../data/master-dashboard';
import type {
  DashboardDataSource,
  DashboardSnapshot,
} from '../types/dashboard';

/** Replace this presentation boundary when real dashboard integration is approved. */
export function referenceSnapshot(view: 'v1' | 'bento'): DashboardSnapshot {
  return view === 'bento' ? fixedBentoSnapshot : fixedV1Snapshot;
}
export const referenceDashboardSource: Pick<
  DashboardDataSource,
  'getActivity'
> = {
  getActivity({ page, pageSize }, signal) {
    signal?.throwIfAborted();
    if (!Number.isInteger(page) || page < 1 || ![10, 20, 50].includes(pageSize))
      throw new Error('Invalid pagination.');
    const current = Math.min(
      page,
      Math.max(1, Math.ceil(fixedMerchantActivity.length / pageSize)),
    );
    return Promise.resolve({
      items: fixedMerchantActivity.slice(
        (current - 1) * pageSize,
        current * pageSize,
      ),
      page: current,
      pageSize,
      total: fixedMerchantActivity.length,
    });
  },
};
