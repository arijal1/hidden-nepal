import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { FestivalEditClient } from "./FestivalEditClient";

export default async function FestivalEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const { data: festival, error } = await supabase.from("festivals").select("*").eq("id", id).single();
  if (error || !festival) notFound();
  return <FestivalEditClient festival={festival} />;
}
