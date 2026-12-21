import { Link, useSearchParams } from 'react-router';
import type { CharacterSummary } from '../../core/types.ts';
import styles from './CharacterCard.module.css';

interface CharacterCardProps {
  character: CharacterSummary;
}

/**
 * One catalog entry. The whole card is a link into the detail route —
 * query params ride along so closing the detail restores the exact list state.
 */
export function CharacterCard({ character }: CharacterCardProps) {
  const [searchParams] = useSearchParams();

  return (
    <Link
      to={{ pathname: `/character/${character.id}`, search: searchParams.toString() }}
      className={styles.card}
    >
      <img src={character.image} alt="" className={styles.image} loading="lazy" />
      <div className={styles.info}>
        <span className={styles.name}>{character.name}</span>
        <span className={styles.meta}>
          {character.status} — {character.species}
        </span>
      </div>
    </Link>
  );
}
