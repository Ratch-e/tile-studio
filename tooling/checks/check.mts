import { spawnSync } from 'node:child_process';
import { styleText } from 'node:util';

import { checks, detailsFor, type Check, type Result } from './report.mts';

const verbose = process.argv.includes('--verbose');
const out = process.stdout;

function run(check: Check): Result {
  const [script, title] = check;
  if (out.isTTY) out.write('Проверяю… ' + title);
  const child = spawnSync('pnpm --silent run ' + script, {
    shell: true,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (out.isTTY) {
    out.clearLine(0);
    out.cursorTo(0);
  }
  const passed = child.status === 0 && !child.error;
  const log = [child.stdout, child.stderr, child.error?.message, child.signal]
    .filter(Boolean)
    .join('\n')
    .trim();
  if (!passed || verbose) {
    out.write(`\n${title} · pnpm ${script}\n${log || 'Нет вывода'}\n`);
  }
  return { check, passed, details: passed ? detailsFor(script, log) : '' };
}

function printSummary(results: Result[], elapsed: number) {
  const failures = results.filter((result) => !result.passed);
  const total = results.length;
  const seconds = (elapsed / 1000).toFixed(1).replace('.', ',');
  out.write('\nTile Studio · Результаты проверок\n\n');
  for (const {
    check: [script, title],
    passed,
    details,
  } of results) {
    const status = passed ? styleText('green', '  ОК  ') : styleText('red', 'ОШИБКА');
    const info = passed ? details : 'Повторить → pnpm ' + script;
    out.write(`${status}  ${title.padEnd(26)} ${info}`.trimEnd() + '\n');
  }
  const count = `${total - failures.length} из ${total} · ${seconds} с`;
  const message = failures.length ? 'Есть ошибки. Успешно ' : 'Все проверки пройдены. ';
  out.write('\n' + styleText(failures.length ? 'red' : 'green', message + count) + '\n');
  if (failures.length) process.exitCode = 1;
}

const started = performance.now();
const results = checks.map(run);
printSummary(results, performance.now() - started);
