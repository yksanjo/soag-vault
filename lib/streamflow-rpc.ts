/**
 * Direct-RPC Streamflow lock finder.
 *
 * The @streamflow/stream SDK throws inside Vercel's bundled serverless
 * runtime (works fine locally) — webpack tree-shaking of Anchor's coder
 * leaves PublicKey.equals(undefined) somewhere in its filter path.
 *
 * Skip the SDK entirely. We hand-decode the on-chain Streamflow Contract
 * struct (verified layout against a real lock account at runtime).
 *
 * Streamflow Contract account layout — fields we actually need:
 *
 *   offset 0   u64    magic
 *   offset 8   u8     version
 *   offset 9   u64    createdAt
 *   offset 17  u64    withdrawnAmount
 *   offset 25  u64    canceledAt        (>0 means canceled)
 *   offset 33  u64    end               (unix timestamp)
 *   offset 41  u64    lastWithdrawnAt
 *   offset 49  pubkey sender (32)
 *   offset 81  pubkey senderTokens (32)
 *   offset 113 pubkey recipient (32)   ← we filter on this
 *   offset 145 pubkey recipientTokens (32)
 *   offset 177 pubkey mint (32)        ← we filter on this
 *   offset 409 u64    start
 *   offset 417 u64    depositedAmount
 *
 * Total account size: 1104 bytes (for non-aligned streams).
 */
import { PublicKey } from "@solana/web3.js";

import { getSoagMint, SOAG_DECIMALS } from "./soag";
import { TIERS, TierId, tierForDuration } from "./tiers";

const STREAMFLOW_PROGRAM_ID = "strmRqUCoQUgGUan5YhzUZa6KqdzwX5L6FpUxfmKg5m";
const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
  "https://api.mainnet-beta.solana.com";

const OFFSETS = {
  createdAt: 9,
  withdrawnAmount: 17,
  canceledAt: 25,
  end: 33,
  recipient: 113,
  mint: 177,
  start: 409,
  depositedAmount: 417,
} as const;

export interface RawLock {
  streamId: string;
  recipient: string;
  amount: bigint;
  startTs: number;
  endTs: number;
  withdrawnAmount: bigint;
  canceled: boolean;
  tier: TierId | null;
}

function readU64LE(buf: Buffer, offset: number): bigint {
  return buf.readBigUInt64LE(offset);
}

function readPubkey(buf: Buffer, offset: number): string {
  return new PublicKey(buf.subarray(offset, offset + 32)).toBase58();
}

interface RpcAccount {
  pubkey: string;
  account: { data: [string, string] };
}

export async function getLocksForOwnerDirect(
  owner: PublicKey,
): Promise<RawLock[]> {
  const soagMint = getSoagMint().toBase58();
  const ownerB58 = owner.toBase58();

  const body = {
    jsonrpc: "2.0",
    id: "soag-vault",
    method: "getProgramAccounts",
    params: [
      STREAMFLOW_PROGRAM_ID,
      {
        encoding: "base64",
        filters: [
          { dataSize: 1104 },
          { memcmp: { offset: OFFSETS.recipient, bytes: ownerB58 } },
          { memcmp: { offset: OFFSETS.mint, bytes: soagMint } },
        ],
      },
    ],
  };

  const resp = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await resp.json()) as { result?: RpcAccount[]; error?: { message: string } };

  if (json.error) {
    throw new Error(`Helius getProgramAccounts: ${json.error.message}`);
  }

  const accounts = json.result ?? [];
  return accounts.map((a) => {
    const data = Buffer.from(a.account.data[0], "base64");
    const startTs = Number(readU64LE(data, OFFSETS.start));
    const endTs = Number(readU64LE(data, OFFSETS.end));
    const canceledAt = Number(readU64LE(data, OFFSETS.canceledAt));
    const durationSeconds = endTs - startTs;
    return {
      streamId: a.pubkey,
      recipient: readPubkey(data, OFFSETS.recipient),
      amount: readU64LE(data, OFFSETS.depositedAmount),
      startTs,
      endTs,
      withdrawnAmount: readU64LE(data, OFFSETS.withdrawnAmount),
      canceled: canceledAt > 0,
      tier: tierForDuration(durationSeconds, { endTs }),
    } satisfies RawLock;
  });
}

export function highestActiveTierDirect(locks: RawLock[]): TierId | null {
  const now = Math.floor(Date.now() / 1000);
  const order: TierId[] = ["gold", "silver", "bronze"];
  const decimals = 10n ** BigInt(SOAG_DECIMALS);
  for (const tier of order) {
    if (
      locks.some(
        (l) =>
          l.tier === tier &&
          !l.canceled &&
          l.endTs > now &&
          l.amount >= TIERS[tier].minLockAmount * decimals,
      )
    ) {
      return tier;
    }
  }
  return null;
}
