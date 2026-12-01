import { mergeConfig } from 'vite';
import { defineConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default defineConfig((context) =>
  mergeConfig(
    viteConfig(context),
    defineConfig({
      test: {
        environment: 'jsdom',
        testTimeout: 15000,
        maxWorkers: 3,
        exclude: [
          'e2e/**',
          'node_modules/**',
          'dist/**',
          '.local/**',
          'test-results/**',
          'playwright-report/**',
        ],
        setupFiles: ['./src/test/setup.ts'],
        clearMocks: true,
        restoreMocks: true,
      },
    }),
  ),
);
