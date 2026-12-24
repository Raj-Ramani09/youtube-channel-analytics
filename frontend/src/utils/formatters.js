export function formatCompactNumber(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  const n = Number(num);
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function formatFullNumber(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
  return Math.round(Number(num)).toLocaleString();
}

export function formatDateShort(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatSecondsToMinSec(seconds) {
  if (!seconds && seconds !== 0) return '—';
  const s = Math.round(seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}
