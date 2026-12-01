import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';
import { useUiStore } from '@/store/ui-store';

configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
  useUiStore.setState(useUiStore.getInitialState());
});
