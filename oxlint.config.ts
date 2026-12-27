import { defineConfig } from 'oxlint';

export default defineConfig({
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'react', 'import', 'jsx-a11y', 'vitest'],
  categories: {
    correctness: 'error',
    suspicious: 'warn',
    perf: 'warn',
  },
  env: {
    browser: true,
    es2022: true,
  },
  ignorePatterns: ['dist/**', 'coverage/**', 'node_modules/**'],
  options: {
    typeAware: true,
  },
  settings: {
    react: {
      version: '19.3.1',
    },
  },
  rules: {
    'react/react-in-jsx-scope': 'off',
    'import/no-unassigned-import': ['warn', { allow: ['**/*.css', '**/styles'] }],
  },
  overrides: [
    {
      files: ['*.config.ts', 'checks/**/*.mts', 'steiger.config.ts'],
      env: {
        browser: false,
        node: true,
      },
    },
    {
      files: ['**/*.test.ts'],
      env: {
        vitest: true,
      },
    },
  ],
});
