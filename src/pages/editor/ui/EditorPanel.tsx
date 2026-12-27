import { type ChangeEvent, type RefObject } from 'react';

import type { Turn } from '../model/photo';

import styles from './EditorPanel.module.css';

type EditorPanelProps = {
  photoSelected: boolean;
  tilePhotoSelected: boolean;
  canChooseTile: boolean;
  hint: string;
  photoError: string | null;
  tileError: string | null;
  cornersCount: number;
  wallWidthInput: string;
  wallHeightInput: string;
  tileWidthInput: string;
  tileHeightInput: string;
  resultText: string | null;
  markupVisible: boolean;
  compareOriginal: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  tileInputRef: RefObject<HTMLInputElement | null>;
  onChoosePhoto: () => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onChooseTile: () => void;
  onTileFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUndoCorner: () => void;
  onResetCorners: () => void;
  onWallWidthChange: (value: string) => void;
  onWallHeightChange: (value: string) => void;
  onTileWidthChange: (value: string) => void;
  onTileHeightChange: (value: string) => void;
  onToggleMarkup: () => void;
  onToggleCompare: () => void;
  onRotatePhoto: (turn: Turn) => void;
  onRotateTile: (turn: Turn) => void;
  photoBusy: boolean;
  tileBusy: boolean;
};

export function EditorPanel({
  photoSelected,
  tilePhotoSelected,
  canChooseTile,
  hint,
  photoError,
  tileError,
  cornersCount,
  wallWidthInput,
  wallHeightInput,
  tileWidthInput,
  tileHeightInput,
  resultText,
  markupVisible,
  compareOriginal,
  fileInputRef,
  tileInputRef,
  onChoosePhoto,
  onFileChange,
  onChooseTile,
  onTileFileChange,
  onUndoCorner,
  onResetCorners,
  onWallWidthChange,
  onWallHeightChange,
  onTileWidthChange,
  onTileHeightChange,
  onToggleMarkup,
  onToggleCompare,
  onRotatePhoto,
  onRotateTile,
  photoBusy,
  tileBusy,
}: EditorPanelProps) {
  return (
    <aside className={styles.panel}>
      <p className={styles.hint}>{hint}</p>
      {photoError ? <p className={styles.error}>{photoError}</p> : null}
      {tileError ? <p className={styles.error}>{tileError}</p> : null}

      <input
        ref={fileInputRef}
        className={styles.hiddenInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onFileChange}
      />
      <button type="button" className={styles.primary} onClick={onChoosePhoto}>
        Выбрать фото комнаты
      </button>

      {photoSelected ? (
        <>
          <div className={styles.row}>
            <button type="button" onClick={() => onRotatePhoto('left')} disabled={photoBusy}>
              Повернуть фото влево
            </button>
            <button type="button" onClick={() => onRotatePhoto('right')} disabled={photoBusy}>
              Повернуть фото вправо
            </button>
          </div>

          <div className={styles.row}>
            <button type="button" onClick={onUndoCorner} disabled={cornersCount === 0}>
              Отменить угол
            </button>
            <button type="button" onClick={onResetCorners} disabled={cornersCount === 0}>
              Начать заново
            </button>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Размер стены, см</legend>
            <label>
              Ширина
              <input
                inputMode="decimal"
                value={wallWidthInput}
                onChange={(event) => onWallWidthChange(event.target.value)}
              />
            </label>
            <label>
              Высота
              <input
                inputMode="decimal"
                value={wallHeightInput}
                onChange={(event) => onWallHeightChange(event.target.value)}
              />
            </label>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Размер плитки, см</legend>
            <label>
              Ширина
              <input
                inputMode="decimal"
                value={tileWidthInput}
                onChange={(event) => onTileWidthChange(event.target.value)}
              />
            </label>
            <label>
              Высота
              <input
                inputMode="decimal"
                value={tileHeightInput}
                onChange={(event) => onTileHeightChange(event.target.value)}
              />
            </label>
          </fieldset>

          {resultText ? <p className={styles.result}>{resultText}</p> : null}

          <input
            ref={tileInputRef}
            className={styles.hiddenInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onTileFileChange}
          />
          <button
            type="button"
            className={canChooseTile ? styles.primary : undefined}
            onClick={onChooseTile}
            disabled={!canChooseTile}
          >
            Выбрать фото плитки
          </button>

          {tilePhotoSelected ? (
            <>
              <div className={styles.row}>
                <button type="button" onClick={() => onRotateTile('left')} disabled={tileBusy}>
                  Повернуть плитку влево
                </button>
                <button type="button" onClick={() => onRotateTile('right')} disabled={tileBusy}>
                  Повернуть плитку вправо
                </button>
              </div>
              <button type="button" onClick={onToggleCompare}>
                {compareOriginal ? 'Вернуться к примерке' : 'Сравнить с исходным фото'}
              </button>
            </>
          ) : null}

          <button type="button" onClick={onToggleMarkup}>
            {markupVisible ? 'Скрыть разметку' : 'Показать разметку'}
          </button>
        </>
      ) : null}

      <p className={styles.note}>
        Это число столбцов и рядов на стене, а не количество плитки для покупки.
      </p>
    </aside>
  );
}
