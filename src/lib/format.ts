import type { Activity, ActivityEnergy, ActivityMinutes } from './types';

const LENGTH: Record<ActivityMinutes, string> = {
  10: '10 min',
  30: '30 min',
  60: 'An hour or more',
};
const ENERGY: Record<ActivityEnergy, string> = {
  low: 'Low energy',
  medium: 'Medium energy',
  high: 'High energy',
};

export function describeActivity({ minutes, energy }: Pick<Activity, 'minutes' | 'energy'>) {
  return `${LENGTH[minutes]} · ${ENERGY[energy]}`;
}

export function timeAgo(timestamp: number, now = Date.now()) {
  const minutes = Math.round((now - timestamp) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(timestamp).toLocaleDateString();
}
