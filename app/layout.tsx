import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "App Factory Studio",
  description: "Generate Flutter apps with RevenueCat subscriptions and AdMob from a build brief, and publish each app to GitHub.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
