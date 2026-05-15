"use client";
import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

import { TIERS, TierId } from "@/lib/tiers";
import { BadgeDisplay } from "@/components/BadgeDisplay";

interface LockRow {
  streamId: string;
  amount: string;
  endTs: number;
  tier: TierId | null;
  canceled: boolean;
}

export default function Dashboard() {
  const { publicKey, connected } = useWallet();
  const [locks, setLocks] = useState<LockRow[]>([]);
  const [tier, setTier] = useState<TierId | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!publicKey) return;
    setLoading(true);
    fetch(`/api/lock?owner=${publicKey.toBase58()}`)
      .then((r) => r.json())
      .then((d) => {
        setLocks(d.locks ?? []);
        setTier(d.tier ?? null);
      })
      .finally(() => setLoading(false));
  }, [publicKey]);

  return (
    <main className="min-h-screen px-4 py-10 md:py-16 max-w-4xl mx-auto">
      <header className="mb-10">
        <div className="text-2xl font-display tracking-tight">
          SOAG <span className="text-soag-accent">Vault</span>
        </div>
        <div className="text-xs text-[var(--text-dim)] font-mono">Dashboard</div>
      </header>

      {!connected ? (
        <div className="panel p-8 text-center">
          <div className="text-lg mb-4">Connect a wallet to see your locks and badge.</div>
          <WalletMultiButton />
        </div>
      ) : (
        <>
          <section className="panel p-6 mb-8 flex items-center gap-8">
            {tier ? (
              <BadgeDisplay tier={tier} size={140} />
            ) : (
              <div className="w-[140px] h-[140px] panel flex items-center justify-center text-[var(--text-dim)] text-xs text-center px-3">
                No active badge
              </div>
            )}
            <div className="flex-1">
              <div className="text-sm text-[var(--text-dim)] uppercase tracking-wider">
                Current tier
              </div>
              <div className="text-3xl font-display mt-1">
                {tier ? TIERS[tier].name : "—"}
              </div>
              <div className="text-sm text-[var(--text-dim)] mt-2">
                Multiplier:{" "}
                <span className="text-white font-mono">
                  {tier ? TIERS[tier].multiplier : 1}×
                </span>{" "}
                on Holder Hunt payouts
              </div>
            </div>
          </section>

          <section>
            <div className="text-sm uppercase tracking-wider text-[var(--text-dim)] mb-4">
              Your locks
            </div>
            {loading ? (
              <div className="text-[var(--text-dim)]">Loading…</div>
            ) : locks.length === 0 ? (
              <div className="panel p-6 text-[var(--text-dim)]">
                No SOAG locks yet.{" "}
                <a href="/" className="underline">
                  Lock now
                </a>{" "}
                to earn a badge.
              </div>
            ) : (
              <div className="space-y-3">
                {locks.map((l) => (
                  <div key={l.streamId} className="panel p-4 flex justify-between items-center">
                    <div>
                      <div className="font-mono text-sm">
                        {Number(l.amount).toLocaleString()} SOAG
                      </div>
                      <div className="text-xs text-[var(--text-dim)] mt-1">
                        Unlocks {new Date(l.endTs * 1000).toLocaleDateString()}
                      </div>
                    </div>
                    <div className={`text-sm font-display tier-${l.tier ?? "bronze"}`}>
                      {l.tier ? TIERS[l.tier].name : "Below tier minimum"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
