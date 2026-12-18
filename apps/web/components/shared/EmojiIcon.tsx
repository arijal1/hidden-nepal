import {
  Footprints, Camera, HandHeart, UtensilsCrossed, Bird, Sparkles, Drama, Wind, Flower2, Home,
  Mountain, PartyPopper, Backpack, Trees, Hotel, Tent, Sunrise, Bus, Lightbulb, Star, MapPin,
  HeartPulse, Phone, CloudRain, Droplets, WifiOff, ClipboardList, Shirt, Pill, Plug, Sun, Ban,
  Calendar, Ruler, Flag, Ticket, TriangleAlert, Check, Landmark, ShieldAlert, type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  "🥾": Footprints, "📸": Camera, "🙏": HandHeart, "🍛": UtensilsCrossed, "🦎": Bird, "✦": Sparkles,
  "🎭": Drama, "🪂": Wind, "🧘": Flower2, "🏡": Home, "🏔️": Mountain, "🏔": Mountain, "⛰️": Mountain, "⛰": Mountain,
  "🗻": Mountain, "🎉": PartyPopper, "🎒": Backpack, "🌿": Trees, "🏨": Hotel, "⛺": Tent, "🏕️": Tent,
  "✨": Sparkles, "🌅": Sunrise, "🚌": Bus, "💡": Lightbulb, "⭐": Star, "📍": MapPin, "🏥": HeartPulse,
  "☎️": Phone, "☎": Phone, "🌧️": CloudRain, "🌧": CloudRain, "💧": Droplets, "📵": WifiOff, "📋": ClipboardList,
  "👕": Shirt, "💊": Pill, "🔌": Plug, "🌤": Sun, "❌": Ban, "📅": Calendar, "📏": Ruler, "🚩": Flag,
  "🎫": Ticket, "⚠": TriangleAlert, "⚠️": TriangleAlert, "✓": Check, "🛕": Landmark, "🚨": ShieldAlert,
};

export function EmojiIcon({ glyph, size = 20, className = "" }: { glyph?: string | null; size?: number; className?: string }) {
  if (!glyph) return null;
  const Icon = MAP[glyph.trim()];
  if (!Icon) return <span className={className}>{glyph}</span>;
  return <Icon size={size} strokeWidth={1.75} className={`inline-block shrink-0 align-[-0.15em] ${className}`} aria-hidden />;
}
