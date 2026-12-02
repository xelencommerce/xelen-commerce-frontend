import { apiClient, apiData } from '@/lib/api/client';
import {
  activityPageSchema,
  overviewSchema,
  type DashboardReport,
} from '../types/api';
export const dashboardApi = {
  overview: (report: DashboardReport, signal?: AbortSignal) =>
    apiData(
      apiClient,
      {
        url: '/super-admin/dashboard/overview',
        params: report,
        authRequired: true,
        ...(signal ? { signal } : {}),
      },
      (value) => overviewSchema.parse(value),
    ),
  activity: (
    report: DashboardReport,
    query: {
      page: number;
      pageSize: number;
      sort?: string;
      direction?: string;
      status?: string;
    },
    signal?: AbortSignal,
  ) =>
    apiData(
      apiClient,
      {
        url: '/super-admin/dashboard/merchant-activity',
        params: { ...report, ...query },
        authRequired: true,
        ...(signal ? { signal } : {}),
      },
      (value) => activityPageSchema.parse(value),
    ),
};
