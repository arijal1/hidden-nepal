"use client";

import { EmojiIcon } from "@/components/shared/EmojiIcon";
import { useState, useEffect } from "react";

export function PackingChecklist({ storageKey, title, icon, items }: { storageKey: string; title: string; icon: string; items: string[] }) {
  const [checked, setChecked] = useState<Set<number>>(new Set());

  // Load from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(`pack:${storageKey}`);
      if (saved) setChecked(new Set(JSON.parse(saved)));
    } catch {}
  }, [storageKey]);

  function toggle(idx: number) {
    setChecked(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      try {
        localStorage.setItem(`pack:${storageKey}`, JSON.stringify([...next]));
      } catch {}
      return next;
    });
  }

  const progress = Math.round((checked.size / items.length) * 100);

  return (
    <div className="bg-base-900 border border-white/[0.08] rounded-xl p-5 md:p-6">
      <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="text-brand-400"><EmojiIcon glyph={icon} size={26} /></span>
          <h2 className="text-white font-medium text-lg">{title}</h2>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-white/70 font-mono">{checked.size}/{items.length}</span>
          <div className="w-24 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {items.map((item, idx) => {
          const isChecked = checked.has(idx);
          return (
            <button key={idx} onClick={() => toggle(idx)} className="flex items-start gap-3 w-full text-left group">
              <span className={`w-5 h-5 rounded border-2 shrink-0 mt-0.5 flex items-center justify-center transition-all ${isChecked ? "bg-brand-500 border-brand-500" : "border-white/20 group-hover:border-white/40"}`}>
                {isChecked && <span className="text-white text-xs">✓</span>}
              </span>
              <span className={`text-sm transition-all ${isChecked ? "text-white/70 line-through" : "text-white/80"}`}>
                {item}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
