/** Decorative Nepali motif dividers: prayer flags or a dhaka-fabric band. */
export function NepaliDivider({ variant = "flags", className = "" }: { variant?: "flags" | "dhaka" | "dhaka-lg"; className?: string }) {
  const cls = variant === "flags" ? "flag-divider" : variant === "dhaka-lg" ? "dhaka-band-lg" : "dhaka-band";
  return <div aria-hidden role="presentation" className={`${cls} ${className}`} />;
}
