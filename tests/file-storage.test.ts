import assert from "node:assert/strict";
import test from "node:test";
import type { SecurityContext } from "../src/server/auth/context";
import type { DbDocument } from "../src/server/db/types";
import { dataStore } from "../src/server/db/store";
import { FileService } from "../src/server/modules/file/file.service";

const companyId = "c0000001-0000-0000-0000-000000000001";
const userId = "u0000002-0000-0000-0000-000000000002";
const document = { id: "doc-test", companyId, projectId: null, siteId: null, documentCode: "TEST-1", fileName: "plan.pdf", mimeType: "application/pdf", storageKey: "companies/test/documents/a", fileSizeBytes: 5, checksumSha256: "a".repeat(64), uploadStatus: "READY", currentVersion: 1, category: "PROJECT_DOCUMENT", title: "Plan", tags: [], createdAt: new Date(), updatedAt: new Date() } as unknown as DbDocument;

function context(isSuperAdmin = false): SecurityContext {
  const user = dataStore.users.get(userId)!;
  return { user, session: { id: "test", userId, refreshTokenHash: "test", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date() }, companyId, isSuperAdmin, roles: [], permissions: new Set() };
}

function fixture() {
  const calls = { signed: 0, deleted: [] as string[], uploaded: 0 };
  const repo = {
    findById: async () => document,
    findVersions: async () => [{ id: "v1", documentId: document.id, versionNumber: 1, storageKey: document.storageKey, fileName: document.fileName, uploadStatus: "READY" }],
    deleteDocument: async () => undefined,
    create: async (_company: string, key: string) => ({ ...document, id: "new-doc", storageKey: key }),
  };
  const storage = {
    generateUploadUrl: async (key: string) => { calls.uploaded++; return { storageKey: key, uploadUrl: "https://storage.test/signed-put", requiredHeaders: { "Content-Type": "application/pdf" } }; },
    generateDownloadUrl: async () => { calls.signed++; return "https://storage.test/signed-get"; },
    inspectObject: async () => null,
    deleteObject: async (key: string) => { calls.deleted.push(key); },
  };
  return { service: new FileService(repo as never, storage), calls };
}

test("file storage: upload issues a scoped, unique object key", async () => {
  const { service, calls } = fixture();
  const result = await service.initiateUpload(companyId, { category: "PROJECT_DOCUMENT", documentCode: "TEST-2", title: "Plan", fileName: "plan.pdf", fileSizeBytes: 5, mimeType: "application/pdf", checksumSha256: "a".repeat(64), tags: [] } as never, context(true));
  assert.match(result.document.storageKey, /^companies\/.+\/documents\/[0-9a-f-]{36}$/);
  assert.equal(calls.uploaded, 1);
});

test("file storage: unauthorized download does not issue a signed URL", async () => {
  const { service, calls } = fixture();
  await assert.rejects(service.getDownloadUrl(document.id, companyId, context(false)));
  assert.equal(calls.signed, 0);
});

test("file storage: authorized download gets a short lived signed URL", async () => {
  const { service, calls } = fixture();
  const result = await service.getDownloadUrl(document.id, companyId, context(true));
  assert.equal(result.downloadUrl, "https://storage.test/signed-get");
  assert.equal(calls.signed, 1);
});

test("file storage: authorized deletion removes each stored version", async () => {
  const { service, calls } = fixture();
  const result = await service.deleteDocument(document.id, companyId, context(true));
  assert.deepEqual(result, { id: document.id, deleted: true });
  assert.deepEqual(calls.deleted, [document.storageKey]);
});
