# AGPL and third-party compliance review

## Scope

Reviewed the English README and license notices referenced from `twobirdsfly/Hentai-Park` at commit `e9df6b43783740a534580d86b00b71020ef22a54`, plus the repository license and `docs/licenses/README.md` available through the GitHub API on 2026-12-28.

This PornRock module is an independent implementation. No source code, plugins, media, database, or other copyrighted material from Hentai-Park is copied into this branch. The Hentai-Park README was used only to identify licensing and compliance questions.

This is engineering documentation, not legal advice. Have counsel review the final project, content licenses, and jurisdictions before launch.

## Hentai-Park license findings

- The repository identifies **GNU Affero General Public License v3.0**, and its notices specify **AGPL-3.0-only**.
- Sections 4, 5, and 6 require preserved notices, license text, modification notices, corresponding source, and license conditions when covered source or modified versions are conveyed.
- Section 5 requires a work based on the Program to be licensed as a whole under AGPL when it is a derivative work; merely aggregating independent works does not automatically relicense every independent component.
- Section 13 requires a modified version offered through remote network interaction to prominently offer users the Corresponding Source at no charge when that section applies.
- The third-party notices separately cover Telegram dependencies, MTProto, EhTagTranslation, OpenCC, demo media, and Flutter dependency notices. Those notices must be reviewed separately if any of those materials are reused.
- The notices explicitly state that the client license does **not** grant permission to republish source-site content or services.

## Requirements if code is reused later

Before copying or adapting Hentai-Park code, stop and perform a new review. Depending on the resulting work, requirements can include:

1. Preserve copyright, license, warranty, and third-party notices.
2. Mark modifications prominently and include the AGPL license text.
3. License the covered derivative work under AGPL-3.0-only and do not add incompatible restrictions.
4. Provide Corresponding Source with distributed binaries and, for covered modified network software, a prominent no-charge source offer to remote users.
5. Include all applicable third-party license notices and source offers.
6. Obtain separate permission for media, trademarks, datasets, plugins, and API content; AGPL covers software, not those rights.

## PornRock module controls

- Uploads require rights-holder, license/ownership, consent, and adult-subject record references.
- New uploads and provider imports remain pending until moderation; uploaders cannot approve their own uploads.
- Public catalog queries include only approved items with unexpired licenses.
- Media files are private by default and served through an age-attested, approved-content route.
- Official provider integrations use explicit HTTPS allowlists and server-held tokens; no scraping or plugin installation is implemented.
- The optional defensive denylist is separate third-party data under the MIT license; see `DENYLIST.md` and `lib/pornrock/data/LICENSE-porn-site-list.txt`.
