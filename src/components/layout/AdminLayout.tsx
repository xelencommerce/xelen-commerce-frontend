import { WorkspaceLayout, type WorkspaceLayoutProps } from './WorkspaceLayout';
export function AdminLayout(props: Omit<WorkspaceLayoutProps, 'area'>) {
  return <WorkspaceLayout area="Super Admin" {...props} />;
}
