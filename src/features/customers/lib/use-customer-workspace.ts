import { useOutletContext } from 'react-router';
export function useCustomerWorkspace() {
  return useOutletContext<{
    onMenu: () => void;
    onAction: (title: string, description?: string) => void;
    readOnly: boolean;
    basePath: string;
  }>();
}
