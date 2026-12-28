<div align="center">
  <img src="./readme/images/logo.png" alt="Camlife" width="100" />
  <h1>Camlife</h1>

  [English](./README.md) | 简体中文

  <img alt="GitHub License" src="https://img.shields.io/github/license/sun0225SUN/camlife.app">
  <img alt="GitHub Repo stars" src="https://img.shields.io/github/stars/sun0225SUN/camlife.app?style=flat">
  <img alt="GitHub Repo forks" src="https://img.shields.io/github/forks/sun0225SUN/camlife.app?style=flat">
  <img alt="GitHub last commit" src="https://img.shields.io/github/last-commit/sun0225SUN/camlife.app">

  <p>用来浏览、地图查看和发布摄影作品的图库。</p>
  <img src="./readme/images/preview.png" alt="Camlife 预览" />
</div>

## 功能

- [x] 深色和浅色主题
- [x] 信息流、瀑布流、网格，以及随机和远近视图
- [x] 使用 Mapbox 在地图上浏览
- [x] 前台画廊的灯箱
- [x] 解析相机、曝光、拍摄时间和 GPS 的 EXIF
- [x] 控制台图库，上传到 Cloudflare R2
- [x] 控制台账号设置和可修改的 Camlife ID
- [x] 使用 Better Auth 的邮箱、Google 和 GitHub 登录
- [x] 中英文界面。英文是默认语言，地址不带前缀
- [x] 相机实验页
- [ ] 标签
- [ ] 单张照片的分享卡片
- [ ] RSS 或 JSON 订阅
- [ ] Live Photo

## 示例

- https://camlife.app

## 技术栈

