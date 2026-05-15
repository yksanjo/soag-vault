"use client";
import { Tier } from "@/lib/tiers";

export function TierCard({
  tier,
  selected,
  onSelect,
}: {
  tier: Tier;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`panel p-5 text-left transition w-full ${
        selected ? "ring-2 ring-soag-accent" : "hover:border-white/30"
      }`}
    >
      <div className="flex items-baseline justify-between">
        <div>
          <div className={`text-xl font-display tier-${tier.id}`}>
            {tier.name}
          </div>
          <div className="text-xs text-[var(--text-dim)] mt-0.5">{tier.jp}</div>
        </div>
        <div className={`text-2xl font-mono tier-${tier.id}`}>
          {tier.multiplier}×
        </div>
      </div>
      <div className="mt-4 text-sm text-[var(--text-dim)]">
        <div>
          Lock: <span className="text-white">{tier.lockDays} days</span>
        </div>
        <div>
          Min: <span className="text-white">{Number(tier.minLockAmount).toLocaleString()} SOAG</span>
        </div>
        <div className="mt-2">
          Holder Hunt payouts at <span className="text-white">{tier.multiplier}×</span>
        </div>
      </div>
    </button>
  );
}
