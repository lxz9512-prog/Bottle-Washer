# Bottle-Washer 项目交接

## 2026-12-14 修复与核验

以下为当前工作区变更，后面的 12 月 11 日记录保留作历史基线。运行状态、安装状态及使用记录均为本地 Demo 数据。

- 启动确认期间锁定所选模式与参数，收起面板会取消未确认请求。提交时再次验证工作时长大于零。只在工作周期完成时更新上次使用时间和最近模式，保管不另计。旧版仅记录启动时间，无法据此还原完成时间，升级后从下一次完成开始展示。
- 手机直达软水详情后可逐级返回耗材管理、设备设置和控制页。待确认或未安装时禁用滤芯到期模拟。模拟即将到期与到期分别显示剩余 1 次和 0 次，切回正常显示原记录。列表状态、最近使用时间和导航支持中英切换。
- 已按用户要求统一 BW05A 和 BW05P 渲染图。工程内共用图与 BW05P-0907 文件逐字节一致。强力洗保留现有 BW05P 演示参数。12 月 1 日版设备交互文件未列出独立强力洗时长。
- 当前仓库的提交钩子使用现有客户端类型检查、业务单测和隔离 Worker 测试。本机已启用并执行成功。新增的 `npm run test:review:e2e` 覆盖上述交互回归。生产构建离线重载和五档布局共 29 项通过。因本次不能直接启动系统 Chrome，浏览器回归使用独立 Chromium Headless Shell，临时副本仅替换浏览器启动选项。
- [iPhone 主屏幕检查记录](docs/iphone-check.md) 包含实测尺寸和验证范围。旧 GitHub Pages 主屏幕图标仍加载旧资源，需从 Cloudflare 网址重新添加。两个域名不会共享本机记录。

## 2026-12-11 交接快照

更新日期：2026-12-11（Asia/Shanghai）。这是实际工程的唯一交接入口。本次未找到既有 `HANDOFF.md` 或 `docs/HANDOFF.md`，因此创建根目录文件；产品细节与部署历史继续引用现有记录，不另建第二个入口。

交接整理阶段仅修改文档，未运行安装、测试、构建、迁移或发布命令，未提交或推送；随后用户另行明确要求发布，已执行下述 12 月 11 日重新发布，并按后续“传到Git”指令提交交接文档、同步远端。交接核查使用源文件、Git 只读命令、已有验证资料和公共线上 GET；历史测试通过不等于本次重新执行测试。

## 当前结论与交付状态

目标是为清洗机系列提供可供产品、设计和开发评审的交互 Demo，覆盖选模式、预约、运行、暂停、设置及异常恢复；业务不连接真实清洗机。PC 保留演示工具，手机提供纯 App 体验；交互说明通过独立 Cloudflare 服务在线编辑。

最近一轮开发解决了保管配置、无传感器情况下的软水滤芯安装设置，以及控制页耗材信息隐藏、外层绿色主题改蓝色的问题。上述功能开发已结束；交接后按新指令原样重新发布，没有新增产品改动；随后按新指令将交接文档与既有功能提交同步到 GitHub。