- 框架：[Next.js](https://nextjs.org) 16 和 React 19
- 语言：[TypeScript](https://www.typescriptlang.org)
- 运行时和工作区：[Bun](https://bun.com)
- 样式：[Tailwind CSS](https://tailwindcss.com) 4 和 [shadcn/ui](https://ui.shadcn.com)
- 状态：[Zustand](https://zustand-demo.pmnd.rs)
- 数据库：PostgreSQL 18 和 [Drizzle](https://orm.drizzle.team)
- 认证：[Better Auth](https://www.better-auth.com)
- 地图：[Mapbox](https://www.mapbox.com)
- 界面文案：[next-intl](https://next-intl.dev)
- 校验：[Zod](https://zod.dev)
- API：[tRPC](https://trpc.io) 和 TanStack Query
- 存储：Cloudflare R2
- 邮件：生产环境使用 [Resend](https://resend.com)。开发环境把预览写到 `.local/mail/`
- 统计：[Umami](https://umami.is)
- 测试和工具：[Vitest](https://vitest.dev)、[Biome](https://biomejs.dev)、[Lefthook](https://lefthook.dev)

Next.js 应用留在仓库根目录，共享包放在 `packages/`。

## 开始

安装 [Bun](https://bun.com) 和 Docker。

```bash
git clone git@github.com:sun0225SUN/camlife.app.git
cd camlife.app
bun install
cp .env.example .env
bun run db:up
bun run db:migrate
bun run dev
```

用 `openssl rand -base64 32` 生成 `BETTER_AUTH_SECRET`。密钥只放在 `.env`。不要再写一份 `.env.local`，Next.js 会让它覆盖 `.env`。

`bun run db:up` 用 Docker Compose 启动 PostgreSQL 18，并等到数据库接受连接后再返回。Compose 项目名是 `camlife-dev`。数据库名、用户名和密码都是 `camlife`。应用在 [http://localhost:3000](http://localhost:3000)。

第一个完成邮箱验证的账号成为超级管理员，并进入控制台。之后注册的账号都是普通用户，验证后进入首页。应用不会创建默认账号。注册必须先验证邮箱才能登录。邮箱和密码可以在控制台的设置页修改。

停止数据库：

```bash
bun run db:down
```

修改 `src/shared/db/schema/` 里的文件之后：

```bash
bun run db:generate
bun run db:migrate
```

其他检查：

```bash
bun run test
bun run lint
bun run build
```

### 环境变量

名称和默认值与 [`.env.example`](.env.example) 一致。不用某项集成时，把对应的值留空。

| 变量 | 用途 | 默认值 | 是否必需 |
| --- | --- | --- | --- |
| `DATABASE_URL` | PostgreSQL 连接地址 | `postgresql://camlife:camlife@localhost:5432/camlife` | 是 |
| `BETTER_AUTH_SECRET` | 会话密钥 | | 是 |
| `BETTER_AUTH_URL` | 这个应用的公开源 | `http://localhost:3000` | 是 |
| `GOOGLE_CLIENT_ID` | Google 登录 | | 两个 Google 值都填，或都不填 |
| `GOOGLE_CLIENT_SECRET` | Google 登录 | | 两个 Google 值都填，或都不填 |
| `GITHUB_CLIENT_ID` | GitHub 登录 | | 两个 GitHub 值都填，或都不填 |
| `GITHUB_CLIENT_SECRET` | GitHub 登录 | | 两个 GitHub 值都填，或都不填 |
| `RESEND_API_KEY` | 外发邮件 | | 生产环境 |
| `RESEND_EMAIL_DOMAIN` | 已验证的发信域名 | | 生产环境 |
| `CLOUDFLARE_R2_ENDPOINT` | R2 的 S3 端点 | | 发布上传时 |
| `CLOUDFLARE_R2_BUCKET` | R2 存储桶 | | 发布上传时 |
| `CLOUDFLARE_R2_REGION` | R2 区域 | `auto` | 否 |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` | R2 访问密钥 | | 发布上传时 |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | R2 私密密钥 | | 发布上传时 |
| `CLOUDFLARE_R2_PREFIX` | 对象键前缀 | | 否 |
| `CLOUDFLARE_R2_PUBLIC_URL` | 已存储对象的公开根地址 | | 发布上传时 |
| `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` | 浏览器里使用的地图令牌 | | 启用地图时 |
| `NEXT_PUBLIC_UMAMI_URL` | Umami 实例地址 | | 否 |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Umami 网站 ID | | 否 |
| `NEXT_PUBLIC_CAMERA_MODEL_URL` | 实验页相机的 GLB 地址 | 仓库自带的 Nikon Z5 II 模型 | 否 |

OAuth 回调地址：

- `http://localhost:3000/api/auth/callback/google`
- `http://localhost:3000/api/auth/callback/github`

控制台上传只写入 Cloudflare R2。创建一个存储桶，允许这个应用的源发起 `GET` 和 `PUT`，并打开自定义域名或 `r2.dev` 公开地址。把该地址写入 `CLOUDFLARE_R2_PUBLIC_URL`。再创建一个仅能读写这个存储桶的 API 令牌。

### 照片

前台画廊通过 `GET /api/gallery/photos` 读取可见性为 `public` 的照片，滚动时每次再加载 10 张。信息流、瀑布流、网格、探索和灯箱用的是同一份列表。

在控制台里选择的图片会先解析，再上传到 Cloudflare R2，并写入 `photos`。本地开发走同一条路径。没有 `.dev-photos` 样片目录。当前浏览器会话还会留一份刚导入文件的本地副本，给正在看的图库用。

## 目录

```text
packages/image-lightbox/  @camlife/image-lightbox，只负责看图
app/                   Next.js 路由
proxy.ts               Next.js 代理
messages/              next-intl 文案
src/_app/              provider、全局样式、全应用的路由和 i18n
src/_pages/<slice>/    一个路由对应一个切片
src/widgets/<slice>/   跨页面复用的大块界面
src/features/<slice>/  复用的用户动作
src/entities/<slice>/  业务实体
src/shared/            不含产品行为的基础代码
```

在仓库根目录执行 `bun install` 和 `bun run dev`。根目录 `package.json` 的 `workspaces` 是 `packages/*`，锁文件只有 `bun.lock`。

`@camlife/image-lightbox` 和 `@camlife/calendar-heatmap` 用 `workspace:*` 依赖，Bun 会把 `node_modules/@camlife/*` 链到 `packages/`。代码按包名引入。包直接导出 TypeScript 源文件，由 `next.config.ts` 的 `transpilePackages` 交给 Next.js 编译。包内 `src/index.ts` 是对外入口，`src/model/` 放计算，`src/ui/` 负责绘制。这套结构写在 `docs/agent/architecture.md`。灯箱只接收幻灯片和可选的底部内容。它先显示 `src`，等 `fullSrc` 下载完成后再换上。它不包含照片记录、评分、地图、文案，也不引用 `app/` 或 `src/`。

应用自己用的库加在根 `package.json`。只有灯箱用的库用 `bun add <pkg> --filter @camlife/image-lightbox` 安装。`bunfig.toml` 把安装链接设为 `hoisted`，让 Next.js 能用 Node 的 `require` 找到自己的依赖。

文件只能引用自己所在的切片，以及更低的层。同一层的切片互不引用。切片对外只通过 `index.ts`。切片内部用相对路径引用具体文件。`shared/ui` 和 `shared/lib` 按组件或主题各自提供公开 API，例如 `@/shared/ui/button`。

| Segment | 内容 |
| --- | --- |
| `ui` | 界面 |
| `model` | 类型、schema、store 和业务逻辑 |
| `api` | 请求与数据映射 |
| `lib` | 该切片内部使用的辅助代码 |
| `config` | 配置和功能开关 |

分层约束写在 [`docs/agent/architecture.md`](docs/agent/architecture.md)。改代码前先读 [`AGENTS.md`](AGENTS.md)。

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
	</tbody>
</table>
<!-- readme: collaborators,contributors -end -->

## 启发项目

- [Camarts](https://camarts.app)
- [exif-photo-blog](https://github.com/sambecker/exif-photo-blog)
- [photography-website](https://github.com/ECarry/photography-website)
- [PicImpact](https://github.com/besscroft/PicImpact)
- [Afilmory](https://github.com/Afilmory/afilmory)
- [chronoframe](https://github.com/HoshinoSuzumi/chronoframe)
- [running_page](https://github.com/yihong0618/running_page)

## 许可证

[GNU General Public License v3.0](LICENSE)

## 贡献

欢迎提交问题和拉取请求。

提交标题使用英文，格式为 `:sparkles: feat(scope): subject`，最多 50 个字符。正文说明行为变化。完整规则见 [`docs/agent/commit.md`](docs/agent/commit.md)。本地可以用 `bun cz` 打开提交提示。Lefthook 会格式化已暂存文件，用 Commitlint 校验提交信息，并在推送前运行单元测试。

## Star 历史

[![Star 历史](https://api.star-history.com/svg?repos=sun0225SUN/camlife.app&type=Date)](https://github.com/sun0225SUN/camlife.app)
