# PornRock UX system

## Design direction

The interface uses an editorial dark theme rather than a generic admin template: warm off-white typography, coral accents, restrained lilac/mint status colors, generous spacing, and abstract CSS artwork. No external images, font packages, or runtime assets are required. The visual system is implemented in `app/pornrock/pornrock.module.css` with shared components in `app/pornrock/components/ui.tsx`.

## Experience hierarchy

- **Age gate:** a two-column introduction establishes the brand and trust principles before a single explicit confirmation. The enter action remains disabled until the visitor confirms; leaving is always available.
- **Catalog:** a sticky brand/navigation header leads into a clear editorial hero, followed by search, category filters, result counts, responsive media cards, and an intentional empty state. Safety tools are collapsed by default so they do not compete with discovery.
- **Login:** the same brand story creates continuity while the form provides autocomplete, password visibility, inline errors, and a direct route back to the catalog.
- **Studio:** overview, moderation, submission, providers, and audit trail are separate tabs. Statistics link to filtered work queues; evidence is grouped into readable records; destructive and independent-review actions are visually distinct.

## Responsive and accessible behavior

- Layouts adapt at 1200px, 1000px, 720px, and 430px breakpoints. Navigation becomes scrollable in Studio, forms become single-column, and cards stack on small screens.
- Interactive elements have visible `:focus-visible` outlines and minimum practical touch targets. A skip link targets `#main-content` on each route.
- Forms use associated labels, semantic fieldsets, `aria-live` feedback, `role="alert"` errors, and pressed/current states for filters and tabs.
- Icon SVGs are decorative (`aria-hidden`) and controls retain text labels or explicit accessible names.
- `prefers-reduced-motion` disables non-essential animation and hover movement.
- Loading and error routes preserve the brand and offer a recovery action without exposing internal error details.

## Content and trust constraints

The redesign changes presentation only. It does not add scraping, explicit media, public uploads, automatic publication, or third-party trackers. Rights/consent references remain visible only in the authenticated Studio; public cards expose only the approved title, description, tags, rights holder, provider, and optional official source.

## Verification

Run `npm run typecheck`, `npm run test:pornrock`, and `npm run build`. Use a loopback-only server for manual responsive and keyboard checks. A graphical browser is not bundled in the development sandbox, so visual screenshot comparison is not claimed as an automated check.
