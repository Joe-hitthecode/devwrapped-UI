'use client';

import { useCallback, useEffect, useState } from 'react';
import { getTopLanguage, type TopLanguageResult } from '@/lib/devwrapped-api';
import styles from './TopLanguage.module.css';

const devsLabel = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'dev' : 'devs'}`;

export default function TopLanguage() {
  const [result, setResult] = useState<TopLanguageResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Fetch on mount and on Retry only; the server caches for ~30s.
  useEffect(() => {
    const abort = new AbortController();
    setResult(null);
    getTopLanguage(5, abort.signal).then(
      (next) => { if (!abort.signal.aborted) setResult(next); },
      () => { /* unmounted */ },
    );
    return () => abort.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return (
    <section className={styles.panel} aria-label="Top programming languages" aria-busy={!result}>
      <p className={styles.label}>Top languages</p>
      {!result && (
        <div className={styles.skeleton} aria-hidden="true">
          <i /><i /><i />
        </div>
      )}
      {result?.kind === 'error' && (
        <div className={styles.state} role="alert">
          <span>Couldn’t load languages.</span>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      )}
      {result?.kind === 'ok' && !result.topLanguage && (
        <p className={styles.state}>No languages yet. Languages appear as wraps are published.</p>
      )}
      {result?.kind === 'ok' && result.topLanguage && (
        <>
          <p className={styles.top}>
            <strong>{result.topLanguage}</strong>
            <span>{devsLabel(result.languages[0]?.devs ?? 0)}</span>
          </p>
          <ol className={styles.list}>
            {result.languages.map(({ language, devs }) => {
              const share = result.totalDevs ? (devs / result.totalDevs) * 100 : 0;
              return (
                <li key={language}>
                  <span className={styles.name}>{language}</span>
                  <span className={styles.bar} aria-hidden="true"><i style={{ width: `${share}%` }} /></span>
                  <span className={styles.pct}>{Math.round(share)}%</span>
                  <span className="sr-only">{devsLabel(devs)}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
