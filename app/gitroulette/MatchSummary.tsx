'use client';

import { type CSSProperties, type ReactNode, type Ref } from 'react';
import { matchWinner, profilePoints, type Game, type GameProfile, type Player } from '@/lib/gitroulette';
import { fmt } from '@/lib/sample-data';
import { GameProfileCard, PLAYER_COLORS } from './GameProfiles';
import styles from './gitroulette.module.css';

const PLAYERS = [0, 1] as const;

export default function MatchSummary({ game, playerNames, titleRef, onInspect, onReplay, celebration }: {
  game: Game;
  playerNames: string[];
  titleRef: Ref<HTMLHeadingElement>;
  onInspect: (profile: GameProfile) => void;
  onReplay: () => void;
  celebration?: ReactNode;
}) {
  const winner = matchWinner(game.scores);
  const rounds = Array.from({ length: game.round }, (_, index) => index + 1);

  return (
    <section className={styles.summary} aria-labelledby="gitroulette-summary-title">
      <div className={styles.summaryHero}>
        {celebration}
        <h1 id="gitroulette-summary-title" ref={titleRef} tabIndex={-1}>Match summary</h1>
        <p>{winner === null ? 'Match tied' : `${playerNames[winner]} wins the match!`}</p>
      </div>
      <div className={styles.scoreboard} aria-label="Final scores">
        {PLAYERS.map((player) => (
          <div
            className={styles.score}
            data-winner={winner === player}
            key={player}
            style={{ '--player': PLAYER_COLORS[player] } as CSSProperties}
          >
            <div><h2>{playerNames[player]}</h2><span>Total points</span></div>
            <strong>{fmt(game.scores[player])}</strong>
          </div>
        ))}
      </div>
      {rounds.map((round) => {
        const draws = game.draws.filter((draw) => draw.round === round);
        const profiles = PLAYERS.map((player) => {
          const spin = draws.find((draw) => draw.player === player && draw.spin.valid)?.spin;
          return spin?.valid ? spin.profile : null;
        });
        const points = profiles.map((profile) => profile ? profilePoints(profile) : 0);
        const leader = matchWinner([points[0], points[1]]);
        return (
          <section key={round} className={styles.summaryRound} aria-labelledby={`gitroulette-round-${round}`}>
            <div className={styles.summaryRoundHeading}>
              <h2 id={`gitroulette-round-${round}`}>Round {round}</h2>
              <span>{leader === null ? 'Tied' : `${playerNames[leader]} led`}</span>
            </div>
            <div className={styles.matchup}>
              {PLAYERS.map((player: Player) => (
                <div
                  key={player}
                  className={styles.summaryPlayer}
                  style={{ '--player': PLAYER_COLORS[player] } as CSSProperties}
                >
                  <p className={styles.summaryPlayerLabel}>{playerNames[player]}</p>
                  <GameProfileCard
                    profile={profiles[player]}
                    player={player}
                    playerName={playerNames[player]}
                    opponent={profiles[player === 0 ? 1 : 0]}
                    wonRound={leader === player}
                    onInspect={onInspect}
                  />
                  {draws.some(({ player: owner, spin }) => owner === player && !spin.valid) && (
                    <ul className={styles.missedDraws} aria-label={`${playerNames[player]} invalid spins`}>
                      {draws.map(({ player: owner, spin }, index) => owner === player && !spin.valid && (
                        <li key={index}>{spin.username ? `@${spin.username} · invalid draw` : 'Invalid draw'}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <button type="button" className={styles.action} onClick={onReplay}>Play Again <span aria-hidden="true">↻</span></button>
    </section>
  );
}
