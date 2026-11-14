import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { CarouselStudio } from "./CarouselStudio";

export const metadata = { title: "Carousel Studio — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CarouselPage() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/");
  const { data } = await createAdminClient().from("destinations").select("slug,name").eq("is_published", true).order("name");
  return <CarouselStudio destinations={(data ?? []) as { slug: string; name: string }[]} />;
}
