/**
 * One-off: mint a single Barutan badge to a recipient wallet.
 *
 *   $ tsx scripts/manual-mint.ts <recipient_pubkey> <tier>
 *
 * Bypasses the sync cron (not installed yet) and the SDK-backed
 * dashboard query (which is currently broken). Useful for honoring
 * day-1 lockers manually.
 */
import fs from "node:fs";

import { PublicKey } from "@solana/web3.js";

import { umiWithAuthority, mintBadge } from "../lib/badges";
import { TIERS, TierId } from "../lib/tiers";

const [, , recipient, tier] = process.argv;
if (!recipient || !tier) {
  console.error("usage: tsx scripts/manual-mint.ts <recipient_pubkey> <bronze|silver|gold>");
  process.exit(1);
}
if (!(tier in TIERS)) {
  console.error(`invalid tier: ${tier}. Must be one of: ${Object.keys(TIERS).join(", ")}`);
  process.exit(1);
}

const KEYPATH = process.env.BADGE_AUTHORITY_KEYPAIR;
if (!KEYPATH) throw new Error("BADGE_AUTHORITY_KEYPAIR env var required");

const secret = new Uint8Array(JSON.parse(fs.readFileSync(KEYPATH, "utf8")));

async function main() {
  const u = umiWithAuthority(secret);
  const recipientPk = new PublicKey(recipient);
  console.log(`Minting ${TIERS[tier as TierId].name} to ${recipient}…`);

  const result = await mintBadge({
    u,
    recipient: recipientPk,
    tier: tier as TierId,
  });
  console.log("");
  console.log("✓ Minted!");
  console.log("  asset id :", result.assetId);
  console.log("  signature:", result.signature);
  console.log("");
  console.log("View on Solscan:");
  console.log(`  https://solscan.io/account/${result.assetId}`);
}

main().catch((e) => {
  console.error("\n✗ Mint failed:", e);
  process.exit(1);
});
