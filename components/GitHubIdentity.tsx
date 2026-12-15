'use client';

import { useState } from 'react';
import { fmt, type FeedPerson } from '@/lib/sample-data';

export function GitHubAvatar({ handle, src, className }: {
  handle?: string;
  src?: string;
  className: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const fallback = handle ? `https://github.com/${encodeURIComponent(handle)}.png?size=160` : '';
  const url = src && !failed.includes(src) ? src : fallback;
  const style = `${className} shrink-0 rounded-full object-cover`;
  if (!url || failed.includes(url)) {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className={style} fill="currentColor">
        <circle cx="16" cy="16" r="16" opacity=".12" />
        <circle cx="16" cy="12" r="5" /><path d="M6 27a10 9 0 0 1 20 0Z" />
      </svg>
    );
  }
  return <img className={style} src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailed((urls) => [...urls, url])} />;
}

export function FeedStats({ person, expanded = false }: { person: FeedPerson; expanded?: boolean }) {
  const github = person.github;
  const metrics = [
    ['2026 commits', fmt(person.commits)],
    ['Followers', github && fmt(github.followers)],
    ['Public repos', github && fmt(github.publicRepos)],
  ];
  if (expanded && github) {
    metrics.push(['Following', fmt(github.following)], ['Starred repos', fmt(github.starredRepos)],
      ['Contributions', fmt(github.contributions)]);
  }
  return (
    <span className={`grid grid-cols-3 gap-x-1 gap-y-3 ${expanded ? 'mt-4 text-lg' : 'mt-auto border-t border-current/10 pt-2 text-sm'}`}>
      {metrics.map(([label, value]) => (
        <span key={label} className="min-w-0">
          <b className="block font-extrabold tabular-nums leading-tight [overflow-wrap:anywhere]">{value ?? '—'}</b>
          <span className={expanded ? 'block text-xs text-neutral-400' : 'landing-muted block text-[11px]'}>{label}</span>
        </span>
      ))}
    </span>
  );
}
