<div align="center">
  <img src="./readme/images/logo.png" alt="Camlife" width="100" />
  <h1>Camlife</h1>

  English | [简体中文](./README_zh.md)

  <img alt="GitHub License" src="https://img.shields.io/github/license/sun0225SUN/camlife.app">
  <img alt="GitHub Repo stars" src="https://img.shields.io/github/stars/sun0225SUN/camlife.app?style=flat">
  <img alt="GitHub Repo forks" src="https://img.shields.io/github/forks/sun0225SUN/camlife.app?style=flat">
  <img alt="GitHub last commit" src="https://img.shields.io/github/last-commit/sun0225SUN/camlife.app">

  <p>A photography library for browsing, mapping, and publishing pictures.</p>
  <img src="./readme/images/preview.png" alt="Camlife preview" />
</div>

## Features

- [x] Dark and light themes
- [x] Feed, waterfall, and grid layouts, plus shuffle and distance views
- [x] Map browsing with Mapbox
- [x] A lightbox for the public gallery
- [x] EXIF parsing for camera, exposure, capture time, and GPS
- [x] Dashboard library with upload to Cloudflare R2
- [x] Dashboard account settings with an editable Camlife ID
- [x] Email, Google, and GitHub sign-in with Better Auth
- [x] English and Chinese interface. English is the default and has no URL prefix
- [x] Camera playground
- [ ] Tags
- [ ] Per-photo sharing cards
- [ ] RSS or JSON feeds
- [ ] Live Photos

## Showcase

- https://camlife.app

## Tech stack

