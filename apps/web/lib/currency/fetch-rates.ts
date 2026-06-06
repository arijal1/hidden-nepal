// lib/currency/fetch-rates.ts
// Fetch live exchange rates from official sources

export type Rates = Record<string, number>;

const SUPPORTED = ["USD", "EUR", "GBP", "AUD", "INR", "NPR", "JPY", "CNY", "CAD", "SGD"];

/**
 * Fetch rates from Frankfurter API (sourced from European Central Bank).
 * Base currency: USD. Returns rates relative to USD.
 * Source: https://www.frankfurter.app/
 */
export async function fetchFromFrankfurter(): Promise<{ rates: Rates; source: string }> {
  const symbols = SUPPORTED.filter((c) => c !== "USD").join(",");
  const url = `https://api.frankfurter.app/latest?from=USD&to=${symbols}`;
  const r = await fetch(url, { next: { revalidate: 0 } });
  if (!r.ok) throw new Error(`Frankfurter API failed: ${r.status}`);
  const data = await r.json();

  // Frankfurter returns: { amount: 1, base: "USD", date: "2026-06-03", rates: { EUR: 0.93, ... } }
  const rates: Rates = { USD: 1, ...data.rates };
  return { rates, source: `Frankfurter (ECB) ${data.date}` };
}

/**
 * Fetch NPR rate from Nepal Rastra Bank (the official Nepalese central bank).
 * NRB publishes daily rates - this scrapes their official page.
 * Returns NPR rate per 1 USD.
 */
export async function fetchNprFromNRB(): Promise<{ npr: number; source: string } | null> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const url = `https://www.nrb.org.np/api/forex/v1/rates?page=1&per_page=100&from=${today}&to=${today}`;
    const r = await fetch(url, { next: { revalidate: 0 }, headers: { "User-Agent": "HideoutNepal/1.0" } });
    if (!r.ok) return null;
    const data = await r.json();

    // NRB API returns data.data.payload[0].rates[] - find USD
    const payload = data?.data?.payload?.[0];
    if (!payload?.rates) return null;
    const usdRate = payload.rates.find((r: any) => r.currency?.iso3 === "USD");
    if (!usdRate?.middle) return null;

    return { npr: parseFloat(usdRate.middle), source: `NRB ${payload.date}` };
  } catch {
    return null;
  }
}

/**
 * Combined fetch: Frankfurter for international + NRB for NPR (overrides if available)
 */
export async function fetchAllRates(): Promise<{ rates: Rates; source: string }> {
  const frankfurter = await fetchFromFrankfurter();
  const nrb = await fetchNprFromNRB();

  // If NRB gave us a more authoritative NPR rate, use it
  if (nrb && nrb.npr > 0) {
    return {
      rates: { ...frankfurter.rates, NPR: nrb.npr },
      source: `${frankfurter.source} + ${nrb.source}`,
    };
  }

  return frankfurter;
}

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  AUD: "A$",
  INR: "₹",
  NPR: "रू",
  JPY: "¥",
  CNY: "¥",
  CAD: "C$",
  SGD: "S$",
};

export const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "British Pound",
  AUD: "Australian Dollar",
  INR: "Indian Rupee",
  NPR: "Nepalese Rupee",
  JPY: "Japanese Yen",
  CNY: "Chinese Yuan",
  CAD: "Canadian Dollar",
  SGD: "Singapore Dollar",
};

export { SUPPORTED as SUPPORTED_CURRENCIES };
