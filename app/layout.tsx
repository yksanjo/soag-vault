import type { Metadata } from "next";
import "./globals.css";
import { VaultWalletProvider } from "@/components/WalletProvider";

export const metadata: Metadata = {
  title: "SOAG Vault — Lock SOAG, Earn Barutan Badges",
  description:
    "Lock $SOAG via Streamflow. Earn soulbound Barutan badges. Get Holder Hunt payout multipliers up to 2×.",
  openGraph: {
    title: "SOAG Vault — Barutan Badges",
    description:
      "Lock $SOAG. Earn バルタン badges. 1.2× / 1.5× / 2× Holder Hunt multipliers. Soulbound.",
    url: "https://vault.musicailab.com",
    siteName: "SOAG Vault",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-display">
        <VaultWalletProvider>{children}</VaultWalletProvider>
      </body>
    </html>
  );
}
