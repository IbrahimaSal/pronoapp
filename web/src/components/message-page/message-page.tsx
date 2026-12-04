import { Brand } from '../brand/brand';
import styles from './message-page.module.css';

// Page centrée (connexion en attente, introuvable, erreur) : identité, titre, texte, une action.
export function MessagePage({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <Brand />
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.text}>{text}</p>
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    </main>
  );
}
