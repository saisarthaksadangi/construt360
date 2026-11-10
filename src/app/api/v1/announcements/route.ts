import { randomUUID } from "node:crypto";
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requireProjectAccess } from "@/server/auth/guards";
import { BadRequestError, NotFoundError } from "@/server/core/errors/app-error";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { db } from "@/server/db/client";
import { canCommunicate, requireCommunication } from "@/server/modules/notification/communication-access";
import { notificationService } from "@/server/modules/notification/notification.service";

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); const store = db.getStore();
  const companyWide = canCommunicate(ctx, "View"); const projectIds = new Set(ctx.roles.flatMap((role) => role.projectId && canCommunicate(ctx, "View", role.projectId) ? [role.projectId] : []));
  if (!companyWide && projectIds.size === 0) requireCommunication(ctx, "View");
  const data = [...store.announcements.values()].filter((a) => a.companyId === ctx.companyId && ((a.scopeType || "COMPANY") === "COMPANY" ? companyWide : !!a.projectId && (companyWide || projectIds.has(a.projectId)))).sort((a,b)=>(b.createdAt||b.publishedAt).getTime()-(a.createdAt||a.publishedAt).getTime());
  return jsonOk(data, undefined, undefined, requestId);
});

const CreateSchema = z.object({ title: z.string().trim().min(3).max(255), content: z.string().trim().min(3).max(8000), priority: z.enum(["NORMAL","HIGH","URGENT"]).default("NORMAL"), category: z.string().trim().min(2).max(80).default("GENERAL"), scopeType: z.enum(["COMPANY","PROJECT","SITE"]), projectId: z.string().uuid().optional(), siteId: z.string().uuid().optional() }).superRefine((value,ctx)=>{if(value.scopeType==="PROJECT"&&!value.projectId)ctx.addIssue({code:"custom",path:["projectId"],message:"Select a project"});if(value.scopeType==="SITE"&&!value.siteId)ctx.addIssue({code:"custom",path:["siteId"],message:"Select a site"});});
export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); const input=CreateSchema.parse(await req.json()); const store=db.getStore();
  let projectId=input.projectId; const siteId=input.siteId;
  if(input.scopeType==="SITE"){const site=store.sites.get(input.siteId!);if(!site||site.companyId!==ctx.companyId)throw new NotFoundError("Site",input.siteId);projectId=site.projectId;}
  if(projectId){const p=store.projects.get(projectId);if(!p||p.companyId!==ctx.companyId)throw new NotFoundError("Project",projectId);requireProjectAccess(ctx,projectId);}
  if(input.scopeType==="COMPANY"){if(!canCommunicate(ctx,"Create"))requireCommunication(ctx,"Create");}
  else requireCommunication(ctx,"Create",projectId);
  if(input.scopeType==="PROJECT"&&siteId)throw new BadRequestError("Project announcements cannot target a site");
  const now=new Date();const announcement={id:randomUUID(),companyId:ctx.companyId,title:input.title,content:input.content,priority:input.priority,category:input.category,publishedAt:now,createdAt:now,authorName:ctx.user.fullName,authorUserId:ctx.user.id,scopeType:input.scopeType,projectId:input.scopeType==="COMPANY"?null:projectId,siteId:input.scopeType==="SITE"?siteId:null};
  store.announcements.set(announcement.id,announcement);
  const recipientIds=new Set<string>();
  if(input.scopeType==="COMPANY") {
    for(const membership of store.memberships.values()) if(membership.companyId===ctx.companyId&&membership.isActive) recipientIds.add(membership.userId);
  } else {
    for(const assignment of store.userRoles.values()) if(assignment.companyId===ctx.companyId&&assignment.projectId===projectId) recipientIds.add(assignment.userId);
    for(const employee of store.employees.values()) if(employee.companyId===ctx.companyId&&employee.userId&&((input.scopeType==="SITE"&&employee.assignedSiteId===siteId)||(input.scopeType==="PROJECT"&&employee.assignedProjectId===projectId))) recipientIds.add(employee.userId);
  }
  for(const userId of recipientIds)await notificationService.send({companyId:ctx.companyId,userId,title:input.title,message:input.content,entityType:"ANNOUNCEMENT",entityId:announcement.id,category:"ANNOUNCEMENT",metadata:{priority:input.priority,scopeType:input.scopeType,projectId,siteId}});
  return jsonCreated(announcement,undefined,requestId);
});
