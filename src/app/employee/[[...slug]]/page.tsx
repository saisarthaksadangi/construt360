import { notFound, redirect } from "next/navigation";
import { getPageSession } from "@/server/auth/page-session";
import AppShell from "@/components/app/app-shell";

export default async function EmployeePage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const session = await getPageSession();
  if (!session) redirect("/login?next=/employee/dashboard");
  const { slug = [] } = await params;
  if (!["dashboard", "attendance", "leave", "payslips", "profile"].includes(slug[0] || "dashboard")) notFound();
  return <AppShell session={session} slug={["employee", ...(slug.length ? slug : ["dashboard"])]} />;
}
