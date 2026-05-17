"use client";
import { useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { LAMPORTS_PER_SOL, type Transaction } from "@solana/web3.js";

import { TIERS, TIER_ORDER, TierId } from "@/lib/tiers";
import { toBaseUnits } from "@/lib/soag";
import { TierCard } from "./TierCard";

// Streamflow lockup needs ~0.012 SOL: stream PDA rent + Token-2022 escrow ATA rent + fees.
// Warn the user below 0.02 SOL so they top up before the wallet returns a simulation failure.
const MIN_SOL_FOR_LOCK = 0.02;

export function LockForm() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const { connected, publicKey } = wallet;
  const [tier, setTier] = useState<TierId>("silver");
  const [amount, setAmount] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [solBalance, setSolBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!publicKey) {
      setSolBalance(null);
      return;
    }
    let cancelled = false;
    connection
      .getBalance(publicKey)
      .then((lamports) => {
        if (!cancelled) setSolBalance(lamports / LAMPORTS_PER_SOL);
      })
      .catch(() => {
        if (!cancelled) setSolBalance(null);
      });
    return () => {
      cancelled = true;
    };
  }, [connection, publicKey, signature]);

  const minAmount = Number(TIERS[tier].minLockAmount);
  const amountNum = Number(amount || "0");
  const hasEnoughSol = solBalance === null || solBalance >= MIN_SOL_FOR_LOCK;
  const valid = connected && amountNum >= minAmount && hasEnoughSol;

  async function onLock() {
    if (!publicKey || !valid || !wallet.signTransaction) return;
    setSubmitting(true);
    setError(null);
    setSignature(null);
    try {
      const { createSoagLock } = await import("@/lib/streamflow");
      const sign = wallet.signTransaction as (tx: Transaction) => Promise<Transaction>;
      const signAll =
        (wallet.signAllTransactions as ((txs: Transaction[]) => Promise<Transaction[]>) | undefined) ??
        ((txs: Transaction[]) => Promise.all(txs.map((t) => sign(t))));
      const { signature: sig } = await createSoagLock({
        wallet: {
          publicKey,
          signTransaction: sign,
          signAllTransactions: signAll,
        },
        amount: toBaseUnits(amount),
        durationSeconds: TIERS[tier].lockSeconds,
      });
      setSignature(sig);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="text-sm uppercase tracking-wider text-[var(--text-dim)] mb-3">
          1. Pick your tier
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TIER_ORDER.map((id) => (
            <TierCard
              key={id}
              tier={TIERS[id]}
              selected={tier === id}
              onSelect={() => setTier(id)}
            />
          ))}
        </div>
      </div>

      <div>
        <div className="text-sm uppercase tracking-wider text-[var(--text-dim)] mb-3">
          2. Lock SOAG
        </div>
        <div className="panel p-5">
          <label className="block text-sm text-[var(--text-dim)] mb-2">
            Amount (min {minAmount.toLocaleString()} SOAG for {TIERS[tier].name})
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`${minAmount.toLocaleString()}`}
            className="w-full bg-transparent border border-[var(--border)] rounded-lg p-3 text-lg font-mono outline-none focus:border-white/30"
          />
          {connected && solBalance !== null && solBalance < MIN_SOL_FOR_LOCK && (
            <div className="mt-3 text-sm font-mono p-3 rounded-lg border border-yellow-500/40 bg-yellow-500/5 text-yellow-200">
              ⚠ Low SOL: <span className="text-white">{solBalance.toFixed(4)} SOL</span> in
              wallet. You need at least <span className="text-white">{MIN_SOL_FOR_LOCK} SOL</span>{" "}
              to cover Streamflow rent + fees. Top up first, otherwise your wallet will say
              "Transaction may fail."
            </div>
          )}
          <div className="mt-4 flex items-center justify-between gap-3">
            {connected ? (
              <button
                disabled={!valid || submitting}
                onClick={onLock}
                className="btn"
              >
                {submitting
                  ? "Locking…"
                  : !hasEnoughSol
                    ? "Need more SOL"
                    : `Lock for ${TIERS[tier].lockDays} days`}
              </button>
            ) : (
              <WalletMultiButton />
            )}
            <div className="text-xs text-[var(--text-dim)]">
              Unlocks <span className="text-white">{new Date(
                Date.now() + TIERS[tier].lockSeconds * 1000,
              ).toLocaleDateString()}</span>
            </div>
          </div>
          {error && (
            <div className="mt-3 text-sm text-red-400 font-mono">{error}</div>
          )}
          {signature && (
            <div className="mt-3 text-sm font-mono">
              <span className="text-soag-gold">✓ Locked.</span>{" "}
              <a
                href={`https://solscan.io/tx/${signature}`}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {signature.slice(0, 16)}…
              </a>{" "}
              · badge mints within 10 min.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
