"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { SignedIn, SignedOut, UserButton, SignInButton } from "@clerk/nextjs";
import { CurrencySelector } from "@/components/shared/CurrencySelector";
import { cn } from "@/lib/utils/formatters";
import { Compass, Sparkles, Map as MapIcon, MapPin, Mountain, Zap, HandHeart, Search, FileText, ShieldAlert, Heart, ChevronDown, X, type LucideIcon } from "lucide-react";

// ─── Types ────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  submenu?: SubItem[];
}

interface SubItem {
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
}

// ─── Data ─────────────────────────────────────────────

const navItems: NavItem[] = [
  {
    label: "Explore",
    href: "/explore",
    submenu: [
      { label: "All Destinations", href: "/destinations", description: "Browse every place in Nepal", icon: Compass },
      { label: "Hidden Gems", href: "/hidden-gems", description: "Places even locals keep secret", icon: Sparkles },
      { label: "Travel Guides", href: "/guides", description: "Long-form guides: trek routes, festivals, hidden gems", icon: FileText },
      { label: "By Province", href: "/explore/provinces", description: "Filter by Nepal's 7 provinces", icon: MapIcon },
      { label: "Near Me", href: "/nearby", description: "Destinations close to your location", icon: MapPin },
    ],
  },
  {
    label: "Experiences",
    href: "/treks",
    submenu: [
      { label: "Trekking", href: "/treks", description: "From day hikes to 22-day Himalayan circuits", icon: Mountain },
      { label: "Adventure Sports", href: "/adventures", description: "Rafting, paragliding, bungee, mountain biking", icon: Zap },
      { label: "Spiritual & Cultural", href: "/spiritual", description: "Sacred temples, monasteries, and pilgrimage sites", icon: HandHeart },
      { label: "Festivals & Jatras", href: "/festivals", description: "Year-round festival calendar and Newar jatras", icon: Sparkles },
    ],
  },
  {
    label: "Plan",
    href: "/plan",
    submenu: [
      { label: "AI Itinerary Planner", href: "/plan", description: "Build a custom trip in minutes", icon: Sparkles },
      { label: "Visa & Entry", href: "/visa", description: "Tourist visa, fees, entry points", icon: FileText },
      { label: "Budget Calculator", href: "/plan/budget", description: "Estimate trip cost in real numbers", icon: Compass },
      { label: "Packing List", href: "/plan/packing", description: "Interactive checklist by trip type", icon: Mountain },
      { label: "Safety Alerts", href: "/safety", description: "Trail conditions and travel warnings", icon: ShieldAlert },
    ],
  },
  {
    label: "About",
    href: "/about",
    submenu: [
      { label: "About Hideout Nepal", href: "/about", description: "Mission, sources, disclaimer", icon: Compass },
      { label: "Community", href: "/community", description: "Reviews, stories, submissions", icon: HandHeart },
    ],
  },
];

// ─── Search Bar ───────────────────────────────────────

function SearchBar({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="absolute top-full right-0 mt-3 w-[420px] max-w-[calc(100vw-2rem)] z-50"
    >
      <form onSubmit={handleSubmit} className="bg-[#0f1217] backdrop-blur-2xl border border-white/[0.1] p-5 rounded-sm shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] ring-1 ring-brand-500/5">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-white/[0.06]">
          <Search size={20} strokeWidth={1.75} className="text-brand-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search destinations, treks, hidden gems..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-white placeholder:text-white/75 text-lg outline-none font-body py-1"
          />
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white transition-colors text-xs font-semibold tracking-wider">ESC</button>
        </div>

        {query.length > 0 ? (
          <button type="submit" className="w-full bg-brand-500 hover:bg-brand-600 text-white py-3.5 rounded-sm text-base font-medium">Search for "{query}" →</button>
        ) : (
          <div className="space-y-1">
            <p className="text-white/75 text-xs font-semibold tracking-[0.12em] uppercase mb-2">
              Popular
            </p>
            {["Rara Lake", "EBC Trek", "Upper Mustang", "Annapurna Circuit"].map((item) => (
              <Link
                key={item}
                href={`/search?q=${encodeURIComponent(item)}`}
                className="flex items-center gap-3 p-2 rounded-sm hover:bg-white/[0.04] transition-colors"
                onClick={onClose}
              >
                <span className="text-white/60 text-sm">↗</span>
                <span className="text-white/85 text-sm">{item}</span>
              </Link>
            ))}
          </div>
        )}
      </form>
    </motion.div>
  );
}

