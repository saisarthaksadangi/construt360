import { notFound, redirect } from "next/navigation";
import { getPageSession } from "@/server/auth/page-session";
import AppShell from "@/components/app/app-shell";

export default async function ClientPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const session = await getPageSession();
  if (!session) redirect("/login?next=/client/dashboard");
  const { slug = [] } = await params;
  if (!["dashboard", "projects", "documents", "payments"].includes(slug[0] || "dashboard")) notFound();
  return <AppShell session={session} slug={["client", ...(slug.length ? slug : ["dashboard"])]} />;
}
