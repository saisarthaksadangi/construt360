import { ForbiddenError } from "@/server/core/errors/app-error";
import type { SecurityContext } from "@/server/auth/context";
import { requirePermission } from "@/server/auth/guards";
import { db } from "@/server/db/client";

export type AnalyticsFilter = { from?: Date; to?: Date; projectIds?: string[]; siteIds?: string[]; departmentIds?: string[] };
const can = (ctx: SecurityContext, resource: string) => ctx.isSuperAdmin || ctx.permissions.has(`${resource}:view`) || ctx.permissions.has(`${resource}:manage`);

export function allowedProjects(ctx: SecurityContext): Set<string> {
  const store = db.getStore();
  const companyRoles = ctx.roles.filter((r) => !r.projectId).map((r) => r.roleId);
  if (ctx.isSuperAdmin || companyRoles.some((roleId) => [...store.rolePermissions.values()].some((rp) => rp.roleId === roleId && store.permissions.get(rp.permissionId)?.code === "analytics:view"))) {
    return new Set([...store.projects.values()].filter((p) => p.companyId === ctx.companyId).map((p) => p.id));
  }
  return new Set(ctx.roles.flatMap((r) => r.projectId ? [r.projectId] : []).filter((id) => store.projects.get(id)?.companyId === ctx.companyId));
}

export function resolveFilter(ctx: SecurityContext, input: AnalyticsFilter) {
  requirePermission(ctx, "View", "analytics");
  const projectScope = allowedProjects(ctx);
  let projects = [...projectScope].filter((id) => !input.projectIds?.length || input.projectIds.includes(id));
  if (input.projectIds?.some((id) => !projectScope.has(id))) throw new ForbiddenError("Analytics access is limited to your assigned projects");
  const store = db.getStore();
  const sites = [...store.sites.values()].filter((s) => s.companyId === ctx.companyId && projects.includes(s.projectId) && (!input.siteIds?.length || input.siteIds.includes(s.id)));
  if (input.siteIds?.some((id) => !sites.some((s) => s.id === id))) throw new ForbiddenError("Analytics access is limited to your assigned sites");
  if (input.siteIds?.length) projects = [...new Set(sites.map((s) => s.projectId))];
  return { store, projects, sites: sites.map((s) => s.id), from: input.from, to: input.to };
}

export function dateInRange(value: Date | string, from?: Date, to?: Date) {
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
  return (!from || date >= from) && (!to || date <= to);
}
export function sum<T>(items: T[], pick: (item: T) => number) { return items.reduce((total, item) => total + (Number(pick(item)) || 0), 0); }

