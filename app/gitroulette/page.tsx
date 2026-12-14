import type { Metadata } from 'next';
import GitRoulette from './GitRoulette';

export const metadata: Metadata = {
  title: 'GitRoulette | Dev Wrapped',
  description: 'Spin for a GitHub profile and challenge a friend. Highest total after three rounds wins.',
};

export default function GitRoulettePage() {
  return <GitRoulette />;
}
