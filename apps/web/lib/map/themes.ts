import type { ThemedGroup } from "@/components/map/ThemedMap";

export const ADVENTURE_GROUPS: ThemedGroup[] = [
  { key: "rafting", label: "Rafting", glyph: "🚣", color: "#2a5d8f" },
  { key: "kayaking", label: "Kayaking", glyph: "🛶", color: "#2a5d8f" },
  { key: "paragliding", label: "Paragliding", glyph: "🪂", color: "#e9a829" },
  { key: "bungee", label: "Bungee", glyph: "🤸", color: "#c84630" },
  { key: "mtb", label: "Mountain biking", glyph: "🚵", color: "#4a7c4e" },
  { key: "heli", label: "Helicopter", glyph: "🚁", color: "#4a6fa5" },
  { key: "wildlife", label: "Wildlife safari", glyph: "🐘", color: "#7d745f" },
  { key: "climbing", label: "Climbing", glyph: "🧗", color: "#9a8f80" },
  { key: "zipline", label: "Zipline", glyph: "🚡", color: "#c8283c" },
  { key: "canyoning", label: "Canyoning", glyph: "🏞️", color: "#2e8b8b" },
];

export const SPIRITUAL_GROUPS: ThemedGroup[] = [
  { key: "hindu", label: "Hindu temples", glyph: "🛕", color: "#c8283c" },
  { key: "buddhist", label: "Buddhist sites", glyph: "☸️", color: "#d99a00" },
  { key: "newari", label: "Newari heritage", glyph: "🏯", color: "#c84630" },
];

export const FESTIVAL_GROUPS: ThemedGroup[] = [
  { key: "hindu", label: "Hindu", glyph: "🪔", color: "#c8283c" },
  { key: "buddhist", label: "Buddhist", glyph: "☸️", color: "#d99a00" },
  { key: "newari", label: "Newari jatras", glyph: "🎭", color: "#7b1fa2" },
];

// Rough grouping by name; some sites mix traditions.
export function spiritualGroup(name: string): "hindu" | "buddhist" | "newari" {
  const n = name.toLowerCase();
  if (/monaster|gompa|gumba|stupa|boudha|swayambhu|lumbini|maya devi|buddha|kopan|namo|tengboche|rinpoche|chorten/.test(n)) return "buddhist";
  if (/durbar|changu|bhaktapur|patan|kirtipur|panauti|newar|bungamati|khokana/.test(n)) return "newari";
  return "hindu";
}
