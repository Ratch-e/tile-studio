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
    'typescript/no-explicit-any': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-unsafe-argument': 'error',
    'typescript/no-unsafe-assignment': 'error',
    'typescript/no-unsafe-call': 'error',
    'typescript/no-unsafe-member-access': 'error',
    'typescript/no-unsafe-return': 'error',
    'typescript/no-misused-promises': 'error',
    'typescript/no-floating-promises': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/consistent-type-imports': 'error',
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'error',
    'no-console': 'error',
    'no-debugger': 'error',
    'no-duplicate-imports': 'error',
    'vitest/no-focused-tests': 'error',
    'vitest/no-disabled-tests': 'error',
    'import/no-unassigned-import': ['warn', { allow: ['**/*.css', '**/styles'] }],
  },
  overrides: [
    {
      files: ['*.config.ts', 'tooling/checks/**/*.mts', 'tooling/config/*.ts'],
      env: {
        browser: false,
        node: true,
      },
    },
    {
      files: ['**/*.test.ts', '**/*.test.tsx'],
      env: {
        vitest: true,
      },
    },
  ],
});
