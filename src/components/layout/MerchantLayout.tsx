import { WorkspaceLayout, type WorkspaceLayoutProps } from './WorkspaceLayout';
export function MerchantLayout(props: Omit<WorkspaceLayoutProps, 'area'>) {
  return <WorkspaceLayout area="Merchant" {...props} />;
}
