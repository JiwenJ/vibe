import type { BossOutcome } from "./game-data";

export function bossLossForOutcome(outcome: BossOutcome, balance: number): number {
  if (outcome === "counter") return 0;

  const availableBalance = Math.max(0, Math.round(balance));
  if (availableBalance === 0) return 0;
  const ratio = outcome === "contain" ? 0.2 : 0.7;
  const minimum = outcome === "contain" ? 5_000 : 45_000;
  const maximum = outcome === "contain" ? 35_000 : 70_000;
  const rounded = Math.round((balance * ratio) / 1_000) * 1_000;
  return -Math.min(availableBalance, maximum, Math.max(minimum, rounded));
}
