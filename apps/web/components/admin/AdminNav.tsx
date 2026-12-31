"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Search, Megaphone, Film, Images, Plug, CalendarDays, BarChart3, Stethoscope, Mail, Handshake, BadgeDollarSign, Link2, Mountain, Compass, ShieldAlert, Star, Sparkles, Menu, X, ArrowLeft, MessageSquarePlus, type LucideIcon } from "lucide-react";

type Item = { label: string; href: string; icon: LucideIcon };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Overview", items: [{ label: "Command centre", href: "/admin", icon: LayoutDashboard }] },
  { title: "Social", items: [
    { label: "Post doctor", href: "/admin/social/doctor", icon: Stethoscope },
    { label: "Posts & queue", href: "/admin/social", icon: Megaphone },
    { label: "Community series", href: "/admin/social/community", icon: MessageSquarePlus },
    { label: "Reel studio", href: "/admin/social/reels", icon: Film },
    { label: "Carousel studio", href: "/admin/social/carousel", icon: Images },
    { label: "Calendar", href: "/admin/social/calendar", icon: CalendarDays },
    { label: "Report", href: "/admin/social/report", icon: BarChart3 },
    { label: "Connections", href: "/admin/social/connections", icon: Plug },
  ]},
  { title: "Content", items: [
    { label: "All content", href: "/admin/content", icon: Compass },
    { label: "Treks", href: "/admin/treks", icon: Mountain },
    { label: "Hidden gems", href: "/admin/gems", icon: Sparkles },
    { label: "Discovery", href: "/admin/discovery", icon: Search },
    { label: "Data quality", href: "/admin/data-quality", icon: Stethoscope },
  ]},
  { title: "Business", items: [
    { label: "Inquiries", href: "/admin/inquiries", icon: Mail },
    { label: "Operators", href: "/admin/operators", icon: Handshake },
    { label: "Affiliates", href: "/admin/affiliates", icon: Link2 },
    { label: "Pricing", href: "/admin/pricing", icon: BadgeDollarSign },
  ]},
  { title: "Moderation", items: [
    { label: "Safety alerts", href: "/admin/alerts", icon: ShieldAlert },
    { label: "Reviews", href: "/admin/reviews", icon: Star },
  ]},
];

export function AdminNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || (path.startsWith(href + "/") && !GROUPS.some((g) => g.items.some((i) => i.href !== href && i.href.startsWith(href + "/") && path.startsWith(i.href)))));

  const list = (
    <nav className="p-3 space-y-5">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">{g.title}</p>
          <div className="space-y-0.5">
            {g.items.map((it) => (
              <Link key={it.href} href={it.href} onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 text-sm rounded-sm transition-colors ${active(it.href) ? "bg-white/10 text-white border-l-2 border-brand-400" : "text-white/75 hover:text-white hover:bg-white/[0.05] border-l-2 border-transparent"}`}>
                <it.icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                {it.label}
              </Link>
            ))}
          </div>
        </div>
      ))}
      <Link href="/" className="flex items-center gap-2 px-3 py-2 text-xs text-white/65 hover:text-white"><ArrowLeft className="w-3.5 h-3.5" /> Back to site</Link>
    </nav>
  );

  return (
    <>
      {/* Mobile bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 h-12 flex items-center justify-between px-4 bg-base-950/95 backdrop-blur border-b border-white/10">
        <span className="text-sm font-semibold text-white">Hideout admin</span>
        <button aria-label="Menu" onClick={() => setOpen(true)} className="p-2 -mr-2 text-white"><Menu className="w-5 h-5" /></button>
      </div>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60" onClick={() => setOpen(false)}>
          <aside className="absolute left-0 top-0 bottom-0 w-72 max-w-[85%] bg-base-950 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-white/10"><span className="text-white font-semibold text-sm">Hideout admin</span><button onClick={() => setOpen(false)} aria-label="Close" className="text-white"><X className="w-5 h-5" /></button></div>
            {list}
          </aside>
        </div>
      )}
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 border-r border-white/[0.08] fixed top-0 bottom-0 overflow-y-auto bg-base-950">
        <div className="p-5 border-b border-white/[0.08]"><Link href="/admin" className="text-white text-sm font-semibold tracking-wide">Hideout admin</Link></div>
        {list}
      </aside>
    </>
  );
}
