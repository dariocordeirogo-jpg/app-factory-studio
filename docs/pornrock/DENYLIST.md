# Defensive URL denylist

## Purpose and source

The optional denylist blocks submitted external URLs; it is not a content catalog and is never used to retrieve media. The bundled snapshot comes from [zhongyang/porn-site-list](https://github.com/zhongyang/porn-site-list), whose stated purpose is blocking porn URLs submitted to a site.

- Source file: `sites.json` on `master`.
- Source blob SHA: `808fed441f92f76ed14c4e1c16044c2223b981b8`.
- Imported: 2026-12-28.
- License: MIT, copyright (c) 2014 Hengki Sihombing.
- Full notice: `lib/pornrock/data/LICENSE-porn-site-list.txt`.
- Local data: `lib/pornrock/data/denied-domains.json` (1,169 normalized domains).

The upstream README says its list was scraped from other sites. It can be incomplete, outdated, or inaccurate. This snapshot is a defensive signal, not proof that a site is unlawful or unsafe, and not a substitute for allowlisting authorized providers.

## Behavior

The feature is **disabled by default**. Set `PORNROCK_DENYLIST_ENABLED=true` to enable it. Matching is case-insensitive and covers the exact hostname and its subdomains. Only HTTP and HTTPS URLs are checked. Invalid URLs and URLs with embedded credentials are rejected by the relevant validator.

When enabled, the denylist overrides the provider allowlist for provider endpoints, feed canonical/media URLs, approved remote media, and canonical links. `/api/pornrock/url-check` and the catalog's “Check without visiting” form perform local validation only and return `visited: false`; they make no request to the submitted URL.

When disabled, this list has no effect. The provider allowlist remains independent and mandatory for official API integrations.

## Updates and attribution

From the repository root, with GitHub CLI authenticated, run `npm run pornrock:denylist`. The import script reads only the GitHub API contents of `sites.json` and `LICENSE`, normalizes domain and parent-domain values, and rewrites the local snapshot and license notice. Review the diff, source hash, and upstream license before committing an update. Do not replace the script with crawlers for the listed domains.

Preserve the MIT copyright and permission notice in all copies or substantial portions of the data.