// ─── Submenu ──────────────────────────────────────────

function Submenu({ items }: { items: SubItem[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.97 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-72 bg-base-950/95 backdrop-blur-2xl border border-white/20 border-t-2 border-t-brand-500 rounded-sm p-2 shadow-2xl"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex items-start gap-3 p-3 rounded-sm hover:bg-white/[0.06] transition-all duration-200 group"
        >
          <span className="mt-0.5 w-6 flex justify-center shrink-0 text-brand-400">
            {(() => { const Icon = item.icon; return <Icon size={18} strokeWidth={1.75} />; })()}
          </span>
          <div>
            <p className="text-white text-sm font-semibold group-hover:text-white transition-colors">
              {item.label}
            </p>
            <p className="text-white/70 text-xs leading-snug mt-0.5">{item.description}</p>
          </div>
        </Link>
      ))}
    </motion.div>
  );
}

// ─── Mobile Menu ──────────────────────────────────────

function MobileMenu({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 z-50 w-80 bg-base-950 border-l border-white/[0.07] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/[0.07]">
              <span className="text-white font-display text-lg font-bold">Menu</span>
              <button
                onClick={onClose}
                className="text-white/80 hover:text-white transition-colors"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              {navItems.map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i, duration: 0.35 }}
                >
                  <Link
                    href={item.href}
                    className="block p-3 rounded-sm text-white font-semibold uppercase tracking-[0.1em] hover:bg-white/[0.06] transition-all text-sm"
                    onClick={onClose}
                  >
                    {item.label}
                  </Link>
                  {item.submenu && (
                    <div className="ml-4 mt-1 space-y-1">
                      {item.submenu.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          className="flex items-center gap-2 p-2 rounded-sm text-white/75 hover:text-white transition-colors text-sm"
                          onClick={onClose}
                        >
                          <span className="shrink-0 text-brand-400">{(() => { const Icon = sub.icon; return <Icon size={14} strokeWidth={1.75} />; })()}</span>
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </nav>

            {/* Footer actions */}
            <div className="p-4 border-t border-white/[0.07] space-y-3">
              <SignedOut>
                <SignInButton>
                  <button className="w-full btn-ghost py-3 text-sm rounded-sm">
                    Sign In
                  </button>
                </SignInButton>
              </SignedOut>
              <Link
                href="/plan"
                className="btn-primary w-full text-center block font-semibold uppercase tracking-[0.06em] text-sm py-3 rounded-sm"
                onClick={onClose}
              >
                Plan My Trip
              </Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Main Navbar ──────────────────────────────────────

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Scroll detection
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close submenu on route change
  useEffect(() => {
    setActiveSubmenu(null);
    setSearchOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveSubmenu(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Keyboard shortcut for search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setActiveSubmenu(null);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const isTransparent = !scrolled && !searchOpen;

  return (
    <>
      {/* Prayer flag accent strip */}
      <div className="fixed top-0 left-0 right-0 z-[60] flex h-[3px] pointer-events-none">
        <div className="flex-1 bg-[#3d6aa8]" />
        <div className="flex-1 bg-[#f3f0ea]" />
        <div className="flex-1 bg-[#c8283c]" />
        <div className="flex-1 bg-[#4a8a5a]" />
        <div className="flex-1 bg-[#f2b33d]" />
      </div>
      <motion.header
        ref={navRef}
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-400",
          scrolled || searchOpen
            ? "bg-base-950/95 backdrop-blur-2xl border-b border-white/[0.06]"
            : "bg-base-950/40 backdrop-blur-md"
        )}
        style={{ height: "var(--nav-height)", top: 3 }}
      >
        <div className="container max-w-[1440px] mx-auto px-5 h-full flex items-center justify-between gap-6">

          {/* Logo */}
          <a href="/" aria-label="Hideout Nepal — home" className="relative z-10 flex items-center gap-2 shrink-0 cursor-pointer">
            <img src="/hideout-logo.png" alt="Hideout Nepal" className="drop-shadow-[0_0_3px_rgba(255,255,255,0.95)] drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] h-16 w-auto object-contain" />
          </a>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center lg:ml-auto lg:mr-12">
            <div className="flex items-center gap-1">
              {navItems.map((item) => (
                <div
                  key={item.href}
                  className="relative"
                  onMouseEnter={() => item.submenu && setActiveSubmenu(item.label)}
                  onMouseLeave={() => setActiveSubmenu(null)}
                >
                  <Link
                    href={item.href}
                    className={cn(
                      "px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.1em] transition-colors duration-200 flex items-center gap-1.5 border-b-2",
                      pathname.startsWith(item.href) && item.href !== "/"
                        ? "text-white border-brand-400"
                        : "text-white/80 hover:text-white border-transparent hover:border-white/40"
                    )}
                  >
                    {item.label}
                    {item.submenu && (
                      <motion.span
                        animate={{ rotate: activeSubmenu === item.label ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex opacity-70"
                      >
                        <ChevronDown size={14} strokeWidth={2} />
                      </motion.span>
                    )}
                  </Link>

                  {/* Submenu */}
                  <AnimatePresence>
                    {item.submenu && activeSubmenu === item.label && (
                      <Submenu items={item.submenu} />
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              className={cn(
                "hidden sm:flex items-center gap-2.5 px-4 py-2 rounded-sm border text-sm min-w-[140px] transition-all duration-200",
                searchOpen
                  ? "bg-brand-500/15 border-brand-400 text-brand-400"
                  : "bg-white/[0.06] border-white/25 text-white/85 hover:text-white hover:bg-white/10 hover:border-white/50"
              )}
            >
              <Search size={16} strokeWidth={1.75} />
              <span className="flex-1 text-left">Search</span>
              <span className="text-xs text-white/60 hidden md:block">⌘K</span>
            </button>

            {/* Saved (signed-in only) */}
            <SignedIn>
              <Link href="/saved" className="hidden md:flex items-center gap-1.5 text-white/85 hover:text-white text-sm font-medium px-3 py-2 transition-colors">
                <Heart size={16} strokeWidth={1.75} />
                <span>Saved</span>
              </Link>
            </SignedIn>

            <CurrencySelector variant="compact" />
            {/* Auth */}
            <SignedIn>
              <UserButton
                appearance={{
                  elements: {
                    userButtonAvatarBox: "w-8 h-8",
                  },
                }}
              />
            </SignedIn>
            <SignedOut>
              <SignInButton>
                <button className="hidden sm:block text-white/85 hover:text-white text-sm font-medium transition-colors px-3 py-2">
                  Sign in
                </button>
              </SignInButton>
            </SignedOut>

            {/* Plan CTA */}
            <Link
              href="/plan"
              className="btn-primary text-sm px-4 py-2 rounded-sm hidden md:flex items-center gap-2 font-semibold uppercase tracking-[0.06em]"
            >
              <Sparkles size={15} strokeWidth={1.75} />
              Plan Trip
            </Link>

            {/* Mobile hamburger */}
            <button
              className="lg:hidden flex flex-col justify-center items-center gap-1.5 w-9 h-9"
              onClick={() => setMobileOpen(true)}
            >
              <span className="w-5 h-0.5 bg-white" />
              <span className="w-5 h-0.5 bg-white" />
              <span className="w-3 h-0.5 bg-white self-start" />
            </button>
          </div>
        </div>

        {/* Search dropdown */}
        <div className="relative">
          <AnimatePresence>
            {searchOpen && <SearchBar onClose={() => setSearchOpen(false)} />}
          </AnimatePresence>
        </div>
      </motion.header>

      {/* Mobile Menu */}
      <MobileMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
