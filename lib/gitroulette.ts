export type Player = 0 | 1;

export interface StatsPeriod {
  from: string;
  to: string;
}

export interface GameProfile {
  username: string;
  name: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
  followers: number;
  following: number;
  publicRepos: number;
  commits: number;
  starredRepos: number;
  contributions: number;
  statsPeriod?: StatsPeriod;
}

export type SpinResult =
  | { valid: true; profile: GameProfile }
  | { valid: false; username?: string };

// ---- Display helpers -------------------------------------------------------

export function accountAge(createdAt: string, now = new Date()): string {
  const start = new Date(createdAt);
  if (Number.isNaN(start.getTime())) return 'unknown';
  let months = (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + now.getUTCMonth() - start.getUTCMonth();
  if (now.getUTCDate() < start.getUTCDate()) months -= 1;
  months = Math.max(0, months);
  const years = Math.floor(months / 12);
  return years ? `${years}y ${months % 12}mo` : `${months}mo`;
}

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function statsPeriodLabel(period?: StatsPeriod): string | null {
  if (!period) return null;
  const from = new Date(period.from);
  const to = new Date(period.to);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;
  return `Commits & contributions: ${DATE_FORMAT.format(from)} – ${DATE_FORMAT.format(to)} (UTC)`;
}

const AVATAR_COLORS = ['#ff89bf', '#81e9bf', '#c9a5ff', '#7ab8ff', '#ffb36b', '#d9ff4a'];
export function avatarColor(username: string): string {
  let hash = 0;
  for (const char of username) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function profilePoints(profile: GameProfile): number {
  return profile.followers + profile.commits + profile.starredRepos + profile.contributions;
}

function highestScorer(first: number, second: number): Player | null {
  return first === second ? null : first > second ? 0 : 1;
}

export function matchWinner(scores: Game['scores']): Player | null {
  return highestScorer(...scores);
}

export interface GameDraw {
  round: number;
  player: Player;
  spin: SpinResult;
}

export interface Game {
  round: number;
  active: Player;
  chances: number;
  scores: [number, number];
  draws: GameDraw[];
  profiles: [GameProfile | null, GameProfile | null];
  result: { winner: Player | null } | null;
  message: string;
}

export const MATCH_ROUNDS = 3;
export const CHANCES_PER_TURN = 3;

export function newGame(): Game {
  return {
    round: 1, active: 0, chances: CHANCES_PER_TURN, scores: [0, 0], draws: [],
    profiles: [null, null], result: null, message: 'Player 1, spin to draw your first profile.',
  };
}

const otherPlayer = (player: Player): Player => player === 0 ? 1 : 0;
const playerName = (player: Player) => `Player ${player + 1}`;

export function nextRound(game: Game): Game {
  if (!game.result || game.round >= MATCH_ROUNDS) return game;
  const active: Player = game.round % 2 === 0 ? 0 : 1;
  return {
    ...newGame(), round: game.round + 1, scores: game.scores, draws: game.draws, active,
    message: `${playerName(active)}, start the next round.`,
  };
}

export function applySpin(game: Game, spin: SpinResult): Game {
  const { active, profiles, chances, scores } = game;
  if (game.result || profiles[active]) return game;
  const opponent = otherPlayer(active);
  const draws = [...game.draws, { round: game.round, player: active, spin }];

  if (!spin.valid) {
    const lastChance = chances === 1;
    // A locked profile stays in play. The same player gets a fresh turn if
    // their opponent has already completed theirs.
    const next = lastChance && !profiles[opponent] ? opponent : active;
    return {
      ...game,
      active: next,
      draws,
      chances: lastChance ? CHANCES_PER_TURN : chances - 1,
      message: !lastChance
        ? `Invalid profile. ${chances - 1} ${chances === 2 ? 'chance' : 'chances'} left this turn.`
        : next === active
          ? `Invalid profile. ${playerName(opponent)} already locked in. ${playerName(active)} gets a fresh turn.`
          : `Invalid profile. ${playerName(active)} used all three chances. Pass to ${playerName(next)}.`,
    };
  }

  const picks: Game['profiles'] = [...profiles];
  const totals: Game['scores'] = [...scores];
  picks[active] = spin.profile;
  const points = profilePoints(spin.profile);
  totals[active] += points;

  const [first, second] = picks;
  if (!first || !second) {
    return {
      ...game, active: opponent, chances: CHANCES_PER_TURN, profiles: picks, scores: totals, draws,
      message: `${playerName(active)} banked ${points.toLocaleString('en-US')} points. Pass to ${playerName(opponent)}.`,
    };
  }

  const winner = highestScorer(profilePoints(first), profilePoints(second));
  const leader = matchWinner(totals);
  const message = game.round === MATCH_ROUNDS
    ? leader === null ? 'Match tied. Both players finished with the same total.' : `${playerName(leader)} wins the match on total points!`
    : winner === null ? 'Round tied. Both players bank the points they earned.' : `${playerName(winner)} scored more this round.`;

  return { ...game, profiles: picks, scores: totals, draws, result: { winner }, message };
}
