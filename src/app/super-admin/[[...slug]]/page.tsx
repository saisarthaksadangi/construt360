import { notFound, redirect } from "next/navigation";
import { getPageSession } from "@/server/auth/page-session";
import AppShell from "@/components/app/app-shell";

export default async function SuperAdminPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const session = await getPageSession();
  if (!session) redirect("/login?next=/super-admin/dashboard");
  const { slug = [] } = await params;
  if (!["dashboard", "companies", "analytics"].includes(slug[0] || "dashboard")) notFound();
  return <AppShell session={session} slug={["super-admin", ...(slug.length ? slug : ["dashboard"])]} />;
}
