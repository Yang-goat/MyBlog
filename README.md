# myBlog

这是 Goat_Yang 的个人网站与源码仓库。网站以中文为主，记录技术学习、科研阅读与实践，也收录个人作品和可在线体验的应用。

[访问网站 · goatyang.com](https://goatyang.com/)

## 本地运行

克隆仓库后，在仓库根目录运行以下命令。Node.js 版本参考[部署工作流](.github/workflows/deploy.yml)，pnpm 版本见 [`package.json`](package.json) 的 `packageManager`。

```sh
pnpm install --frozen-lockfile
pnpm docs:dev
```

打开终端输出的本地地址。Windows PowerShell 中可用 `pnpm.cmd` 运行上述命令。

## 仓库结构

| 目录 | 用途 |
| --- | --- |
| [`src/`](src/) | 博客文章、站点页面和随文资源，[`src/README.md`](src/README.md) 是网站首页的源码 |
| [`src/.vuepress/`](src/.vuepress/) | VuePress 站点配置、导航、组件和样式 |
| [`apps/`](apps/) | 独立应用源码 |
| [`docs/`](docs/) | 内容组织和项目维护说明 |
| [`scripts/`](scripts/) | 项目校验与维护脚本 |

## 构建与维护

博客基于 VuePress 和 VuePress Theme Hope。单独构建博客用 `pnpm docs:build`，构建博客和随站发布的应用用 `pnpm site:build`。可用命令以 [`package.json`](package.json) 为准，自动构建和发布流程见[部署工作流](.github/workflows/deploy.yml)。

- 新增文章或调整栏目时，查阅[内容结构与命名](docs/content-structure.md)和[仓库写作指南](.agents/skills/write-blog-article/SKILL.md)。
- 配置、预览、校验与发布步骤见[项目维护](docs/maintenance.md)。
- 仓库协作约定见 [`AGENTS.md`](AGENTS.md)。

## 许可与致谢

项目许可证见 [LICENSE](LICENSE)。博客主题由 [VuePress Theme Hope](https://github.com/vuepress-theme-hope/vuepress-theme-hope) 提供。
