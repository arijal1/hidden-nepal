import { AdminNav } from "@/components/admin/AdminNav";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

async function checkAdmin() {
  const { sessionClaims } = await auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  if (role !== "admin") redirect("/");
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await checkAdmin();

  return (
    <div className="flex min-h-screen bg-base-950">
      <AdminNav />
      <main className="flex-1 min-w-0 lg:ml-60 px-4 sm:px-6 lg:px-8 pt-16 lg:pt-8 pb-10">{children}</main>
    </div>
  );
}
