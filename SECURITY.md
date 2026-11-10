# Security notes and deployment findings

## Current controls observed

- Session tokens are HMAC signed and production startup requires `SESSION_SECRET`; cookie settings include `httpOnly`, `sameSite`, and production `secure`.
- Server-side permission checks and a tenant-isolation unit test exist. These need verification against durable repositories before real multi-tenant use.
- Document storage uses an S3-compatible private bucket integration with configured credentials and signed requests. Production requires a private bucket and scoped keys.
- Next.js sends `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and a restrictive camera/geolocation/microphone Permissions Policy.

## Critical risks

- Business records and session state are held in process memory, so state is neither durable nor shared across Vercel instances.
- Sensitive-endpoint rate limiting is in-process memory and is not shared across serverless instances.
- The SQL demo seed truncates tables recursively and must not run against shared or production data.
- Playwright currently does not establish a full role/tenant security matrix; passing unit tests alone do not prove every API route is safe.

## Operational requirements

- Generate a unique high-entropy `SESSION_SECRET` per environment. Never reuse development values.
- Keep object storage private, encrypted, and inaccessible through public ACLs; grant only required bucket operations.
- Do not log passwords, session tokens, reset tokens, sensitive document contents, or precise location data unnecessarily.
- Keep production errors generic to clients while retaining a request ID and sanitized server logs.
- Review file type by content as well as declared MIME, enforce size limits before storage, and authorize every upload/download at the server.
- Apply reviewed migrations and use tested backups. Do not reset a database to solve migration drift.
- Perform dependency auditing from a network-enabled CI or workstation. This environment could not query the npm audit service, so dependency advisories remain unverified.

This is a source-level readiness note, not an external penetration test or security certification.