| 维度 | 已确认状态与边界 |
| --- | --- |
| 已实现 | 保管必选且为 1–72 小时；软水滤芯方案一；控制页耗材信息默认隐藏；目录、说明、控制台、外层背景采用蓝色系。功能代码均在当前 HEAD。 |
| 已验证 | 12 月 2 日/4 日的本地及发布回归有通过记录，见下文验证表。12 月 11 日仅复查代码/Git/证据及线上 HTTP，不宣称重新完成浏览器回归。 |
| 已提交 | 功能基线为 `34e3e84e12b51ebbf724a47fa00793e4c93d0f5d`（2026-12-04，28 个功能/样式/测试/说明文件）；本交接文档另作独立提交，文档提交号用 `git log -1 --format=%H -- HANDOFF.md` 查看，避免在文件内循环记录自身哈希。 |
| 已发布 | 最新于 2026-12-11 按新指令原样重新发布 Worker，Version ID 为 `aec509ab-7b63-4d18-9493-2e6d99b0abbb`。构建通过，线上 HTML 入口及入口 JS/CSS 字节与构建一致，13 页说明发布前后指纹一致。无新增静态资源；HANDOFF 与 UX 图稿未作为网站资源上传。12 月 4 日功能发布版本为 `96e9cb5f-b77c-4cdd-af3e-95f7eb306b39`。 |
| Git 同步 | 2026-12-11 用户明确授权“传到Git”，将本交接文档提交及原先已发布但未推送的 `34e3e84` 一并同步至 origin/main。图稿、凭据、本机记录和构建产物不在推送范围内；Git 推送不等于再次部署。 |
| 已安装/可用 | 本机有 Node v22.23.1、npm 10.9.8 和已有 node_modules；包清单显示 Vite 7.3.6、Playwright 1.65.0、Wrangler 4.92.0。此次未重新安装；12 月 11 日重新发布时已验证 Cloudflare CLI 登录可用。未重新检查 Chrome 可执行文件。 |
| 已启用 | 桌面异常模拟、在线说明 API 和手机生产 PWA 注册路径已接入代码；手机禁用异常注入。具体用户是否已添加到主屏幕、当前浏览器 SW 是否激活均为未确认，需对应设备检查。 |

## 工程位置、入口与架构

**所有工程命令必须在此目录执行：**

```sh
cd '/Users/lute/Documents/ChatGPT/BW05S清洗机 2/BW05S-Bottle-Washer'
```

上层 `/Users/lute/Documents/ChatGPT/BW05S清洗机 2` 自身也是一个 Git 仓库，不能把上层 Git 状态当成本项目状态，更不能在那里执行整体 add、清理或重置。

