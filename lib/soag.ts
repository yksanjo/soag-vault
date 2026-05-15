import { PublicKey } from "@solana/web3.js";

export const SOAG_MINT = new PublicKey(
  process.env.NEXT_PUBLIC_SOAG_MINT ||
    "So11111111111111111111111111111111111111112",
);

export const SOAG_DECIMALS = Number(
  process.env.NEXT_PUBLIC_SOAG_DECIMALS ?? "6",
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
