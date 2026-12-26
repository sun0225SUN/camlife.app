# Architecture

Follow [Feature-Sliced Design](https://feature-sliced.design) v2.1 and the [Usage with Next.js](https://fsd.how/docs/guides/tech/with-nextjs/) guide. The Next.js App Router stays at the repository-root `app/`. Rename both FSD layers: `src/_app` and `src/_pages`.

## Repository

This repository is a monorepo managed by [Bun workspaces](https://bun.com/docs/pm/workspaces). A monorepo is one git repository that contains more than one package. Bun workspaces is the part of Bun that installs those packages together and links a local package into `node_modules`. It is not another application framework. [monorepo.tools](https://monorepo.tools) is a guide published by the Nx team. [moonrepo.dev](https://moonrepo.dev) documents Moon, a task runner, and proto, a toolchain manager. Neither site defines a monorepo. This repository does not use Nx, Turborepo, or Moon. Add a task runner only when a second application needs a shared task graph.

Run `bun install`, `bun run dev`, `bun run test`, and `bun run lint` from the repository root. One `bun install` installs the application and every workspace package. There is one lockfile, `bun.lock`.

### Packages

The root `package.json` is the application, named `camlife`. Its `workspaces` field lists the other packages:

```json
"workspaces": ["packages/*"]
```

A directory under `packages/` is a workspace package when its `package.json` has a `name`. Bun skips a matched `package.json` that has no `name`.

| Path                | Package name        | What belongs there                                                                                                                                                                          |
| ------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository root     | `camlife`           | The Next.js application: `app/`, `src/`, `messages/`, database, and deploy config.                                                                                                          |
| `packages/lightbox` | `@camlife/lightbox` | The photo lightbox: dialog, zoom, pan, swipe, and previous/next controls. It does not know about photo records, ratings, maps, or translations. Callers pass slides and an optional footer. |

The Next.js application stays at the repository root. A second application would move under `apps/` and get its own `package.json`. Until then, do not add `apps/`, and do not relocate `app/`, `src/`, or `messages/`.

Feature-Sliced Design applies inside the Next.js application. A workspace package sits outside those layers. The application may import the package. The package must not import `app/` or `src/`.

### Linking a local package

The application depends on the lightbox with the workspace protocol:

```json
"@camlife/lightbox": "workspace:*"
```

`workspace:*` means the package in this repository. Bun does not download it from the npm registry. After `bun install`, `node_modules/@camlife/lightbox` is a link to `packages/lightbox`. Application code imports the package name:

```ts
import { Lightbox } from '@camlife/lightbox'
```

Do not reach into `packages/` with a relative import, and do not add a TypeScript `paths` alias for it. `@/*` still maps only to `src/*`.

`packages/lightbox/package.json` exports `./src/index.ts`. There is no compile step for the package. The public API is `Lightbox` and `LightboxSlide`. `next.config.ts` lists `@camlife/lightbox` in `transpilePackages` so Next compiles that TypeScript. Keep the package out of `serverExternalPackages`. A package cannot be in both lists.

React and React DOM are peer dependencies (`^19`). The application provides them. A library used only by the lightbox, such as `lucide-react`, is a dependency of `packages/lightbox/package.json`. These packages are `"private": true`. Do not publish them.

### Where a dependency goes

Run installs from the repository root.

- A library used by the Next.js application goes in the root `package.json`, as before.
- A library used only by a workspace package goes in that package's `package.json`. From the root, `bun add <pkg> --filter @camlife/lightbox` writes it there and updates `bun.lock`.
- A new shared package needs `packages/<name>/package.json` with a unique `name`, `"private": true`, and an `exports` entry. The `packages/*` glob already includes it. Depend on it from the root with `"<name>": "workspace:*"`, run `bun install`, and add the name to `transpilePackages` when the Next app imports TypeScript from it.

Tests for a package live next to its source. The root `bun run test` runs them. See [testing.md](testing.md).

### Install layout

`bunfig.toml` sets the installer linker to `hoisted`:

```toml
[install]
linker = "hoisted"
```

Once `workspaces` is set, Bun's default linker is `isolated`. Isolated installs place many packages only under `node_modules/.bun`, each with a private view of its dependencies. Next loads some of its own dependencies with Node's `require`, which looks for them in the hoisted `node_modules` tree and fails under that layout. Keep `linker = "hoisted"`. Shared dependencies then sit in the root `node_modules`. Do not add one of Next's transitive dependencies to the root `package.json` to hide a resolution failure.

## Offline photo library

The public gallery reads photos whose visibility is `public` from `GET /api/gallery/photos`. The development folder `.dev-photos` is only a fixture for the dashboard's automatic local preview. Do not store those fixture files in object storage. Dashboard imports are separate: a chosen image is parsed, uploaded to Cloudflare R2, and recorded in `photos`. Only Cloudflare R2 is supported.

Put image files in the gitignored `.dev-photos/` directory at the repository root. `GET /api/dev-photos` (`app/api/dev-photos/route.ts`) reads that directory only when `NODE_ENV` is `development` and returns 404 otherwise. The dashboard (`src/_pages/dashboard/ui/assets-workspace.tsx`) loads it for a local preview. The public gallery does not. It pages the published photos, 10 at a time, as the reader scrolls. Feed, waterfall, grid, explore, and the lightbox all use that list.

Files named `Scenery_YYYY-MM-DD.*` have no usable camera or location metadata. `sampleOfflineMetadata` fills a stable attribute set from the file name so those samples can be displayed. Every other file keeps the EXIF read from the file. Capture time always comes from the file. A folder chosen in the dashboard file picker is parsed, uploaded to Cloudflare R2, and recorded in `photos`. The browser also keeps a session copy for the current library view. That copy is not written to `.dev-photos`, and the automatic fixture load does not upload to R2. The public gallery reads those published rows.

The pieces to delete with this path are `.dev-photos/`, `app/api/dev-photos/`, `src/_pages/dashboard/api/dev-photos.ts`, and `src/entities/photo/model/dev-metadata.ts` with `offline-library.ts`. Remove their calls from the gallery catalog, the dashboard workspace, and `asset-loader.ts`.

Layers, from highest to lowest. Add one only when it has code to hold. Do not add layers, and do not add the deprecated `processes` layer.

| Layer          | Path                   | What belongs there                                                                                                                                                                                |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js routes | `app/`                 | Thin route files only: `layout.tsx`, `page.tsx`, `route.ts`, `loading.tsx`, `error.tsx`, metadata, and `generateStaticParams`. A page file re-exports or renders the matching `src/_pages` slice. |
| Next.js proxy  | `proxy.ts`             | The framework proxy, beside the root `app/` directory.                                                                                                                                            |
| App            | `src/_app`             | Providers, global styles, app-wide routing and i18n setup. Segments only, no slices.                                                                                                              |
| Pages          | `src/_pages/<slice>`   | The UI of one route.                                                                                                                                                                              |
| Widgets        | `src/widgets/<slice>`  | A large block reused by more than one page, or a block large enough that the page only composes it.                                                                                               |
| Features       | `src/features/<slice>` | A user action that brings product value and is reused. A one-off interaction stays in its page.                                                                                                   |
| Entities       | `src/entities/<slice>` | A business noun: its model, request functions, and reusable appearance.                                                                                                                           |
| Shared         | `src/shared`           | Code with no product behavior: UI kit, clients, focused libraries, config. Segments only, no slices.                                                                                              |

`messages/` stays at the repo root. `getRequestConfig` loads those catalogs. Do not add a second catalog path.

The locale layout in `app/[locale]/layout.tsx` owns metadata and static route parameters. It delegates the document and app-wide providers to `src/_app/ui/locale-layout.tsx`. The home slice owns the bear demo, including its store and tests.

## Imports

- A file may import its own slice and any layer strictly below it.
- Slices on the same layer do not import each other. `_app` and `shared` are the exceptions: their segments may import each other.
- The root `app/` directory may import FSD layers. It stays free of feature logic.
- Code outside a slice imports that slice only through its public API, `index.ts`. Inside a slice, import the other file by its relative path. Do not import the slice's own `index.ts` from inside it.
- When a client import of `index.ts` would pull in a server-only module, put the server exports in `index.server.ts` and keep the client public API free of them.
- On `entities` only, a cross-import is `entities/<A>/@x/<B>.ts`, exported from there and imported as `@/entities/<A>/@x/<B>`. Keep these rare.
- A slice group is a folder of related slices. It has no segments, no `index.ts`, and no shared code of its own.

## Segments

Use `ui`, `model`, `api`, `lib`, and `config`. Name any other segment by its purpose. `components`, `hooks`, `utils`, `helpers`, and `types` are not segment names.

`shared/ui` and `shared/lib` do not use one barrel. Each piece has its own public API, for example `@/shared/ui/button`.

`src/shared/i18n/index.ts` exports `routing` only. Import navigation helpers from `@/shared/i18n/navigation`. `src/shared/i18n/request.ts` is loaded by `next.config.ts`. Do not re-export `navigation` or `request` from the i18n index; the proxy bundle will otherwise include `next/root-params`.

Put a Zustand store in the `model` segment of the slice that owns the interaction. Put shadcn primitives in `shared/ui/<name>`. Put `cn` and other project-agnostic helpers in `shared/lib/<topic>`, one topic per folder.

The old `src/components`, `src/hooks`, `src/stores`, `src/i18n`, `src/lib`, `src/styles`, and `src/types` paths are retired. Do not add files there.
