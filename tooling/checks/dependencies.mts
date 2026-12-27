import { cruise, format } from 'dependency-cruiser';
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config';

const fileName = 'tooling/config/tsconfig.app.json';
const { output } = await cruise(
  ['src'],
  {
    tsConfig: { fileName },
    tsPreCompilationDeps: true,
    exclude: { path: 'node_modules' },
    doNotFollow: { path: 'node_modules' },
    validate: true,
    metrics: true,
    ruleSet: {
      forbidden: [
        { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
        {
          name: 'resolve-local-imports',
          severity: 'error',
          from: {},
          to: { couldNotResolve: true, path: '^(@/|\\.)' },
        },
      ],
    },
  },
  {},
  { tsConfig: extractTSConfig(fileName) },
);

if (
  typeof output === 'string' ||
  !output.modules.some((m) => m.source.endsWith('.tsx') && m.dependencies.length)
) {
  throw new Error('Граф TSX пуст. Проверь доступность компилятора TypeScript.');
}

const report = await format(output, { outputType: 'err' });
if (typeof report.output !== 'string') throw new Error('Нет отчёта о зависимостях.');
process.stdout.write(report.output);
process.exitCode = report.exitCode;

const modules = output.modules;
for (const key of ['dependents', 'dependencies'] as const) {
  const count = (m: (typeof modules)[number]) => m[key].length;
  const ranked = modules.toSorted((a, b) => count(b) - count(a));
  const rows = process.argv.includes('--all') ? ranked : ranked.slice(0, 3);
  process.stdout.write(`\n${key === 'dependents' ? 'Fan-in' : 'Fan-out'}\n`);
  for (const row of rows) process.stdout.write(`  ${count(row)}  ${row.source}\n`);
}
