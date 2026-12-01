# 项目维护

本文维护运行、验证和清理流程。栏目与命名规则见[内容结构](content-structure.md)，文章规范见[写作技能](../.agents/skills/write-blog-article/SKILL.md)。命令从仓库根目录运行。

## 配置入口

| 文件 | 职责 |
| --- | --- |
| `src/.vuepress/config.ts` | VuePress、Vite 与站点配置 |
| `src/.vuepress/theme.ts` | 主题、Markdown 增强和插件 |
| `src/.vuepress/navbar.ts` | 顶部入口、下拉分组与图标 |
| `src/.vuepress/sidebar.ts` | 各板块文章及可展开子栏目 |
| `src/.vuepress/client.ts` | 客户端行为，包括导图页面的固定路径 |
| `package.json` | 项目命令与依赖版本 |
| `.github/workflows/deploy.yml` | GitHub Pages 构建和发布 |

## 构建与校验

```powershell
pnpm.cmd docs:build
node scripts/validate-content-structure.mjs
node scripts/check-search.mjs
git diff --check
git status --short
```

完整博客构建应退出为 0，输出 `VuePress build completed`，并完成页面渲染、SEO、sitemap 和 redirect。页面数量随内容变化，不作为固定验收值。正常构建不应出现 sidebar、`INVALID_ANNOTATION` 或 `PLUGIN_TIMINGS` 警告。

结构脚本读取本次构建的 `.temp/internal/themeData.js` 和 `dist/`，因此必须在构建后运行，且不要与开发服务同时改写这些目录。它检查命名、迁移映射、旧地址跳转、导航与侧边栏边界，以及生成 HTML 的本地链接、图片和导航高亮。新增顶部或下拉分组时，同步检查脚本中的 `groups` 映射。

脚本不覆盖实际点击、响应式效果、公式图形视觉、锚点存在性或独立应用内部行为；本地构建成功也不代表线上已更新。页面变化还应检查对应 HTML 的标题和组件。空目录需要核对 `vp-empty-catalog` 与侧边栏，不能只看构建成功。

搜索回归脚本 `check-search.mjs` 使用构建出的真实索引和 Worker，检查中英文查询、前缀、容错、正文命中、建议及空结果。安装依赖时需保留 pnpm 补丁配置，原理和升级注意事项见[搜索补丁说明](../patches/README.md)。搜索结果的实际显示与点击跳转仍需浏览器验证。

独立应用和完整发布按需执行：

```powershell
pnpm.cmd hex:validate
pnpm.cmd hex:test
pnpm.cmd hex:typecheck
pnpm.cmd cyber:validate
pnpm.cmd cyber:test
pnpm.cmd cyber:typecheck
pnpm.cmd color:test
pnpm.cmd color:typecheck
pnpm.cmd color:validate
pnpm.cmd site:build
node scripts/validate-content-structure.mjs
node scripts/check-independent-apps.mjs
```

`site:build` 先构建博客，再依次构建海克斯麻将、赛博杂货铺、涂色数独和湾区调度局。各应用分别输出到 `dist/` 下的同名路由目录。之后再次单独构建博客可能清掉应用产物，完整预览以 `site:build` 的结果为准。独立应用的 Vite 构建不得清空整个 `dist/`。

`cyber:validate` 包含 73 项美术硬门禁：从真实内容注册表与场景引用确定预期 ID。71 项要求登记为 `generated`；经用户授权，仅 `electronic-parts` 和 `insulation` 允许 `original-drawn`，并要求项目内独立绘制源文件、明确来源说明及保留生成失败历史。全部素材检查唯一 ID/路径、精确大小写、文件数量、重复图片、WebP 容器、帧头、尺寸、透明通道及哈希；缺失或待完成素材会直接使校验失败。

旧整张店铺图 `scene-shop` 和维修台图 `scene-workbench` 已明确归档，门禁检查归档素材及各自的替代场景入口。场景、手册和收纳道具的 16 项图片由 `apps/cyber-shop/scenery-manifest.json` 独立登记；`validate-scenery.mjs` 按真实代码引用检查精确路径、WebP、尺寸、透明通道、原始 PNG 与发布文件哈希。霓虹街景与设备替换的三张旧图保存在 `archivedAssets`，同时核对归档哈希及旧文件没有继续出现在发布目录。

`check-independent-apps.mjs` 检查博客首页到 AI 作品集、作品集到四款应用的链接，并核对各应用的构建脚本、样式资源、精确大小写和资源前缀；它复用 73 项基础资源与 16 项场景、手册和收纳道具门禁，并要求发布图片与源文件逐字节一致。资源检查不能代替浏览器中的实际图片解码、视觉、交互、音频、触控与存档恢复测试。

