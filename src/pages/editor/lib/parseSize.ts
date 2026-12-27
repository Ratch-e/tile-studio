export type SizeParse = { ok: true; mm: number } | { ok: false; reason: 'empty' | 'invalid' };

/** Текст двух полей, как его ввёл пользователь. */
export type SizeInput = Readonly<{ width: string; height: string }>;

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

export function parseSizeInput(input: SizeInput): {
  widthMm: number | null;
  heightMm: number | null;
} {
  const width = parseCmInput(input.width);
  const height = parseCmInput(input.height);
  return { widthMm: width.ok ? width.mm : null, heightMm: height.ok ? height.mm : null };
}

function cmText(mm: number | null): string {
  return mm === null ? '' : String(mm / 10).replace('.', ',');
}

export function sizeInputFromMm(widthMm: number | null, heightMm: number | null): SizeInput {
  return { width: cmText(widthMm), height: cmText(heightMm) };
}
