// ==============================================================================
// FILE REPOSITORY
// Document Metadata & Version Tracking Data Access
// ==============================================================================

import { randomUUID } from "node:crypto";
import { db } from "../../db/client";
import { ConflictError } from "../../core/errors/app-error";
import type { DbDocument, DbDocumentVersion } from "../../db/types";
import type { InitiateUploadInput, QueryDocumentsParams } from "./file.types";

export class FileRepository {
  public async deleteDocument(id: string): Promise<void> {
    const store = db.getStore();
    store.documents.delete(id);
    for (const [versionId, version] of store.documentVersions) if (version.documentId === id) store.documentVersions.delete(versionId);
    for (const [downloadId, event] of store.documentDownloads) if (event.documentId === id) store.documentDownloads.delete(downloadId);
  }

  public async create(
    companyId: string,
    storageKey: string,
    uploadedById: string,
    input: InitiateUploadInput
  ): Promise<DbDocument> {
    const store = db.getStore();
    if ([...store.documents.values()].some((existing) => existing.companyId === companyId && existing.documentCode.toLowerCase() === input.documentCode.toLowerCase())) throw new ConflictError("A document with this document code already exists");
    const doc: DbDocument = {
      id: randomUUID(),
      companyId,
      projectId: input.projectId || null,
      siteId: input.siteId || null,
      category: input.category,
      documentCode: input.documentCode,
      title: input.title,
      description: input.description,
      currentVersion: 1,
      storageProvider: "S3",
      storageKey,
      fileName: input.fileName,
      fileSizeBytes: input.fileSizeBytes,
      mimeType: input.mimeType,
      checksumSha256: input.checksumSha256,
      uploadedById,
      tags: input.tags,
      entityType: input.entityType,
      entityId: input.entityId || null,
      expiresAt: input.expiresAt || null,
      approvalStatus: "PENDING",
      archivedAt: null,
      uploadStatus: "PENDING_UPLOAD",
      drawingNumber: input.drawingNumber || null,
      revision: input.revision || null,
      issueDate: input.issueDate || null,
      supersedesDocumentId: input.supersedesDocumentId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.documents.set(doc.id, doc);

    // Create Version 1
    const v: DbDocumentVersion = {
      id: randomUUID(),
      documentId: doc.id,
      versionNumber: 1,
      storageKey,
      fileName: input.fileName,
      fileSizeBytes: input.fileSizeBytes,
      checksumSha256: input.checksumSha256,
      changeSummary: "Initial version",
      uploadedById,
      createdAt: new Date(),
      mimeType: input.mimeType,
      uploadStatus: "PENDING_UPLOAD",
    };

    store.documentVersions.set(v.id, v);
    return doc;
  }

  public async findById(id: string): Promise<DbDocument | null> {
    const store = db.getStore();
    return store.documents.get(id) || null;
  }

  public async findMany(
    companyId: string,
    params: QueryDocumentsParams,
    allowedProjectIds?: string[]
  ): Promise<{ data: DbDocument[]; total: number }> {
    const store = db.getStore();

    let docs = Array.from(store.documents.values()).filter((d) => d.companyId === companyId);
    if (allowedProjectIds) docs = docs.filter((d) => !!d.projectId && allowedProjectIds.includes(d.projectId));

    if (params.category) {
      docs = docs.filter((d) => d.category === params.category);
    }

    if (!params.includeArchived) docs = docs.filter((d) => !d.archivedAt);
    if (params.entityType) docs = docs.filter((d) => d.entityType === params.entityType);
    if (params.drawingNumber) docs = docs.filter((d) => d.drawingNumber?.toLowerCase().includes(params.drawingNumber!.toLowerCase()));
    if (params.expiredOnly) docs = docs.filter((d) => !!d.expiresAt && d.expiresAt.getTime() < Date.now());

    if (params.projectId) {
      docs = docs.filter((d) => d.projectId === params.projectId);
    }

    if (params.siteId) {
      docs = docs.filter((d) => d.siteId === params.siteId);
    }

    if (params.search) {
      const q = params.search.toLowerCase();
      docs = docs.filter((d) => d.title.toLowerCase().includes(q) || d.documentCode.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q) || d.drawingNumber?.toLowerCase().includes(q) || d.tags?.some((tag) => tag.toLowerCase().includes(q)));
    }

    docs.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    const total = docs.length;
    const page = params.page || 1;
    const limit = params.limit || 20;
    const offset = (page - 1) * limit;

    const data = docs.slice(offset, offset + limit);
    return { data, total };
  }

  public async addVersion(
    document: DbDocument,
    storageKey: string,
    fileName: string,
    fileSizeBytes: number,
    checksumSha256: string,
    changeSummary: string | undefined,
    uploadedById: string,
    mimeType: string
  ): Promise<DbDocumentVersion> {
    const store = db.getStore();

    const newVersionNumber = Math.max(0, ...Array.from(store.documentVersions.values()).filter((v) => v.documentId === document.id).map((v) => v.versionNumber)) + 1;

    const version: DbDocumentVersion = {
      id: randomUUID(),
      documentId: document.id,
      versionNumber: newVersionNumber,
      storageKey,
      fileName,
      fileSizeBytes,
      checksumSha256,
      changeSummary,
      uploadedById,
      createdAt: new Date(),
      mimeType,
      uploadStatus: "PENDING_UPLOAD",
    };

    store.documentVersions.set(version.id, version);
    return version;
  }

  public async findVersions(documentId: string): Promise<DbDocumentVersion[]> {
    const store = db.getStore();
    return Array.from(store.documentVersions.values()).filter((v) => v.documentId === documentId);
  }

  public async markUploadReady(id: string): Promise<DbDocument | null> {
    const store = db.getStore(); const doc = store.documents.get(id); if (!doc) return null;
    doc.uploadStatus = "READY"; doc.updatedAt = new Date(); store.documents.set(id, doc);
    const firstVersion = [...store.documentVersions.values()].find((v) => v.documentId === id && v.versionNumber === 1);
    if (firstVersion) { firstVersion.uploadStatus = "READY"; store.documentVersions.set(firstVersion.id, firstVersion); }
    return doc;
  }
  public async markVersionReady(documentId: string, versionId: string): Promise<DbDocumentVersion | null> {
    const store = db.getStore(); const doc = store.documents.get(documentId); const version = store.documentVersions.get(versionId);
    if (!doc || !version || version.documentId !== documentId) return null;
    version.uploadStatus = "READY"; store.documentVersions.set(version.id, version);
    if (version.versionNumber > doc.currentVersion) {
      doc.currentVersion = version.versionNumber; doc.storageKey = version.storageKey; doc.fileName = version.fileName;
      doc.fileSizeBytes = version.fileSizeBytes; doc.mimeType = version.mimeType || doc.mimeType; doc.checksumSha256 = version.checksumSha256; doc.uploadStatus = "READY"; doc.updatedAt = new Date();
      doc.approvalStatus = "PENDING"; doc.approvedById = null; doc.approvedAt = null;
      store.documents.set(doc.id, doc);
    }
    return version;
  }
  public async updateDocument(id: string, updates: Partial<DbDocument>): Promise<DbDocument | null> {
    const store = db.getStore(); const doc = store.documents.get(id); if (!doc) return null;
    const updated = { ...doc, ...updates, updatedAt: new Date() }; store.documents.set(id, updated); return updated;
  }
}

export const fileRepository = new FileRepository();
