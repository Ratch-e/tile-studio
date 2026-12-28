import { useState } from 'react';

import type { Sample } from '../lib/palette';
import { SampleForm, Thumbnail } from './SampleForm';
import type { EditorDocument } from './useEditorDocument';
import type { usePalette } from './usePalette';
import type { PhotoInput } from './usePhotoInput';

import styles from './Palette.module.css';

type Props = {
  palette: ReturnType<typeof usePalette>;
  doc: EditorDocument;
  tile: PhotoInput;
  persist: boolean;
};
type CardProps = {
  item: Sample;
  active: boolean;
  select: () => void;
  edit: () => void;
  remove: () => void;
  busy: boolean;
};

function Card(props: CardProps) {
  const { item, active, select } = props;

  return (
    <article>
      <button className={styles.sample} aria-pressed={active} onClick={select}>
        <Thumbnail {...item} />
        <strong>
          {active && '✓ '}
          {item.name}
        </strong>
        <span>
          {item.width} × {item.height} см
        </span>
        {item.color && <span>{item.color}</span>}
      </button>
      <Menu {...props} />
    </article>
  );
}

function matchesPhoto(item: Sample, tile: PhotoInput) {
  return tile.photo?.source === item.source && tile.photo.rotation === item.rotation;
}
function useSelection({ doc, tile }: Props) {
  const [selected, setSelected] = useState<Sample>();
  const { hasWallSize, hasValidQuad } = doc.status;
  const hint = !hasValidQuad
    ? 'Для примерки отметьте четыре угла стены'
    : !hasWallSize
      ? 'Укажите размеры стены'
      : 'Выберите образец для примерки';
  function select(item: Sample) {
    if (!hasValidQuad || !hasWallSize) return;
    void tile.applySample(item, () => {
      doc.tileFields.onChange({ width: item.width, height: item.height });
      setSelected(item);
    });
  }
  function active(item: Sample) {
    const { width, height } = doc.tileFields.value;
    return (
      selected === item &&
      matchesPhoto(item, tile) &&
      width === item.width &&
      height === item.height
    );
  }
  return { select, active, hint };
}

function useActions({ items, commit }: Props['palette']) {
  const [editing, edit] = useState<Sample | null | undefined>();
  const [failed, setFailed] = useState(false);
  async function remove(item: Sample) {
    if (!window.confirm('Удалить образец «' + item.name + '»?')) return;
    setFailed(!(await commit(items.filter((entry) => entry !== item))));
  }
  async function save(item: Sample) {
    const next = editing
      ? items.map((entry) => (entry === editing ? item : entry))
      : [...items, item];
    if (!(await commit(next))) return false;
    setFailed(false);
    edit(undefined);
    return true;
  }
  return { editing, edit, remove, failed, save };
}

export function Palette(props: Props) {
  const { items, status, retry } = props.palette;
  const actions = useActions(props.palette);
  const selection = useSelection(props);
  return (
    <section className={styles.panel} aria-label="Палитра">
      <Heading busy={status !== 'ready'} add={() => actions.edit(null)} />
      <Temporary persist={props.persist} />
      {status === 'failed' && (
        <button onClick={retry}>Не удалось открыть палитру. Повторить загрузку</button>
      )}
      {actions.failed && <p role="alert">Не удалось удалить образец</p>}
      <p>{items.length ? selection.hint : 'Добавьте фото одной плитки'}</p>
      <Cards {...props} actions={actions} selection={selection} />
      {actions.editing !== undefined && (
        <SampleForm
          item={actions.editing}
          busy={status !== 'ready'}
          close={() => actions.edit(undefined)}
          save={actions.save}
        />
      )}
    </section>
  );
}
function Heading({ busy, add }: { busy: boolean; add: () => void }) {
  return (
    <div className={styles.row}>
      <h2>Палитра</h2>
      <button className={styles.primary} onClick={add} disabled={busy}>
        Добавить
      </button>
    </div>
  );
}
function ProductLink({ link }: { link: string }) {
  return link ? (
    <a href={link} target="_blank" rel="noopener noreferrer">
      К товару
    </a>
  ) : null;
}
function useMenu(name: string) {
  const [open, setOpen] = useState(false);
  const toggle = {
    'aria-label': 'Действия — ' + name,
    'aria-expanded': open,
    onClick: () => setOpen(!open),
  };
  function invoke(action: () => void) {
    setOpen(false);
    action();
  }
  return { open, toggle, invoke };
}
function Menu({ item, edit, remove, busy }: CardProps) {
  const { open, toggle, invoke } = useMenu(item.name);
  return (
    <>
      <div className={styles.row}>
        <ProductLink link={item.link} />
        <button {...toggle} disabled={busy}>
          ⋯
        </button>
      </div>
      {open && (
        <div className={styles.actions}>
          <button disabled={busy} onClick={() => invoke(edit)}>
            Изменить
          </button>
          <button disabled={busy} onClick={() => invoke(remove)}>
            Удалить
          </button>
        </div>
      )}
    </>
  );
}
function Cards({
  palette,
  actions,
  selection,
}: Props & { actions: ReturnType<typeof useActions>; selection: ReturnType<typeof useSelection> }) {
  const { items, status } = palette;
  const busy = status !== 'ready';
  return (
    <div className={styles.grid}>
      {items.map((item) => (
        <Card
          key={item.id}
          item={item}
          busy={busy}
          active={selection.active(item)}
          select={() => selection.select(item)}
          edit={() => actions.edit(item)}
          remove={() => void actions.remove(item)}
        />
      ))}
    </div>
  );
}
function Temporary({ persist }: { persist: boolean }) {
  return persist ? null : <p>Временный режим. Палитра не сохранится после перезагрузки.</p>;
}
