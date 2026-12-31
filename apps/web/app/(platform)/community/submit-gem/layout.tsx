import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Submit a Hidden Gem",
  robots: { index: false, follow: false },
};

export default function SubmitGemLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
