import { createAdminClient } from "@/lib/supabase/server";
import { PricingEditor } from "./PricingEditor";

export const dynamic = "force-dynamic";

export default async function PricingAdminPage() {
  const supabase = createAdminClient();
  const { data: prices } = await supabase
    .from("pricing_config")
    .select("*")
    .order("category")
    .order("display_order");

  // Group by category
  const grouped: Record<string, any[]> = {};
  (prices ?? []).forEach((p: any) => {
    if (!grouped[p.category]) grouped[p.category] = [];
    grouped[p.category].push(p);
  });

  // Find oldest update date
  let oldestUpdate: Date | null = null;
  (prices ?? []).forEach((p: any) => {
    const d = new Date(p.last_updated_at);
    if (!oldestUpdate || d < oldestUpdate) oldestUpdate = d;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-display-md text-white mb-2">Pricing Config</h1>
        <p className="text-white/70 text-sm">Edit the data behind the Budget Calculator. Changes reflect immediately on /plan/budget.</p>
        {oldestUpdate && (
          <p className="text-yellow-400 text-xs mt-2 font-mono">
            Oldest entry last updated: {(oldestUpdate as Date).toLocaleDateString("en-US", { dateStyle: "long" })}
          </p>
        )}
      </div>

      <PricingEditor pricesByCategory={grouped} />
    </div>
  );
}
