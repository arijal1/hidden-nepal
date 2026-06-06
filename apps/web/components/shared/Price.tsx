"use client";

import { useCurrency } from "@/lib/currency/CurrencyContext";
import { CURRENCY_SYMBOLS } from "@/lib/currency/fetch-rates";

export function Price({
  amount,
  from = "USD",
  showCode = false,
  className = "",
}: {
  amount: number | null | undefined;
  from?: string;
  showCode?: boolean;
  className?: string;
}) {
  const { currency, rates, loading } = useCurrency();

  if (!amount && amount !== 0) return <span className={className}>—</span>;
  if (loading) return <span className={className}>{CURRENCY_SYMBOLS[from] ?? ""}{amount}</span>;

  // Convert: amount in "from" currency → USD → target currency
  const fromRate = rates[from.toUpperCase()] ?? 1;
  const toRate = rates[currency.toUpperCase()] ?? 1;
  const converted = (amount / fromRate) * toRate;

  // Format: round to whole for large numbers, 2 decimals for small
  const display = converted >= 100 ? Math.round(converted) : Math.round(converted * 100) / 100;
  const symbol = CURRENCY_SYMBOLS[currency.toUpperCase()] ?? "";

  return (
    <span className={className}>
      {symbol}{display.toLocaleString()}
      {showCode && <span className="text-xs ml-1 opacity-60">{currency}</span>}
    </span>
  );
}
