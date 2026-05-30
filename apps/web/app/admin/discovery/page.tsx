import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { DiscoveryClient } from "./DiscoveryClient";

export const metadata = { title: "Discovery — Admin", robots: { index: false } };

export default async function DiscoveryPage() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/");
  return <DiscoveryClient />;
}