GitHub Actions 在 `main`、`codex/**` 推送及面向 `main` 的拉取请求上执行验证。Pages 配置、发布产物上传和部署均限制为 `main`，手动从功能分支触发同样只验证。正式发布后仍需检查 `https://goatyang.com/cyber-shop/` 的实际页面、资源响应与版本。

## 预览与浏览器验证

先检查端口，再在可持续运行的独立终端启动：

```powershell
netstat -ano | Select-String ':4173\s'
pnpm.cmd docs:dev --host 127.0.0.1 --port 4173
```

以终端实际 URL 为准，不重复启动占用同一目标端口的服务。只在涉及交互或视觉时进行浏览器验证；用户选择自行检查时尊重该安排。检查完成后停止自己启动的服务，若仍供用户预览则保留并告知地址。不要用 `Start-Process` 临时后台启动服务。

赛博杂货铺使用独立 Vite 服务，开发与构建不会改写 VuePress 的 `.temp/`：

```powershell
pnpm.cmd cyber:dev
# 开发：http://127.0.0.1:4175/cyber-shop/
pnpm.cmd cyber:preview
# 构建后预览：http://127.0.0.1:4176/cyber-shop/
```

两个命令都启用严格端口检查，分别在独立终端运行，需要停止时在对应终端按 `Ctrl+C`。启动后检查监听端口与真实 HTTP 响应。游戏存档的命名空间为 `cyber-shop:save:v1`，海克斯麻将继续使用独立的 `hex-mahjong` 数据库；本机与正式域名之间通过游戏内导出、导入迁移进度。

导出文件只包含当前进度，不携带原站点的当日开门副本。导入后以导入点建立本地恢复备份，从下一营业日起再按开门状态备份。游戏开发、玩家操作和扩展入口见[赛博杂货铺交接说明](../apps/cyber-shop/README.md)。

涂色数独可用 `pnpm.cmd color:dev` 启动在 `http://127.0.0.1:4177/color-sudoku/`。`color:validate` 核对 36 关及其备用题目的逐步证明；更换题面种子时，从 `apps/color-sudoku/` 运行 `node scripts/verify-edition.ts --record`，审阅依据与黑白轮廓后重新测试。Vite 按静态资源发布通过门禁的题面与工坊插画。当前存档键为 `color-sudoku:save:v2`，首次读取时可迁移旧版 `color-sudoku:save:v1`。

湾区调度局使用 `pnpm.cmd estuary:dev` 在 `http://127.0.0.1:4187/estuary-lines/` 开发，`pnpm.cmd estuary:test` 验证客货调度、产业链与两年任期，`pnpm.cmd estuary:build` 构建到 `dist/estuary-lines/`。进度按浏览器来源保存，键名为 `estuary-lines:save:v1`。

## 临时文件与清理

| 路径或类型 | 处理方式 |
| --- | --- |
| `src/.vuepress/.cache/`、`.temp/` | 可再生成缓存；停止开发与构建进程后才清理 |
| `src/.vuepress/dist/` | 可再生成构建产物；校验、预览或部署尚需使用时保留 |
| 一次性迁移脚本、任务日志、临时备份 | 核对用途并完成迁移验证后，按明确路径删除 |
| `docs/content-path-map.json` | 持久迁移记录，结构校验依赖它，不属于临时文件 |
| `node_modules/`、锁文件 | 依赖环境与可复现依据，不作为日常临时文件清理 |
| 交接包、原始素材、应用进度记录 | 用户资料，不因被 Git 忽略或名称类似备份而删除 |

递归删除前解析完整路径，确认位于仓库生成目录或本次明确创建的临时目录；不要使用 `git clean -fdx`。清理后重新构建会生成新的必要产物，这不代表旧缓存未清除。

## 工具环境问题

- PowerShell 中统一使用 `pnpm.cmd`，避免执行策略拦截 `pnpm.ps1`。
- 构建若报 esbuild `spawn EPERM`，先区分沙箱权限与项目错误；可申请在沙箱外运行同一构建命令。
- 浏览器工具若报 `windows sandbox failed: spawn setup refresh`，检查最新 sandbox 日志。旧的 `os error 740` 修复经验仅是线索，不自动修改全局沙箱配置；需要重启宿主时报告当前验证限制。
- Git 的 LF/CRLF 转换提示与 `git diff --check` 的空白错误分开判断，不为消除提示全量转换已有文件。

更新依赖是独立维护任务。`docs:update-package` 可能修改依赖与锁文件，不作为普通文章修改或验证步骤。

## 本站知识图谱

知识图谱的收录、标签、正文补链、数据生成和专项验收见[知识图谱维护](knowledge-graph.md)。图谱仅在知识图谱栏目中的展示文章加载，构建与开发更新由本地 VuePress 插件完成。
