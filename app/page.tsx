import Link from "next/link";
import { LockForm } from "@/components/LockForm";
import { BadgeDisplay } from "@/components/BadgeDisplay";

export default function Page() {
  return (
    <main className="min-h-screen px-4 py-10 md:py-16 max-w-5xl mx-auto">
      <header className="flex items-center justify-between mb-12">
        <div>
          <div className="text-2xl font-display tracking-tight">
            SOAG <span className="text-soag-accent">Vault</span>
          </div>
          <div className="text-xs text-[var(--text-dim)] mt-0.5 font-mono">
            バルタン Badge System
          </div>
        </div>
        <nav className="flex gap-5 text-sm">
          <Link href="/dashboard" className="text-[var(--text-dim)] hover:text-white">
            Dashboard
          </Link>
          <a
            href="https://github.com/yksanjo/holder-hunt"
            className="text-[var(--text-dim)] hover:text-white"
          >
            Holder Hunt
          </a>
        </nav>
      </header>

      <section className="mb-16">
        <h1 className="text-4xl md:text-5xl font-display leading-tight max-w-3xl">
          Lock <span className="text-soag-accent">$SOAG</span>. Earn{" "}
          <span className="text-soag-gold">バルタン</span> badges.
          Multiply your Holder Hunt payouts.
        </h1>
        <p className="text-[var(--text-dim)] mt-5 text-lg max-w-2xl">
          Soulbound. Earned by locking SOAG via Streamflow — not for sale, not transferable.
          Bronze 1.2×, Silver 1.5×, Gold 2.0× on every Holder Hunt win.
        </p>
      </section>

      <section className="mb-16">
        <LockForm />
      </section>

      <section className="mb-16">
        <div className="text-sm uppercase tracking-wider text-[var(--text-dim)] mb-5">
          The three tiers
        </div>
        <div className="grid grid-cols-3 gap-6 panel p-8">
          <BadgeDisplay tier="bronze" />
          <BadgeDisplay tier="silver" />
          <BadgeDisplay tier="gold" />
        </div>
      </section>

      <section className="mb-16 panel p-6">
        <div className="text-sm uppercase tracking-wider text-[var(--text-dim)] mb-3">
          How it works
        </div>
        <ol className="space-y-3 text-sm text-[var(--text-dim)]">
          <li>
            <span className="text-white">1.</span> Pick a tier and lock SOAG via{" "}
            <a className="underline" href="https://streamflow.finance/">Streamflow</a>.
            Lock duration is enforced on-chain. Early break = no badge.
          </li>
          <li>
            <span className="text-white">2.</span> A soulbound{" "}
            <span className="tier-silver">Barutan Badge</span> (compressed NFT) is minted
            to your wallet within ~10 minutes.
          </li>
          <li>
            <span className="text-white">3.</span> Holder Hunt reads your badge on every
            payout. Your $SOAG winnings get multiplied automatically.
          </li>
          <li>
            <span className="text-white">4.</span> At unlock, your SOAG is yours again.
            Keep the lock running to keep the badge; otherwise it expires.
          </li>
        </ol>
      </section>

      <footer className="text-xs text-[var(--text-dim)] mt-20 pb-10">
        <div>
          SOAG Vault is a community staking layer. Streamflow lockups are non-custodial.
          Badges are soulbound (Token-2022 / Bubblegum cNFT). No team key holds your SOAG.
        </div>
        <div className="mt-2">
          バルタン imagery is stylized fan motif, not affiliated with Tsuburaya Productions.
        </div>
      </footer>
    </main>
  );
}
