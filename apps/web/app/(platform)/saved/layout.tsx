import type { Metadata } from "next";

export const metadata: Metadata = { title: "Saved", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default function SavedLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
