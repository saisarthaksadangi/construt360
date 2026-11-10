import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth } from "@/server/auth/guards";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { analyticsSnapshot, groupedAnalytics, resolveFilter } from "@/server/modules/analytics/analytics";

const Filters = z.object({ from: z.string().date().optional(), to: z.string().date().optional(), projectIds: z.string().optional(), siteIds: z.string().optional(), departmentIds: z.string().optional(), groupBy:z.enum(["PROJECT","SITE","DEPARTMENT","CATEGORY","DATE"]).default("PROJECT") });
export const GET = createRouteHandler(async (req,{requestId})=>{
  const ctx=await resolveSecurityContext(req);requireAuth(ctx);
  const parsed=Filters.parse(Object.fromEntries(new URL(req.url).searchParams));
  const filter={from:parsed.from?new Date(`${parsed.from}T00:00:00`):undefined,to:parsed.to?new Date(`${parsed.to}T23:59:59.999`):undefined,projectIds:parsed.projectIds?.split(",").filter(Boolean),siteIds:parsed.siteIds?.split(",").filter(Boolean),departmentIds:parsed.departmentIds?.split(",").filter(Boolean)};
  const snapshot=analyticsSnapshot(ctx,filter);const grouped=groupedAnalytics(ctx,filter,parsed.groupBy);const {store,projects}=resolveFilter(ctx,filter);
  const visibleSites=[...store.sites.values()].filter((x)=>x.companyId===ctx.companyId&&projects.includes(x.projectId));
  const departments=[...store.departments.values()].filter((x)=>x.companyId===ctx.companyId&&[...store.employees.values()].some((e)=>e.companyId===ctx.companyId&&e.departmentId===x.id&&e.assignedProjectId&&projects.includes(e.assignedProjectId)));
  return jsonOk({...snapshot,grouped:{by:parsed.groupBy,rows:grouped},selectors:{projects:snapshot.access.projects,sites:visibleSites.map(({id,name,projectId})=>({id,name,projectId})),departments:departments.map(({id,name})=>({id,name}))}},undefined,undefined,requestId);
});
