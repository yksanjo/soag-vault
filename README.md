# SOAG Vault — Barutan Badge System

Lock `$SOAG` via Streamflow. Earn soulbound **Barutan badges** (stylized バルタン claw).
Get Holder Hunt payout multipliers. Soulbound: earned, never traded.

```
┌──────────────────────────────────────────────────────────────┐
│  user wallet  ── lock SOAG ─▶ Streamflow lockup contract     │
│                                          │                    │
│                                          ▼                    │
│                            badge-sync (cron)  ── mints ───▶  │
│                                          │           cNFT     │
│                                          ▼          to user   │
│  Holder Hunt payout ── GET /api/badge ─▶ tier + multiplier   │
└──────────────────────────────────────────────────────────────┘
```

## Tiers

| Tier  | JP        | Lock     | Multiplier | Badge motif                          |
|-------|-----------|----------|-----------:|--------------------------------------|
| Bronze | バルタン銅 | 30 days  | 1.2×       | Single claw raised                   |
| Silver | バルタン銀 | 90 days  | 1.5×       | Crossed claws                        |
| Gold   | バルタン金 | 365 days | 2.0×       | Crossed claws crackling with current |

> Imagery is a stylized fan motif — not affiliated with Tsuburaya Productions.

## Quick start (dev)

```bash
cd ~/soag-vault
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SOAG_MINT, NEXT_PUBLIC_SOLANA_RPC_URL (Helius/Triton),
# BADGE_AUTHORITY_KEYPAIR (Solana keypair JSON path)

# One-time: create the Bubblegum tree + collection
npm run setup:tree
# -> copy NEXT_PUBLIC_BADGE_MERKLE_TREE and NEXT_PUBLIC_BADGE_COLLECTION_MINT
#    into .env.local

# Dev server
npm run dev
```

## Production deploy

- **Hosting**: Vercel, free tier is fine for v1. Custom-domain `vault.musicailab.com`.
- **RPC**: Helius free tier is rate-limited; expect to upgrade once Holder Hunt
  starts looking up badges every payout.
- **Badge authority keypair**: kept on the server (not in git, not in env vars
  pasted into Vercel dashboard). Use a `.json` file mounted to the function.
  This key only mints/burns badges — it does not control SOAG.
- **Sync cron**: run `tsx scripts/sync-badges.ts wallets.txt` every 10 minutes
  on the Pi (yojinbot) over Tailscale. Pulls wallets from the Holder Hunt
  SQLite DB; mints/burns as lock state changes.

## Files

- `lib/tiers.ts` — tier definitions, durations, multipliers (one place to tune)
- `lib/streamflow.ts` — Streamflow lockup SDK wrapper, lock state read
- `lib/badges.ts` — Bubblegum cNFT mint/burn, DAS lookup
- `lib/soag.ts` — SOAG mint constants, base-unit helpers
- `app/page.tsx` — landing + lock flow
- `app/dashboard/page.tsx` — user's locks + active badge
- `app/api/badge/route.ts` — **public API consumed by Holder Hunt**
- `app/api/lock/route.ts` — user's lock list (dashboard data)
- `scripts/setup-merkle-tree.ts` — one-time tree + collection creation
- `scripts/sync-badges.ts` — background mint/burn loop

## Streamflow integration

`lib/streamflow.ts` targets `@streamflow/stream` v7.x via the
`StreamflowSolana.SolanaStreamClient`. The lock txn is built in
`createSoagLock()` and called from `LockForm`.

Hard requirements on every lock:

- `cancelableBySender: false`
- `cancelableByRecipient: false`
- `transferableBySender: false`
- `transferableByRecipient: false`
- `canTopup: false`

These four flags make the badge meaningful — if the lock can be cancelled or
transferred, the tier promise is hollow. Don't change them.

## Holder Hunt integration

Holder Hunt patches in `~/holder-hunt/`:

- `holder_hunt/barutan.py` — fetches `/api/badge?wallet=<pk>` with a 4s timeout
  and an in-process cache. Fails open to 1.0× on network errors.
- `holder_hunt/payouts.py` — calls `barutan.apply_multipliers(rows, url)` before
  rendering the CSV. Original `amount` preserved as `base_amount` for the report.
- `.env.example` — `BARUTAN_VAULT_API_URL` (defaults to `https://vault.musicailab.com/api/badge`).

## Security

- The vault never holds user SOAG — Streamflow lockups are non-custodial.
- Badge authority is a hot key but only has one power: mint/burn cNFTs from
  the Barutan collection. It cannot move SOAG, cancel locks, or modify metadata.
- Multiplier is clamped to `[1.0, 3.0]` in Holder Hunt — a compromised vault
  cannot drain the treasury via a 100× payout.
- The vault API is the authority for "is the lock still active." A cancelled
  Streamflow lock immediately revokes the multiplier even before the badge
  is burned by the sync job.

## License

MIT.
