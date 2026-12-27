import { pluralRu } from '@/shared/lib';

const CORNER_HINTS = ['верхний левый', 'верхний правый', 'нижний правый', 'нижний левый'] as const;

export type EditorHintInput = {
  hasPhoto: boolean;
  cornersCount: number;
  hasValidQuad: boolean;
  hasWallSize: boolean;
  hasTileSize: boolean;
  tooManyLines: boolean;
  hasTilePhoto: boolean;
  compareOriginal: boolean;
};

export function getEditorHint(input: EditorHintInput): string {
  if (!input.hasPhoto) return 'Нажмите «Выбрать фото комнаты» или пустую область слева.';
  if (input.cornersCount < 4) {
    const rotateHint =
      input.cornersCount === 0 ? ' Если фото лежит боком, сначала поверните его.' : '';
    return `Отметьте ${CORNER_HINTS[input.cornersCount]} угол стены.${rotateHint}`;
  }
  if (!input.hasValidQuad) {
    return 'Сетка скрыта: стороны пересекаются или фигура слишком узкая. Перетащите углы, чтобы получился выпуклый четырёхугольник.';
  }
  if (!input.hasWallSize) {
    return 'Укажите ширину и высоту стены в сантиметрах.';
  }
  if (!input.hasTileSize) {
    return 'Укажите ширину и высоту плитки в сантиметрах.';
  }
  if (input.tooManyLines) {
    return 'Слишком много линий сетки. Проверьте единицы: размеры указываются в сантиметрах.';
  }
  if (!input.hasTilePhoto) {
    return 'Нажмите «Выбрать фото плитки». Нужен обрезанный снимок одной плитки.';
  }
  if (input.compareOriginal) {
    return 'Сейчас исходное фото без плитки и маркеров. Можно вернуться к примерке.';
  }
  return 'Проверьте плитку на стене. Если рисунок лежит боком, поверните фото плитки.';
}

export function formatLayoutCount(columns: number, rows: number): string {
  return `На стене получится ${columns} ${pluralRu(columns, 'столбец', 'столбца', 'столбцов')} и ${rows} ${pluralRu(rows, 'ряд', 'ряда', 'рядов')} с учётом подрезки.`;
}
