/** Пиксели RGBA. `ImageData` подходит под этот тип, но для расчётов браузер не нужен. */
export type PixelGrid = Readonly<{
  width: number;
  height: number;
  data: Uint8ClampedArray<ArrayBuffer>;
}>;

/** Образец в исходном размере и его копии, каждая вдвое меньше предыдущей. */
export type TileLevels = readonly [PixelGrid, ...PixelGrid[]];

/** Исходные пиксели вдоль одной оси, которые накрывает пиксель копии, и доля каждого. */
type Span = readonly Readonly<{ pixel: number; share: number }>[];

/**
 * Делит ось на равные отрезки. При нечётном размере граница проходит внутри пикселя, и он
 * делится между соседями. Без этого крайние пиксели копии весят больше и сдвигают цвет.
 */
function splitAxis(sourceSize: number, targetSize: number): Span[] {
  return Array.from({ length: targetSize }, (_, index) => {
    // Делим в конце: целые границы остаются точными.
    const from = (index * sourceSize) / targetSize;
    const to = ((index + 1) * sourceSize) / targetSize;
    const span: { pixel: number; share: number }[] = [];
    for (let pixel = Math.floor(from); pixel < to; pixel += 1) {
      span.push({ pixel, share: Math.min(pixel + 1, to) - Math.max(pixel, from) });
    }
    return span;
  });
}

function halve(source: PixelGrid): PixelGrid {
  const width = Math.max(1, Math.floor(source.width / 2));
  const height = Math.max(1, Math.floor(source.height / 2));
  const data = new Uint8ClampedArray(width * height * 4);
  const columns = splitAxis(source.width, width);
  const rows = splitAxis(source.height, height);
  const { buffer, byteOffset, byteLength } = source.data;
  const bytes = new DataView(buffer, byteOffset, byteLength);

  rows.forEach((row, y) => {
    const rowStarts = row.map(({ pixel, share }) => ({ pixel: pixel * source.width, share }));
    columns.forEach((column, x) => {
      data.set(averageColor(bytes, column, rowStarts), (y * width + x) * 4);
    });
  });

  return { width, height, data };
}

/**
 * Средний цвет участка. `rows` указывает на первый пиксель каждой строки.
 * Цвет взвешен по непрозрачности, иначе прозрачные пиксели дали бы тёмную кайму.
 */
function averageColor(
  bytes: DataView,
  columns: Span,
  rows: Span,
): [number, number, number, number] {
  let red = 0;
  let green = 0;
  let blue = 0;
  let alpha = 0;
  let area = 0;
  for (const row of rows) {
    for (const column of columns) {
      const index = (row.pixel + column.pixel) * 4;
      const share = row.share * column.share;
      const weight = share * bytes.getUint8(index + 3);
      red += bytes.getUint8(index) * weight;
      green += bytes.getUint8(index + 1) * weight;
      blue += bytes.getUint8(index + 2) * weight;
      alpha += weight;
      area += share;
    }
  }
  if (alpha === 0) return [0, 0, 0, 0];
  return [red / alpha, green / alpha, blue / alpha, alpha / area];
}

export function buildTileLevels(tile: PixelGrid): TileLevels {
  const levels: [PixelGrid, ...PixelGrid[]] = [tile];
  let current = tile;
  while (current.width > 1 || current.height > 1) {
    current = halve(current);
    levels.push(current);
  }
  return levels;
}
