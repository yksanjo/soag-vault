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

export function tierForDuration(lockSeconds: number): TierId | null {
  if (lockSeconds >= TIERS.gold.lockSeconds) return "gold";
  if (lockSeconds >= TIERS.silver.lockSeconds) return "silver";
  if (lockSeconds >= TIERS.bronze.lockSeconds) return "bronze";
  return null;
}

export function multiplierFor(tier: TierId | null): number {
  if (!tier) return 1.0;
  return TIERS[tier].multiplier;
}
