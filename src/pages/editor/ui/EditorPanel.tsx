import { type ChangeEvent, type RefObject } from 'react';

import styles from './EditorPanel.module.css';

type EditorPanelProps = {
  photoSelected: boolean;
  hint: string;
  photoError: string | null;
  cornersCount: number;
  wallWidthInput: string;
  wallHeightInput: string;
  tileWidthInput: string;
  tileHeightInput: string;
  resultText: string | null;
  markupVisible: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onChoosePhoto: () => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUndoCorner: () => void;
  onResetCorners: () => void;
  onWallWidthChange: (value: string) => void;
  onWallHeightChange: (value: string) => void;
  onTileWidthChange: (value: string) => void;
  onTileHeightChange: (value: string) => void;
  onToggleMarkup: () => void;
};

export function EditorPanel({
  photoSelected,
  hint,
  photoError,
  cornersCount,
  wallWidthInput,
  wallHeightInput,
  tileWidthInput,
  tileHeightInput,
  resultText,
  markupVisible,
  fileInputRef,
  onChoosePhoto,
  onFileChange,
  onUndoCorner,
  onResetCorners,
  onWallWidthChange,
  onWallHeightChange,
  onTileWidthChange,
  onTileHeightChange,
  onToggleMarkup,
}: EditorPanelProps) {
  return (
    <aside className={styles.panel}>
      <p className={styles.hint}>{hint}</p>
      {photoError ? <p className={styles.error}>{photoError}</p> : null}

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
