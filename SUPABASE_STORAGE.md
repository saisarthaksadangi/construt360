# Supabase Storage setup

CONSTRUCT360 uses Supabase Storage through its S3-compatible endpoint. The app keeps document metadata in its existing database layer; this configuration does not change the database provider.

## Supabase dashboard

1. In **Storage**, create a private bucket named `construct360-files`. Do not make it public.
2. Enable S3 connections in Storage settings and copy the S3 endpoint, region, access key ID, and secret access key shown by Supabase. The app rejects a non-Supabase endpoint and any bucket name other than `construct360-files`.
3. Add the browser origins used by local, preview, and production sites to the bucket's CORS policy. Allow `PUT` and the request headers `content-type`, `cache-control`, and `x-amz-meta-sha256`; expose the `ETag` response header if needed by the browser.

Do not derive or guess endpoint, region, or credentials from a project name. S3 credentials grant server-side access and must never be placed in a `NEXT_PUBLIC_*` variable or browser code.

## Environment variables

Set these in local `.env.local` and in Vercel **Project Settings → Environment Variables** for each environment. Copy the values from the Supabase Storage S3 settings:

```dotenv
STORAGE_BUCKET_URL=https://<project-ref>.storage.supabase.co/storage/v1/s3
STORAGE_BUCKET_NAME=construct360-files
STORAGE_REGION=<region-from-supabase>
STORAGE_ACCESS_KEY_ID=<server-only-access-key>
STORAGE_SECRET_ACCESS_KEY=<server-only-secret>
```

The five values are required at runtime. Keep the S3 keys scoped to this integration and rotate them through Supabase if exposed. The bucket must remain private. S3 credentials bypass bucket-level user RLS for server requests, so every upload, download, and deletion must pass through the application's authenticated authorization checks.

## Upload and access behavior

The app issues an upload URL valid for at most 10 minutes and a private download URL valid for at most 5 minutes. Uploads are size-limited by the API schema, checked against the allowed extension/MIME pairing, then downloaded server-side and streamed to verify byte count, SHA-256, and detected file signature before metadata becomes ready. Object names are random UUIDs beneath `companies/<company-id>/documents/`; user-supplied filenames are metadata only. Deletes require the document Delete permission and remove all document versions.

Configure the bucket's maximum file size and allowed content types to match the application limits as an additional storage-level constraint. The browser upload screen reports transfer progress; the API's completion step verifies the stored bytes.

## Verification status

Unit tests cover the service authorization and object operation behavior. An end-to-end upload/download against the Supabase project still requires valid dashboard endpoint/region/keys, the private bucket, and matching CORS configuration. This repository's current local storage values are placeholders; do not treat them as working credentials or assume a real round trip has passed.
