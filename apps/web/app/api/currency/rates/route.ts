import { createAdminClient } from "@/lib/supabase/server";
import { fetchAllRates } from "@/lib/currency/fetch-rates";

export const runtime = "nodejs";
export const revalidate = 3600; // 1 hour HTTP cache

const STALE_AFTER_MS = 24 * 60 * 60 * 1000; // 24h

export async function GET() {
  const supabase = createAdminClient();

  // Get latest cached rates
  const { data: latest } = await supabase
    .from("exchange_rates")
    .select("*")
    .order("fetched_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // If we have fresh rates, return them
  if (latest && (Date.now() - new Date(latest.fetched_at).getTime()) < STALE_AFTER_MS) {
    return Response.json({
      base: latest.base_currency,
      rates: latest.rates,
      source: latest.source,
      fetched_at: latest.fetched_at,
      cached: true,
    });
  }

  // Fetch fresh from source
  try {
    const { rates, source } = await fetchAllRates();
    await supabase.from("exchange_rates").insert({
      base_currency: "USD",
      rates,
      source,
    });
    return Response.json({
      base: "USD",
      rates,
      source,
      fetched_at: new Date().toISOString(),
      cached: false,
    });
  } catch (e: any) {
    // If fetch fails but we have ANY cached data (even stale), serve it
    if (latest) {
      return Response.json({
        base: latest.base_currency,
        rates: latest.rates,
        source: latest.source + " (STALE - using cache, live fetch failed)",
        fetched_at: latest.fetched_at,
        cached: true,
        stale: true,
      });
    }
    return Response.json({ error: e.message }, { status: 500 });
  }
}
