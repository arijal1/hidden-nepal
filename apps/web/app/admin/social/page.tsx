import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { SocialClient } from "./SocialClient";
import { createAdminClient } from "@/lib/supabase/server";

export const metadata = { title: "Social — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

async function getRecentEntities() {
  const supabase = createAdminClient();
  const [dest, treks, adventures, festivals] = await Promise.all([
    supabase.from("destinations").select("id, slug, name, cover_image_url, is_published, province, category").order("updated_at", { ascending: false }).limit(50),
    supabase.from("treks").select("id, slug, name, cover_image_url, is_published").order("updated_at", { ascending: false }).limit(30),
    supabase.from("adventures").select("id, slug, name, cover_image_url, is_published").order("updated_at", { ascending: false }).limit(30),
    supabase.from("festivals").select("id, slug, name, cover_image_url").order("updated_at", { ascending: false }).limit(30),
  ]);
  return {
    destinations: dest.data ?? [],
    treks: treks.data ?? [],
    adventures: adventures.data ?? [],
    festivals: festivals.data ?? [],
  };
}

export default async function SocialPage() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/");
  const entities = await getRecentEntities();
  return <SocialClient entities={entities} />;
}
