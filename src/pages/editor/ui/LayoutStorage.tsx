import styles from './EditorPanel.module.css';

type StorageProps = {
  onDelete: () => void;
  deleteError: boolean;
  persist: boolean;
  hasRoom: boolean;
};

export function LayoutStorage({ onDelete, deleteError, persist, hasRoom }: StorageProps) {
  if (!persist) {
    return (
      <output className={styles.note}>
        Сохранение недоступно. Изменения останутся только до закрытия или обновления страницы.
      </output>
    );
  }
  if (!hasRoom) return null;
  return (
    <>
      <p className={styles.note}>
        Фото остаются в профиле браузера и удаляются при очистке данных сайта.
      </p>
      {deleteError && (
        <p role="alert" className={styles.error}>
          Не удалось удалить макет
        </p>
      )}
      <button type="button" onClick={onDelete}>
        Удалить макет
      </button>
    </>
  );
}
