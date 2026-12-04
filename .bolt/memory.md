# Project memory

## Product intent & audience

- **الصورة والخبر | THE IMAGE & THE NEWS** — Arabic RTL digital journalism platform for Digital Media students at University of Diyala; independent student voice.
- Three surfaces: editorial homepage, dedicated article pages, authenticated admin dashboard with real persistent DB + image storage.
- Homepage sections: breaking ticker, featured story, latest, university/Iraq/international news, digital media tech, photojournalism, investigations, student opinion, interviews/podcasts, creative works, most-read, newsletter.
- Demo content must be realistic Arabic sample articles, clearly marked as demonstration; never presented as verified real news.

## Brand personality & voice

- Serious, independent, professional journalism; visual-storytelling focused; student pride ("celebrating student pens and talents").
- Professional journalistic writing style, appropriate Arabic headlines; interface fully Arabic with English support where fitting.

## Visual design & UX direction

- Strict brand colors: deep dark teal `#002B2B` (main bg), burnt orange `#C65A32` (accent), white `#FFFFFF` (text/headlines), darker teal shades for cards/secondary backgrounds.
- **Do not modify the uploaded logo**: original orange camera-aperture + fountain-pen mark kept as-is in header/footer; standalone symbol as favicon; preserve proportions/colors — no recolor, distortion, or replacement.
- Premium international editorial look, not generic templates; elegant Arabic typography complementing the logo; RTL layout, responsive across desktop/tablet/mobile; smooth animations, subtle transitions; strong readability and visual hierarchy.

## Decisions, constraints & rationale

- Vite + React (JSX, Tailwind, lucide-react, `@/` alias per `.bolt/prompt`); avoid extra UI/icon packages unless necessary.
- Admin fully auth-protected; content changes persisted via database + image storage, not frontend state.
- Features: working search, category filters, sharing buttons, related articles, pagination/load-more, Arabic date formatting, reading time, sources section, SEO-friendly article URLs, optimized images, fast loading.
- Admin capabilities: CRUD articles, upload photos, categories, headlines/descriptions, authors, publish/draft, feature on homepage, manage breaking news and homepage content.
- Fixed an earlier build issue: invalid Arabic-numeric literal in JSX; replaced Vite favicon with brand symbol; removed unused imports/vars to pass lint; production build passes.

## Open questions & assumptions

- Exact auth mechanism and DB/storage provider not yet specified by user — currently chosen to satisfy "real persistent" requirement with free-tier services.
- Deployment target TBD; must remain free-service compatible.
- Sample article author names/categories are placeholder pending real contributor roster.