- Framework: [Next.js](https://nextjs.org) 16 and React 19
- Language: [TypeScript](https://www.typescriptlang.org)
- Runtime and workspaces: [Bun](https://bun.com)
- Styling: [Tailwind CSS](https://tailwindcss.com) 4 and [shadcn/ui](https://ui.shadcn.com)
- State: [Zustand](https://zustand-demo.pmnd.rs)
- Database: PostgreSQL 18 and [Drizzle](https://orm.drizzle.team)
- Auth: [Better Auth](https://www.better-auth.com)
- Maps: [Mapbox](https://www.mapbox.com)
- Interface copy: [next-intl](https://next-intl.dev)
- Validation: [Zod](https://zod.dev)
- API: [tRPC](https://trpc.io) and TanStack Query
- Storage: Cloudflare R2
- Mail: [Resend](https://resend.com) in production. Development writes previews to `.local/mail/`
- Analytics: [Umami](https://umami.is)
- Tests and tooling: [Vitest](https://vitest.dev), [Biome](https://biomejs.dev), [Lefthook](https://lefthook.dev)

The Next.js application stays at the repository root. Shared packages live in `packages/`.

## Getting started

Install [Bun](https://bun.com) and Docker.

```bash
git clone git@github.com:sun0225SUN/camlife.app.git
cd camlife.app
bun install
cp .env.example .env
bun run db:up
bun run db:migrate
bun run dev
```

Generate `BETTER_AUTH_SECRET` with `openssl rand -base64 32`. Keep secrets in `.env` only. Do not add a second `.env.local`, because Next.js lets that file override `.env`.

`bun run db:up` starts PostgreSQL 18 with Docker Compose and waits until it accepts connections. The Compose project is `camlife-dev`. The database name, user, and password are all `camlife`. The app is at [http://localhost:3000](http://localhost:3000).

The first account that verifies its email becomes the super admin and lands on the dashboard. Later accounts stay ordinary users and land on the home page. The app does not create a default account. Sign-up requires email verification before that person can sign in. Email and password can be changed from Dashboard settings.

Stop the database:

```bash
bun run db:down
```

After changing a file in `src/shared/db/schema/`:

```bash
bun run db:generate
bun run db:migrate
```

Other checks:

```bash
bun run test
bun run lint
bun run build
```

### Environment

Names and defaults match [`.env.example`](.env.example). Leave a value empty when you do not use that integration.

| Variable | Purpose | Default | Required |
| --- | --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL | `postgresql://camlife:camlife@localhost:5432/camlife` | Yes |
| `BETTER_AUTH_SECRET` | Session secret | | Yes |
| `BETTER_AUTH_URL` | Public origin of this app | `http://localhost:3000` | Yes |
| `GOOGLE_CLIENT_ID` | Google sign-in | | Both Google values, or neither |
| `GOOGLE_CLIENT_SECRET` | Google sign-in | | Both Google values, or neither |
| `GITHUB_CLIENT_ID` | GitHub sign-in | | Both GitHub values, or neither |
| `GITHUB_CLIENT_SECRET` | GitHub sign-in | | Both GitHub values, or neither |
| `RESEND_API_KEY` | Outbound mail | | Production |
| `RESEND_EMAIL_DOMAIN` | Verified sending domain | | Production |
| `CLOUDFLARE_R2_ENDPOINT` | R2 S3 endpoint | | To publish uploads |
| `CLOUDFLARE_R2_BUCKET` | R2 bucket | | To publish uploads |
| `CLOUDFLARE_R2_REGION` | R2 region | `auto` | No |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` | R2 access key | | To publish uploads |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | R2 secret | | To publish uploads |
| `CLOUDFLARE_R2_PREFIX` | Object key prefix | | No |
| `CLOUDFLARE_R2_PUBLIC_URL` | Public base URL for stored objects | | To publish uploads |
| `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` | Map token used in the browser | | For the map |
| `NEXT_PUBLIC_UMAMI_URL` | Umami instance URL | | No |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Umami website id | | No |
| `NEXT_PUBLIC_CAMERA_MODEL_URL` | GLB URL for the playground camera | Bundled Nikon Z5 II model | No |

OAuth redirect URLs:

- `http://localhost:3000/api/auth/callback/google`
- `http://localhost:3000/api/auth/callback/github`

Dashboard uploads go to Cloudflare R2 only. Create a bucket, allow `GET` and `PUT` from this app's origins, and turn on a public custom domain or the `r2.dev` URL. Store that public URL in `CLOUDFLARE_R2_PUBLIC_URL`. Create an API token with object read and write on that bucket.

### Photos

The public gallery reads photos whose visibility is `public` from `GET /api/gallery/photos`. It loads 10 at a time as the reader scrolls. Feed, waterfall, grid, explore, and the lightbox share that list.

Choosing images in the dashboard parses them, uploads them to Cloudflare R2, and records them in `photos`. Local development uses that same path. There is no `.dev-photos` fixture. The current browser session also keeps a local copy of the files just imported, for the library view.

## Project layout

```text
packages/image-lightbox/  @camlife/image-lightbox, the viewer only
app/                   Next.js routes
proxy.ts               Next.js proxy
messages/              next-intl catalogs
src/_app/              Providers, global styles, app-wide routing and i18n
src/_pages/<slice>/    One route, one slice
src/widgets/<slice>/   Large interface blocks reused across pages
src/features/<slice>/  Reusable user actions
src/entities/<slice>/  Business entities
src/shared/            Foundations with no product behavior
```

Run `bun install` and `bun run dev` from the repository root. The root `package.json` lists `packages/*` as workspaces, and `bun.lock` is the only lockfile.

`@camlife/image-lightbox` and `@camlife/calendar-heatmap` are depended on with `workspace:*`, so Bun links each `node_modules/@camlife/*` entry to `packages/`. Import a package by name. Each package exports TypeScript source, and `next.config.ts` compiles it through `transpilePackages`. Inside a package, `src/index.ts` is the public interface, `src/model/` holds the calculation, and `src/ui/` renders it. The layout is recorded in `docs/agent/architecture.md`. The image lightbox receives slides and an optional footer. It shows `src` immediately and swaps in `fullSrc` after that image has loaded. It does not know about photo records, ratings, maps, translations, `app/`, or `src/`.

Add an application library to the root `package.json`. Add a library used only by the image lightbox with `bun add <pkg> --filter @camlife/image-lightbox`. `bunfig.toml` sets the installer linker to `hoisted` so Next.js can resolve its own dependencies with Node's `require`.

A file may import its own slice and lower layers. Slices on the same layer do not import each other. A slice's public API is its `index.ts`. Inside a slice, import files by relative path. `shared/ui` and `shared/lib` expose one public API per piece, for example `@/shared/ui/button`.

| Segment | Contents |
| --- | --- |
| `ui` | Interface |
| `model` | Types, schemas, stores, and business logic |
| `api` | Requests and data mapping |
| `lib` | Helpers used inside that slice |
| `config` | Configuration and flags |

The layer rules are in [`docs/agent/architecture.md`](docs/agent/architecture.md). Read [`AGENTS.md`](AGENTS.md) before changing code.

## Contributors

<!-- readme: collaborators,contributors -start -->
<table>
	<tbody>
		<tr>
            <td align="center">
                <a href="https://github.com/sun0225SUN">
                    <img src="https://avatars.githubusercontent.com/u/79169717?v=4" width="100;" alt="sun0225SUN"/>
                    <br />
                    <sub><b>Guoqi Sun</b></sub>
                </a>
            </td>
		</tr>
	</tbody>
</table>
<!-- readme: collaborators,contributors -end -->

## Inspired by

- [Camarts](https://camarts.app)
- [exif-photo-blog](https://github.com/sambecker/exif-photo-blog)
- [photography-website](https://github.com/ECarry/photography-website)
- [PicImpact](https://github.com/besscroft/PicImpact)
- [Afilmory](https://github.com/Afilmory/afilmory)
- [chronoframe](https://github.com/HoshinoSuzumi/chronoframe)
- [running_page](https://github.com/yihong0618/running_page)

## License

[GNU General Public License v3.0](LICENSE)

## Contributing

Issues and pull requests are welcome.

Write commit subjects in English as `:sparkles: feat(scope): subject`, at most 50 characters. Explain the behavior change in the body. The full rules are in [`docs/agent/commit.md`](docs/agent/commit.md). `bun cz` opens the local prompt. Lefthook formats staged files, checks the message with Commitlint, and runs the unit tests before a push.

## Star history

[![Star history](https://api.star-history.com/svg?repos=sun0225SUN/camlife.app&type=Date)](https://github.com/sun0225SUN/camlife.app)
