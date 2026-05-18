/**
 * Admin: list every active SOAG locker + their badge status.
 *
 *   $ tsx scripts/list-lockers.ts
 *
 * Cross-references on-chain Streamflow locks (source of multiplier
 * authority) with Bubblegum cNFT ownership (source of badge visuals).
 * Flags wallets that need a badge minted.
 */
import { PublicKey } from "@solana/web3.js";

import { getSoagMint, SOAG_DECIMALS } from "../lib/soag";
import { TIERS, tierForDuration } from "../lib/tiers";

const STREAMFLOW = "strmRqUCoQUgGUan5YhzUZa6KqdzwX5L6FpUxfmKg5m";
const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL!;
const COLLECTION = process.env.NEXT_PUBLIC_BADGE_COLLECTION_MINT!;

const OFFSETS = {
  canceledAt: 25,
  end: 33,
  recipient: 113,
  mint: 177,
  start: 409,
  depositedAmount: 417,
};

interface Locker {
  streamId: string;
  recipient: string;
  amount: bigint;
  startTs: number;
  endTs: number;
  canceled: boolean;
  tier: string | null;
}

async function findAllSoagLocks(): Promise<Locker[]> {
  const soagMint = getSoagMint().toBase58();
  const resp = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "admin",
      method: "getProgramAccounts",
      params: [
        STREAMFLOW,
        {
          encoding: "base64",
          filters: [
            { dataSize: 1104 },
            { memcmp: { offset: OFFSETS.mint, bytes: soagMint } },
          ],
        },
      ],
    }),
  });
  const json = (await resp.json()) as { result?: Array<{ pubkey: string; account: { data: [string, string] } }> };

  return (json.result ?? []).map((a) => {
    const data = Buffer.from(a.account.data[0], "base64");
    const startTs = Number(data.readBigUInt64LE(OFFSETS.start));
    const endTs = Number(data.readBigUInt64LE(OFFSETS.end));
    const canceledAt = Number(data.readBigUInt64LE(OFFSETS.canceledAt));
    const recipientBytes = data.subarray(OFFSETS.recipient, OFFSETS.recipient + 32);
    return {
      streamId: a.pubkey,
      recipient: new PublicKey(recipientBytes).toBase58(),
      amount: data.readBigUInt64LE(OFFSETS.depositedAmount),
      startTs,
      endTs,
      canceled: canceledAt > 0,
      tier: tierForDuration(endTs - startTs, { endTs }),
    };
  });
}

async function badgesForWallet(wallet: string): Promise<Array<{ id: string; name: string }>> {
  const resp = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "badges",
      method: "getAssetsByOwner",
      params: { ownerAddress: wallet, page: 1, limit: 1000 },
    }),
  });
  const json = (await resp.json()) as { result?: { items?: Array<{ id: string; content?: { metadata?: { name?: string } }; grouping?: Array<{ group_key: string; group_value: string }> }> } };
  const items = json.result?.items ?? [];
  return items
    .filter((i) => i.grouping?.some((g) => g.group_key === "collection" && g.group_value === COLLECTION))
    .map((i) => ({ id: i.id, name: i.content?.metadata?.name ?? "?" }));
}

function fmtAmount(base: bigint): string {
  const ui = Number(base) / 10 ** SOAG_DECIMALS;
  return ui.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function fmtDate(ts: number): string {
  return new Date(ts * 1000).toISOString().split("T")[0];
}

function shortAddr(s: string): string {
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

async function main() {
  console.log("Scanning all SOAG locks on Streamflow…\n");
  const locks = await findAllSoagLocks();
  console.log(`Found ${locks.length} total locks (active + canceled).\n`);

  const active = locks.filter((l) => !l.canceled && l.endTs > Math.floor(Date.now() / 1000));

  console.log("┌─────────────────────────────────────────────────────────────────────────────────┐");
  console.log("│  ACTIVE LOCKERS                                                                  │");
  console.log("└─────────────────────────────────────────────────────────────────────────────────┘");
  console.log("");
  console.log(`${"wallet".padEnd(15)} ${"tier".padEnd(8)} ${"amount".padStart(15)} ${"unlocks".padEnd(11)}  badge`);
  console.log("─".repeat(85));

  let needsMint = 0;
  for (const l of active) {
    const badges = await badgesForWallet(l.recipient);
    const tierName = l.tier ?? "below-tier";
    const tierDisplay = l.tier ? TIERS[l.tier].name.replace("Barutan ", "") : "—";
    const badgeStatus =
      badges.length > 0 ? `✓ ${shortAddr(badges[0].id)}` : "✗ NEEDS MINT";
    if (badges.length === 0 && l.tier) needsMint++;
    console.log(
      `${shortAddr(l.recipient).padEnd(15)} ${tierDisplay.padEnd(8)} ${fmtAmount(l.amount).padStart(15)} ${fmtDate(l.endTs).padEnd(11)}  ${badgeStatus}`,
    );
  }

  console.log("");
  const canceled = locks.filter((l) => l.canceled || l.endTs <= Math.floor(Date.now() / 1000));
  if (canceled.length > 0) {
    console.log(`(${canceled.length} canceled/expired locks not shown)`);
  }

  console.log("\n─────────────────────────────────────────────────────────────────────────────────");
  console.log(`Active lockers: ${active.length}`);
  console.log(`Need badge mint: ${needsMint}`);
  if (needsMint > 0) {
    console.log(`\nTo mint missing badges, run:`);
    for (const l of active) {
      const badges = await badgesForWallet(l.recipient);
      if (badges.length === 0 && l.tier) {
        console.log(`  npx tsx scripts/manual-mint.ts ${l.recipient} ${l.tier}`);
      }
    }
  }
}

main().catch((e) => {
  console.error("Error:", e);
  process.exit(1);
});
