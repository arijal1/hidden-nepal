import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { AdventureEditClient } from "./AdventureEditClient";

export const dynamic = "force-dynamic";

export default async function EditAdventurePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = createAdminClient();
  const { id } = await params;
  const { data: adventure } = await supabase.from("adventures").select("*").eq("id", id).single();
  if (!adventure) notFound();
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-white font-display text-2xl mb-1">Edit Adventure</h1>
      <p className="text-white/35 text-sm mb-8 font-mono">{adventure.slug}</p>
      <AdventureEditClient adventure={adventure} />
    </div>
  );
}
