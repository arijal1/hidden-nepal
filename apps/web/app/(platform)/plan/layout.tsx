import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plan Your Nepal Trip — Free AI Itinerary Planner",
  description:
    "Build a day-by-day Nepal itinerary in minutes. Pick your budget, travel style and interests and get a route with treks, hidden gems and festivals.",
  alternates: { canonical: "/plan" },
};

export default function PlanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
