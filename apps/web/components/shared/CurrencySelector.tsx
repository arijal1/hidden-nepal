"use client";

import { useCurrency } from "@/lib/currency/CurrencyContext";
import { SUPPORTED_CURRENCIES, CURRENCY_LABELS, CURRENCY_SYMBOLS } from "@/lib/currency/fetch-rates";
import { useState } from "react";

export function CurrencySelector({ variant = "compact" }: { variant?: "compact" | "full" }) {
  const { currency, setCurrency, source, loading } = useCurrency();
  const [open, setOpen] = useState(false);

  if (variant === "compact") {
    return (
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="text-white/70 hover:text-white text-xs font-mono px-2.5 py-1.5 rounded border border-white/[0.1] hover:bg-white/[0.04] flex items-center gap-1.5"
        >
          <span>{CURRENCY_SYMBOLS[currency]}</span>
          <span>{currency}</span>
          <svg className="w-3 h-3 opacity-50" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.4a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" /></svg>
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <div className="absolute right-0 top-full mt-2 z-50 bg-base-900 border border-white/[0.1] rounded-lg shadow-2xl py-1 w-56 max-h-80 overflow-y-auto">
              {SUPPORTED_CURRENCIES.map((c) => (
                <button
                  key={c}
                  onClick={() => { setCurrency(c); setOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-white/[0.04] ${currency === c ? "text-brand-400" : "text-white/75"}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono w-6">{CURRENCY_SYMBOLS[c]}</span>
                    <span>{c}</span>
                  </span>
                  <span className="text-white/40 text-xs">{CURRENCY_LABELS[c]}</span>
                </button>
              ))}
              {source && (
                <div className="border-t border-white/[0.06] mt-1 px-3 py-2 text-[10px] text-white/30 font-mono">
                  Rates: {source}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  return null;
}
