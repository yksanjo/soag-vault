"use client";
import { TierId, TIERS } from "@/lib/tiers";

export function BadgeDisplay({ tier, size = 160 }: { tier: TierId; size?: number }) {
  const t = TIERS[tier];
  return (
    <div className="flex flex-col items-center gap-2">
      <div style={{ width: size, height: size }}>
        <img src={t.badgeImage} alt={t.badgeName} width={size} height={size} />
      </div>
      <div className={`text-sm font-display tier-${tier}`}>{t.name}</div>
      <div className="text-xs text-[var(--text-dim)]">{t.multiplier}× multiplier</div>
    </div>
  );
}
