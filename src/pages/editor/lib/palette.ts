import type { Rotation } from '@/shared/lib';

import { parseSizeInput, type SizeInput } from './parseSize';

export type Fields = SizeInput & { name: string; color: string; link: string };
export type Sample = Fields & { id: string; source: Blob; rotation: Rotation };

function validLink(link: string) {
  if (!link) return true;
  if (!URL.canParse(link)) return false;
  return ['http:', 'https:'].includes(new URL(link).protocol);
}

export function fieldError(fields: Fields) {
  if (!fields.name.trim()) return 'Введите название';
  if (!validLink(fields.link.trim())) return 'Укажите ссылку с http:// или https://';
  const { widthMm, heightMm } = parseSizeInput(fields);
  if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm))
    return 'Введите ширину и высоту больше нуля';
  return '';
}

function validRotation(rotation: unknown) {
  return [0, 90, 180, 270].includes(typeof rotation === 'number' ? rotation : -1);
}
function hasFields(item: Partial<Sample>): item is Partial<Sample> & Fields & { id: string } {
  const strings = ['id', 'name', 'color', 'link', 'width', 'height'] as const;
  return strings.every((key) => typeof item[key] === 'string') && validRotation(item.rotation);
}
function validSample(value: unknown): value is Sample {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Sample>;
  if (!hasFields(item)) return false;
  if (!(item.source instanceof Blob)) return false;
  return !fieldError(item);
}

export function parsePalette(data: unknown): Sample[] {
  if (data === undefined) return [];
  if (!Array.isArray(data) || !data.every(validSample)) throw new Error('palette');
  return data;
}
