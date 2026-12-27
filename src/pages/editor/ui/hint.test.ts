import { describe, expect, it } from 'vitest';

import { getEditorHint, type EditorHintInput } from './hint';

const ready: EditorHintInput = {
  hasPhoto: true,
  cornersCount: 4,
  hasValidQuad: true,
  hasWallSize: true,
  hasTileSize: true,
  tooManyLines: false,
  hasTilePhoto: true,
  markupVisible: true,
  compareOriginal: false,
};

describe('getEditorHint', () => {
  it('asks to show the markup when corners cannot be placed', () => {
    const hidden = { ...ready, cornersCount: 2, hasValidQuad: false, markupVisible: false };
    expect(getEditorHint(hidden)).toContain('«Показать разметку»');
    expect(getEditorHint({ ...hidden, markupVisible: true })).toContain('нижний правый');
  });

  it('does not ask to show the markup when the wall is already marked', () => {
    expect(getEditorHint({ ...ready, markupVisible: false })).toContain('Проверьте плитку');
  });

  it('explains what to do when the wall does not fit into the photo', () => {
    const start = { ...ready, cornersCount: 0, hasValidQuad: false };
    expect(getEditorHint(start)).toContain('видимую часть');
    expect(getEditorHint({ ...start, cornersCount: 1 })).not.toContain('видимую часть');
    expect(getEditorHint({ ...ready, hasWallSize: false })).toContain('размеры этой части');
  });

  it('explains compare mode before any other step', () => {
    const compare = { ...ready, compareOriginal: true, hasWallSize: false };
    expect(getEditorHint(compare)).toContain('вернуться к примерке');
  });
});
