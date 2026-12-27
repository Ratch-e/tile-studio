const russianPluralRules = new Intl.PluralRules('ru-RU');

export function pluralRu(n: number, one: string, few: string, many: string): string {
  const rule = russianPluralRules.select(n);
  if (rule === 'one') return one;
  if (rule === 'few') return few;
  return many;
}
