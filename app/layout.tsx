import type { Metadata } from "next";
import "./globals.css";
import { VaultWalletProvider } from "@/components/WalletProvider";

export const metadata: Metadata = {
  metadataBase: new URL("https://vault.musicailab.com"),
  title: "SOAG Vault — Lock SOAG, Earn Barutan Badges",
  description:
    "Lock $SOAG via Streamflow. Earn soulbound Barutan badges. Get Holder Hunt payout multipliers up to 2×.",
  applicationName: "SOAG Vault",
  manifest: "/manifest.json",
  themeColor: "#ffd700",
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "512x512", type: "image/png" }],
  },
  openGraph: {
    title: "SOAG Vault — Barutan Badges",
    description:
      "Lock $SOAG. Earn バルタン badges. 1.2× / 1.5× / 2× Holder Hunt multipliers. Soulbound.",
    url: "https://vault.musicailab.com",
    siteName: "SOAG Vault",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 512,
        height: 512,
        alt: "SOAG Vault — Barutan claw badge",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SOAG Vault — Barutan Badges",
    description:
      "Lock $SOAG. Earn バルタン badges. 1.2× / 1.5× / 2× Holder Hunt multipliers. Soulbound.",
    images: ["/og-image.png"],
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
