import Image from 'next/image';
import { avatarSrc } from '../../lib/avatars/avatars';
import styles from './user-avatar.module.css';

// Avatar du joueur (identifiant choisi sur mobile ou sur le web), sinon ses initiales.
export function UserAvatar({ avatarId, name, size }: { avatarId: string | null | undefined; name: string; size: number }) {
  const src = avatarSrc(avatarId);
  const box = { width: `${size / 16}rem`, height: `${size / 16}rem` };
  if (src) return <Image src={src} alt="" width={size} height={size} className={styles.avatar} style={box} />;
  const initials = name
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return (
    <span className={`${styles.avatar} ${styles.initials}`} style={{ ...box, fontSize: `${size / 40}rem` }} aria-hidden="true">
      {initials}
    </span>
  );
}
