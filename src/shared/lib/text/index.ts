const russianPluralRules = new Intl.PluralRules('ru-RU');

/** Формы для 1, 2 и 5 предметов. */
export type PluralForms = Readonly<{ one: string; few: string; many: string }>;

export function pluralRu(count: number, forms: PluralForms): string {
  const rule = russianPluralRules.select(count);
  return rule === 'one' || rule === 'few' ? forms[rule] : forms.many;
}
