# Camlife

摄影项目 Camlife 的开发版本。当前包含首页、邮箱和 OAuth 登录、受保护的控制台，以及 tRPC 和 PostgreSQL。

Agent 在改代码时从 [`AGENTS.md`](AGENTS.md) 进入，按主题阅读 [`docs/agent/`](docs/agent/)。

## 技术栈

- Next.js 16、React 19、TypeScript
- Bun workspaces。Next.js 应用留在仓库根目录，共享包放在 `packages/`。不使用 Nx、Turborepo 或 Moon
- next-intl（`en` 为默认语言，不带前缀；`zh` 使用 `/zh`）
- tRPC、TanStack React Query（RSC 预取与 hydration）
- Drizzle ORM、PostgreSQL 18
- Better Auth（邮箱密码、Google、GitHub）
- Tailwind CSS 4、shadcn/ui
- Zustand
- Biome、Lefthook、czg、Vitest

## 开发

```bash
bun install
cp .env.example .env
# 使用 `openssl rand -base64 32` 生成 BETTER_AUTH_SECRET
# 不要再复制一份 .env.local。Next 会让它覆盖 .env
# 生产环境再填 NEXT_PUBLIC_UMAMI_HOST 和 NEXT_PUBLIC_UMAMI_WEBSITE_ID
bun run db:up
bun run db:migrate
bun run dev
```

`db:up` 使用 Docker Compose 启动本地 PostgreSQL 18，并等到数据库接受连接后再返回。本地 Compose 项目名为 `camlife-dev`，数据库名、用户名和密码均为 `camlife`。开发服务器默认在
[http://localhost:3000](http://localhost:3000)。停止数据库运行：

```bash
bun run db:down
```

修改 `src/shared/db/schema.ts` 后，生成并应用新的迁移：

```bash
bun run db:generate
bun run db:migrate
```

```bash
bun run build
bun run lint
bun run format
bun run test
```

提交标题使用英文，格式为 `:sparkles: feat(scope): subject`，最多 50 字符。正文用英文项目符号说明行为变化和验证。完整的格式、拆分和 Agent 提交流程见 [提交约束](docs/agent/commit.md)。手动提交时可运行 `bun cz`。Lefthook 会格式化已暂存文件、用 Commitlint 校验提交信息，并在推送前运行单元测试。

## 离线照片

前台画廊现在读的是开发用离线文件夹，用来把信息流、瀑布流、网格、地图和灯箱跑通，方便核对图片数据。这条路径以后会删掉，换成线上图库。不要在这里接对象存储或照片表。

把图片放进仓库根目录的 `.dev-photos/`。这个目录不进入 git。只在开发模式提供 `GET /api/dev-photos`。首页和控制台都会读它。画廊先显示 10 张，滚到底再加载下一页。

文件名是 `Scenery_YYYY-MM-DD.*` 的样片没有可用的相机和地点信息，程序按文件名补一套稳定属性。其他文件使用照片自己的 EXIF。拍摄时间始终来自文件。控制台里另选的文件夹只留在当前浏览器会话，不会写进 `.dev-photos`，前台也看不到。

删除范围和调用点见 [`docs/agent/architecture.md`](docs/agent/architecture.md) 的 Offline photo library。

## 目录

```text
packages/lightbox/         @camlife/lightbox，只负责看图
app/                       Next.js 路由，只做组合和框架入口
proxy.ts                   Next.js 代理
messages/                  文案目录，由 next-intl 直接加载
src/_app/                  FSD app：provider、全局样式、全应用的路由和 i18n
src/_pages/<slice>/        一个路由对应一个切片
src/widgets/<slice>/       跨页面复用的大块界面
src/features/<slice>/      复用的用户动作
src/entities/<slice>/      业务实体
src/shared/                不含产品行为的基础代码
```

仓库用 Bun workspace 放多个包，仍然在仓库根目录执行 `bun install` 和 `bun run dev`。根目录 `package.json` 的 `workspaces` 是 `packages/*`，一次安装覆盖应用和所有共享包，锁文件只有根目录的 `bun.lock`。

`@camlife/lightbox` 在根依赖里写成 `workspace:*`，表示用本仓库的 `packages/lightbox`，不从 npm 下载。安装后 `node_modules/@camlife/lightbox` 链到那个目录。画廊通过包名引入：`import { Lightbox } from '@camlife/lightbox'`。包直接导出 TypeScript 源文件，没有单独的构建；`next.config.ts` 的 `transpilePackages` 交给 Next 编译。灯箱只接收幻灯片和可选的底部内容，不包含照片记录、评分、地图或文案，也不引用 `app/` 或 `src/`。

应用自己的库加在根 `package.json`。只有灯箱用的库加在 `packages/lightbox/package.json`，例如在根目录执行 `bun add <pkg> --filter @camlife/lightbox`。新共享包放进 `packages/<name>/`，写上带 `name` 的 `package.json`，再在根依赖里用 `workspace:*` 引用。`bunfig.toml` 把安装链接设为 `hoisted`，让 Next 能用 Node 的 `require` 找到自己的依赖。第二个应用出现时再放到 `apps/`，现在不要搬动 `app/`、`src/` 或 `messages/`。细则见 [`docs/agent/architecture.md`](docs/agent/architecture.md) 的 Repository。

tRPC 的根路由、React Query 客户端和 RSC hydration 位于 `src/_app/trpc`；各页面的业务 router 放在对应切片的 `api` segment，并由根路由组合。HTTP 入口保持为薄 Route Handler：`app/api/trpc/[trpc]/route.ts`。

层从上到下是 `_app`、`_pages`、`widgets`、`features`、`entities`、`shared`。文件只能引用自己所在的切片，以及更低的层。同一层的切片互不引用。`_app` 和 `shared` 没有切片，里面的 segment 可以互相引用。

切片对外只通过 `index.ts`。切片内部用相对路径引用具体文件。`shared/ui` 和 `shared/lib` 按组件或主题各自提供公开 API，例如 `@/shared/ui/button`。

常用 segment：

| Segment  | 内容                          |
| -------- | ----------------------------- |
| `ui`     | 界面                          |
| `model`  | 类型、schema、store、业务逻辑 |
| `api`    | 请求与数据映射                |
| `lib`    | 该切片内部使用的库代码        |
| `config` | 配置和功能开关                |

不使用 `processes` 层，也不把 `components`、`hooks`、`utils`、`types` 当作 segment 名。

新增模块直接放进对应的层。分层约束写在 [`docs/agent/architecture.md`](docs/agent/architecture.md)。

## 贡献者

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
	<tbody>
</table>
<!-- readme: collaborators,contributors -end -->
