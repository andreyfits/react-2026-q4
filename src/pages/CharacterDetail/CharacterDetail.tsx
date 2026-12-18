import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { CharacterNotFoundError, fetchCharacterById } from '../../core/api/fetchCharacterById.ts';
import type { CharacterDetails } from '../../core/types.ts';
import styles from './CharacterDetail.module.css';

interface DetailResult {
  key: string;
  data?: CharacterDetails;
  error?: string;
}

/**
 * The detail pane of the master-detail pair, rendered through the catalog's Outlet.
 * The id arrives as a route param; closing navigates back to the bare list with
 * the query string intact, so the user's page and search survive. Closable via
 * the close button or the Escape key.
 */
export function CharacterDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const close = () => {
    navigate({ pathname: '/', search: searchParams.toString() });
  };

  // Escape is the keyboard way out — additive to the close button, not a replacement.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate({ pathname: '/', search: searchParams.toString() });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [navigate, searchParams]);

  // Same keyed-result pattern as the catalog: "loading" is derived from the key
  // mismatch, so the effect only writes asynchronously — never synchronously.
  const fetchKey = String(id);
  const [result, setResult] = useState<DetailResult | null>(null);
  const isCurrent = result !== null && result.key === fetchKey;
  const loading = !isCurrent;
  const error = isCurrent ? (result.error ?? null) : null;
  const details = isCurrent && result.data !== undefined ? result.data : null;

  useEffect(() => {
    const controller = new AbortController();
    fetchCharacterById(id, controller.signal)
      .then((data) => {
        setResult({ key: fetchKey, data });
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') {
          return;
        }
        setResult({
          key: fetchKey,
          error:
            reason instanceof CharacterNotFoundError || reason instanceof Error
              ? reason.message
              : 'Failed to load the character',
        });
      });
    return () => {
      controller.abort();
    };
  }, [id, fetchKey]);

  return (
    <article className={styles.panel}>
      <div className={styles.headerRow}>
        <h2 className={styles.heading}>Details</h2>
        <button
          type="button"
          className={styles.closeButton}
          aria-label="Close details"
          onClick={close}
        >
          ×
        </button>
      </div>

      {loading ? <p className={styles.status}>Loading details…</p> : null}

      {error !== null ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {details !== null ? (
        <div className={styles.content}>
          <img src={details.image} alt={details.name} className={styles.image} />
          <h3 className={styles.name}>{details.name}</h3>
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Status</dt>
              <dd>{details.status}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Species</dt>
              <dd>{details.species}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Gender</dt>
              <dd>{details.gender}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Origin</dt>
              <dd>{details.origin}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Last known location</dt>
              <dd>{details.location}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Episodes</dt>
              <dd>{details.episodeCount}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </article>
  );
}
