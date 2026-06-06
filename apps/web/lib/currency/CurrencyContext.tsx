"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Rates = Record<string, number>;

const Ctx = createContext<{
  currency: string;
  setCurrency: (c: string) => void;
  rates: Rates;
  loading: boolean;
  source: string;
} | null>(null);

export function useCurrency() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCurrency must be inside CurrencyProvider");
  return c;
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<string>("USD");
  const [rates, setRates] = useState<Rates>({ USD: 1 });
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState("");

  // Load saved preference
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("currency") : null;
    if (saved) setCurrencyState(saved);
  }, []);

  // Fetch rates once
  useEffect(() => {
    fetch("/api/currency/rates")
      .then((r) => r.json())
      .then((data) => {
        if (data.rates) {
          setRates(data.rates);
          setSource(data.source ?? "");
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const setCurrency = (c: string) => {
    setCurrencyState(c);
    if (typeof window !== "undefined") localStorage.setItem("currency", c);
  };

  return <Ctx.Provider value={{ currency, setCurrency, rates, loading, source }}>{children}</Ctx.Provider>;
}
