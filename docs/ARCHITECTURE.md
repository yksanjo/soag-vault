# Architecture

## Why not launch "Barutan-the-token"?

The original ask was to launch a sister token to SOAG. We rejected it because:

1. **Two tokens to defend** — every meme launch is a marketing campaign.
   Splitting attention across two charts halves the velocity of both.
2. **Liquidity split** — paying LP twice, defending two prices, two rugpull surfaces.
3. **Redemption funding hole** — peg-via-burn requires a backing pool. Either you
   fund it (treasury drain) or the peg fails on day one (arbitrage death).
4. **Oracle plumbing** — pegging Barutan to SOAG price needs an on-chain oracle.
   None of the production oracles support fresh pump.fun graduates with low
   liquidity; you'd be writing custom infra.
5. **Pump.fun is permissionless** — you can't prevent pump.fun users from buying
   a token launched on pump.fun. The original "one-way API" idea doesn't exist
   at the protocol level.

## Why staking + soulbound badges instead

The proven Solana pattern for extending a memecoin without a second token:

1. **Lock the existing token** — reduces circulating supply, which is the
   #1 leverage point for any pump.fun graduate.
2. **Mint soulbound receipts** — non-tradable cNFTs that prove the lock.
3. **Wire receipts to utility** — Holder Hunt payout multipliers, future
   ecosystem access, governance weight. The receipt earns *yield in SOAG*,
   not in a separate token.

## Components

```
┌───────────────────────────────────────────────────────────────────┐
│  Browser (vault.musicailab.com)                                          │
│  ┌─────────────────────────────────────────────┐                  │
│  │ LockForm  ── @streamflow/stream SDK ──┐    │                  │
│  │           ── wallet adapter (sign) ───┤    │                  │
│  │ Dashboard ── /api/lock ────────────────┘    │                  │
│  └────────────────────────────────────────────┘                   │
│                       │                                            │
│                       ▼                                            │
│  Solana mainnet                                                    │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  Streamflow lockup (non-custodial, enforced on-chain)       │  │
│  │  Bubblegum merkle tree (compressed Barutan badges)          │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                       ▲                                            │
│                       │ reads lock state                           │
│                       │ mints/burns badges                         │
│  ┌────────────────────┴────────────────────────────────────────┐  │
│  │  sync-badges.ts (cron on yojinbot Pi, every 10 min)         │  │
│  │   ── reads Streamflow locks for known wallets               │  │
│  │   ── DAS lookup for existing badges                          │  │
│  │   ── mintToCollectionV1 / burn as needed                     │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  Public API: GET /api/badge?wallet=<pk>                     │  │
│  │   ── returns { tier, multiplier }                            │  │
│  │   ── source of truth = live Streamflow lock state            │  │
│  │   ── consumed by Holder Hunt at payout time                  │  │
│  └─────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
                                │
                                ▼
   Holder Hunt (Python, runs separately)
   payouts.py  ── barutan.apply_multipliers(rows, vault_api_url)
                ── multiplies base SOAG payout
                ── shells to sol-agent-wallet for the transfer
```

## Trust model

| Role | Authority | Notes |
|------|-----------|-------|
| **Streamflow program** | Custody of locked SOAG | Non-custodial. Audited. Cannot release early on non-cancelable locks. |
| **Badge authority key** | Mint/burn cNFTs in Barutan collection | Hot key on server. Compromise = bad badges. Cannot touch SOAG. |
| **Vault API** | Reports tier per wallet | Authoritative for "is the lock still active." Reads Streamflow live — no DB lag. |
| **Holder Hunt** | Applies multiplier, sends SOAG | Clamps multiplier to `[1.0, 3.0]` defensively. Fails open to 1.0× if API is down. |

## Failure modes

- **Vault API down** → Holder Hunt pays base rate; no payout is blocked.
- **Badge-authority key compromised** → attacker can mint arbitrary badges
  but Holder Hunt's `[1.0, 3.0]` clamp prevents >3× drain. Rotate key,
  re-issue badges. SOAG is untouched.
- **Streamflow program upgrade breaks SDK** → vault UI breaks; user locks
  still safe (they're enforced by the on-chain program, not our app).
- **User cancels lock somehow** → next vault API call returns `tier: null`,
  multiplier drops to 1.0× immediately. Badge gets burned on next sync run.
