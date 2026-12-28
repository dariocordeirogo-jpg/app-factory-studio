# Official provider API contract

PornRock does not scrape websites, install plugins, or accept arbitrary content URLs. An administrator must have a contractual/API authorization and configure both:

- `PORNROCK_PROVIDER_ALLOWLIST`: comma-separated HTTPS origins, such as `https://api.provider.example,https://cdn.provider.example`.
- A server environment variable named `PORNROCK_PROVIDER_...` containing the provider token. Only the variable name is stored in the CMS; the token is never sent to the browser or written to the audit log.

Providers are created disabled. Enabling and syncing are admin-only actions. Requests use bearer authorization, a 15-second timeout, `redirect: "error"`, a JSON content-type check, and a 2 MiB response limit. Redirects are not followed. If the optional denylist is enabled, a denied URL is rejected even when its origin is allowlisted.

## Response shape

The endpoint must return at most 200 items in this JSON shape:

```json
{
  "items": [
    {
      "externalId": "provider-title-123",
      "title": "Licensed title",
      "description": "Optional description",
      "category": "Licensed category",
      "tags": ["optional", "tags"],
      "canonicalUrl": "https://provider.example/titles/provider-title-123",
      "mediaUrl": "https://cdn.provider.example/media/provider-title-123.mp4",
      "mimeType": "video/mp4",
      "license": {
        "kind": "licensed",
        "holder": "Rights holder",
        "reference": "Contract or license record reference",
        "expiresAt": "2027-12-31"
      },
      "consent": {
        "reference": "Consent and adult-age record reference",
        "confirmedAt": "2026-01-31T00:00:00.000Z",
        "allSubjectsAdults": true
      }
    }
  ]
}
```

Supported MIME types are MP4, WebM, JPEG, PNG, and WebP. `canonicalUrl` and `mediaUrl` must be HTTPS and allowlisted. License and consent evidence is mandatory. Expiration uses `YYYY-MM-DD`; confirmation uses an ISO-compatible timestamp.

Imports are deduplicated by provider ID and external ID. They contain metadata and remote media references only; the sync does not download media. Every import starts as `pending`, and publication requires moderation and a currently valid license. Media redirects are made only through the approved-content route after age attestation and a fresh allowlist/denylist check.

Provider terms, API rate limits, content licenses, and takedown obligations remain the operator's responsibility. A technical sync is not evidence of authorization by itself.
