import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

export type GuideItem = {
  content_type: "destination" | "trek" | "festival" | "adventure";
  slug: string;
  commentary_markdown: string;
  group_label?: string;
};

export type Guide = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  hero_image_url: string | null;
  intro_markdown: string;
  items: GuideItem[];
  conclusion_markdown: string | null;
  category: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  read_minutes: number;
  view_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function getGuideBySlug(slug: string): Promise<Guide | null> {
  const { data } = await supabase
    .from("guides")
    .select("*")
    .eq("slug", slug)
    .not("published_at", "is", null)
    .maybeSingle();
  return (data as Guide | null) ?? null;
}

export async function getAllPublishedGuides(): Promise<Guide[]> {
  const { data } = await supabase
    .from("guides")
    .select("*")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false });
  return (data || []) as Guide[];
}

export async function getAllGuideSlugs(): Promise<string[]> {
  const { data } = await supabase
    .from("guides")
    .select("slug")
    .not("published_at", "is", null);
  return (data || []).map((g: { slug: string }) => g.slug);
}
