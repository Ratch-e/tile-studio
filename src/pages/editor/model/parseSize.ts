export type SizeParse = { ok: true; mm: number } | { ok: false; reason: 'empty' | 'invalid' };

export function parseCmInput(raw: string): SizeParse {
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: false, reason: 'empty' };

  const normalized = trimmed.replace(',', '.');
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
    return { ok: false, reason: 'invalid' };
  }

  const cm = Number(normalized);
  if (!Number.isFinite(cm) || cm <= 0) {
    return { ok: false, reason: 'invalid' };
  }

  return { ok: true, mm: cm * 10 };
}