export function analyticsSnapshot(ctx: SecurityContext, filter: AnalyticsFilter = {}) {
  const { store, projects, sites, from, to } = resolveFilter(ctx, filter);
  const companyId = ctx.companyId;
  const projectSet = new Set(projects); const siteSet = new Set(sites);
  const projectRecords = [...store.projects.values()].filter((p) => p.companyId === companyId && projectSet.has(p.id));
  const attendance = can(ctx, "attendance") ? [...store.attendanceSessions.values()].filter((x) => x.companyId === companyId && projectSet.has(x.projectId) && siteSet.has(x.siteId) && dateInRange(x.sessionDate, from, to) && x.approvalStatus !== "REJECTED" && x.approvalStatus !== "CANCELLED" && (!filter.departmentIds?.length || (!!x.employeeId && filter.departmentIds.includes(store.employees.get(x.employeeId)?.departmentId || "")))) : [];
  const expenses = can(ctx, "finance") ? [...store.projectExpenses.values()].filter((x) => x.companyId === companyId && projectSet.has(x.projectId) && dateInRange(x.date, from, to)) : [];
  const stock = can(ctx, "inventory") ? [...store.warehouseStocks.values()].filter((x) => x.companyId === companyId && [...store.warehouses.values()].some((w) => w.id === x.warehouseId && (!w.projectId || projectSet.has(w.projectId)) && (!w.siteId || siteSet.has(w.siteId)))) : [];
  const assets = can(ctx, "equipment") ? [...store.equipmentAssets.values()].filter((x) => x.companyId === companyId && (!x.projectId || projectSet.has(x.projectId)) && (!x.siteId || siteSet.has(x.siteId))) : [];
  const equipmentRecords = can(ctx, "equipment") ? [...store.equipmentRecords.values()].filter((x) => x.companyId === companyId && (!x.projectId || projectSet.has(x.projectId)) && dateInRange(x.date, from, to)) : [];
  const operations = can(ctx, "site_operations") ? [...store.siteOperations.values()].filter((x) => x.companyId === companyId && projectSet.has(x.projectId) && siteSet.has(x.siteId) && dateInRange(x.occurredAt, from, to)) : [];
  const procurement = can(ctx, "inventory") ? [...store.purchaseOrders.values()].filter((x: any) => x.companyId === companyId && projectSet.has(x.projectId)) : [];
  const lowStock = stock.map((row) => ({ ...row, material: store.materials.get(row.materialId) })).filter((row) => row.material && row.availableQuantity <= row.material.minimumStock);
  const expenseByProject = projectRecords.map((project) => ({ projectId: project.id, project: project.name, actualExpenses: sum(expenses.filter((e) => e.projectId === project.id), (e) => e.amount) })).sort((a,b) => b.actualExpenses - a.actualExpenses);
  return {
    filters: { from: from?.toISOString(), to: to?.toISOString(), projectIds: projects, siteIds: sites },
    access: { projects: projectRecords.map(({ id, name, projectCode, status, healthStatus, budget, overallProgressPercent }) => ({ id, name, projectCode, status, healthStatus, budget, progress: overallProgressPercent })),
      permissions: { attendance: can(ctx,"attendance"), finance: can(ctx,"finance"), inventory: can(ctx,"inventory"), procurement: can(ctx,"inventory"), equipment: can(ctx,"equipment"), siteOperations: can(ctx,"site_operations"), workforce: can(ctx,"employees") } },
    metrics: {
      company: { activeProjects: projectRecords.filter((p) => p.status === "ACTIVE").length, totalProjects: projectRecords.length, budget: sum(projectRecords, (p) => p.budget), expenses: sum(expenses, (e) => e.amount) },
      projects: expenseByProject,
      attendance: can(ctx,"attendance") ? { presentToday: attendance.filter((x) => x.sessionDate === new Date().toISOString().slice(0,10)).length, sessions: attendance.length, regularHours: sum(attendance,(x)=>x.regularMinutes)/60, overtimeHours: sum(attendance,(x)=>x.overtimeMinutes)/60 } : null,
      labourCost: can(ctx,"finance") ? sum(expenses.filter((x)=>x.costCategory === "LABOUR"),(x)=>x.amount) : null,
      inventory: can(ctx,"inventory") ? { lowStock: lowStock.length, lowStockItems: lowStock.slice(0,20).map((x)=>({id:x.id,materialId:x.materialId,name:x.material?.name,available:x.availableQuantity,minimum:x.material?.minimumStock,unit:x.material?.unitOfMeasurement})), stockValue: sum(stock,(x)=>x.quantity*x.averageUnitCost) } : null,
      procurement: can(ctx,"inventory") ? { purchaseOrders: procurement.length, committedValue: sum(procurement,(x:any)=>Number(x.totalAmount)||0) } : null,
      finance: can(ctx,"finance") ? { expenses: sum(expenses,(x)=>x.amount), byProject: expenseByProject } : null,
      equipment: can(ctx,"equipment") ? { assets: assets.length, inUse: assets.filter((x)=>x.status === "IN_USE").length, utilizationPercent: assets.length ? Math.round(100*assets.filter((x)=>x.status === "IN_USE").length/assets.length) : 0, fuel: sum(equipmentRecords.filter((x)=>x.type === "FUEL"),(x)=>x.quantity||0), maintenanceCost: sum(equipmentRecords.filter((x)=>x.type === "MAINTENANCE"),(x)=>x.amount||0) } : null,
      safety: can(ctx,"site_operations") ? { records: operations.filter((x)=>x.type === "SAFETY").length, open: operations.filter((x)=>x.type === "SAFETY" && x.status !== "APPROVED").length } : null,
      quality: can(ctx,"site_operations") ? { records: operations.filter((x)=>x.type === "QUALITY" || x.type === "INSPECTION").length, pending: operations.filter((x)=>(x.type === "QUALITY" || x.type === "INSPECTION") && x.status !== "APPROVED").length } : null,
      schedule: projectRecords.filter((p)=>p.status === "ACTIVE" && p.healthStatus === "DELAYED").map((p)=>({ projectId:p.id,name:p.name,plannedEndDate:p.plannedEndDate })),
    },
    dataClassification: "Development mode: values are computed from the current in-memory store, which includes seeded sample records; not a durable production database query.",
  };
}

