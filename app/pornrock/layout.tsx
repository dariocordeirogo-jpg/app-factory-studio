import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PornRock | Licensed media CMS",
  description: "Private moderation and licensed media publishing with adult-access controls.",
  other: { rating: "adult" },
};

export default function PornRockLayout({ children }: { children: React.ReactNode }) {
  return children;
}
