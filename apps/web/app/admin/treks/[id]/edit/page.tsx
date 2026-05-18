import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { TrekEditClient } from "./TrekEditClient";

export const dynamic = "force-dynamic";

export default async function EditTrekPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = createAdminClient();
  const { id } = await params;
  const { data: trek } = await supabase.from("treks").select("*").eq("id", id).single();
  if (!trek) notFound();
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-white font-display text-2xl mb-1">Edit Trek</h1>
      <p className="text-white/35 text-sm mb-8 font-mono">{trek.slug}</p>
      <TrekEditClient trek={trek} />
    </div>
  );
}
