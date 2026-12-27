import { reviewConfig } from './oxlint.review.config.ts';

// Ориентиры для саморевью. Превышение не блокирует сборку.
export default reviewConfig({
  cyclomatic: 5,
  cognitive: 5,
  depth: 2,
  parameters: 3,
  fileLines: 200,
  functionLines: 30,
});
