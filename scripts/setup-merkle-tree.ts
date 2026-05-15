/**
 * One-time setup: create the Bubblegum merkle tree + the Barutan badge collection.
 *
 *   $ tsx scripts/setup-merkle-tree.ts
 *
 * Writes the new tree address + collection mint to stdout. Copy them into
 * .env.local as NEXT_PUBLIC_BADGE_MERKLE_TREE and NEXT_PUBLIC_BADGE_COLLECTION_MINT.
 *
 * Capacity: depth 14, buffer 64, canopy 11 → ~16k badges, ~$5 of SOL at typical
 * mainnet rent. Bump depth to 17 (~131k) if you expect a real run.
 */
import fs from "node:fs";

import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  mplBubblegum,
  createTree,
} from "@metaplex-foundation/mpl-bubblegum";
import {
  createNft,
  mplTokenMetadata,
} from "@metaplex-foundation/mpl-token-metadata";
import {
  generateSigner,
  keypairIdentity,
  percentAmount,
} from "@metaplex-foundation/umi";

const RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const KEYPATH = process.env.BADGE_AUTHORITY_KEYPAIR;
if (!KEYPATH) throw new Error("BADGE_AUTHORITY_KEYPAIR env var required");

const secret = new Uint8Array(JSON.parse(fs.readFileSync(KEYPATH, "utf8")));
const umi = createUmi(RPC).use(mplBubblegum()).use(mplTokenMetadata());
umi.use(keypairIdentity(umi.eddsa.createKeypairFromSecretKey(secret)));

async function main() {
  console.log("Authority:", umi.identity.publicKey);

  const merkleTree = generateSigner(umi);
  await (
    await createTree(umi, {
      merkleTree,
      maxDepth: 14,
      maxBufferSize: 64,
      canopyDepth: 11,
      public: false,
    })
  ).sendAndConfirm(umi);
  console.log("Merkle tree:", merkleTree.publicKey);

  const collection = generateSigner(umi);
  await createNft(umi, {
    mint: collection,
    name: "Barutan Badges",
    symbol: "BARUTAN",
    uri: `${process.env.BADGE_METADATA_BASE_URL}/collection.json`,
    sellerFeeBasisPoints: percentAmount(0),
    isCollection: true,
  }).sendAndConfirm(umi);
  console.log("Collection mint:", collection.publicKey);

  console.log("\n# Add these to .env.local:");
  console.log(`NEXT_PUBLIC_BADGE_MERKLE_TREE=${merkleTree.publicKey}`);
  console.log(`NEXT_PUBLIC_BADGE_COLLECTION_MINT=${collection.publicKey}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
