import { MerchantDashboard } from '../components/dashboard/MerchantDashboard';
export function MerchantPage() {
  return <MerchantDashboard />;
}
export function MerchantOperatorPage() {
  return <MerchantDashboard readOnly />;
}
