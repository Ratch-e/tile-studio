import { defineConfig } from 'oxlint';

type Limits = {
  cyclomatic: number;
  cognitive: number;
  depth: number;
  parameters: number;
  fileLines: number;
  functionLines: number;
};

export function reviewConfig(limits: Limits) {
  const count = { skipBlankLines: true, skipComments: true };
  return defineConfig({
    jsPlugins: ['eslint-plugin-sonarjs'],
    categories: { correctness: 'off' },
    rules: {
      complexity: ['warn', limits.cyclomatic],
      'sonarjs/cognitive-complexity': ['warn', limits.cognitive],
      'max-depth': ['warn', limits.depth],
      'max-params': ['warn', limits.parameters],
      'max-lines': ['warn', { ...count, max: limits.fileLines }],
      'max-lines-per-function': ['warn', { ...count, max: limits.functionLines }],
    },
  });
}

// pnpm review показывает превышения, pnpm check:quality блокирует их.
export default reviewConfig({
  cyclomatic: 10,
  cognitive: 10,
  depth: 3,
  parameters: 4,
  fileLines: 300,
  functionLines: 50,
});
