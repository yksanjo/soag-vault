import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  mplBubblegum,
  mintToCollectionV1,
  parseLeafFromMintToCollectionV1Transaction,
} from "@metaplex-foundation/mpl-bubblegum";
import {
  keypairIdentity,
  publicKey,
  some,
  none,
  Umi,
} from "@metaplex-foundation/umi";
import { Connection, PublicKey } from "@solana/web3.js";

import { TIERS, TierId } from "./tiers";

const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";

export function umi(): Umi {
  const u = createUmi(RPC_URL).use(mplBubblegum());
  return u;
}

export function umiWithAuthority(secretKey: Uint8Array): Umi {
  const u = umi();
  const kp = u.eddsa.createKeypairFromSecretKey(secretKey);
  return u.use(keypairIdentity(kp));
}

import { cleanPubkey } from "./soag";

const TREE = () => publicKey(cleanPubkey(process.env.NEXT_PUBLIC_BADGE_MERKLE_TREE, ""));
const COLLECTION = () =>
  publicKey(cleanPubkey(process.env.NEXT_PUBLIC_BADGE_COLLECTION_MINT, ""));
const METADATA_BASE = () =>
  (process.env.BADGE_METADATA_BASE_URL || "").trim().replace(/\\n$/g, "").replace(/\/$/, "");

export function badgeMetadataUri(tier: TierId): string {
  return `${METADATA_BASE()}/${tier}.json`;
}

export async function mintBadge(args: {
  u: Umi;
  recipient: PublicKey;
  tier: TierId;
}): Promise<{ assetId: string; signature: string }> {
  const t = TIERS[args.tier];
  const recipientUmi = publicKey(args.recipient.toBase58());

  const builder = mintToCollectionV1(args.u, {
    leafOwner: recipientUmi,
    merkleTree: TREE(),
    collectionMint: COLLECTION(),
    metadata: {
      name: t.badgeName,
      symbol: "BARUTAN",
      uri: badgeMetadataUri(args.tier),
      sellerFeeBasisPoints: 0,
      collection: { key: COLLECTION(), verified: false },
      creators: [
        {
          address: args.u.identity.publicKey,
          verified: true,
          share: 100,
        },
      ],
      isMutable: false,
      primarySaleHappened: false,
      tokenStandard: some({ __kind: "NonFungible" } as never),
      uses: none(),
      tokenProgramVersion: { __kind: "Original" } as never,
      editionNonce: none(),
    },
  });

  const result = await builder.sendAndConfirm(args.u);
  const leaf = await parseLeafFromMintToCollectionV1Transaction(
    args.u,
    result.signature,
  );
  return {
    assetId: leaf.id.toString(),
    signature: Buffer.from(result.signature).toString("base64"),
  };
}

// NOTE: burnBadge() is intentionally stubbed for v1.
// Bubblegum's burn() requires the asset proof (root, dataHash, creatorHash,
// nonce, leaf index) which only the DAS RPC can provide. The sync job in
// scripts/sync-badges.ts fetches the proof via Helius getAssetProof when it
// detects a stale badge — implement here once the cron is running with a
// DAS-capable RPC pinned (Helius / Triton).
export async function burnBadge(_args: {
  u: Umi;
  assetId: string;
  leafOwner: string;
}): Promise<string> {
  throw new Error("burnBadge: wire to getAssetProof + burn() in scripts/sync-badges.ts");
}

export interface BadgeRecord {
  assetId: string;
  tier: TierId;
  owner: string;
  mintedAt: number;
}

export async function fetchBadgesForOwner(
  connection: Connection,
  owner: PublicKey,
): Promise<BadgeRecord[]> {
  // Compressed NFT ownership is read via DAS (Helius / Triton).
  // Public RPC does not index cNFTs — see scripts/sync-badges.ts for the
  // canonical lookup pattern using getAssetsByOwner.
  void connection;
  void owner;
  return [];
}
