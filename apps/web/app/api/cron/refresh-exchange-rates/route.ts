import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { fetchAllRates } from "@/lib/currency/fetch-rates";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { rates, source } = await fetchAllRates();
    const supabase = createAdminClient();
    await supabase.from("exchange_rates").insert({
      base_currency: "USD",
      rates,
      source,
    });

    // Prune: keep last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    await supabase.from("exchange_rates").delete().lt("fetched_at", thirtyDaysAgo);

    return Response.json({ success: true, source, ratesCount: Object.keys(rates).length });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
