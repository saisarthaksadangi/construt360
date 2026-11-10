import { randomUUID } from "node:crypto";
import type { SecurityContext } from "../../auth/context";
import { requireTenant } from "../../auth/guards";
import { BadRequestError, NotFoundError, PermissionDeniedError } from "../../core/errors/app-error";
import { createPaginationMeta, type PaginationMeta } from "../../core/response/pagination";
import { db } from "../../db/client";
import type { DbDocument, DbDocumentVersion } from "../../db/types";
import { auditService } from "../audit/audit.service";
import { notificationService } from "../notification/notification.service";
import { fileRepository, type FileRepository } from "./file.repository";
import { defaultStorageProvider, type StorageProvider } from "./file.storage";
import type { CreateVersionInput, InitiateUploadInput, QueryDocumentsParams } from "./file.types";

type DocAction = "View" | "Create" | "Update" | "Approve" | "Export" | "Delete";

export class FileService {
  constructor(private readonly repo: FileRepository = fileRepository, private readonly storage: StorageProvider = defaultStorageProvider) {}

  private hasPermission(ctx: SecurityContext, action: DocAction, projectId?: string): boolean {
    if (ctx.isSuperAdmin) return true;
    const code = `documents:${action.toLowerCase()}`; const store = db.getStore();
    const roleHas = (roleId: string) => [...store.rolePermissions.values()].some((rp) => {
      if (rp.roleId !== roleId) return false; const perm = store.permissions.get(rp.permissionId)?.code.toLowerCase(); return perm === code || perm === "documents:manage";
    });
    if (ctx.roles.some((role) => !role.projectId && roleHas(role.roleId))) return true;
    return !!projectId && ctx.roles.some((role) => role.projectId === projectId && roleHas(role.roleId));
  }
  private requireDocumentPermission(ctx: SecurityContext, action: DocAction, projectId?: string): void {
    if (!this.hasPermission(ctx, action, projectId)) throw new PermissionDeniedError(action, "documents");
  }
  private async resolveProjectId(doc: DbDocument): Promise<string | undefined> {
    if (doc.projectId) return doc.projectId;
    if (doc.siteId) return db.getStore().sites.get(doc.siteId)?.projectId;
    return undefined;
  }
  private validateScope(input: InitiateUploadInput, companyId: string): void {
    const store = db.getStore();
    if (input.projectId && store.projects.get(input.projectId)?.companyId !== companyId) throw new NotFoundError("Project", input.projectId);
    if (input.siteId) {
      const site = store.sites.get(input.siteId);
      if (!site || site.companyId !== companyId || site.projectId !== input.projectId) throw new BadRequestError("The selected site must belong to the selected project");
    }
    if (input.entityType && input.entityId) {
      const entity = input.entityType === "EMPLOYEE" ? store.employees.get(input.entityId)
        : input.entityType === "CONTRACTOR" ? store.contractors.get(input.entityId)
        : input.entityType === "SUPPLIER" ? store.suppliers.get(input.entityId)
        : input.entityType === "PURCHASE_ORDER" ? store.purchaseOrders.get(input.entityId)
        : store.supplierInvoices.get(input.entityId) || store.clientInvoices.get(input.entityId);
      if (!entity || entity.companyId !== companyId) throw new NotFoundError(input.entityType.toLowerCase(), input.entityId);
    }
    if (input.supersedesDocumentId) {
      const old = store.documents.get(input.supersedesDocumentId);
      if (!old || old.companyId !== companyId || (input.projectId && old.projectId !== input.projectId)) throw new NotFoundError("Superseded document", input.supersedesDocumentId);
    }
  }

