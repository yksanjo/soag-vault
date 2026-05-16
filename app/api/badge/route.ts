import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";

import { getLocksForOwnerDirect, highestActiveTierDirect } from "@/lib/streamflow-rpc";
import { TIERS } from "@/lib/tiers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Public API consumed by Holder Hunt (and any other ecosystem app)
 * to look up a wallet's current badge tier + multiplier.
 *
 *   GET /api/badge?wallet=<pubkey>
 *   -> { tier: "gold" | "silver" | "bronze" | null, multiplier: 2.0 | 1.5 | 1.2 | 1.0 }
 *
 * Source of truth is Streamflow lock state, not the cNFT itself — that way a
 * cancelled lock immediately stops paying multiplier even before the sync job
 * burns the badge.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const wallet = searchParams.get("wallet");
  if (!wallet) {
    return NextResponse.json({ error: "wallet required" }, { status: 400 });
  }

  try {
    const pk = new PublicKey(wallet);
    const locks = await getLocksForOwnerDirect(pk);
    const tier = highestActiveTierDirect(locks);
    const multiplier = tier ? TIERS[tier].multiplier : 1.0;
    return NextResponse.json({ tier, multiplier });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "lookup failed", tier: null, multiplier: 1.0 },
      { status: 500 },
    );
  }
}
