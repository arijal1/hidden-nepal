"use client";

export function ShowOnMapButton({ slug }: { slug: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        window.dispatchEvent(new CustomEvent("trek:focus", { detail: slug }));
        document.getElementById("treks-map")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }}
      className="text-xs font-medium text-white/80 hover:text-white underline underline-offset-2"
    >
      Show on map
    </button>
  );
}
