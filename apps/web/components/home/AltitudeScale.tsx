"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export interface AltitudeItem {
  slug: string;
  name: string;
  elevationM: number;
}

const SCALE_MAX = 5000;

/** Places on one altitude scale, drawn from real destination data. */
export function AltitudeScale({ items }: { items: AltitudeItem[] }) {
  if (items.length < 3) return null;
  const rows = [...items].sort((a, b) => a.elevationM - b.elevationM);
  const top = rows[rows.length - 1];
  const max = Math.max(SCALE_MAX, Math.ceil(top.elevationM / 1000) * 1000);

  return (
    <section className="bg-base-950 py-20 lg:py-28 border-t border-white/10">
      <div className="container grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-brand-400 text-sm font-semibold tracking-[0.12em]">01 · ALTITUDE</p>
          <h2 className="font-display text-display-md text-white mt-3">Nepal, measured in metres.</h2>
          <p className="text-white/65 mt-5 max-w-md">
            {rows.length} places on one scale. From about 3,000 m upward, plan time to acclimatise.{" "}
            <Link href="/safety" className="text-brand-400 hover:underline underline-offset-4">
              Safety and altitude →
            </Link>
          </p>
        </div>

        <div>
          {rows.map((r, i) => (
            <Link
              key={r.slug}
              href={`/destinations/${r.slug}`}
              className="group grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[210px_1fr_110px] items-center gap-x-5 gap-y-2 border-t border-white/10 py-4"
            >
              <span className="text-white font-medium group-hover:text-brand-400 transition-colors">
                {r.name}
              </span>
              <span className="font-display text-xl text-white tabular-nums text-right sm:order-3">
                {r.elevationM.toLocaleString("en-US")} m
              </span>
              <span className="col-span-2 sm:col-span-1 sm:order-2 block h-3.5 bg-white/[0.06]">
                <motion.span
                  className={`block h-full origin-left ${r === top ? "bg-brand-500" : "bg-white/80"}`}
                  style={{ width: `${(r.elevationM / max) * 100}%` }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 1.1, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            </Link>
          ))}
          <div className="border-t border-white/10 flex justify-between pt-2 text-xs text-white/45">
            <span>0 m</span>
            <span>{max.toLocaleString("en-US")} m</span>
          </div>
        </div>
      </div>
    </section>
  );
}
