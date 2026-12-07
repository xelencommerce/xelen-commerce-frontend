export type MerchantView = 'retail' | 'bookings' | 'digital';
export type Tone = 'positive' | 'negative' | 'info' | 'warning' | 'neutral';
export interface Metric {
  label: string;
  value: string;
  description?: string;
  change?: string;
  trend?: 'up' | 'down';
  tone?: Tone;
}
export interface ChartPoint {
  label: string;
  value: number;
}
export interface ChartSegment {
  label: string;
  value: number;
  color: string;
}
export interface SampleRow {
  id: string;
  cells: string[];
  status?: number;
}
export interface TableData {
  title: string;
  columns: string[];
  rows: SampleRow[];
  badge?: string;
}
export type WidgetId =
  | 'store-link'
  | 'channels'
  | 'revenue-kpis'
  | 'revenue-chart'
  | 'revenue-category'
  | 'activity-chart'
  | 'activity-stats'
  | 'appointments'
  | 'funnel'
  | 'offers'
  | 'customer-total'
  | 'customer-returning'
  | 'customer-acquisition'
  | 'conversion-store'
  | 'conversion-cart'
  | 'conversion-checkout'
  | 'conversion-trend'
  | 'inbox'
  | 'leads'
  | 'payment-kpis'
  | 'support-kpis'
  | 'support-history'
  | 'calendar'
  | 'segments';
export type SectionId =
  | 'channels'
  | 'revenue'
  | 'activity'
  | 'customers'
  | 'conversion'
  | 'inbox'
  | 'payment'
  | 'support';
export interface DashboardSection {
  id: SectionId;
  label: string;
  enabled: boolean;
  widgets: WidgetId[];
}
export interface MerchantDashboardData {
  view: MerchantView;
  revenue: Metric[];
  categories: ChartSegment[];
  activityTitle: string;
  activity: Metric;
  activityStats: Metric[];
  payment: Metric[];
}
export type SampleAction = (title: string, description?: string) => void;
