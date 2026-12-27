import { strict as assert } from 'node:assert';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const SRC = join(import.meta.dirname, '..', '..', 'src');
const SLICE_LAYERS = new Set(['pages', 'widgets', 'features']);
const MODEL_EXPORT = /^export\s+(async\s+)?(function|const)\s+([A-Za-z0-9_]+)/gm;
const MODEL_ALLOWED = /^(read|revoke|use)[A-Z]/;
const LIB_UI_EXPORT = /^export\s+function\s+(get\w*Hint|format[A-Z])/m;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function sliceSegment(file: string): { layer: string; slice: string; segment: string } | null {
  const parts = relative(SRC, file).split(/[/\\]/);
  if (parts.length < 3 || !SLICE_LAYERS.has(parts[0] ?? '')) return null;
  return { layer: parts[0] ?? '', slice: parts[1] ?? '', segment: parts[2] ?? '' };
}

function sliceRoot(file: string): string | null {
  const parts = relative(SRC, file).split(/[/\\]/);
  if (parts.length < 2 || !SLICE_LAYERS.has(parts[0] ?? '')) return null;
  return `${parts[0]}/${parts[1]}`;
}

const files = walk(SRC).filter((file) => /\.(ts|tsx)$/.test(file) && !file.endsWith('.test.ts'));

void test('sliced layers keep public API on the slice, not on segments', () => {
  const problems: string[] = [];

  for (const file of files) {
    const location = sliceSegment(file);
    if (!location) continue;
    if (
      file.endsWith(`${location.segment}/index.ts`) ||
      file.endsWith(`${location.segment}\\index.ts`)
    ) {
      problems.push(`${relative(SRC, file)}: у сегмента слайса не должно быть index.ts`);
    }
  }

  assert.deepEqual(problems, []);
});

void test('page model stores data and its interface, not calculations', () => {
  const problems: string[] = [];

  for (const file of files) {
    const location = sliceSegment(file);
    if (!location || location.segment !== 'model') continue;

    const source = readFileSync(file, 'utf8');
    const rel = relative(SRC, file);

    if (file.endsWith('.tsx')) {
      problems.push(`${rel}: в model нельзя класть UI`);
    }
    if (/from ['"]\.\.\/(lib|ui)\//.test(source)) {
      problems.push(`${rel}: model не должен импортировать lib или ui`);
    }

    for (const match of source.matchAll(MODEL_EXPORT)) {
      const name = match[3] ?? '';
      if (!MODEL_ALLOWED.test(name)) {
        problems.push(`${rel}: ${name} не похож на интерфейс данных, ему место в lib или ui`);
      }
    }
  }

  assert.deepEqual(problems, []);
});

void test('page lib holds calculations without UI', () => {
  const problems: string[] = [];

  for (const file of files) {
    const location = sliceSegment(file);
    if (!location || location.segment !== 'lib') continue;

    const source = readFileSync(file, 'utf8');
    const rel = relative(SRC, file);

    if (file.endsWith('.tsx')) {
      problems.push(`${rel}: в lib нельзя класть UI`);
    }
    if (/from ['"]react['"]/.test(source) || /from ['"]react-redux['"]/.test(source)) {
      problems.push(`${rel}: lib не должен зависеть от React`);
    }
    if (/from ['"]\.\.\/ui\//.test(source)) {
      problems.push(`${rel}: lib не должен импортировать ui`);
    }
    if (LIB_UI_EXPORT.test(source)) {
      problems.push(`${rel}: текст шага должен жить в ui, не в lib`);
    }
  }

  assert.deepEqual(problems, []);
});

void test('slice internals are not imported from outside the slice', () => {
  const problems: string[] = [];

  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const fromSlice = sliceRoot(file);
    const imports = source.matchAll(
      /from ['"]@\/(pages|widgets|features)\/([^/'"]+)\/(ui|model|lib|api)\//g,
    );

    for (const match of imports) {
      const target = `${match[1]}/${match[2]}`;
      if (fromSlice !== target) {
        problems.push(
          `${relative(SRC, file)}: внешний импорт ${match[0]} обходит public API слайса`,
        );
      }
    }
  }

  assert.deepEqual(problems, []);
});
