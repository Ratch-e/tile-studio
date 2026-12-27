import styles from './EditorHeader.module.css';

export function EditorHeader() {
  return (
    <header className={styles.header}>
      <h1>Tile Studio</h1>
      <p>Покажем, сколько рядов плитки получится на стене.</p>
    </header>
  );
}
