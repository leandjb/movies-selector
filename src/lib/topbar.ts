/** The navbar's status view-model: state in, strings and flags out (no DOM). */

export const DEFAULT_LIMIT = 9;

export interface PillModel {
  state: "ready" | "missing";
  count: number;
  label: string;
  ariaLabel: string;
}

export interface ReadinessModel {
  state: "incomplete" | "complete";
  count: number;
  label: string;
  ariaLabel: string;
}

interface VoteInput {
  budget?: number;
  allocated?: number;
}

const toCount = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

/** Votes still to place; a nonsensical budget means "no requirement". */
export function missingVotes(input: VoteInput = {}): number {
  const budget = Number(input?.budget);
  if (!Number.isFinite(budget) || budget <= 0) return 0;
  return Math.max(0, Math.floor(budget) - toCount(input.allocated));
}

export function pill(input: VoteInput): PillModel {
  const state = readiness(input);
  return {
    state: state.state === "complete" ? "ready" : "missing",
    count: state.count,
    label: state.label,
    ariaLabel: state.ariaLabel,
  };
}

export function readiness(input: VoteInput): ReadinessModel {
  const missing = missingVotes(input);
  if (missing === 0) {
    return {
      state: "complete",
      count: 0,
      label: "Show winner",
      ariaLabel: "Show winner",
    };
  }
  const label = missing === 1 ? "1 vote left" : `${missing} votes left`;
  return { state: "incomplete", count: missing, label, ariaLabel: label };
}

/** The board count chip, e.g. "3 / 9". */
export function countChip(input: { count?: number; limit?: number }): string {
  const limit = Number.isFinite(Number(input.limit)) && Number(input.limit) > 0 ? Math.floor(Number(input.limit)) : DEFAULT_LIMIT;
  const count = Math.min(limit, Math.max(0, Math.floor(Number(input.count)) || 0));
  return `${count} / ${limit}`;
}

export function view(input: VoteInput & { count?: number; limit?: number }) {
  return {
    pill: pill(input),
    readiness: readiness(input),
    chip: countChip({ count: input.count, limit: input.limit }),
    revealDisabled: toCount(input.count) === 0,
  };
}
