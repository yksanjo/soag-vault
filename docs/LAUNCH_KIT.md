# SOAG Vault — Launch Kit

## Pre-launch checklist

- [ ] `NEXT_PUBLIC_SOAG_MINT` confirmed against the live pump.fun deploy
- [ ] Helius (or Triton) RPC key set in production env
- [ ] Badge authority keypair generated, funded with ~1 SOL for tx fees
- [ ] `npm run setup:tree` run, tree + collection addresses in `.env.local`
- [ ] Badge metadata uploaded to Arweave/IPFS, `BADGE_METADATA_BASE_URL` set
- [ ] `vault.musicailab.com` DNS pointed at Vercel (or chosen host)
- [ ] Test lock + badge mint on devnet end-to-end
- [ ] Holder Hunt patched, `BARUTAN_VAULT_API_URL` set, deployed
- [ ] `scripts/sync-badges.ts` cron installed on yojinbot Pi
- [ ] Snapshot script ready to capture day-1 lockers for OG badge

---

## Announcement — Telegram (SOAG group)

```
🟥 The SOAG Vault is live.

Lock $SOAG → earn a soulbound バルタン Badge → multiply your Holder Hunt payouts.

▸ Bronze (30d lock)  — 1.2× every win
▸ Silver (90d lock)  — 1.5× every win
▸ Gold   (365d lock) — 2.0× every win

Badges are soulbound (cNFT). Earned, not traded. No second token, no LP,
no peg to defend. Just SOAG, locked harder, paid back more.

Day-1 lockers get a permanent OG mark on their badge.

Lock now: https://vault.musicailab.com
```

---

## X thread

```
1/
The SOAG Vault is live.

Lock $SOAG via Streamflow. Earn a soulbound バルタン Badge.
Every Holder Hunt win pays you a multiple of base.

No second token. No peg. No LP to defend.
Just SOAG, locked harder, paid back more.

https://vault.musicailab.com

2/
Three tiers, three claws.

🟫 Bronze   バルタン銅   30-day lock   1.2× multiplier
⚪ Silver   バルタン銀   90-day lock   1.5× multiplier
🟡 Gold     バルタン金  365-day lock   2.0× multiplier

The longer you lock, the bigger the claw, the bigger the win.

3/
Why this exists.

Most pump.fun grads die from sell pressure.
A vault that locks SOAG for months removes that exit while paying holders
a real, on-chain yield — every Holder Hunt puzzle, every day, for as long
as the lock runs.

Held tokens > printed promises.

4/
Soulbound on purpose.

Badges are cNFTs with no transfer path. Earned by the lock, lost by breaking it.
This isn't a flippable JPEG. It's a receipt for skin in the game.

(stylized claw motif, no Tsuburaya likeness — original fan art)

5/
First 48 hours = OG cohort.

Lock anything → on-chain snapshot at T+48h → permanent OG mark on every
badge minted in that window. Counts forever, across tier upgrades.

Lock: https://vault.musicailab.com
Holder Hunt: t.me/holderhunt
```

---

## FAQ (paste into pinned message)

**Q: What's "Barutan"?**
A: バルタン星人 — the iconic claw motif. The badges are a stylized fan tribute.

**Q: Is this a new token?**
A: No. There is only $SOAG. Barutan badges are non-tradable receipts that
multiply your existing $SOAG winnings.

**Q: What if I need my SOAG back early?**
A: Streamflow lets you cancel a lock if you set it that way — but our vault
uses non-cancelable locks. The point is the commitment. Plan accordingly.

**Q: Can someone buy my badge?**
A: No. Badges are soulbound — the cNFT has no transfer path. Even if someone
offers you 100 SOL, they can't take it.

**Q: What if I upgrade tier?**
A: New lock at a higher tier → sync job burns the old badge, mints the new.
Your Holder Hunt payouts immediately reflect the higher multiplier.

**Q: What if vault.musicailab.com is down?**
A: Holder Hunt falls back to base (1.0×) payouts. No badge lookup, no
multiplier — but no blocked payout either.

**Q: Is there a team key that can take my SOAG?**
A: No. Streamflow lockups are non-custodial. Even the vault badge-authority
key can only mint/burn cNFTs — it has zero authority over your locked SOAG.

---

## Day-1 OG snapshot

```bash
# T+48h after launch — snapshot every active Streamflow lock for SOAG
tsx scripts/snapshot-og.ts > og-cohort.txt

# Mint OG variant badges for everyone in og-cohort.txt
tsx scripts/mint-og.ts og-cohort.txt
```

(`snapshot-og.ts` and `mint-og.ts` not yet built — add post-launch when we
know the actual cohort size. Until then the day-1 OG mark is a promise; the
script is a follow-up.)