export function groupedAnalytics(ctx: SecurityContext, filter: AnalyticsFilter, groupBy: "PROJECT"|"SITE"|"DEPARTMENT"|"CATEGORY"|"DATE") {
  const {store,projects,sites,from,to}=resolveFilter(ctx,filter);const allowedProjectsSet=new Set(projects);const allowedSites=new Set(sites);const rows=new Map<string,{group:string;count:number;amount:number}>();
  const add=(key:string,amount=0)=>{const current=rows.get(key)||{group:key,count:0,amount:0};current.count++;current.amount+=amount;rows.set(key,current);};
  if(groupBy==="PROJECT"&&can(ctx,"finance")) for(const e of store.projectExpenses.values()) if(e.companyId===ctx.companyId&&allowedProjectsSet.has(e.projectId)&&dateInRange(e.date,from,to)) add(store.projects.get(e.projectId)?.name||e.projectId,e.amount);
  if(groupBy==="CATEGORY"&&can(ctx,"finance")) for(const e of store.projectExpenses.values()) if(e.companyId===ctx.companyId&&allowedProjectsSet.has(e.projectId)&&dateInRange(e.date,from,to)) add(e.costCategory,e.amount);
  if(groupBy==="DATE"&&can(ctx,"finance")) for(const e of store.projectExpenses.values()) if(e.companyId===ctx.companyId&&allowedProjectsSet.has(e.projectId)&&dateInRange(e.date,from,to)) add(e.date.toISOString().slice(0,10),e.amount);
  if(groupBy==="SITE"&&can(ctx,"attendance")) for(const x of store.attendanceSessions.values()) if(x.companyId===ctx.companyId&&allowedProjectsSet.has(x.projectId)&&allowedSites.has(x.siteId)&&dateInRange(x.sessionDate,from,to)) add(store.sites.get(x.siteId)?.name||x.siteId);
  if(groupBy==="DEPARTMENT"&&can(ctx,"employees")){const deptCounts=new Map<string,number>();for(const e of store.employees.values())if(e.companyId===ctx.companyId&&e.assignedProjectId&&allowedProjectsSet.has(e.assignedProjectId)&&(!filter.departmentIds?.length||filter.departmentIds.includes(e.departmentId||"")))deptCounts.set(e.departmentId||"Unassigned",(deptCounts.get(e.departmentId||"Unassigned")||0)+1);for(const [id,count]of deptCounts){const name=store.departments.get(id)?.name||id;rows.set(name,{group:name,count,amount:0});}}
  return [...rows.values()].sort((a,b)=>b.amount-a.amount||b.count-a.count).slice(0,100);
}

