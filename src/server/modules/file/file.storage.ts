import "server-only";
import { createHash } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface StorageProvider {
  generateUploadUrl(key: string, mimeType: string, checksumSha256: string, fileSizeBytes: number, expiresInSeconds?: number): Promise<{ uploadUrl: string; storageKey: string; requiredHeaders: Record<string, string> }>;
  generateDownloadUrl(key: string, expiresInSeconds?: number, disposition?: "inline" | "attachment", fileName?: string, mimeType?: string): Promise<string>;
  inspectObject(key: string, expectedMimeType: string): Promise<{ fileSizeBytes: number; mimeType: string; checksumSha256?: string } | null>;
  deleteObject(key: string): Promise<void>;
}

const MAX_SIGNED_URL_SECONDS = 600;
const SUPPORTED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf", "image/jpeg", "image/png", "image/webp", "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip",
  "application/acad", "application/x-dwg", "image/vnd.dwg", "model/ifc", "text/csv",
  "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

function assertSafeKey(key: string): void {
  if (!key || key.startsWith("/") || key.includes("\\") || key.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error("Unsafe object key");
  }
}

function contentDisposition(disposition: "inline" | "attachment", fileName?: string): string {
  if (!fileName) return disposition;
  const safeName = fileName.replace(/[\r\n"\\]/g, "_").slice(0, 180);
  return `${disposition}; filename*=UTF-8''${encodeURIComponent(safeName)}`;
}

function sniffMimeType(bytes: Uint8Array, expectedMimeType: string): string | undefined {
  const b = Buffer.from(bytes);
  if (b.length >= 5 && b.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length >= 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && [0x03, 0x05, 0x07].includes(b[2]) && [0x04, 0x06, 0x08].includes(b[3])) {
    return ["application/zip", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.presentationml.presentation"].includes(expectedMimeType) ? expectedMimeType : undefined;
  }
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) {
    return ["application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint"].includes(expectedMimeType) ? expectedMimeType : undefined;
  }
  if (b.length >= 4 && b.subarray(0, 4).toString("ascii").startsWith("AC10")) {
    return ["application/acad", "application/x-dwg", "image/vnd.dwg"].includes(expectedMimeType) ? expectedMimeType : undefined;
  }
  if (["text/csv", "model/ifc"].includes(expectedMimeType) && b.length > 0 && !b.includes(0)) {
    const sample = b.toString("utf8");
    if (!sample.includes("\ufffd")) return expectedMimeType;
  }
  return undefined;
}

export class SupabaseS3StorageProvider implements StorageProvider {
  private client?: S3Client;

  private config() {
    const endpoint = process.env.STORAGE_BUCKET_URL;
    const bucket = process.env.STORAGE_BUCKET_NAME;
    const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
    const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;
    const region = process.env.STORAGE_REGION;
    if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !region) {
      throw new Error("Supabase Storage is not configured. Set STORAGE_BUCKET_URL, STORAGE_BUCKET_NAME, STORAGE_REGION, STORAGE_ACCESS_KEY_ID, and STORAGE_SECRET_ACCESS_KEY.");
    }
    const parsed = new URL(endpoint);
    const localEndpoint = ["localhost", "127.0.0.1"].includes(parsed.hostname);
    if (parsed.protocol !== "https:" && !localEndpoint) throw new Error("Supabase Storage endpoint must use HTTPS.");
    if (!localEndpoint && (!parsed.hostname.endsWith(".storage.supabase.co") || !parsed.pathname.replace(/\/$/, "").endsWith("/storage/v1/s3"))) {
      throw new Error("STORAGE_BUCKET_URL must be the S3 endpoint copied from Supabase Storage settings.");
    }
    if (bucket !== "construct360-files") throw new Error("STORAGE_BUCKET_NAME must be the private construct360-files bucket.");
    return { endpoint: parsed.toString().replace(/\/$/, ""), bucket, region, accessKeyId, secretAccessKey };
  }

  private getClient(): S3Client {
    if (this.client) return this.client;
    const config = this.config();
    this.client = new S3Client({
      endpoint: config.endpoint,
      forcePathStyle: true,
      region: config.region,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    return this.client;
  }

  public async generateUploadUrl(key: string, mimeType: string, checksumSha256: string, fileSizeBytes: number, expiresInSeconds = 600) {
    assertSafeKey(key);
    if (!SUPPORTED_UPLOAD_MIME_TYPES.has(mimeType)) throw new Error("Unsupported upload content type");
    const { bucket } = this.config();
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: mimeType,
      CacheControl: "private, no-store, max-age=0",
      Metadata: { sha256: checksumSha256.toLowerCase() },
    });
    const uploadUrl = await getSignedUrl(this.getClient(), command, { expiresIn: Math.min(Math.max(1, expiresInSeconds), MAX_SIGNED_URL_SECONDS) });
    return { uploadUrl, storageKey: key, requiredHeaders: { "Content-Type": mimeType, "Cache-Control": "private, no-store, max-age=0", "x-amz-meta-sha256": checksumSha256.toLowerCase() } };
  }

  public async generateDownloadUrl(key: string, expiresInSeconds = 300, disposition: "inline" | "attachment" = "attachment", fileName?: string, mimeType?: string): Promise<string> {
    assertSafeKey(key);
    const { bucket } = this.config();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentDisposition: contentDisposition(disposition, fileName),
      ...(mimeType ? { ResponseContentType: mimeType } : {}),
      ResponseCacheControl: "private, no-store, max-age=0",
    });
    return getSignedUrl(this.getClient(), command, { expiresIn: Math.min(Math.max(1, expiresInSeconds), 300) });
  }

  public async inspectObject(key: string, expectedMimeType: string) {
    assertSafeKey(key);
    const { bucket } = this.config();
    const client = this.getClient();
    let head;
    try {
      head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    } catch (error) {
      if (error && typeof error === "object" && "name" in error && ["NotFound", "NoSuchKey"].includes(String(error.name))) return null;
      throw error;
    }
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!response.Body) throw new Error("Storage object body was empty during verification");
    const digest = createHash("sha256");
    const prefix: Buffer[] = [];
    let prefixLength = 0;
    let fileSizeBytes = 0;
    for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
      const data = Buffer.from(chunk);
      digest.update(data);
      fileSizeBytes += data.length;
      if (prefixLength < 8192) {
        const part = data.subarray(0, 8192 - prefixLength);
        prefix.push(part);
        prefixLength += part.length;
      }
    }
    if (head.ContentLength !== undefined && head.ContentLength !== fileSizeBytes) throw new Error("Object size changed while verifying storage upload");
    const detectedMimeType = sniffMimeType(Buffer.concat(prefix), expectedMimeType);
    return {
      fileSizeBytes,
      mimeType: detectedMimeType || "application/octet-stream",
      checksumSha256: digest.digest("hex"),
    };
  }

  public async deleteObject(key: string): Promise<void> {
    assertSafeKey(key);
    const { bucket } = this.config();
    await this.getClient().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }
}

export const defaultStorageProvider = new SupabaseS3StorageProvider();
