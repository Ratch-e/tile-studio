import { stripVTControlCharacters } from 'node:util';

export const checks = [
  ['fmt:check', 'Форматирование'],
  ['typecheck', 'Типы TypeScript'],
  ['lint', 'Линтер'],
  ['check:quality', 'Сложность и размер кода'],
  ['check:fsd', 'Архитектура FSD'],
  ['check:deps', 'Связи и циклы импортов'],
  ['check:unused', 'Неиспользуемый код'],
  ['check:duplicates', 'Дублирование строк'],
  ['test:coverage', 'Тесты и покрытие расчётов'],
  ['check:geometry', 'Геометрия'],
  ['build', 'Сборка'],
] as const;

export type Check = (typeof checks)[number];

export type Result = {
  check: Check;
  passed: boolean;
  details: string;
};

// Числа из вывода нужны только для сводки. Успех определяет код возврата инструмента.
export function detailsFor(script: Check[0], log: string): string {
  const text = stripVTControlCharacters(log);
  switch (script) {
    case 'fmt:check': {
      const files = text.match(/on (\d+) files?/)?.[1];
      return files ? 'Файлов ' + files : '';
    }
    case 'check:deps': {
      const match = text.match(/(\d+) modules?, (\d+) dependencies cruised/);
      return match ? 'Модулей ' + match[1] + ', связей ' + match[2] : '';
    }
    case 'check:duplicates':
      return text.match(/Total:.*?\(([\d.]+%)\)/)?.[1]?.replace('.', ',') ?? '';
    case 'test:coverage': {
      const tests = text.match(/^\s*Tests\s+(\d+) passed/m)?.[1];
      const lines = text.match(/^Lines\s*:\s*([\d.]+%)/m)?.[1];
      const branches = text.match(/^Branches\s*:\s*([\d.]+%)/m)?.[1];
      return [
        tests && 'Прошло ' + tests,
        lines && 'строки ' + lines,
        branches && 'ветви ' + branches,
      ]
        .filter(Boolean)
        .join(' · ')
        .replaceAll('.', ',');
    }
    case 'check:geometry': {
      const passed = text.match(/\bpass (\d+)\b/)?.[1];
      const total = text.match(/\btests (\d+)\b/)?.[1];
      return passed && total ? passed + ' из ' + total : '';
    }
    default:
      return '';
  }
}
