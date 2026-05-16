import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";

import { getLocksForOwnerDirect, highestActiveTierDirect } from "@/lib/streamflow-rpc";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const owner = searchParams.get("owner");
  if (!owner) {
    return NextResponse.json({ error: "owner required" }, { status: 400 });
  }

  try {
    const pk = new PublicKey(owner);
    const locks = await getLocksForOwnerDirect(pk);
    const tier = highestActiveTierDirect(locks);
    return NextResponse.json({
      tier,
      locks: locks.map((l) => ({
        streamId: l.streamId,
        amount: l.amount.toString(),
        endTs: l.endTs,
        tier: l.tier,
        canceled: l.canceled,
      })),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "lookup failed" },
      { status: 500 },
    );
  }
}