  public async initiateUpload(companyId: string, input: InitiateUploadInput, ctx: SecurityContext) {
    requireTenant(ctx, companyId); this.validateScope(input, companyId);
    this.requireDocumentPermission(ctx, "Create", input.projectId);
    if (input.projectId && !ctx.isSuperAdmin && !ctx.roles.some((r) => !r.projectId || r.projectId === input.projectId)) throw new PermissionDeniedError("Create", "documents");
    const targetKey = `companies/${companyId}/documents/${randomUUID()}`;
    const ticket = await this.storage.generateUploadUrl(targetKey, input.mimeType, input.checksumSha256, input.fileSizeBytes);
    const document = await this.repo.create(companyId, ticket.storageKey, ctx.user.id, input);
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: "INITIATE_DOCUMENT_UPLOAD", tableName: "documents", recordId: document.id, newData: { documentCode: document.documentCode, fileName: document.fileName, fileSizeBytes: document.fileSizeBytes, category: document.category, projectId: document.projectId, siteId: document.siteId } });
    return { document, uploadUrl: ticket.uploadUrl, requiredHeaders: ticket.requiredHeaders };
  }

  public async getDocument(id: string, companyId: string, ctx: SecurityContext): Promise<DbDocument> {
    requireTenant(ctx, companyId); const doc = await this.repo.findById(id);
    if (!doc || doc.companyId !== companyId) throw new NotFoundError("Document", id);
    const projectId = await this.resolveProjectId(doc); this.requireDocumentPermission(ctx, "View", projectId);
    if (projectId && !ctx.isSuperAdmin && !ctx.roles.some((r) => !r.projectId || r.projectId === projectId)) throw new PermissionDeniedError("View", "documents");
    return doc;
  }

  public async completeUpload(id: string, companyId: string, ctx: SecurityContext): Promise<DbDocument> {
    const doc = await this.getDocument(id, companyId, ctx);
    if (doc.uploadStatus === "READY") return doc;
    if (doc.uploadedById !== ctx.user.id) this.requireDocumentPermission(ctx, "Update", await this.resolveProjectId(doc));
    const actual = await this.storage.inspectObject(doc.storageKey, doc.mimeType);
    if (!actual) throw new BadRequestError("The uploaded object was not found in private object storage");
    if (actual.fileSizeBytes !== doc.fileSizeBytes || actual.mimeType !== doc.mimeType || actual.checksumSha256?.toLowerCase() !== doc.checksumSha256.toLowerCase()) {
      await this.storage.deleteObject(doc.storageKey);
      throw new BadRequestError("Uploaded object did not match the declared file size, type, or SHA-256 checksum; the object was removed");
    }
    const updated = await this.repo.markUploadReady(id); if (!updated) throw new NotFoundError("Document", id);
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: "COMPLETE_DOCUMENT_UPLOAD", tableName: "documents", recordId: id, oldData: { uploadStatus: doc.uploadStatus }, newData: { uploadStatus: updated.uploadStatus } });
    await this.notifyDocumentApprovers(updated);
    return updated;
  }

  private async notifyDocumentApprovers(doc: DbDocument) {
    const store = db.getStore(); const projectId = await this.resolveProjectId(doc);
    const notified = new Set<string>();
    for (const assignment of store.userRoles.values()) {
      if (assignment.companyId !== doc.companyId || (!projectId && assignment.projectId) || (projectId && assignment.projectId && assignment.projectId !== projectId) || notified.has(assignment.userId)) continue;
      const role = store.roles.get(assignment.roleId); if (!role) continue;
      const canApprove = [...store.rolePermissions.values()].some((rp) => rp.roleId === role.id && ["documents:approve", "documents:manage"].includes(store.permissions.get(rp.permissionId)?.code.toLowerCase() || ""));
      if (canApprove) { notified.add(assignment.userId); await notificationService.send({ companyId: doc.companyId, userId: assignment.userId, title: "Document approval required", message: `${doc.documentCode} · ${doc.title} is ready for review.`, entityType: "DOCUMENT", entityId: doc.id, category: "DOCUMENT_APPROVAL", metadata: { documentId: doc.id, category: doc.category } }); }
    }
  }

  public async setApproval(id: string, companyId: string, decision: "APPROVED" | "REJECTED", ctx: SecurityContext) {
    const doc = await this.getDocument(id, companyId, ctx); const projectId = await this.resolveProjectId(doc);
    this.requireDocumentPermission(ctx, "Approve", projectId);
    if (doc.uploadStatus !== "READY") throw new BadRequestError("The file upload must be complete before approval");
    if (doc.approvalStatus === "APPROVED") throw new BadRequestError("Approved documents cannot be reprocessed");
    const updated = await this.repo.updateDocument(id, { approvalStatus: decision, approvedById: ctx.user.id, approvedAt: new Date() });
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: `DOCUMENT_${decision}`, tableName: "documents", recordId: id, oldData: { approvalStatus: doc.approvalStatus }, newData: { approvalStatus: decision, documentCode: doc.documentCode } });
    await notificationService.send({ companyId, userId: doc.uploadedById, title: `Document ${decision.toLowerCase()}`, message: `${doc.documentCode} · ${doc.title} was ${decision.toLowerCase()}.`, entityType: "DOCUMENT", entityId: id, category: "DOCUMENT_APPROVAL" });
    return updated;
  }

  public async updateMetadata(id: string, companyId: string, ctx: SecurityContext, updates: Partial<Pick<DbDocument, "title" | "description" | "tags" | "expiresAt" | "archivedAt" | "drawingNumber" | "revision" | "issueDate">>) {
    const doc = await this.getDocument(id, companyId, ctx); const projectId = await this.resolveProjectId(doc); this.requireDocumentPermission(ctx, "Update", projectId);
    const updated = await this.repo.updateDocument(id, updates); if (!updated) throw new NotFoundError("Document", id);
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: updates.archivedAt ? "ARCHIVE_DOCUMENT" : "UPDATE_DOCUMENT_METADATA", tableName: "documents", recordId: id, oldData: { title: doc.title, tags: doc.tags, expiresAt: doc.expiresAt, archivedAt: doc.archivedAt }, newData: { title: updated.title, tags: updated.tags, expiresAt: updated.expiresAt, archivedAt: updated.archivedAt } });
    return updated;
  }

  public async getDownloadUrl(id: string, companyId: string, ctx: SecurityContext, versionNumber?: number, inline = false) {
    const doc = await this.getDocument(id, companyId, ctx);
    if (doc.uploadStatus !== "READY") throw new BadRequestError("This upload has not been verified yet");
    if (inline && doc.mimeType !== "application/pdf" && !doc.mimeType.startsWith("image/")) throw new BadRequestError("Inline preview is not supported for this file type");
    let storageKey = doc.storageKey; let fileName = doc.fileName; let mimeType = doc.mimeType; let version = doc.currentVersion;
    if (versionNumber !== undefined) {
      const versions = await this.repo.findVersions(id); const selected = versions.find((v) => v.versionNumber === versionNumber && v.uploadStatus !== "PENDING_UPLOAD");
      if (!selected) throw new NotFoundError("Document version", String(versionNumber));
      storageKey = selected.storageKey; fileName = selected.fileName; mimeType = selected.mimeType || doc.mimeType; version = selected.versionNumber;
    }
    const downloadUrl = await this.storage.generateDownloadUrl(storageKey, 300, inline ? "inline" : "attachment", fileName, mimeType);
    const store = db.getStore(); const downloadId = randomUUID(); store.documentDownloads.set(downloadId, { id: downloadId, companyId, documentId: id, versionNumber: version, userId: ctx.user.id, downloadedAt: new Date() });
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: "DOWNLOAD_DOCUMENT", tableName: "documents", recordId: doc.id, newData: { versionNumber: version, fileName } });
    return { downloadUrl, fileName, mimeType, versionNumber: version };
  }

  public async listDocuments(companyId: string, params: QueryDocumentsParams, ctx: SecurityContext): Promise<{ data: Array<DbDocument & { canApprove: boolean; canUpdate: boolean }>; meta: PaginationMeta }> {
    requireTenant(ctx, companyId);
    const companyWide = this.hasPermission(ctx, "View"); let allowed: string[] | undefined;
    if (params.projectId) {
      this.requireDocumentPermission(ctx, "View", params.projectId);
      if (!ctx.isSuperAdmin && !ctx.roles.some((r) => !r.projectId || r.projectId === params.projectId)) throw new PermissionDeniedError("View", "documents");
    } else if (!companyWide) {
      allowed = [...new Set(ctx.roles.flatMap((r) => r.projectId && this.hasPermission(ctx, "View", r.projectId) ? [r.projectId] : []))];
      if (!allowed.length) throw new PermissionDeniedError("View", "documents");
    }
    if (params.siteId) {
      const site = db.getStore().sites.get(params.siteId); if (!site || site.companyId !== companyId) throw new NotFoundError("Site", params.siteId);
      this.requireDocumentPermission(ctx, "View", site.projectId);
      if (params.projectId && site.projectId !== params.projectId) throw new BadRequestError("The site does not belong to the selected project");
    }
    const { data, total } = await this.repo.findMany(companyId, params, allowed);
    const enriched = data.map((doc) => {
      const projectId = doc.projectId || (doc.siteId ? db.getStore().sites.get(doc.siteId)?.projectId : undefined);
      return { ...doc, canApprove: this.hasPermission(ctx, "Approve", projectId), canUpdate: this.hasPermission(ctx, "Update", projectId) };
    });
    return { data: enriched, meta: createPaginationMeta(params.page, params.limit, total) };
  }

  public async listVersions(id: string, companyId: string, ctx: SecurityContext) {
    await this.getDocument(id, companyId, ctx); return this.repo.findVersions(id);
  }
  public async deleteDocument(id: string, companyId: string, ctx: SecurityContext) {
    const doc = await this.getDocument(id, companyId, ctx);
    this.requireDocumentPermission(ctx, "Delete", await this.resolveProjectId(doc));
    const versions = await this.repo.findVersions(id);
    const keys = [...new Set([doc.storageKey, ...versions.map((version) => version.storageKey)])];
    for (const key of keys) await this.storage.deleteObject(key);
    await this.repo.deleteDocument(id);
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: "DELETE_DOCUMENT", tableName: "documents", recordId: id, oldData: { documentCode: doc.documentCode, fileName: doc.fileName, versionCount: versions.length } });
    return { id, deleted: true };
  }
  public async listDownloads(id: string, companyId: string, ctx: SecurityContext) {
    const doc = await this.getDocument(id, companyId, ctx); this.requireDocumentPermission(ctx, "Update", await this.resolveProjectId(doc));
    const store = db.getStore();
    return [...store.documentDownloads.values()].filter((event) => event.documentId === id && event.companyId === companyId).sort((a,b)=>b.downloadedAt.getTime()-a.downloadedAt.getTime()).map((event) => ({ ...event, userName: store.users.get(event.userId)?.fullName || "User" }));
  }

  public async createVersion(documentId: string, companyId: string, input: CreateVersionInput, ctx: SecurityContext) {
    const doc = await this.getDocument(documentId, companyId, ctx); const projectId = await this.resolveProjectId(doc); this.requireDocumentPermission(ctx, "Update", projectId);
    if (doc.archivedAt) throw new BadRequestError("Archived documents cannot receive new versions");
    if (input.mimeType !== doc.mimeType) throw new BadRequestError("A new version must use the same file type");
    const key = `companies/${companyId}/documents/${randomUUID()}`;
    const ticket = await this.storage.generateUploadUrl(key, input.mimeType, input.checksumSha256, input.fileSizeBytes);
    const version = await this.repo.addVersion(doc, ticket.storageKey, input.fileName, input.fileSizeBytes, input.checksumSha256, input.changeSummary, ctx.user.id, input.mimeType);
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: "INITIATE_DOCUMENT_VERSION", tableName: "document_versions", recordId: version.id, newData: { documentId, versionNumber: version.versionNumber, fileName: version.fileName } });
    return { version, uploadUrl: ticket.uploadUrl, requiredHeaders: ticket.requiredHeaders };
  }
  public async completeVersion(documentId: string, versionId: string, companyId: string, ctx: SecurityContext) {
    const doc = await this.getDocument(documentId, companyId, ctx); const version = (await this.repo.findVersions(documentId)).find((v) => v.id === versionId);
    if (!version || version.uploadStatus !== "PENDING_UPLOAD") throw new NotFoundError("Pending document version", versionId);
    const actual = await this.storage.inspectObject(version.storageKey, version.mimeType || doc.mimeType);
    if (!actual || actual.fileSizeBytes !== version.fileSizeBytes || actual.mimeType !== (version.mimeType || doc.mimeType) || actual.checksumSha256?.toLowerCase() !== version.checksumSha256.toLowerCase()) {
      if (actual) await this.storage.deleteObject(version.storageKey);
      throw new BadRequestError("Uploaded version did not match declared size, type, and SHA-256 checksum; the object was removed");
    }
    const ready = await this.repo.markVersionReady(documentId, versionId); if (!ready) throw new NotFoundError("Document version", versionId);
    await auditService.logEvent({ companyId, actorUserId: ctx.user.id, action: "COMPLETE_DOCUMENT_VERSION", tableName: "document_versions", recordId: versionId, newData: { documentId, versionNumber: ready.versionNumber } });
    await this.notifyDocumentApprovers({ ...doc, currentVersion: ready.versionNumber, fileName: ready.fileName, approvalStatus: "PENDING" });
    return ready;
  }
}

export const fileService = new FileService();
