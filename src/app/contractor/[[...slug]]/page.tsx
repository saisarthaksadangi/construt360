import { notFound, redirect } from "next/navigation";
import { getPageSession } from "@/server/auth/page-session";
import AppShell from "@/components/app/app-shell";

export default async function ContractorPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const session = await getPageSession();
  if (!session) redirect("/login?next=/contractor/dashboard");
  const { slug = [] } = await params;
  if (!["dashboard", "workers", "attendance", "bills", "progress"].includes(slug[0] || "dashboard")) notFound();
  return <AppShell session={session} slug={["contractor", ...(slug.length ? slug : ["dashboard"])]} />;
}
