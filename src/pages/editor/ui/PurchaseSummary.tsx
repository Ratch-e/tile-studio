import { useId } from 'react';

import type { TileLayout } from '../lib/layout';
import { countLayoutTiles, countPurchase, parseReservePercent } from '../lib/purchase';
import { formatLayoutCount } from './hint';
import type { EditorDocument } from './useEditorDocument';

import styles from './EditorPanel.module.css';

type ReserveField = EditorDocument['reserveField'];

type AmountProps = { label: string; tiles: number; className?: string | undefined };

function Amount({ label, tiles, className = styles.amount }: AmountProps) {
  return (
    <p className={className}>
      <span>{label}</span>
      <span>{tiles} шт.</span>
    </p>
  );
}

function ReserveInput({ value, onChange, invalid }: ReserveField & { invalid: boolean }) {
  const errorId = useId();
  return (
    <>
      <label>
        Запас, %
        <input
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
      </label>
      {invalid && (
        <p id={errorId} className={styles.error}>
          Введите целое число от 0 до 100
        </p>
      )}
    </>
  );
}

export function PurchaseSummary({
  layout,
  reserve,
}: {
  layout: TileLayout;
  reserve: ReserveField;
}) {
  const layoutTiles = countLayoutTiles(layout);
  const percent = parseReservePercent(reserve.value);
  const purchase = percent === null ? null : countPurchase(layoutTiles, percent);
  return (
    <fieldset className={styles.fieldset}>
      <legend>Расчёт</legend>
      <p className={styles.result}>{formatLayoutCount(layout.columns, layout.rows)}</p>
      <Amount label="На раскладку" tiles={layoutTiles} />
      <ReserveInput {...reserve} invalid={purchase === null} />
      {purchase && (
        <>
          <Amount label="Дополнительно" tiles={purchase.reserveTiles} />
          <Amount label="К покупке" tiles={purchase.totalTiles} className={styles.total} />
        </>
      )}
      <p className={styles.note}>
        Расчёт только для отмеченной области. Каждая подрезка считается за целую плитку.
      </p>
    </fieldset>
  );
}
