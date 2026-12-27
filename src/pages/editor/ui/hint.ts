import { pluralRu } from '@/shared/lib';

const CORNER_HINTS = ['верхний левый', 'верхний правый', 'нижний правый', 'нижний левый'] as const;

const COLUMN_FORMS = { one: 'столбец', few: 'столбца', many: 'столбцов' };
const ROW_FORMS = { one: 'ряд', few: 'ряда', many: 'рядов' };

export type EditorHintInput = {
  hasPhoto: boolean;
  cornersCount: number;
  hasValidQuad: boolean;
  hasWallSize: boolean;
  hasTileSize: boolean;
  tooManyLines: boolean;
  hasTilePhoto: boolean;
  markupVisible: boolean;
  compareOriginal: boolean;
};

export function getEditorHint(input: EditorHintInput): string {
  if (!input.hasPhoto) return 'Нажмите «Выбрать фото комнаты» или пустую область слева.';
  if (input.compareOriginal) {
    return 'Сейчас исходное фото без плитки и маркеров. Можно вернуться к примерке.';
  }
  if (!input.hasValidQuad) return markingHint(input);
  return layoutHint(input);
}

function markingHint(input: EditorHintInput): string {
  if (!input.markupVisible) {
    return 'Разметка скрыта. Нажмите «Показать разметку», чтобы отметить или поправить углы стены.';
  }
  if (input.cornersCount < 4) {
    const firstStepHint =
      input.cornersCount === 0
        ? ' Если фото лежит боком, сначала поверните его. Если стена не влезла в кадр, отметьте её видимую часть.'
        : '';
    return `Отметьте ${CORNER_HINTS[input.cornersCount]} угол стены.${firstStepHint}`;
  }
  return 'Сетка скрыта: стороны пересекаются или фигура слишком узкая. Перетащите углы, чтобы получился выпуклый четырёхугольник.';
}

function layoutHint(input: EditorHintInput): string {
  if (!input.hasWallSize) {
    return 'Укажите ширину и высоту стены в сантиметрах. Если отметили только часть стены, нужны размеры этой части.';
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
  return 'Проверьте плитку на стене. Если рисунок лежит боком, поверните фото плитки.';
}

export function formatLayoutCount(columns: number, rows: number): string {
  return `На стене получится ${columns} ${pluralRu(columns, COLUMN_FORMS)} и ${rows} ${pluralRu(rows, ROW_FORMS)} с учётом подрезки.`;
}
