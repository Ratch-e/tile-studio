import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

// Снимок индекса защищает частично подготовленные файлы. Рабочая копия и stash не меняются.
const snapshot = mkdtempSync(join(tmpdir(), 'tile-studio-index-'));
const modules = join(snapshot, 'node_modules');
try {
  const prefix = snapshot.split(sep).join('/') + '/';
  execFileSync('git', ['checkout-index', '--all', '--prefix=' + prefix], { stdio: 'inherit' });

  // Дочерние проверки не должны использовать индекс и рабочую папку исходного репозитория.
  const env = { ...process.env };
  const gitVars = execFileSync('git', ['rev-parse', '--local-env-vars'], { encoding: 'utf8' });
  for (const key of gitVars.trim().split(/\s+/)) delete env[key];

  symlinkSync(resolve('node_modules'), modules, 'junction');
  try {
    execSync('pnpm check', { cwd: snapshot, env, stdio: 'inherit' });
  } catch {
    process.stderr.write(
      'Проверка индекса не пройдена. Проверь git diff --cached и зависимости.\n',
    );
    process.exitCode = 1;
  } finally {
    unlinkSync(modules);
  }
} finally {
  rmSync(snapshot, { recursive: true, force: true });
}
