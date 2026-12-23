// Best-season display: four season tiles (highlighted where the place is at its best) plus a card per described season.
// Colours are inline so the light "paper" theme cannot remap them.
type Key = "spring" | "summer" | "autumn" | "winter";

const SEASONS: { key: Key; label: string; glyph: string; months: string; color: string; tint: string }[] = [
  { key: "spring", label: "Spring", glyph: "🌸", months: "Mar to May", color: "#2f8f5b", tint: "#e8f5ed" },
  { key: "summer", label: "Summer", glyph: "☀️", months: "Jun to Aug", color: "#c98410", tint: "#fdf2d9" },
  { key: "autumn", label: "Autumn", glyph: "🍂", months: "Sep to Nov", color: "#cf5a1e", tint: "#fbe9de" },
  { key: "winter", label: "Winter", glyph: "❄️", months: "Dec to Feb", color: "#3b78b8", tint: "#e6f0fa" },
];

function keyOf(label: string): Key | null {
  const l = label.toLowerCase();
  if (/post[- ]?monsoon|autumn|fall|sep|oct|nov/.test(l)) return "autumn";
  if (/pre[- ]?monsoon|spring|mar|apr|may/.test(l)) return "spring";
  if (/monsoon|summer|jun|jul|aug/.test(l)) return "summer";
  if (/winter|dec|jan|feb/.test(l)) return "winter";
  return null;
}

type Entry = { key: Key; months?: string; text?: string };

function parse(list: string[]): Entry[] {
  const out: Entry[] = [];
  for (const raw of list) {
    if (!raw) continue;
    const m = raw.match(/^\s*([^():]+?)\s*(?:\(([^)]*)\))?\s*(?::\s*([\s\S]+))?$/);
    const label = m?.[1] ?? raw;
    const key = keyOf(label) ?? keyOf(raw);
    if (!key) continue;
    out.push({ key, months: m?.[2]?.trim(), text: m?.[3]?.trim() });
  }
  return out;
}

export function SeasonPanel({ seasons, compact = false }: { seasons?: string[] | null; compact?: boolean }) {
  const list = Array.isArray(seasons) ? seasons.filter(Boolean) : [];
  if (list.length === 0) return null;
  const entries = parse(list);
  const best = new Set(entries.map((e) => e.key));
  const withText = entries.filter((e) => e.text);

  const tiles = (
    <div className={`grid grid-cols-4 gap-2 ${compact ? "" : "mb-4"}`}>
      {SEASONS.map((s) => {
        const on = best.has(s.key);
        return (
          <div
            key={s.key}
            title={on ? `${s.label} (${s.months}): best time` : `${s.label} (${s.months})`}
            className="rounded-xl text-center"
            style={{
              padding: compact ? "6px 2px" : "10px 4px",
              background: on ? s.tint : "#f3f4f6",
              border: `1.5px solid ${on ? s.color : "#e5e7eb"}`,
              opacity: on ? 1 : 0.55,
            }}
          >
            <div style={{ fontSize: compact ? 18 : 26, lineHeight: 1 }} aria-hidden>{s.glyph}</div>
            <div style={{ fontSize: compact ? 10 : 12, fontWeight: 600, color: on ? s.color : "#6b7280", marginTop: 4 }}>{s.label}</div>
            {!compact && <div style={{ fontSize: 10, color: "#6b7280" }}>{s.months}</div>}
            {!compact && on && <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.6, color: s.color, marginTop: 2 }}>BEST</div>}
          </div>
        );
      })}
    </div>
  );

  if (entries.length === 0) {
    return <p style={{ color: "#4b5563", fontSize: 13 }}>{list.join(", ")}</p>;
  }
  if (compact) return tiles;

  return (
    <div>
      {tiles}
      {withText.length > 0 && (
        <div className="flex flex-col gap-3">
          {withText.map((e, i) => {
            const s = SEASONS.find((x) => x.key === e.key)!;
            return (
              <div key={i} className="rounded-xl" style={{ background: s.tint, borderLeft: `4px solid ${s.color}`, padding: "12px 14px" }}>
                <div className="flex items-center gap-2" style={{ color: s.color, fontWeight: 700, fontSize: 14 }}>
                  <span aria-hidden style={{ fontSize: 18 }}>{s.glyph}</span>
                  <span>{s.label}</span>
                  {e.months && <span style={{ fontWeight: 500, fontSize: 12, color: "#4b5563" }}>· {e.months}</span>}
                </div>
                <p style={{ color: "#1f2937", fontSize: 13.5, lineHeight: 1.55, marginTop: 6 }}>{e.text}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
