# Architecture

This document describes the current repository. Follow [Feature-Sliced Design](https://feature-sliced.design) inside the Next.js application and keep the App Router in the root `app/` directory.

## Repository and commands

The root package is the Camlife Next.js application. Bun workspaces link `@camlife/image-lightbox` and `@camlife/calendar-heatmap` from `packages/`. Both follow the workspace package layout below: they export TypeScript source and have no separate build step. Import a workspace package by its package name, never by a relative path into `packages/`. The root `@/*` alias maps to `src/*`.

Run commands from the repository root:

| Command                                      | Purpose                                               |
| -------------------------------------------- | ----------------------------------------------------- |
| `bun install`                                | Install the app and workspace package from `bun.lock` |
| `bun run dev`                                | Start the Next.js development server                  |
| `bun run build`                              | Build the production app                              |
| `bun run test`                               | Run Vitest unit tests                                 |
| `bun run lint`                               | Run Biome checks                                      |
| `bun run tailwind:lint`                      | Check Tailwind classes                                |
| `bun run db:up` / `bun run db:down`          | Start or stop the local Postgres service              |
| `bun run db:generate` / `bun run db:migrate` | Generate or apply Drizzle migrations                  |

`bunfig.toml` selects Bun's hoisted linker because Next.js resolves some dependencies through Node's `require`. Keep this setting unless the install and build paths are reverified.

## Routes, locales, and layers

`app/[locale]/` contains thin App Router entry points. Feature behavior and page UI live in `src/_pages/<slice>`. The root `proxy.ts` handles locale routing. English and Chinese message catalogs live in the root `messages/` directory and are loaded through `src/shared/i18n/request.ts`.

The tRPC client and root router live in `src/_app/trpc`; feature procedures live in their owning slice's `api` segment and are served from `/api/trpc`.

Layers, from highest to lowest:

| Layer    | Path                   | Responsibility                                                              |
| -------- | ---------------------- | --------------------------------------------------------------------------- |
| Routes   | `app/`                 | App Router pages, layouts, loading and error boundaries, and route handlers |
| Proxy    | `proxy.ts`             | Locale-aware request routing                                                |
| App      | `src/_app`             | Providers, global styles, app-wide routing and tRPC setup                   |
| Pages    | `src/_pages/<slice>`   | UI and behavior for one route or route group                                |
| Widgets  | `src/widgets/<slice>`  | Large reusable page blocks; currently includes the auth shell               |
| Features | `src/features/<slice>` | Reusable user actions such as language, theme, and social login             |
| Entities | `src/entities/<slice>` | Business models and reusable domain behavior                                |
| Shared   | `src/shared`           | UI primitives, auth, database, API clients, storage, mail, and utilities    |

Add a layer or segment only when it has code to own. Use `ui`, `model`, `api`, `lib`, or `config` for segments; name other segments by their purpose. Keep shadcn primitives in `src/shared/ui/<name>` and project-agnostic helpers in `src/shared/lib/<topic>`.

Imports flow from a layer to itself or a lower layer. Slices on the same layer do not import each other. Code outside a slice imports through its `index.ts` public API; code inside a slice uses relative imports. Keep server-only exports out of client entry points; use `index.server.ts` when a slice needs both APIs.

The locale layout in `app/[locale]/layout.tsx` owns route metadata and static locale parameters, then delegates document rendering and providers to `src/_app/ui/locale-layout.tsx`. Keep route files thin and place behavior in the owning slice.

SEO metadata is localized by the locale layout and public route entries. `src/shared/seo.ts` defines canonical and language alternate URLs against `https://camlife.app`; `app/sitemap.ts` lists public English and Chinese routes, and `app/robots.ts` excludes API, authentication, and dashboard paths from crawling. Keep private route groups marked `noindex`.

## Authentication and account data

Better Auth uses the Drizzle adapter with Postgres. Auth configuration and server helpers live in `src/shared/auth`; the schema lives in `src/shared/db/schema/auth.ts`, and ordered SQL migrations live in `drizzle/`.

- Email and password sign-up requires email verification. Google and GitHub are enabled when their environment credentials are configured.
- The first verified account becomes `superAdmin`; later accounts receive the `user` role. Do not seed a default admin account.
- `user_id` is a unique, system-assigned sequential identifier. It starts at `00001`, is left-padded to at least five digits, and can grow beyond five digits. PostgreSQL sequence allocation can leave gaps.
- `camlife_id` is a separate, user-editable identifier. New accounts start with the same value as `user_id`; values are 3–32 ASCII letters, numbers, underscores, or hyphens and are unique without regard to case.
- Profile settings are implemented in `src/_pages/dashboard/ui/account-settings.tsx` and `src/shared/auth/profile.ts`.
- The dashboard overview lives at `/dashboard`, the photo workspace at `/dashboard/library`, and administrator user management at `/dashboard/users`. Dashboard navigation includes the shared command menu and the external Studio tool.
- Dashboard loading states mirror each page's major content regions. The shared authentication fallback selects its content skeleton from the current dashboard pathname in `dashboard-loading-route.tsx`. Each page owns its route `loading.tsx`: Overview lives in the `(overview)` route group so that file does not wrap Photos, Users, or Settings. When changing a dashboard page's layout, update its loading skeleton in the same change and keep its outer width, spacing, and responsive structure aligned with the page.
- `@camlife/calendar-heatmap` provides the reusable contribution calendar used by the dashboard overview. Pass `data` as date and count pairs; the package derives intensity levels unless a day already has one. Introduction, API, and package architecture docs live in `packages/calendar-heatmap/docs/`. Dashboard activity counts photos in the active browser workspace.
- Authentication mail is composed in `src/shared/auth/email.ts` and rendered by the React Email activation, password-reset, and welcome templates in `src/shared/mail/templates`. They use the Camlife wordmark under `public/brand`. Local HTML previews are written under `.local/mail` when no Resend API key is configured.
- Email verification redirects administrators to the dashboard and standard users to the home page after a success animation. Verification loading uses the shared loading dots, and resend links preserve the active locale.
- The public gallery header places a sign-in control to the right of the view toolbar. It opens the same auth card used by the sign-in, sign-up, and password pages. A signed-in visitor sees their avatar there. The avatar menu signs out, and an admin also gets a link to the dashboard.
- Sign-in, sign-up, password, and email verification pages share `AuthShell`. Light mode paints the grid pattern. Dark mode paints the ethereal shadow. The gallery dialog does not use that page background.

Keep the Drizzle schema and committed migrations in sync. Use `bun run db:generate` for schema changes and apply migrations with `bun run db:migrate`; do not edit generated snapshots by hand.

## Photos and storage

Dashboard photo uploads use signed Cloudflare R2 uploads and persist photo records in Postgres. `GET /api/gallery/photos` returns public photo records through `src/_pages/gallery/api/public-photos.ts`. Gallery tiles use `next/image`: the stored blur data URL is the placeholder, and the compressed object is the image source. The image lightbox, provided by `@camlife/image-lightbox`, opens the compressed object immediately and replaces it with the original object URL after that file has loaded.

The protected dashboard photo API hydrates the photo workspace from Postgres: administrators can review all stored photos and signed-in users see public photos. Administrators edit a photo's title and description from the inspector. The generate action sends the compressed image to DeepSeek through the Vercel AI SDK and stores the returned title and description. Photos do not currently track an owning user, so private photos are only visible to administrators. A photo may have no category or one nullable `category_id`; categories can be created and photos can be moved or unassigned. The migration seeds `精选` and assigns existing photos to it, while new uploads from the library root remain unclassified. `photo_tags` and `photo_tag_assignments` provide the many-to-many tag model for future tagging. The overview contribution heatmap uses capture dates. Year tabs, including All, sit at the top right of that card, and the current year is selected by default. All stacks one calendar per year, newest first. Squares grow with the card. Days with no activity use the muted surface. Days with activity use GitHub's contribution greens: light runs through `#9be9a8` to `#216e39`, and dark runs through `#0e4429` to `#39d353`. The summary sits at the bottom left of the calendar. Clicking a day that has photos opens a popover with those photos. Clicking one of those thumbnails opens that photo in the lightbox.

Do not add a development-only photo source that bypasses the upload and database path. Keep storage keys and URL validation in `src/shared/storage` and photo-specific behavior in the owning dashboard or gallery slice.

## Next.js

This repository uses Next.js 16. Before changing Next.js APIs or conventions, read the relevant guide under `node_modules/next/dist/docs/` for the installed version. Do not rely on conventions from another Next.js release.

## Workspace packages

A shared library lives in `packages/<name>` as a private Bun workspace named `@camlife/<name>`. It exports TypeScript from `src/index.ts` and has no build step. Add its name to `transpilePackages` in `next.config.ts`. The application imports the package name only.

```text
packages/<name>/
  package.json
  README.md
  README_zh.md
  docs/architecture.md
  docs/en/api.md
  docs/zh/api.md
  src/index.ts
  src/types.ts
  src/model/
  src/ui/
```

- `src/index.ts` is the public interface. Export the component and the types a caller writes in their own code. Do not export model functions.
- `src/types.ts` is that contract. Model and UI import it. It does not import model or UI.
- `src/model/` is pure calculation: no React components, no DOM, and no imports from `app/` or `src/`. Put a test next to the file it covers.
- `src/ui/` renders. It calls the model. A package stylesheet lives next to the component that imports it.
- The package does not import another package's files, and it does not know Camlife domain types such as photos, users, or message catalogs. The caller maps those into the package types.
- React is a peer dependency supplied by the application. Install a dependency used only by the package with `bun add <pkg> --filter @camlife/<name>` from the repository root, and keep `bun.lock` there.
- Add a file when it owns a new rule or a new view. Do not add a folder that only re-exports one file.
- When behavior changes, update that package's `README.md`, its `docs/`, and the short note in this document in the same change.

`@camlife/calendar-heatmap` draws contribution days. `src/model/calendar.ts` builds the weeks and levels, `src/model/theme.ts` writes the palette variables, and `src/model/labels.ts` owns the default legend and total line. `src/ui/calendar-heatmap.tsx` paints the flat grid. `view="3d"` uses `src/model/isometric.ts` and `src/ui/isometric-calendar.tsx` to draw isometric bars in one of seven themes. The dashboard overview switches that view. The package introduction is `packages/calendar-heatmap/README.md` and `packages/calendar-heatmap/README_zh.md`. API docs are `packages/calendar-heatmap/docs/en/api.md` and `packages/calendar-heatmap/docs/zh/api.md`. The layout doc is `packages/calendar-heatmap/docs/architecture.md`.

`@camlife/image-lightbox` shows an image dialog. `src/model/session.ts` owns the index, zoom, pan, and swipe. `src/model/display.ts` keeps the preview on screen until `fullSrc` has loaded. `src/ui/image-lightbox.tsx` owns the dialog and controls. A slide is `src`, `alt`, and an optional `fullSrc`; the footer is caller-rendered. The package introduction is `packages/image-lightbox/README.md` and `packages/image-lightbox/README_zh.md`. API docs are `packages/image-lightbox/docs/en/api.md` and `packages/image-lightbox/docs/zh/api.md`. The layout doc is `packages/image-lightbox/docs/architecture.md`. The gallery and the dashboard activity popover pass the compressed image as `src` and the original as `fullSrc`.
