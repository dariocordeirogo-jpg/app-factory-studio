# PornRock operations and compliance guide

## Status and limits

This is a self-contained reference CMS module, not a legal compliance certification. It contains no adult media, provider credentials, or active provider by default. The age gate records self-attestation only; it is **not** independent age verification or age assurance.

The JSON store and local filesystem are intended for a single local/instance process. Do not use them unchanged for multi-instance/serverless production, shared hosting, or high-availability deployment. Use a transactional database, private object storage, centralized audit logging, backups, and a reviewed migration plan instead.

## Local setup

1. Use Node.js 18.18 or newer and install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and replace every placeholder. Use a unique secret of at least 32 random characters for `PORNROCK_SESSION_SECRET`.
3. Generate password hashes without putting passwords in shell history. One approach is to read a password into an environment variable in a private shell, then run `npm run pornrock:password`; unset the variable immediately afterward. Store only the generated scrypt hash in `PORNROCK_ADMIN_PASSWORD_HASH` and, for independent moderation, `PORNROCK_MODERATOR_PASSWORD_HASH`.
4. Configure both an admin and a different moderator. The application deliberately prevents uploaders from approving their own uploads.
5. Set `PORNROCK_PUBLIC_ORIGIN` to the exact external origin. Mutating browser requests require a matching `Origin` header as CSRF protection.
6. Run `npm run dev` for local HTTP development. Production must use HTTPS; secure cookies are enabled when `NODE_ENV=production`.
7. Open `/pornrock` for the catalog and `/pornrock/admin/login` for administration. The original App Factory Studio remains at `/`.

Never commit `.env.local`, password hashes, session secrets, provider tokens, the `.pornrock-data` directory, or user uploads.

## Production safety checklist

- Put the app behind HTTPS, a trusted reverse proxy, security headers, rate limiting, request-size limits, malware scanning, and monitored backups. The built-in login throttling is only a basic additional control and is not a substitute for edge protection.
- Obtain legal advice on age assurance, adult-content regulation, privacy, consumer protection, accessibility, tax, and recordkeeping in every operating jurisdiction. Self-attestation may be insufficient.
- Verify government-issued age and identity records where required; verify every depicted person is an adult; obtain and retain informed consent and required releases. Apply applicable recordkeeping rules, including 18 U.S.C. §§ 2257 and 2257A in the United States when applicable.
- Prohibit and remove child sexual abuse material, non-consensual intimate imagery, exploitation, and unlawful content. Establish trained moderation, escalation, preservation, and reporting procedures, including reports to appropriate authorities such as NCMEC where required.
- Maintain documented rights licenses, territory and expiration checks, takedown/contact procedures, repeat-infringer handling, privacy notices, retention limits, and secure deletion procedures.
- Protect consent records and audit logs as sensitive data. The reference UI displays record references to authenticated staff; do not expose them publicly.
- Test moderator account revocation, license expiration, backup restoration, incident response, and takedown workflows before accepting real content.

## Data and media

`PORNROCK_DATA_DIR` defaults to `.pornrock-data`. It contains `db.json` and private `uploads/`; both are gitignored. Writes use a temporary file and rename, and uploads use random names with mode `0600`. The SHA-256 hash and detected MIME type are recorded. Approved local media supports HTTP range requests and requires the signed age-attestation cookie.

Archiving hides content but retains its record for audit. Deletion, retention, legal holds, and secure erasure must be designed for the actual deployment and applicable law.

## Verification

Run:

```sh
npm run typecheck
npm run test:pornrock
npm run build
npm audit
```

Review audit findings rather than applying a forced major upgrade blindly. Record any unresolved dependency advisory in the release review.
