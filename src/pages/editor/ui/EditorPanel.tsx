import type { SizeInput } from '../lib/parseSize';
import type { PhotoError } from '../model/usePhoto';
import { getEditorHint } from './hint';
import { PurchaseSummary } from './PurchaseSummary';
import type { EditorDocument } from './useEditorDocument';
import type { EditorView } from './useEditorView';
import type { PhotoInput } from './usePhotoInput';

import styles from './EditorPanel.module.css';

const ROOM_ERRORS: Record<PhotoError, string> = {
  load: 'Не удалось прочитать фото. Выберите файл JPEG, PNG или WebP. Предыдущее фото сохранено.',
  rotate: 'Не удалось повернуть фото. Попробуйте ещё раз.',
};

const TILE_ERRORS: Record<PhotoError, string> = {
  load: 'Не удалось прочитать фото плитки. Выберите файл JPEG, PNG или WebP. Предыдущий образец сохранён.',
  rotate: 'Не удалось повернуть фото плитки. Попробуйте ещё раз.',
};

const TEXTURE_ERROR = 'Не удалось показать плитку. Выберите фото меньшего размера.';

type PanelProps = {
  room: PhotoInput;
  tile: PhotoInput;
  doc: EditorDocument;
  view: EditorView;
  textureFailed: boolean;
  onDelete: () => void;
};

type SizeFieldsProps = {
  legend: string;
  value: SizeInput;
  onChange: (value: SizeInput) => void;
};

function SizeFields({ legend, value, onChange }: SizeFieldsProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend>{legend}</legend>
      <label>
        Ширина
        <input
          inputMode="decimal"
          value={value.width}
          onChange={(event) => onChange({ ...value, width: event.target.value })}
        />
      </label>
      <label>
        Высота
        <input
          inputMode="decimal"
          value={value.height}
          onChange={(event) => onChange({ ...value, height: event.target.value })}
        />
      </label>
    </fieldset>
  );
}

function PhotoPicker({
  input,
  label,
  disabled = false,
}: {
  input: PhotoInput;
  label: string;
  disabled?: boolean;
}) {
  return (
    <>
      <input
        ref={input.ref}
        className={styles.hiddenInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={input.onChange}
      />
      <button
        type="button"
        className={disabled ? undefined : styles.primary}
        onClick={input.choose}
        disabled={disabled}
      >
        {label}
      </button>
    </>
  );
}

function RotationButtons({
  input,
  label,
  locked = false,
}: {
  input: PhotoInput;
  label: string;
  locked?: boolean;
}) {
  const disabled = locked || input.busy;
  return (
    <div className={styles.row}>
      <button type="button" onClick={() => input.turn('left')} disabled={disabled}>
        Повернуть {label} влево
      </button>
      <button type="button" onClick={() => input.turn('right')} disabled={disabled}>
        Повернуть {label} вправо
      </button>
    </div>
  );
}

function MarkingButtons({ doc, view }: Pick<PanelProps, 'doc' | 'view'>) {
  const empty = doc.corners.length === 0;
  function edit(action: () => void) {
    action();
    view.showMarking();
  }
  return (
    <div className={styles.row}>
      <button type="button" onClick={() => edit(doc.undo)} disabled={empty}>
        Отменить угол
      </button>
      <button type="button" onClick={() => edit(doc.reset)} disabled={empty}>
        Начать заново
      </button>
    </div>
  );
}

function SampleControls({ tile, view, doc }: Pick<PanelProps, 'tile' | 'view' | 'doc'>) {
  const layout = doc.placement?.layout;
  return (
    <>
      {layout && <PurchaseSummary layout={layout} reserve={doc.reserveField} />}
      <PhotoPicker input={tile} label="Выбрать фото плитки" disabled={!layout} />
      {tile.photo && (
        <>
          <RotationButtons input={tile} label="плитку" />
          <button type="button" onClick={view.toggleCompare}>
            {view.compareOriginal ? 'Вернуться к примерке' : 'Сравнить с исходным фото'}
          </button>
        </>
      )}
    </>
  );
}

function MarkupToggle({ view }: Pick<PanelProps, 'view'>) {
  return (
    <button type="button" onClick={view.toggleMarkup} disabled={view.compareOriginal}>
      {view.markupVisible ? 'Скрыть разметку' : 'Показать разметку'}
    </button>
  );
}

function PanelErrors({
  room,
  tile,
  textureFailed,
}: Pick<PanelProps, 'room' | 'tile' | 'textureFailed'>) {
  const textureError = textureFailed ? TEXTURE_ERROR : null;
  const tileError = tile.error ? TILE_ERRORS[tile.error] : textureError;
  return (
    <>
      {room.error && <p className={styles.error}>{ROOM_ERRORS[room.error]}</p>}
      {tileError && <p className={styles.error}>{tileError}</p>}
    </>
  );
}

function LayoutStorage({ onDelete }: { onDelete: () => void }) {
  return (
    <>
      <p className={styles.note}>
        Фото остаются в профиле браузера и удаляются при очистке данных сайта.
      </p>
      <button type="button" onClick={onDelete}>
        Удалить макет
      </button>
    </>
  );
}

export function EditorPanel({ room, tile, doc, view, textureFailed, onDelete }: PanelProps) {
  const hint = getEditorHint({
    ...doc.status,
    hasPhoto: room.photo !== null,
    cornersCount: doc.corners.length,
    hasTilePhoto: tile.photo !== null,
    markupVisible: view.markupVisible,
    compareOriginal: view.compareOriginal,
  });
  return (
    <aside className={styles.panel}>
      <p className={styles.hint}>{hint}</p>
      <PanelErrors room={room} tile={tile} textureFailed={textureFailed} />
      <PhotoPicker input={room} label="Выбрать фото комнаты" />
      {room.photo && (
        <>
          <RotationButtons input={room} label="фото" locked={view.dragging} />
          <MarkingButtons doc={doc} view={view} />
          <SizeFields legend="Размер стены, см" {...doc.wallFields} />
          <SizeFields legend="Размер плитки, см" {...doc.tileFields} />
          <SampleControls tile={tile} doc={doc} view={view} />
          <MarkupToggle view={view} />
          <LayoutStorage onDelete={onDelete} />
        </>
      )}
    </aside>
  );
}
