import { isVotable } from "./votes";
import type { Movie } from "./types";

export interface WinnerRow {
  id: string;
  title: string | null;
  year: number | null;
  posterUrl: string | null;
  votes: number;
  pct: number;
}

export type TallyResult =
  | { ok: true; total: number; winnerId: string; rows: WinnerRow[] }
  | { ok: false; reason: "missing-votes"; remaining: number }
  | { ok: false; reason: "empty-board" }
  | { ok: false; reason: "no-votable-movies" };

/**
 * Tallies the reveal. Only ready movies count; rows sort by votes descending and
 * the stable sort keeps insertion order for ties, so the earliest-added movie wins.
 */
export function tallyResults(
  movies: readonly Movie[],
  votesById: Record<string, number>,
  budget: number,
): TallyResult {
  if (movies.length === 0) return { ok: false, reason: "empty-board" };
  const votable = movies.filter(isVotable);
  if (votable.length === 0) return { ok: false, reason: "no-votable-movies" };

  const rows: WinnerRow[] = votable.map((m) => {
    const v = votesById[m.id];
    return {
      id: m.id,
      title: m.title,
      year: m.year,
      posterUrl: m.posterUrl,
      votes: Number.isInteger(v) && v! > 0 ? v! : 0,
      pct: 0,
    };
  });

  const total = rows.reduce((sum, r) => sum + r.votes, 0);
  const cap = Number.isInteger(budget) && budget > 0 ? budget : total;
  if (total < cap) return { ok: false, reason: "missing-votes", remaining: cap - total };

  for (const r of rows) r.pct = total > 0 ? Math.round((r.votes / total) * 100) : 0;
  const sorted = [...rows].sort((a, b) => b.votes - a.votes);
  return { ok: true, total, winnerId: sorted[0]!.id, rows: sorted };
}
