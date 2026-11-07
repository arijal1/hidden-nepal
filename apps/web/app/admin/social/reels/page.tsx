import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { ReelStudio } from "./ReelStudio";

export const metadata = { title: "Reel Studio — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ReelsPage() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/");
  const { data } = await createAdminClient()
    .from("destinations")
    .select("slug,name")
    .eq("is_published", true)
    .order("name");
  return <ReelStudio destinations={(data ?? []) as { slug: string; name: string }[]} />;
}
