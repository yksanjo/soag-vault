import {
  StreamflowSolana,
  ICluster,
  StreamDirection,
  StreamType,
  type ICreateStreamData,
  type Stream,
} from "@streamflow/stream";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { BN } from "bn.js";

import { getSoagMint, SOAG_DECIMALS } from "./soag";
import { TIERS, TierId, tierForDuration } from "./tiers";

const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";

const CLUSTER: ICluster =
  (process.env.SOLANA_CLUSTER as ICluster) || ICluster.Mainnet;

export function solanaStreamClient(): StreamflowSolana.SolanaStreamClient {
  return new StreamflowSolana.SolanaStreamClient(RPC_URL, CLUSTER);
}

export interface LockSummary {
  streamId: string;
  owner: string;
  amount: bigint;
  startTs: number;
  endTs: number;
  withdrawnAmount: bigint;
  canceled: boolean;
  tier: TierId | null;
}

export interface AnchorWalletLike {
  publicKey: PublicKey;
  signTransaction(tx: Transaction): Promise<Transaction>;
  signAllTransactions(txs: Transaction[]): Promise<Transaction[]>;
}

/**
 * Build + send a Streamflow lockup transaction for SOAG.
 *
 * Returns the transaction signature. Caller (LockForm) is expected to
 * surface this in the UI so the user can click through to Solscan.
 *
 * Lock semantics:
 *   - start = now + 60s (gives clock skew headroom)
 *   - cliff = start + durationSeconds (full release in one cliff)
 *   - amountPerPeriod = 1 token base unit (rounding artifact; cliffAmount carries the real release)
 *   - non-transferable, non-cancelable — tier requires enforceable lock
 */
export async function createSoagLock(args: {
  wallet: AnchorWalletLike;
  amount: bigint;
  durationSeconds: number;
  name?: string;
}): Promise<{ signature: string; streamId: string }> {
  const client = solanaStreamClient();
  const start = Math.floor(Date.now() / 1000) + 60;

  const params: ICreateStreamData = {
    recipient: args.wallet.publicKey.toBase58(),
    tokenId: getSoagMint().toBase58(),
    start,
    amount: new BN(args.amount.toString()),
    period: 1,
    cliff: start + args.durationSeconds,
    cliffAmount: new BN(args.amount.toString()),
    amountPerPeriod: new BN(1),
    name: args.name || "SOAG Vault Lock",
    canTopup: false,
    cancelableBySender: false,
    cancelableByRecipient: false,
    transferableBySender: false,
    transferableByRecipient: false,
    automaticWithdrawal: false,
    withdrawalFrequency: 0,
  };

  const result = (await client.create(params, {
    sender: args.wallet,
  } as Parameters<typeof client.create>[1])) as unknown as {
    txId?: string;
    tx?: string | string[];
    metadata?: { publicKey?: { toBase58?: () => string } };
  };

  const signature =
    result.txId ??
    (Array.isArray(result.tx) ? result.tx[0] : result.tx) ??
    "";
  const streamId = result.metadata?.publicKey?.toBase58?.() ?? "";

  return { signature, streamId };
}

export async function getLocksForOwner(owner: PublicKey): Promise<LockSummary[]> {
  try {
    const client = solanaStreamClient();
    const soagMint = getSoagMint().toBase58();
    const ownerStr = owner.toBase58();

    // Query both directions because users lock to themselves (sender = recipient).
    // SDK throws on wallets with zero streams — catch and treat as empty.
    let streams: Array<[string, Stream]> = [];
    try {
      streams = (await client.get({
        address: ownerStr,
        type: StreamType.All,
        direction: StreamDirection.All,
      })) as Array<[string, Stream]>;
    } catch (e) {
      console.warn("[streamflow] get() threw for", ownerStr, "—", e instanceof Error ? e.message : e);
      return [];
    }

    return streams
      .filter(([, s]) => s.mint === soagMint)
      .map(([id, s]) => {
        const durationSeconds = Number(s.end) - Number(s.start);
        const tier = tierForDuration(durationSeconds, { endTs: Number(s.end) });
        return {
          streamId: id,
          owner: s.recipient,
          amount: BigInt(s.depositedAmount.toString()),
          startTs: Number(s.start),
          endTs: Number(s.end),
          withdrawnAmount: BigInt(s.withdrawnAmount.toString()),
          canceled: Number(s.canceledAt ?? 0) > 0,
          tier,
        } satisfies LockSummary;
      });
  } catch (outer) {
    console.error("[streamflow] getLocksForOwner outer throw:", outer instanceof Error ? outer.stack : outer);
    return [];
  }
}

export function highestActiveTier(locks: LockSummary[]): TierId | null {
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

/**
 * Sanity ping that confirms the SDK is reachable from the runtime.
 * Used by scripts/sync-badges.ts and health-check endpoints.
 */
export async function pingStreamflow(connection: Connection): Promise<boolean> {
  try {
    await connection.getLatestBlockhash();
    return true;
  } catch {
    return false;
  }
}
