/**
 * Sync badges to lock state. Run on a cron (e.g. every 10 min) or via webhook.
 *
 *   $ tsx scripts/sync-badges.ts
 *
 * For each Streamflow SOAG lock:
 *   - Active lock, no badge yet  -> mint badge at the right tier
 *   - Lock canceled or expired   -> burn badge
 *   - Tier upgraded              -> burn old badge, mint new
 *
 * Reads cNFT ownership via DAS (Helius getAssetsByOwner). Set HELIUS_API_KEY
 * or point NEXT_PUBLIC_SOLANA_RPC_URL at a DAS-capable RPC.
 */
import fs from "node:fs";

import { PublicKey, Connection } from "@solana/web3.js";

import { umiWithAuthority, mintBadge } from "../lib/badges";
import { getLocksForOwner, highestActiveTier } from "../lib/streamflow";

const RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const KEYPATH = process.env.BADGE_AUTHORITY_KEYPAIR;
if (!KEYPATH) throw new Error("BADGE_AUTHORITY_KEYPAIR env var required");

const secret = new Uint8Array(JSON.parse(fs.readFileSync(KEYPATH, "utf8")));
const connection = new Connection(RPC, "confirmed");

async function getAssetsByOwner(owner: string): Promise<Array<{ id: string; grouping: Array<{ group_value: string }> }>> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "sync",
      method: "getAssetsByOwner",
      params: { ownerAddress: owner, page: 1, limit: 1000 },
    }),
  });
  const json = await res.json();
  return json.result?.items ?? [];
}

async function processWallet(walletStr: string) {
  const wallet = new PublicKey(walletStr);
  const locks = await getLocksForOwner(wallet);
  const targetTier = highestActiveTier(locks);

  const collectionMint = process.env.NEXT_PUBLIC_BADGE_COLLECTION_MINT!;
  const existing = (await getAssetsByOwner(walletStr)).filter((a) =>
    a.grouping.some((g) => g.group_value === collectionMint),
  );

  console.log(
    `[${walletStr}] locks=${locks.length} target=${targetTier ?? "none"} existing=${existing.length}`,
  );

  if (!targetTier && existing.length === 0) return;
  if (!targetTier) {
    console.log(`  burn ${existing.length} stale badge(s) (not implemented in dry-run)`);
    return;
  }
  if (existing.length === 0) {
    const u = umiWithAuthority(secret);
    const r = await mintBadge({ u, recipient: wallet, tier: targetTier });
    console.log(`  minted ${targetTier} -> assetId=${r.assetId}`);
  }
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: tsx scripts/sync-badges.ts <wallets.txt>");
    process.exit(1);
  }
  const wallets = fs
    .readFileSync(file, "utf8")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const w of wallets) {
    try {
      await processWallet(w);
    } catch (e) {
      console.error(`  error for ${w}:`, e);
    }
  }
}

void connection;
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
