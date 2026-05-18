/**
 * Auto-sync Barutan badges to SOAG lock state.
 *
 *   $ tsx scripts/sync-badges.ts          # mint missing, log only
 *   $ tsx scripts/sync-badges.ts --dry    # log what would happen, no mint
 *
 * Idempotent. Safe to run on a 10-min cron. No input file — discovers every
 * active SOAG lock on-chain and reconciles against badge ownership in our
 * Bubblegum collection.
 *
 *   for each active SOAG lock:
 *     if recipient already has a badge in our collection → skip
 *     else                                                → mint matching tier
 *
 * We never auto-burn (burns require the asset proof and are complex to
 * automate safely). Stale badges are inert anyway: /api/badge anchors the
 * multiplier to live lock state, not to badge ownership.
 */
import fs from "node:fs";

import { PublicKey } from "@solana/web3.js";

import { umiWithAuthority, mintBadge } from "../lib/badges";
import { getSoagMint, SOAG_DECIMALS } from "../lib/soag";
import { TIERS, TierId, tierForDuration } from "../lib/tiers";

const STREAMFLOW = "strmRqUCoQUgGUan5YhzUZa6KqdzwX5L6FpUxfmKg5m";
const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL!;
const COLLECTION = process.env.NEXT_PUBLIC_BADGE_COLLECTION_MINT!;
const KEYPATH = process.env.BADGE_AUTHORITY_KEYPAIR;
if (!RPC) throw new Error("NEXT_PUBLIC_SOLANA_RPC_URL env required");
if (!COLLECTION) throw new Error("NEXT_PUBLIC_BADGE_COLLECTION_MINT env required");
if (!KEYPATH) throw new Error("BADGE_AUTHORITY_KEYPAIR env required");

const DRY = process.argv.includes("--dry");
const secret = new Uint8Array(JSON.parse(fs.readFileSync(KEYPATH, "utf8")));

const OFFSETS = {
  canceledAt: 25,
  end: 33,
  recipient: 113,
  mint: 177,
  start: 409,
  depositedAmount: 417,
};

interface ActiveLock {
  streamId: string;
  recipient: string;
  amount: bigint;
  startTs: number;
  endTs: number;
  tier: TierId | null;
}

async function rpc<T>(method: string, params: unknown): Promise<T> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: "sync", method, params }),
  });
  const json = (await res.json()) as { result?: T; error?: { message: string } };
  if (json.error) throw new Error(`${method}: ${json.error.message}`);
  return json.result as T;
}

async function findActiveSoagLocks(): Promise<ActiveLock[]> {
  const soagMint = getSoagMint().toBase58();
  const result = await rpc<Array<{ pubkey: string; account: { data: [string, string] } }>>(
    "getProgramAccounts",
    [
      STREAMFLOW,
      {
        encoding: "base64",
        filters: [
          { dataSize: 1104 },
          { memcmp: { offset: OFFSETS.mint, bytes: soagMint } },
        ],
      },
    ],
  );

  const now = Math.floor(Date.now() / 1000);
  const locks: ActiveLock[] = [];

  for (const a of result) {
    const data = Buffer.from(a.account.data[0], "base64");
    const startTs = Number(data.readBigUInt64LE(OFFSETS.start));
    const endTs = Number(data.readBigUInt64LE(OFFSETS.end));
    const canceledAt = Number(data.readBigUInt64LE(OFFSETS.canceledAt));
    if (canceledAt > 0 || endTs <= now) continue;

    const recipient = new PublicKey(
      data.subarray(OFFSETS.recipient, OFFSETS.recipient + 32),
    ).toBase58();
    const amount = data.readBigUInt64LE(OFFSETS.depositedAmount);
    const tier = tierForDuration(endTs - startTs, { endTs, nowSec: now });

    if (!tier) continue;
    const minBase = TIERS[tier].minLockAmount * 10n ** BigInt(SOAG_DECIMALS);
    if (amount < minBase) continue;

    locks.push({ streamId: a.pubkey, recipient, amount, startTs, endTs, tier });
  }

  return locks;
}

async function hasBadge(wallet: string): Promise<boolean> {
  try {
    const result = await rpc<{ items?: Array<{ grouping?: Array<{ group_key: string; group_value: string }> }> }>(
      "getAssetsByOwner",
      { ownerAddress: wallet, page: 1, limit: 1000 },
    );
    return (result.items ?? []).some((a) =>
      a.grouping?.some((g) => g.group_key === "collection" && g.group_value === COLLECTION),
    );
  } catch (e) {
    console.warn(`  DAS lookup failed for ${wallet}: ${e instanceof Error ? e.message : e}`);
    return false;
  }
}

function highestTierForRecipient(locks: ActiveLock[]): TierId {
  const order: TierId[] = ["gold", "silver", "bronze"];
  for (const t of order) if (locks.some((l) => l.tier === t)) return t;
  return locks[0].tier!;
}

async function main() {
  console.log(`[${new Date().toISOString()}] Badge sync starting${DRY ? " (DRY RUN)" : ""}`);
  const locks = await findActiveSoagLocks();
  console.log(`  scanned ${locks.length} eligible active SOAG locks`);

  // Group locks by recipient (a wallet may have multiple)
  const byRecipient = new Map<string, ActiveLock[]>();
  for (const l of locks) {
    if (!byRecipient.has(l.recipient)) byRecipient.set(l.recipient, []);
    byRecipient.get(l.recipient)!.push(l);
  }

  let minted = 0;
  let skipped = 0;
  for (const [wallet, walletLocks] of byRecipient) {
    const tier = highestTierForRecipient(walletLocks);
    const already = await hasBadge(wallet);
    const short = `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;

    if (already) {
      console.log(`  ${short}  ${tier.padEnd(6)}  already has badge — skip`);
      skipped++;
      continue;
    }

    if (DRY) {
      console.log(`  ${short}  ${tier.padEnd(6)}  WOULD MINT (dry run)`);
      continue;
    }

    try {
      const u = umiWithAuthority(secret);
      const r = await mintBadge({ u, recipient: new PublicKey(wallet), tier });
      console.log(`  ${short}  ${tier.padEnd(6)}  ✓ minted asset=${r.assetId.slice(0, 8)}…`);
      minted++;
    } catch (e) {
      console.error(`  ${short}  ${tier.padEnd(6)}  ✗ mint failed: ${e instanceof Error ? e.message : e}`);
    }
  }

  console.log(`[${new Date().toISOString()}] Done. minted=${minted} skipped=${skipped}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
