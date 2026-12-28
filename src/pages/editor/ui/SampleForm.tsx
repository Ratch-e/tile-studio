import { useEffect, useRef, useState } from 'react';

import { nextRotation, type Rotation } from '@/shared/lib';

import { fieldError, type Sample, type Fields } from '../lib/palette';
import { usePhoto } from '../model/usePhoto';

import styles from './Palette.module.css';

export function Thumbnail({ source, rotation }: { source: Blob; rotation: Rotation }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const next = URL.createObjectURL(source);
    if (image.current) image.current.src = next;
    return () => URL.revokeObjectURL(next);
  }, [source]);
  return (
    <img
      className={styles.image}
      alt=""
      ref={image}
      style={{ transform: 'rotate(' + rotation + 'deg)' }}
    />
  );
}

type Props = {
  item: Sample | null;
  busy: boolean;
  close: () => void;
  save: (sample: Sample) => Promise<boolean>;
};
const labels = {
  name: 'Название',
  color: 'Цвет',
  link: 'Ссылка на товар',
  width: 'Ширина, см',
  height: 'Высота, см',
};
const empty = { name: '', color: '', link: '', width: '', height: '' };

function chooseSource(photo: { source: Blob } | null, item: Sample | null) {
  return photo?.source ?? item?.source;
}
function makeSample(
  fields: Fields,
  image: Pick<Sample, 'source' | 'rotation'>,
  item: Sample | null,
) {
  return {
    ...fields,
    id: item?.id ?? crypto.randomUUID(),
    ...image,
    name: fields.name.trim(),
    link: fields.link.trim(),
    color: fields.color.trim(),
  };
}
function useDraft({ item, save }: Props) {
  const [fields, setFields] = useState<Fields>(item ?? empty);
  const [rotation, setRotation] = useState<Rotation>(item?.rotation ?? 0);
  const photo = usePhoto();
  const source = chooseSource(photo.photo, item);
  const [error, setError] = useState('');
  function rotate() {
    setRotation(nextRotation(rotation, 'right'));
    setFields({ ...fields, width: fields.height, height: fields.width });
  }
  async function submit() {
    if (!source) {
      setError('Добавьте фото плитки');
      return;
    }
    const message = fieldError(fields);
    if (message) {
      setError(message);
      return;
    }
    const sample = makeSample(fields, { source, rotation }, item);
    if (!(await save(sample))) setError('Не удалось сохранить образец. Повторите попытку.');
  }
  function load(file?: File) {
    if (!file) return;
    setError('');
    void photo.load(file, () => setRotation(0));
  }
  return { fields, setFields, source, rotation, rotate, submit, load, error, photo };
}

function PhotoFields({ draft }: { draft: ReturnType<typeof useDraft> }) {
  return (
    <>
      {draft.source && <Thumbnail source={draft.source} rotation={draft.rotation} />}
      <label>
        Фото плитки
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            draft.load(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </label>
      {draft.photo.error && (
        <span role="alert">Не удалось открыть фото. Выберите JPEG, PNG или WebP.</span>
      )}
      <button type="button" disabled={!draft.source || draft.photo.busy} onClick={draft.rotate}>
        Повернуть на 90°
      </button>
    </>
  );
}

export function SampleForm(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const draft = useDraft(props);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        if (!props.busy) props.close();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void draft.submit();
        }}
      >
        <FormFields draft={draft} {...props} />
      </form>
    </dialog>
  );
}
function FormFields({ draft, ...props }: Props & { draft: ReturnType<typeof useDraft> }) {
  return (
    <fieldset disabled={props.busy}>
      <legend>{props.item ? 'Изменить образец' : 'Добавить образец'}</legend>
      <PhotoFields draft={draft} />
      {(['name', 'color', 'link', 'width', 'height'] as const).map((key) => (
        <label key={key}>
          {labels[key]}
          <input
            value={draft.fields[key]}
            onChange={(event) => draft.setFields({ ...draft.fields, [key]: event.target.value })}
          />
        </label>
      ))}
      {draft.error && <span role="alert">{draft.error}</span>}
      <div className={styles.row}>
        <button type="button" onClick={props.close}>
          Отмена
        </button>
        <button className={styles.primary} disabled={draft.photo.busy || !!draft.photo.error}>
          Сохранить
        </button>
      </div>
    </fieldset>
  );
}
