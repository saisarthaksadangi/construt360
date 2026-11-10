// Private S3-compatible object storage using AWS Signature Version 4.
// Objects remain private; browsers receive short-lived, content-type-bound URLs.
import { createHash, createHmac } from "node:crypto";

export interface StorageProvider {
  generateUploadUrl(key: string, mimeType: string, checksumSha256: string, expiresInSeconds?: number): Promise<{ uploadUrl: string; storageKey: string; requiredHeaders: Record<string, string> }>;
  generateDownloadUrl(key: string, expiresInSeconds?: number, disposition?: "inline" | "attachment"): Promise<string>;
  inspectObject(key: string): Promise<{ fileSizeBytes: number; mimeType: string; checksumSha256?: string } | null>;
  deleteObject(key: string): Promise<void>;
}

function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}
function hmac(key: Buffer | string, value: string, encoding?: "hex"): Buffer | string {
  const result = createHmac("sha256", key).update(value).digest();
  return encoding === "hex" ? result.toString("hex") : result;
}
function hash(value: string): string { return createHash("sha256").update(value).digest("hex"); }
function amzTime(date: Date): { full: string; day: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { full: iso, day: iso.slice(0, 8) };
}

export class S3StorageProvider implements StorageProvider {
  private config() {
    const endpoint = process.env.STORAGE_BUCKET_URL;
    const bucket = process.env.STORAGE_BUCKET_NAME;
    const accessKey = process.env.STORAGE_ACCESS_KEY_ID;
    const secretKey = process.env.STORAGE_SECRET_ACCESS_KEY;
    const region = process.env.STORAGE_REGION || "us-east-1";
    if (!endpoint || !bucket || !accessKey || !secretKey) throw new Error("Secure document storage is not configured. Set STORAGE_BUCKET_URL, STORAGE_BUCKET_NAME, STORAGE_ACCESS_KEY_ID, and STORAGE_SECRET_ACCESS_KEY.");
    const parsed = new URL(endpoint);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") throw new Error("Object storage endpoint must use HTTPS.");
    return { endpoint: parsed, bucket, accessKey, secretKey, region };
  }
  private objectUrl(key: string): URL {
    const c = this.config(); const base = c.endpoint.pathname.replace(/\/$/, "");
    const path = [c.bucket, ...key.split("/")].map(awsEncode).join("/");
    const url = new URL(c.endpoint.toString()); url.pathname = `${base}/${path}`; url.search = "";
    return url;
  }
  private signingKey(secret: string, day: string, region: string): Buffer {
    const dateKey = hmac(`AWS4${secret}`, day) as Buffer;
    const regionKey = hmac(dateKey, region) as Buffer;
    const serviceKey = hmac(regionKey, "s3") as Buffer;
    return hmac(serviceKey, "aws4_request") as Buffer;
  }
  private canonicalQuery(params: URLSearchParams): string {
    return [...params.entries()].sort(([ak, av], [bk, bv]) => ak.localeCompare(bk) || av.localeCompare(bv)).map(([k, v]) => `${awsEncode(k)}=${awsEncode(v)}`).join("&");
  }
  public async generateUploadUrl(key: string, mimeType: string, checksumSha256: string, expiresInSeconds = 600) {
    const c = this.config(); const url = this.objectUrl(key); const { full, day } = amzTime(new Date());
    const scope = `${day}/${c.region}/s3/aws4_request`;
    const checksumBase64 = Buffer.from(checksumSha256, "hex").toString("base64");
    const requiredHeaders = { "Content-Type": mimeType, "x-amz-checksum-sha256": checksumBase64, "x-amz-meta-sha256": checksumSha256.toLowerCase() };
    const signedHeaders = "content-type;host;x-amz-checksum-sha256;x-amz-meta-sha256";
    const params = new URLSearchParams({
      "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${c.accessKey}/${scope}`,
      "X-Amz-Date": full, "X-Amz-Expires": String(expiresInSeconds), "X-Amz-SignedHeaders": signedHeaders,
    });
    const canonicalHeaders = `content-type:${mimeType}\nhost:${url.host}\nx-amz-checksum-sha256:${checksumBase64}\nx-amz-meta-sha256:${checksumSha256.toLowerCase()}\n`;
    const canonicalRequest = ["PUT", url.pathname, this.canonicalQuery(params), canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
    const toSign = ["AWS4-HMAC-SHA256", full, scope, hash(canonicalRequest)].join("\n");
    const signature = hmac(this.signingKey(c.secretKey, day, c.region), toSign, "hex") as string;
    params.set("X-Amz-Signature", signature); url.search = params.toString();
    return { uploadUrl: url.toString(), storageKey: key, requiredHeaders };
  }
  private authorization(method: "HEAD" | "DELETE", url: URL): { headers: Record<string, string> } {
    const c = this.config(); const { full, day } = amzTime(new Date()); const payload = "UNSIGNED-PAYLOAD";
    const checksumMode = method === "HEAD" ? "x-amz-checksum-mode:enabled\n" : "";
    const canonicalHeaders = `host:${url.host}\n${checksumMode}x-amz-content-sha256:${payload}\nx-amz-date:${full}\n`;
    const signedHeaders = method === "HEAD" ? "host;x-amz-checksum-mode;x-amz-content-sha256;x-amz-date" : "host;x-amz-content-sha256;x-amz-date";
    const scope = `${day}/${c.region}/s3/aws4_request`;
    const canonicalRequest = [method, url.pathname, "", canonicalHeaders, signedHeaders, payload].join("\n");
    const toSign = ["AWS4-HMAC-SHA256", full, scope, hash(canonicalRequest)].join("\n");
    const signature = hmac(this.signingKey(c.secretKey, day, c.region), toSign, "hex") as string;
    return { headers: { ...(method === "HEAD" ? { "x-amz-checksum-mode": "ENABLED" } : {}), "x-amz-content-sha256": payload, "x-amz-date": full, Authorization: `AWS4-HMAC-SHA256 Credential=${c.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}` } };
  }
  public async inspectObject(key: string) {
    const url = this.objectUrl(key); const { headers } = this.authorization("HEAD", url); const response = await fetch(url, { method: "HEAD", headers, cache: "no-store" });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Object storage verification failed with status ${response.status}`);
    const fileSizeBytes = Number(response.headers.get("content-length")); const mimeType = response.headers.get("content-type")?.split(";")[0].trim() || "";
    const checksumBase64 = response.headers.get("x-amz-checksum-sha256");
    const checksumSha256 = checksumBase64 ? Buffer.from(checksumBase64, "base64").toString("hex") : undefined;
    return { fileSizeBytes, mimeType, checksumSha256 };
  }
  public async deleteObject(key: string): Promise<void> {
    const url = this.objectUrl(key); const { headers } = this.authorization("DELETE", url); const response = await fetch(url, { method: "DELETE", headers, cache: "no-store" });
    if (!response.ok && response.status !== 404) throw new Error(`Object storage cleanup failed with status ${response.status}`);
  }
  public async generateDownloadUrl(key: string, expiresInSeconds = 300, disposition: "inline" | "attachment" = "attachment"): Promise<string> {
    const c = this.config(); const url = this.objectUrl(key); const { full, day } = amzTime(new Date());
    const scope = `${day}/${c.region}/s3/aws4_request`; const signedHeaders = "host";
    const params = new URLSearchParams({ "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${c.accessKey}/${scope}`, "X-Amz-Date": full, "X-Amz-Expires": String(expiresInSeconds), "X-Amz-SignedHeaders": signedHeaders, "response-content-disposition": disposition });
    const canonicalRequest = ["GET", url.pathname, this.canonicalQuery(params), `host:${url.host}\n`, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
    const toSign = ["AWS4-HMAC-SHA256", full, scope, hash(canonicalRequest)].join("\n");
    params.set("X-Amz-Signature", hmac(this.signingKey(c.secretKey, day, c.region), toSign, "hex") as string); url.search = params.toString();
    return url.toString();
  }
}

export const defaultStorageProvider = new S3StorageProvider();
