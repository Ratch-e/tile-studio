import type { SaveStatus } from './useSavedLayout';

import styles from './EditorHeader.module.css';

const SAVE_TEXT: Record<Exclude<SaveStatus, 'idle' | 'error'>, string> = {
  saving: 'Сохраняем…',
  saved: 'Сохранено в браузере',
};

type HeaderProps = {
  saveStatus: SaveStatus;
  onRetry: () => void;
};

export function EditorHeader({ saveStatus, onRetry }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1>Tile Studio</h1>
      <p>Покажем, как плитка ляжет на стену.</p>
      {saveStatus === 'error' ? (
        <p className={styles.saveError}>
          Не удалось сохранить изменения{' '}
          <button type="button" onClick={onRetry}>
            Повторить
          </button>
        </p>
      ) : (
        saveStatus !== 'idle' && <p>{SAVE_TEXT[saveStatus]}</p>
      )}
    </header>
  );
}
