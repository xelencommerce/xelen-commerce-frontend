export type PaymentKpi = {
  title: string;
  value: string;
  description: string;
  tag?: string;
  direction?: 'up' | 'down';
  tone?: 'positive' | 'negative';
};