export function answerCompanyQuestion(ctx: SecurityContext, question: string) {
  const q = question.toLowerCase();
  const snapshot = analyticsSnapshot(ctx);
  const metrics = snapshot.metrics; const sources: { label: string; recordType: string; recordId: string }[] = [];
  const reply = (answer: string, sourceRows: any[] = []) => ({ answer, sources: sourceRows.slice(0,10).map((x)=>({label:x.label,recordType:x.recordType,recordId:x.recordId})), estimate: false, dataClassification: snapshot.dataClassification });
  if (/worker|attendance|attended|present/.test(q)) {
    if (!metrics.attendance) throw new ForbiddenError("Attendance analytics permission is required");
    const today = new Date().toISOString().slice(0,10); const rows = [...db.getStore().attendanceSessions.values()].filter((x)=>x.companyId===ctx.companyId && snapshot.filters.projectIds.includes(x.projectId) && x.sessionDate===today && x.approvalStatus!=="REJECTED" && x.approvalStatus!=="CANCELLED");
    return reply(`${rows.length} attendance sessions are recorded for today (${today}). This counts sessions, not unique people.`,rows.map((x)=>({label:`Attendance session ${x.id.slice(0,8)} · ${x.sessionDate}`,recordType:"attendance_session",recordId:x.id})));
  }
  if (/low|running out|shortage|stock|material/.test(q)) {
    if (!metrics.inventory) throw new ForbiddenError("Inventory analytics permission is required");
    const rows=(metrics.inventory as any).lowStockItems||[];return reply(rows.length?`I found ${rows.length} stock entries at or below their minimum threshold: ${rows.map((x:any)=>`${x.name} (${x.available} ${x.unit} available; minimum ${x.minimum})`).join("; ")}.`:"No low-stock entries are recorded in the accessible inventory.",rows.map((x:any)=>({label:`${x.name} stock`,recordType:"warehouse_stock",recordId:x.id})));
  }
  if (/highest expense|expenses|expense|spend|cost/.test(q)) {
    if (!metrics.finance) throw new ForbiddenError("Finance analytics permission is required");
    const rows=(metrics.finance as any).byProject||[];const top=rows[0];return top?.actualExpenses>0?reply(`${top.project} has the highest recorded project expenses at ${top.actualExpenses.toLocaleString()} (company currency).`,[{label:`Project expense total: ${top.project}`,recordType:"project_expense_aggregate",recordId:top.projectId}]):reply("No project expense records are available in this date range.");
  }
  if (/behind schedule|delayed|late/.test(q)) {const rows=metrics.schedule;return reply(rows.length?`Projects flagged delayed: ${rows.map((x)=>x.name).join(", ")}.`:"No accessible active projects are currently flagged as delayed.",rows.map((x)=>({label:`${x.name} schedule status`,recordType:"project",recordId:x.projectId})));}
  if (/contractor|outstanding payment|unpaid|payable/.test(q)) {
    if (!can(ctx,"finance") || !can(ctx,"contractors")) throw new ForbiddenError("Finance and contractor view permissions are required");
    const store=db.getStore();const scoped=new Set(snapshot.filters.projectIds);const bills=[...store.contractorBills.values()].filter((b)=>b.companyId===ctx.companyId&&(!b.projectId||scoped.has(b.projectId))&&b.status!=="REJECTED").map((b)=>({bill:b,contractor:store.contractors.get(b.contractorId)})).filter((x)=>x.contractor?.companyId===ctx.companyId&&x.bill.netPayable>x.bill.paidAmount);
    const byContractor=new Map<string,{id:string;name:string;outstanding:number;billIds:string[]}>();for(const {bill,contractor} of bills){if(!contractor)continue;const row=byContractor.get(contractor.id)||{id:contractor.id,name:contractor.businessName,outstanding:0,billIds:[]};row.outstanding+=bill.netPayable-bill.paidAmount;row.billIds.push(bill.id);byContractor.set(contractor.id,row);}const rows=[...byContractor.values()].sort((a,b)=>b.outstanding-a.outstanding);return reply(rows.length?`Contractors with outstanding bill balances: ${rows.map((x)=>`${x.name}: ${x.outstanding.toLocaleString()}`).join("; ")}.`:"No outstanding contractor bill balances are recorded for your accessible projects.",rows.flatMap((x)=>x.billIds.map((id)=>({label:`Outstanding bill · ${x.name}`,recordType:"contractor_bill",recordId:id}))));
  }
  if (/cement|consum/.test(q)) {
    if (!metrics.inventory) throw new ForbiddenError("Inventory analytics permission is required");
    const materials=[...db.getStore().materials.values()].filter((m)=>m.companyId===ctx.companyId && /cement/i.test(m.name));const ids=new Set(materials.map((m)=>m.id));const month=new Date();month.setDate(1);month.setHours(0,0,0,0);const entries=[...db.getStore().stockLedger.values()].filter((x)=>x.companyId===ctx.companyId && ids.has(x.materialId) && snapshot.filters.projectIds.includes(x.projectId||"") && x.timestamp>=month && x.transactionType==="ISSUE_TO_SITE");const qty=sum(entries,(x)=>x.quantity);return reply(`${qty} ${entries[0]?.unit||"units"} of cement have been issued to sites this month. This is issued quantity, not confirmed consumption.`,entries.map((x)=>({label:`${x.referenceNumber} · ${x.quantity} ${x.unit}`,recordType:"stock_ledger_entry",recordId:x.id})));
  }
  return reply("I can answer questions about today’s attendance, project expenses, low stock, schedule delays, and cement issued this month. I only use records you are permitted to view; I will say when the data is unavailable.");
}