- [线上 PC Demo](https://bottle-washer.lxz9512-prog.workers.dev/#/demo)、[线上手机体验](https://bottle-washer.lxz9512-prog.workers.dev/#/app)。粗指针手机打开 PC 链接时可能自动转手机入口；需要强制桌面评审时使用 `?preview=pc#/demo`。
- 型号直达格式：`#/demo/cleaning-machine/models/bw05p/home`，手机将 demo 改成 app；型号可为 bw05s、bw05p、bw05a。旧的不含 models 的清洗机路径继续对应 BW05S。
- 默认开发端口 5173，历史回归固定使用 5185；不要把某个历史端口当作当前已运行的服务。本轮未启动或确认本地服务。

| 责任 | 关键文件 |
| --- | --- |
| 体验入口与版本切换 | [App.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/App.tsx)、[runtime.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/runtime.ts)。Hash 路由；切换体验完整加载，避免进入另一套入口后显示“页面不存在”。 |
| 桌面舞台与手机安全区 | [Layout.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/components/Layout.tsx)、[MobileLayout.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/components/MobileLayout.tsx)、[mobile-viewport.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/components/mobile-viewport.ts)、[mobile.css](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/components/mobile.css)。 |
| 型号与设备状态 | [machine-models.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/machine-models.ts)、[cleaning-machine-store.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/cleaning-machine-store.ts)、[useMachineClock.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/useMachineClock.ts)。共用业务组件，型号状态独立，页面内后台型号继续计时。 |
| 周期、保管与清洁提醒 | [machine-cycle.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/machine-cycle.ts)、[demo-constants.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/demo-constants.ts)、[machine-maintenance.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/machine-maintenance.ts)。 |
| 软水滤芯与共用 UI | [WaterSoftenerScreen.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/WaterSoftenerScreen.tsx)、[water-softener.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/water-softener.ts)、[ConsumablesScreen.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/ConsumablesScreen.tsx)、[DeviceUI.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/DeviceUI.tsx)。 |
| 演示契约、模拟边界 | [catalog.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/demo/catalog.ts) 定义页面/操作/说明/场景；[engine.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/demo/engine.ts) 和 [react.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/demo/react.tsx) 管理操作、取消、重试和成功后写入。 |
| 在线说明 | [InteractionNotes.tsx](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/demo/InteractionNotes.tsx)、[interaction-notes.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/demo/interaction-notes.ts)、[worker/index.mjs](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/worker/index.mjs)。同域 `/api/notes/session` 与 `/api/notes/pages/:pageId`，D1 存储。 |
| 蓝色主题 | [index.css](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/index.css) 的 `--demo-*` 变量、[tools.css](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/demo/tools.css)、[preview.css](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/components/preview.css)；手机业务样式在 [device-ui.css](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/client/src/pages/DemoShowcasePage/device-ui.css)。 |
| 构建、托管与检查 | [vite.config.ts](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/vite.config.ts)、[wrangler.jsonc](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/wrangler.jsonc)、[GitHub 检查工作流](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/.github/workflows/deploy.yml)。React/TypeScript/Vite 构建 dist，Worker 托管静态资源并处理说明 API；原 Nest server 脚手架不在这条线上托管链路中。 |

继续阅读：[README](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/README.md) 提供通用启动方式；[多型号产品与交互约定](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/docs/multi-model-demo.md) 是详细业务参考；[Cloudflare 运维说明](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/docs/cloudflare.md) 说明专属资源和凭据管理。它们不替代本交接中的最新状态与验证边界。

## 必须延续的产品与设计决策

### 业务状态与耗材

- BW05S 有智能洗和精细护理等现有完整模式；BW05P 去掉这些模式、增加强力洗；BW05A 在 P 的基础上去掉强力洗。S/P 有软水和 HEPA，A 仅有 HEPA。P/A 专用图和强力洗专用参数尚未提供，当前复用已有图和标准洗参数，不能当作硬件规格已经确认。
- 除机器清洁外，所有模式（含自定义）保管默认选中、不可取消，仍可调节 1–72 小时，不计入工作周期时长。暂停时只编辑允许的未来步骤，已开始的步骤保持锁定；旧缓存关闭或缺少保管会补为选中。自定义仍需至少一个工作步骤才能启动/预约。
- 机器清洁固定清洗 20 分钟加烘干 10 分钟，两步均必选且固定时长，无蒸汽、无保管。不要将普通模式的必选保管加到机器清洁里。
- 机器清洁提醒每完成 10 次普通工作后，在下一次进入模式选择页提醒；关闭后到下一节点再出现，文案次数随累计更新。机器清洁实际成功启动即清零，不等待完成；选模式、仅预约、启动失败均不清零。保管不重复计数。提醒计数与滤芯寿命计数是两套规则，不能合并。
- 设备列表运行时只显示工作剩余时间，预约只显示预计完成时间（不含保管）；进入保管显示“保管中”和剩余时间，达到 1 小时显示小时，否则分钟，均不显示模式名。运行卡片右侧可暂停/继续，其他区域仍进详情，失败不能提前切换状态。
- 软水滤芯采用**方案一**：设备设置的整个耗材板块 → 耗材管理 → 软水滤芯详情 → 安装状态底部浮窗 → 已安装/未安装 → 保存。初始为待确认，不能把演示寿命推断成已经安装；不增加 HEPA 手动安装选择器，不给 BW05A 添加软水入口。
- 未安装/待确认隐藏剩余次数和寿命进度，暂停计次及到期提醒，保留历史记录。改成已安装也不自动重置、不追补未安装期间的工作，不新增启动拦截。
- 演示软水寿命为 60 次，沿用已用 24、剩余 36 的示例记录；确认安装后才展示。已安装时，含清洗或蒸汽的工作周期完成计一次，含机器清洁；纯烘干/保管、预约、未完成不计。详情“已更换新滤芯”需单独二次确认，确认后归零并恢复 60 次；切换安装状态与重置寿命必须分开。
- **控制页耗材信息仅暂时隐藏**：共用 DeviceProduct 的 `showConsumables` 默认 false，设备图布局保留；设置中的耗材管理仍存在。不要因隐藏 UI 删除状态记录、入口或寿命逻辑，也不要擅自重新显示。

### 演示外壳、存储与移动端

- Demo 固定在屏幕中心；目录/交互说明收起展开不改变其位置和缩放。连续通栏侧栏使用约 300ms 侧滑，减少动态效果时直接切换。全局控制台在异常控制台上方，两者常驻且位置不随目录开关变化；窄桌面时放到 Demo 下方。没有旧顶部栏、控制台关闭按钮或全局暗黑切换。
- 目录、交互说明、控制台、按钮、连线及外层背景统一蓝色系。当前主蓝 `#0098ff`，文字蓝 `#1468ad`，浅蓝 `#e1f1ff`；警告/删除保留语义色，卡片保留白底。FD04 只作为侧栏排版与动画参考，不引入其业务或绿色配色。
- 手机体验在所有宽度均不出现控制台、目录、说明或版本切换工具；宽屏手机入口用无外壳 393×852 居中参考预览。iPhone 主屏幕启动使用布局窗口与安全区处理，避免重复顶部间距；键盘弹出才跟随视觉视口。
- PC/手机分别使用 `BW05S_demo_v1:` / `BW05S_app_v1:`；S 沿用旧键，P/A 增加型号子前缀。手机保存运行状态；PC 运行状态以内存为主，不能假设刷新后运行周期仍继续。维护次数/提醒关闭状态和滤芯状态/次数在两种体验中均单独持久化。重置当前运行场景保留维护历史，重置整个 Demo 才清空该体验的演示记录。
- [AGENTS.md](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/AGENTS.md) 的简洁、低饱和、蓝色强调、圆角与可及性原则仍有效；其中移动端底部目录 Tab 等旧泛化描述已被“手机无演示工具”的明确需求替代。README 中外观工具和部分场景清单也早于最新实现，以本节、当前代码和多型号说明为准，本次未改写旧文档。

### 说明编辑与安全边界

- 已有在线说明是用户内容，**不能用 catalog 默认数组整体覆盖 D1**。未保存过的页才回退默认；已保存空数组代表用户清空，不回退默认。新增规则应保留原条目，读取最新 revision 后合并；409 保留草稿，不强制覆盖。
- 标题/正文均可增删，最多 40 项。`legacy-*` 标识与默认说明索引影响连线；不要前插或重排已有默认项。最新隐藏耗材说明追加在 home 数组末尾，避免改变原条目 ID/target。新增自定义项不自动绑定手机元素。
- 公开查看无需密码，编辑使用服务器校验及约 12 小时 HttpOnly 会话，具备来源和版本校验。说明按页面保存，不是按型号或用户保存；编辑操作会影响其他访问者。
- 凭据只从受保护的本机配置或 Cloudflare Secrets 获取；不在本文件记录明文密码、Cookie、摘要或签名密钥，不将私有记录/备份复制到交接文档或版本库。`.dev.vars`、`.local/`、`.wrangler/`、测试产物和 dist 按现有 ignore 规则保留。
- 本项目只使用 Worker `bottle-washer`、D1 `Bottle-Washer-notes` 和 DB/ASSETS 绑定；同账号其他 Worker、D1、旧 Pages 不是可复用的发布目标。GitHub Actions 仅检查，不生成 Pages、不自动部署。以后发布仍须得到新的明确指令，已发布一次不构成持续自动发布授权。

## 环境、命令与验证证据

新环境需要 Node 22+、npm 10+；安装方式为 `npm ci --ignore-scripts`，因为导入项目的安装/平台脚本不适用于独立预览。此命令仅供以后获准准备环境时使用，本轮未运行。浏览器测试依赖可用 Chrome 和隔离上下文；macOS 启动须满足已有 Chrome launch guard 的桌面服务权限要求，不使用关闭 Chrome sandbox 等绕过方法。

### 常用运行和检查命令

以下命令均在上述工程根目录执行。APP_URL 为站点根地址，不含 hash。

```sh
# 纯 Demo 预览；固定历史测试端口，端口占用时先确认占用者
npm run dev -- --port 5185 --strictPort

# 构建与生产预览（会改写忽略的 dist）
npm run build
npm run preview -- --port 5185 --strictPort

# 客户端类型、演示逻辑与隔离的 Worker/数据库测试
npm run type:check:client
npm run test:demo
npm run test:worker

# 依赖运行中的 Vite：滤芯测试包含开发模块导入，不可直接指向生产站点
APP_URL=http://127.0.0.1:5185/ npm run test:softener:e2e
APP_URL=http://127.0.0.1:5185/ node tests/required-storage.e2e.mjs
APP_URL=http://127.0.0.1:5185/ npm run test:modes:e2e
APP_URL=http://127.0.0.1:5185/ npm run test:models:e2e

# 按改动选用，不必每次无差别全跑
APP_URL=http://127.0.0.1:5185/ node tests/device-controls.e2e.mjs
APP_URL=http://127.0.0.1:5185/ node tests/standalone-layout.e2e.mjs
APP_URL=http://127.0.0.1:5185/ npm run test:preview:e2e
APP_URL=http://127.0.0.1:5185/ npm run test:app:e2e
```

完整本地说明 API 需另开终端运行 `npm run dev:cloud`（8787），Vite 代理 `/api/notes`；新环境还需本地 D1 初始化及本机开发凭据，按 Cloudflare 文档操作。本轮未初始化或改动数据库。普通 Vite 单独运行可以体验产品，但不等于在线说明保存服务可用。

PWA 离线测试应使用生产构建预览和 `PWA_TEST=1`，不是普通开发页面。Cloudflare 发布命令为 `npm run deploy:cloudflare`，会构建、执行远程增量迁移并部署；本节仅交接命令，**不是要求执行**。

### 已有验证与本次边界

| 时间/证据 | 已知结果 | 边界 |
| --- | --- | --- |
| 2026-12-04 发布前工具输出 | 客户端类型检查通过；test:demo 54 项通过；test:worker 1 项通过；build 通过；远程迁移查询无待应用项。 | 历史工具输出未另存完整文本日志；本次没有重跑。不能拿旧 build-last.log 代替当次构建证据。 |
| 同次 [滤芯 E2E](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/tests/water-softener.e2e.mjs) | 安装/取消/保存/刷新、更换确认、失败重试、计次、提醒、型号隔离、中英文和 PC/手机布局通过。 | Dev-only 模块导入；曾因 Vite HMR 创建第二个 engine 实例导致测试误判，现捕获 UI 实际 engine URL（含时间戳）。这不是线上保存失败的证据。 |
| 同次 [保管 E2E](https://github.com/lxz9512-prog/Bottle-Washer/blob/main/tests/required-storage.e2e.mjs) | app/demo × S/P/A 全部覆盖，检查必选、1–72h、输入/加减、旧缓存、暂停编辑、机器清洁排除，通过。 | 浏览器模拟，不替代设备硬件和原生 iPhone 主屏幕验证。 |
| 2026-12-02 样式调整回归 | 模式、多型号、类型及构建通过；检查蓝色选中态/开关/说明操作色和侧栏切换后舞台居中。 | 记录在本对话工具输出，截图在 [theme 证据目录](</Users/lute/Documents/ChatGPT/BW05S清洗机 2/BW05S-Bottle-Washer/tests/artifacts/theme>)；截图存在不单独证明全部测试通过。 |
| 2026-12-04 线上功能冒烟 | 最新构建、蓝色外壳、隐藏耗材、手机无控制台、必选 1h 保管、滤芯安装/刷新/重置与列表同步通过。 | 当次 Chrome 桌面及 390px 模拟；本机忽略的 `.local/verify-softener-blue-live.mjs` 是复现脚本，见 [发布截图](</Users/lute/Documents/ChatGPT/BW05S清洗机 2/BW05S-Bottle-Washer/tests/artifacts/release>)。不是原生 iOS 实测。 |
| 2026-12-04 在线说明记录 | 13 页核验，向 home 追加 2 项更新规则，保留用户原说明与 ID。 | 原记录仅保存在本机忽略的 `.local/`，未复制备份正文；发布脚本会写线上，不是只读测试。 |
| 2026-12-11 本次只读核查 | 线上首页 HTTP 200，入口 `./assets/index-DdT3ayyT.js` 与已有本地 dist 相同；home（5 项）和 water-softener（3 项）公开 GET 均 200，返回内容与发布记录相同。 | 只抽查两页；未登录、未测试保存、未查询管理端部署版本、未重新执行前端 JS、未检查每个缓存资源。 |

证据入口：版本化测试在 [tests](https://github.com/lxz9512-prog/Bottle-Washer/tree/main/tests)；规则与实现历史通过 `git show 34e3e84`、`git show 5b3498b`、`git show 6461ca5` 查阅；本机 `.local/post-softener-blue-release.json` 的记录时间为 2026-12-04 17:29:39 +08:00，作为受保护的发布记录按需查阅，勿输出正文或提交。`.local/build-last.log` 时间为 11 月 24 日，早于最新发布。

说明编辑类浏览器脚本可能真实写入目标 API，即使名称带 check 或 ui。特别是本机 publish/update/release-notes 类脚本不可因“核验”而直接重跑；Cloudflare 说明增删测试应指向隔离的本地服务。`npm run test:worker` 使用隔离 Miniflare D1，与线上不同。

## Git 与必须保护的现有内容

整理开始时的只读快照如下；这段保留核查来源，不代表下述授权同步后的远端状态：

- 当前分支 `main`，HEAD 为 `34e3e84e12b51ebbf724a47fa00793e4c93d0f5d`。
- origin 为 [GitHub Bottle-Washer 仓库](https://github.com/lxz9512-prog/Bottle-Washer.git)。本地跟踪及本次 `git ls-remote origin refs/heads/main` 均返回 `5b3498b882643d7e2ac4cbb1d7dc761e3cffd8bd`；main ahead 1，无已知远端新增提交。本轮没有 fetch、push 或更新任何 ref。
- 已跟踪文件的工作区差异、暂存差异均为空；不存在仍待提交的滤芯/配色/保管源码，它们已经在 HEAD 内。历史支线保持原状，没有切分支或合并。
- 唯一未跟踪目录为 [output/ux/softener-installation](</Users/lute/Documents/ChatGPT/BW05S清洗机 2/BW05S-Bottle-Washer/output/ux/softener-installation>)：3 张 UX 图、2 份生成记录、2 个 ZIP。来源为先前本任务的方案图生成，分别是 `01-entry-and-selection.png`、`02-status-and-replacement.png`、`03-settings-entry-states.png`、`generation-notes.txt`、`generation-notes-03.txt`、`softener-installation-ux.zip`、`softener-installation-ux-v2.zip`。第三张为较早入口构想，不能用它覆盖最终方案一的真实入口；资料仍应保留，不擅自删除、打包提交或拿去部署。
- 上层仓库还显示其自己的 `.DS_Store`、整个子工程、output 以及 prd-v1.3-supplement 为未跟踪内容；它们不属于本次工程改动，来源/所属任务未确认，本轮不检查内容或处理。
- 交接文档现已纳入独立 Git 提交；正文整理及同步未修改功能源码，其余既有工作区内容保持原样。`.local/`、dist、node_modules、测试截图等被忽略的本机文件不会出现在普通 status 中，不能将其误当作不存在或可清理。

## 已复现问题、限制与后续优先级

本次没有新发现可确认的运行时故障，也没有继续实现中的功能分支。以下事项不应被写成已解决或已验证：

| 优先级 / 事项 | 现状、前置条件 | 下一步与完成判据 |
| --- | --- | --- |
| 已完成：Git 同步差异 | 原先远端 main 落后已发布代码 1 个提交；用户另行授权“传到Git”后同步，原始只读快照保留在上一节。 | 同步核验以实际远端 main 与本地 HEAD 相等为准。后续如再产生差异，重新核对再按授权处理；不因推送自动部署。 |
| P1：iPhone 主屏幕安全区 | 历史已报告顶部/底部留白，代码已处理布局视口、安全区与键盘；原生 iPhone Air/当前 iOS 的最终表现未确认。需真机、HTTPS、主屏幕启动，并记录 iOS、安装/缓存状态。 | 验证模式选择、运行、设置、耗材及浮窗；覆盖冷启动、后台回来、旋转、键盘收起和版本更新。完成判据为无重复上下留白、底部动作不被手势区遮挡，并附设备与版本证据。 |
| P2：Git 提交钩子缺失目标 | `.githooks/pre-commit` → npm precommit → `scripts/hooks/run-precommit.js`，但目标文件不存在，启用该自定义钩子后会失败。本次 core.hooksPath 未配置，默认 .git/hooks/pre-commit 也不存在，当前未启用提交钩子。结论来自静态核查，本轮未执行钩子。 | 后续获准维护工具链时决定恢复脚本还是调整钩子，启用前复核 hooks 配置。完成判据为按约定启用后提交检查可正常运行，且不静默跳过必要验证；本轮不改 hook 配置。 |
| P2：生产回归证据可移植性 | 最新线上冒烟和说明发布助手在忽略的 `.local/`，新机器不会自动获得；没有当次完整持久化测试日志。 | 如要长期维护，获准后将无凭据、只读/隔离的回归逻辑整理进版本控制，并明确会写数据的脚本边界。完成判据为新环境按文档复现，日志标明提交/时间/地址，不包含密码或用户说明正文。 |
| P2：产品资料与旧文档 | P/A 图与强力洗参数未确认；AGENTS/README 部分外观描述与最新需求不一致。软水 60 次、HEPA 360 次等是当前演示口径，未取得硬件实测依据。 | 产品方提供素材/规格或授权统一说明后再改。完成判据为型号映射、UI/文档/测试一致，且不把演示参数宣称为已确认硬件能力。 |
| 按需：当前外部环境 | 12 月 11 日已验证 Cloudflare CLI 可部署；说明编辑凭据/会话当前有效性、Chrome 当前安装状态、CI 对最新 HEAD 的结果仍未确认；本次推送后的 GitHub CI 结果尚未核验，不能把历史本地通过等同于当前 CI 通过。未发现必须靠外部输入才能继续写交接的阻塞。 | 在后续相应操作获授权时检查各自前提；只读 HTTP 可达不代表具备部署或说明编辑权限。 |

PWA 注册/离线机制已在生产代码中实现，但真实设备是否安装和新版本激活情况仍需现场确认；Demo 的 JS 时钟不是硬件时钟，不能据此保证系统杀进程、长时间挂起或真实设备断连后的行为。不要把模拟异常和浏览器回归扩大解释为真实设备/网络/安全认证。

## 交接后重新发布记录（2026-12-11）

用户另行发出“发布更新”后，核实源码仍为 `34e3e84`，无新增功能差异，执行 `npm run build` 和 `npx wrangler deploy --config wrangler.jsonc`，成功原样重新发布至现有专属 Worker。构建保留既有第三方 use-client/sourcemap、模块类型及包体积提示，没有新增构建失败；没有重新跑功能测试或应用迁移，没有提交/推送代码。

发布结果和核验边界见上方“已发布”状态：CLI 报告无更新静态资源，线上入口 JS/CSS 与本次构建逐字节相同，全部 13 页公开说明的内容与 revision 指纹均保持不变。仅进行 HTTP/资源核验，未重新执行浏览器或原生 iPhone 回归。该次重新发布没有提交文档；后续用户已明确授权将本文提交到 Git，原有未跟踪图稿继续保持原状。

## Git 同步记录（2026-12-11）

用户明确要求“传到Git”后，核对实际远端 main 仍为 `5b3498b`，仅将根目录 HANDOFF.md 新增到独立文档提交，再通过正常快进推送将既有功能提交 `34e3e84` 和文档提交同步到 origin/main。未强制推送、未改写历史，也未加入 output 图稿、私有配置或本机证据。当前分支与最新文档提交号以 Git 为准；同步完成后须确认实际远端 main 与本地 HEAD 一致。

正文源码链接已改为仓库网页链接，便于 GitHub 阅读；明确标为本机的截图和 UX 图稿链接不会因此上传，其来源和访问边界保持不变。本次仅同步源码仓库，不再次部署、不迁移、不安装依赖、不更改线上交互说明。
