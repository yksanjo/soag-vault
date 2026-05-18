export type TierId = "bronze" | "silver" | "gold";

export interface Tier {
  id: TierId;
  name: string;
  jp: string;
  lockDays: number;
  lockSeconds: number;
  multiplier: number;
  minLockAmount: bigint;
  badgeName: string;
  badgeDescription: string;
  badgeImage: string;
  accent: string;
}

const DAY = 86_400;

export const TIERS: Record<TierId, Tier> = {
  bronze: {
    id: "bronze",
    name: "Barutan Bronze",
    jp: "バルタン銅",
    lockDays: 30,
    lockSeconds: 30 * DAY,
    multiplier: 1.2,
    minLockAmount: 100_000n,
    badgeName: "Barutan Bronze Claw",
    badgeDescription:
      "One claw raised. 30-day SOAG lock. 1.2x Holder Hunt multiplier. Soulbound — earned, never traded.",
    badgeImage: "/badges/bronze.svg",
    accent: "#b87333",
  },
  silver: {
    id: "silver",
    name: "Barutan Silver",
    jp: "バルタン銀",
    lockDays: 90,
    lockSeconds: 90 * DAY,
    multiplier: 1.5,
    minLockAmount: 500_000n,
    badgeName: "Barutan Silver Claws",
    badgeDescription:
      "Crossed claws. 90-day SOAG lock. 1.5x Holder Hunt multiplier. Soulbound — earned, never traded.",
    badgeImage: "/badges/silver.svg",
    accent: "#c0c0c0",
  },
  gold: {
    id: "gold",
    name: "Barutan Gold",
    jp: "バルタン金",
    lockDays: 365,
    lockSeconds: 365 * DAY,
    multiplier: 2.0,
    minLockAmount: 1_000_000n,
    badgeName: "Barutan Gold Claws",
    badgeDescription:
      "Crossed claws crackling with current. 365-day SOAG lock. 2.0x Holder Hunt multiplier. Soulbound — earned, never traded.",
    badgeImage: "/badges/gold.svg",
    accent: "#ffd700",
  },
};

export const TIER_ORDER: TierId[] = ["bronze", "silver", "gold"];

/**
 * Classify a Streamflow lock into a Barutan tier.
 *
 * Streamflow contracts express duration two ways:
 *   - Linear vest (start = now, end = now + N): contract duration = N. Used by our LockForm.
 *   - Cliff-at-date (start = end ≈ unlockDate): contract duration ≈ 0, but funds
 *     are locked from creation until end. Used by streamflow.finance UI when the
 *     user picks "release on date X."
 *
 * For tiering we care about the *effective* lock time the user is committing to
 * from now until unlock. If the contract duration looks like a cliff-at-date
 * (≤ 60 s gap between start and end), fall back to (endTs - now) as the
 * effective duration.
 */
export function tierForDuration(
  lockSeconds: number,
  opts?: { endTs?: number; nowSec?: number },
): TierId | null {
  const isCliffAtDate = lockSeconds <= 60 && opts?.endTs !== undefined;
  if (isCliffAtDate) {
    const now = opts?.nowSec ?? Math.floor(Date.now() / 1000);
    lockSeconds = Math.max(0, opts!.endTs! - now);
  }
  if (lockSeconds >= TIERS.gold.lockSeconds) return "gold";
  if (lockSeconds >= TIERS.silver.lockSeconds) return "silver";
  if (lockSeconds >= TIERS.bronze.lockSeconds) return "bronze";
  return null;
}

export function multiplierFor(tier: TierId | null): number {
  if (!tier) return 1.0;
  return TIERS[tier].multiplier;
}
