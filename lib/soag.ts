import { PublicKey } from "@solana/web3.js";

// Defensive: env vars can pick up trailing whitespace / escaped newlines
// when piped through CLIs. Strip anything that isn't base58.
function cleanPubkey(raw: string | undefined, fallback: string): string {
  const s = (raw ?? fallback).trim().replace(/\\n$/g, "").replace(/[^1-9A-HJ-NP-Za-km-z]/g, "");
  return s || fallback;
}

const SOAG_MINT_STRING = cleanPubkey(
  process.env.NEXT_PUBLIC_SOAG_MINT,
  "So11111111111111111111111111111111111111112",
);

let _soagMint: PublicKey | null = null;
export function getSoagMint(): PublicKey {
  if (!_soagMint) _soagMint = new PublicKey(SOAG_MINT_STRING);
  return _soagMint;
}

export { cleanPubkey };

// Backwards-compat: callers can still import SOAG_MINT, but it's a getter
// that defers construction until first access (avoids build-time eval).
export const SOAG_MINT = new Proxy({} as PublicKey, {
  get(_target, prop, receiver) {
    return Reflect.get(getSoagMint(), prop, receiver);
  },
});

export const SOAG_DECIMALS = Number(
  (process.env.NEXT_PUBLIC_SOAG_DECIMALS ?? "6").trim().replace(/\\n$/g, "").replace(/[^0-9]/g, "") || "6",
);

export function toBaseUnits(uiAmount: number | string): bigint {
  const [whole, frac = ""] = String(uiAmount).split(".");
  const padded = (frac + "0".repeat(SOAG_DECIMALS)).slice(0, SOAG_DECIMALS);
  return BigInt(whole) * 10n ** BigInt(SOAG_DECIMALS) + BigInt(padded || "0");
}

export function fromBaseUnits(base: bigint): string {
  const s = base.toString().padStart(SOAG_DECIMALS + 1, "0");
  const whole = s.slice(0, -SOAG_DECIMALS);
  const frac = s.slice(-SOAG_DECIMALS).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}

export function formatSOAG(base: bigint): string {
  const ui = fromBaseUnits(base);
  const [w, f] = ui.split(".");
  const wf = w.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return f ? `${wf}.${f} SOAG` : `${wf} SOAG`;
}
