# Changelog

本文件记录 dsh-memory 的版本变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Changed

- **核对 dsh 0.2.2-rc.3 / rc.4（npm `next`；`latest` 仍 0.2.2-rc.1）**：devDependencies 对齐 `0.2.2-rc.4`，
  **运行时代码无任何改动**。核对依据：
  - 五个依赖包中 **4 个 d.ts 逐字相同**（dsh-tools / dsh-agent / dsh-session / dsh-system-prompt，
    含 events/contracts/types 子文件）；**dsh-llm 仅 `error.d.ts` 新增一个错误码成员**
    `CONTENT_REFUSED`（rc.4「优化模型异常响应」），本插件不枚举该联合类型，`grep` 零引用。
  - 宿主 `evaluatePluginCompatibility()` 与 `satisfies(..., { includePrerelease: true })` 与 rc.2 逐字一致。
  - 五个包的 `peerDependencies` 键集合完全一致，只有版本字符串变化（cordis 仍 `~4.1.0`）。
  - 发布说明：rc.3 新增实验性「DeepSeek 会话导入」插件 + Windows 桌面更新修复；rc.4 修模型异常响应与
    LiveShare 桌面分享——均与本插件无关。
- peer 范围仍为 `>=0.2.0-rc.2 <0.2.3-0`（`includePrerelease` 下涵盖 rc.4，仍拒绝 0.2.3-rc.1）。
- 验证：rc.4 依赖树下 `tsc` 零错误、全量 **262 例**通过（守卫用例确认 devDeps 与运行时一致）。
- 本次只动 `devDependencies`，**不影响发布产物**（`files` 与 `peerDependencies` 未变），因此不单独发版。

## [0.5.0] — 2026-12-08

### Changed

- **自动 git 提交默认关闭（不兼容变更：依赖自动提交的用户需显式 `git.enabled: true`）**：
  `DEFAULT_CONFIG.git.enabled` 与出厂 `cordis.patch.yml` 都改为 `false`。默认配置下插件**不再
  `git init` 记忆根、也不再自动提交**，所以全新安装不会再冒出 `dsh-memory: …` 提交。
  `git.autoCommit` 仍默认 `task-end`（两级开关：启用后节奏与以前完全一致，可选 `off` / `task-end` /
  `immediate`）；`git.autoPush` 仍恒为 `false`。开启方式：

  ```yaml
  - id: memory
    config:
      git: { enabled: true }        # 可选 autoCommit: task-end | immediate
  ```

- **显式路径不受影响**：`memory_sync` 工具（提交 / fetch / rebase，`push=true` 才推）与
  `AutoCommitter.commitNow` 在 `git.enabled=false` 时照常工作，只是不会再被自动触发；已补回归用例
  （`test/sync.test.ts`：`git.enabled=false` 时 `memory_sync` 仍提交）。
- 文档同步：README「它做什么 / 常用配置」与 `docs/DESIGN.md` 的 D6 决策、风险表、里程碑均标注
  “默认关闭，启用后 `task-end`”。

## [0.4.2] — 2026-11-12

### Added

- **适配 dsh 0.2.2-rc.2**（npm 的 `next` 标签；`latest` 仍是 rc.1）：devDependencies 对齐 rc.2，
  并补装它新要求的宿主 peer 包（`dsh-error`、`dsh-session-projection`、`dsh-workspace`、`dsh-util-values`）。
  缺 `dsh-error` 时，rc.2 的 `dsh-llm` 在测试环境里会直接 `ERR_MODULE_NOT_FOUND`。
- **API 面核实（rc.1 → rc.2），均不影响本插件**：
  - `dsh-tools`：`checkGuards()` 返回类型由 `string` 改为 `ToolGuardDenial`（本插件不实现 ToolGuard）。
  - `dsh-agent`：`Scope.enter(agent)` 去掉 owner 参数，移除 `parentAgent` / `isOwnedBy` / `roots()`
    （本插件只用事件载荷里的 `agent.session`，不用所有权 API）。
  - `dsh-session`：新增批量 `append(inputs[])` 与 `SessionEventInput`（增量）。
  - `dsh-llm`：`LlmError` 的 code 收窄为 `BuiltinLlmFailureCode`，新增 `fromFailure()`（本插件不构造 LlmError）。
  - `dsh-system-prompt`：仅 token 预算常量增减，`section()` 签名未变。
- peer 范围**不变**：`>=0.2.0-rc.2 <0.2.3-0`。在宿主的 `includePrerelease` 语义下它已涵盖 0.2.2-rc.2，
  守卫用例继续验证 `0.2.3-rc.1` 被拒绝。
- 验证：rc.2 依赖树下 `tsc` 零错误、全量 **262 例**通过。

## [0.4.1] — 2026-11-06

### Added

- **支持 dsh 0.2.2-rc.1（整个 0.2.2 版本线）**：peer 上界 `<0.2.2` → **`<0.2.3-0`**；
  `@deepseek-ai/cordis` peer 改为 `>=4.0.4 <4.2.0-0`（0.2.0/0.2.1 宿主是 4.0.4，0.2.2 宿主是 4.1.0）。
  上界写成 `-0` 不是笔误：宿主求值器用 `includePrerelease: true`，`<0.2.3` 会把 **0.2.3-rc.1**
  也算进来（未核实版本），`<0.2.3-0` 才是"到 0.2.2 为止"的精确边界。
  顺带修正一个认知：旧上界 `<0.2.2` 在 `includePrerelease` 下**本来就 admits 0.2.2-rc.1**，
  所以 v0.4.0 在 0.2.2-rc.1 上是"能加载但没核实"；本版把它变成明确的、经核实的支持。
- 兼容性核实（在 0.2.2-rc.1 + cordis 4.1.0 的真实依赖树上）：
  `tsc` 零错误、全量测试通过；宿主的 `evaluatePluginCompatibility()` 与 bundle 跳过逻辑
  与 0.2.1-rc.2 **逐字一致**；我们依赖的 7 个事件（agent/pre-step、agent/created、
  agent/turn-stopping、agent/request-error、session/created、session/disposed、tools/result）、
  `systemPrompt.section()`、消息 source 的 merge-extensible 语义均未变。
- API 面新增（均为增量，不影响既有调用）：`PromptPresentation`（`PromptAssembly` 现继承它）、
  `projectToolSchema()`、`TurnBoundaryProjection`。

### Changed

- devDependencies 对齐 `0.2.2-rc.1` / `cordis ~4.1.0`，让类型检查与测试跑在目标宿主上。

## [0.4.0] — 2026-11-03

### Added

- **文本视图一致性语义与水位（DESIGN §5.3.1）。** 导出仍是写路径上的同步全量快照，但现在每次**完全成功**
  的导出都在 `meta.last_export` 记 `{ at, records, maxUpdatedAt }`：
  - `memory_stats` 每库多一行 `text view: up to date (…)`；库比文本视图新时改为
    `⚠️ text view may lag: N record(s) written after the last successful export`。此前这个偏差只存在于日志里，
    用户无从判断。
  - bootstrap 从文本视图导入（fresh clone）时补种水位；非空但无水位（旧版本升级）保持未标记并如实报告。
- **`rebuild` 的护栏：不再删除本机从未导出的记录。** `updated_at` 晚于水位（或无水位）的记录会被保留、
  列进 `keptUnexported` 并给出补救路径，而不是当成"盘上已删除"清理掉；`memory_reindex` 新增
  `force: true` 作为唯一越过护栏的入口。`memory_sync` 的自动重建**永不 force**。
  此前"导出失败 → 重建"会让一次瞬时失败变成永久丢失，且只有代码注释知道这件事。

### Added（2026-11 记录生命周期：pinned）

- **`pinned`（schema v6）**：`memory_save({ pin: true })` 把一条记录钉住——**免置信度衰减、免自动归档**，
  召回时 `freshness` 不低于 0.6（只刷新下限，不是加分）；矛盾检测照常标记，退役仍需显式 `memory_forget`。
  每根每层上限 20 条，超额时**拒绝 pin 但保留写入**并提示先 unpin。
- 迁移：`records` 新增 `pinned INTEGER NOT NULL DEFAULT 0`（旧库 `ALTER TABLE` 原地升级，新库直接建模）；
  frontmatter 增加 `pinned: true` 并参与导出/导入往返，`rebuild` 后不丢。
- `memory_stats` 的 records 行新增 `pinned N`（仅在有钉住记录时出现）。

### Added（2026-11 召回形状与花费可见性）

- **`recall.maxBodyChars`（默认 220）**：单条命中保留的正文长度从写死常量变成配置。实测 117 条记录里
  89 条（76%）正文超过 220 字符，也就是说多数教训进上下文时被截断；调大它需要同时看 `budgetTokens`。
- **`recall.quota`（默认关闭）**：可选的两级配额——`globalMinTokens` 给全局根源记录保底、
  `projectMaxTokens` 封顶项目记录，剩余预算仍按分数竞争。`globalMinTokens + projectMaxTokens >
  budgetTokens` 在配置解析期被 clamp，写坏的数不会撑破包预算。默认 0 时行为与历史完全一致。
- **`semantic.maxTokensPerDay`（默认 200k，0 = 不限）+ embedding 记账**：此前 embedding 是唯一
  没有日预算、没有 token 记账的付费路径。现在按 UTC 日记入 `meta['embed_spend:<日>']`，
  耗尽后召回降级为词法、全量回填按剩余额度截断。
- **`memory_stats` 新增 `spend <YYYY-MM>` 行**：每个库一行给出当月蒸馏（tok / 次数）与 embedding 花费，
  「这个月记忆层花了多少 token」不必再翻两个库的日志。

### Changed

- `rebuildScope()` 的签名变为 `(db, scope, fts5, options?: { force?: boolean })`，返回值新增
  `keptUnexported: string[]`（内部 API，工具层已同步）。

## [0.3.2] — 2026-10-19

> **兼容性修复**：dsh **0.2.1** 起本插件不再被跳过。0.2.0 仍兼容，升级是安全的。

### Fixed

- **peer 锚点由精确版本改为范围，0.2.1-rc.2 宿主不再跳过本插件。**
  0.1.7 时代 peer 改为精确值（`"@deepseek-ai/dsh-agent": "0.2.0-rc.2"`），跨 rc 即失效；
  而 dsh 0.2.1 的加载器在 peer 不匹配时**直接跳过整个 bundle**，表现为**记忆功能静默消失**
  ——启动时只有一行 stderr：

  ```
  dsh: skipping profile bundle "dsh-memory": Plugin dsh-memory@0.3.1 is incompatible
      with dsh 0.2.1-rc.2: requirements {"@deepseek-ai/dsh-agent":"0.2.0-rc.2", …}
  ```

  现改为 `>=0.2.0-rc.2 <0.2.2`（5 个 dsh peer）。**上界取 `<0.2.2` 而非 `<0.3.0>`**：只声明
  **实际验证过**的范围 —— 0.2.0→0.2.1 就改过安装机制，声称 0.2.x 全兼容没有依据。
  用宿主自己的 `evaluatePluginCompatibility()` 实测：0.2.0-rc.2 / 0.2.1-rc.1 / 0.2.1-rc.2 /
  0.2.1 全部兼容，0.2.2 拒绝。

### Changed

- **`peer anchors track the installed dsh runtime` 测试改为「范围必须覆盖运行时」。**
  它原本断言 peer **精确等于**运行时版本，正是把上面那个失效模式固化了 —— 改成范围后该断言
  必然失败。新断言保留原意（锚点写错会导致插件下线），并附一个**自足的版本比较器**
  （本仓无 `semver` 依赖，不为两个范围形态引入新依赖）。

## [0.2.0] — 2026-09-24

> **破坏性变更**：本版适配 **dsh 0.1.7-rc.1**，插件与宿主必须**一起**升级。
> 若你暂时不想动宿主，请留在 **v0.1.1**。升级步骤见 [UPGRADE.md](UPGRADE.md)。

### Changed

- **peer 锚点由区间改为精确版本。** 0.1.5 时期是 `^0.1.5-rc.1`（rc 之间可互换），
  0.1.7 的 peer 改为精确值（如 `"@deepseek-ai/dsh-agent": "0.1.7-rc.1"`，无 `^`）。
  本插件随之精确锚定到 `0.1.7-rc.1`（含 `cordis ~4.0.4` 与 0.1.7 新增的 peer 集），
  **不能再跨 rc 混用**。
- **注入消息改用生产者自有 kind。** dsh 0.1.7 移除了共享的 catch-all `plugin` kind，且
  **session 格式 v4 直接拒绝** `kind: 'plugin'`（源码注释：*refuses retired plugin
  wrappers*）。旧实现在 0.1.7 上会导致 `SessionFormatError: format v4 message requires a
  producer-owned source kind`，表现为**记忆召回静默失效**（消息无法落盘）。
  现按官方范例（`dsh-tools` 的 `tool-registry`）在 `src/message-source.ts` 做
  module augmentation 声明自有 kind `'dsh-memory'`，并交叉 `ContextFormed` 以保留
  `form: 'notice'` + `summary`（渲染层靠这对字段把召回包折叠成一行 notice）。
- `agent/created` 处理器显式标注返回 `undefined`：0.1.7 把该处理器的返回类型收窄为
  `Promise<undefined> | undefined`，裸 `void` 不再通过类型检查。

### Fixed

- **`isMemoryMessage` 同时识别两代消息形状**（`{kind:'dsh-memory'}` 与旧
  `{kind:'plugin', plugin:'dsh-memory'}`）。迁移前的会话日志里存的是旧形状，
  只认新形状会把**旧召回包当成查询文本再次摄入**，使记忆库**自我强化**。
  为该语义补了断言：新形状 ✓、旧形状 ✓、仅 `plugin` 无 `kind` ✗、他人 kind ✗。

### Added

- `UPGRADE.md`：跨宿主版本的升级指引与版本轴速查表，并随包发布
  （`package.json` 的 `files` 已加入）。
- `src/message-source.ts`：自有 source kind 的声明模块。
- 测试：`buildQuery` 的跳过逻辑补一条**新形状**用例，确保两代形状都不会被当作查询文本。

## [0.3.0] — 2026-09-30

一轮针对"自评 17 项劣势"的全面优化。三大主题：学习质量、门禁可用性、安全与运维。

### Added

- **pending 按「被使用」晋升**（`promoteByUse`）：蒸馏候选进 pending 是设计（§7 未审核不当事实），
  但此前没有出口——本机实测淤积到 55/94。现在：`times_recalled ≥ learn.promoteAfterRecalls`（默认 3）
  且 `成功/(成功+失败) ≥ learn.promoteMinSuccessRatio`（默认 0.5）→ 升为 active，由惰性巩固执行并报告。
  **真实语料实测：pending 38 → 33、active 56 → 61**（晋升的 5 条均有明确使用证据）。
- **门禁可用性**：`eval.autoFreezeBaseline`（默认 false）+ `eval.proposeFreezeAfterTasks`（默认 5）。
  未冻结基线时，`memory_stats` 明确给出可复制的冻结命令与"还差多少任务指标"（此前只能输出 UNKNOWN）。
- **晋升闭环被消费**：`memory_consolidate({ acceptProposal })` 真正把技能草稿落到
  `~/.dsh/skills/<name>/SKILL.md`（人工审批保留；覆盖需 `overwrite`；技能名限 `[a-z0-9-]`）。
- **批量遗忘**：`memory_forget` 支持 `query` / `layer` / `olderThanDays`，**默认 dry-run**（先列清单再执行）。
- **跨进程协调**：导出+提交加文件锁（`git.lockTimeoutMs`，陈旧锁可抢占），解决 nvim-tui 与 web
  同时写同一记忆根的隐患。
- **版本化诊断**：仓库忽略 `.dsh/` 时明确告警"记忆未纳入 git（无克隆重建、无归档恢复）"——
  该承诺此前是静默失效的。
- **健康度行**：每个记忆根每进程一次，输出记录分布与 pending 占比（≥50% 给出处置提示）。
- **CI**：GitHub Actions（Node 22.19 / 24 矩阵跑 `typecheck` + 全量测试）。
- **L5 写入通道**：`memory_save({ layer: 'profile', profileFile })` 可写 `conventions.md` 等命名文件。

### Changed

- **归因按时序定位**（`applyOutcome(..., { maxStep })`）：过去"本轮失败"会把该轮所有注入记为失败，
  包括失败之后才注入、模型根本没看到的记忆；现在以最早失败信号的 step 为高水位。
- **召回查询改为最新优先**：此前按到达顺序取前 2000 字符，长回合会被最早说的话主导。
- 脱敏补 **JWT** 与**高熵长串**启发式（保留 git SHA 与普通标识符）。
- 每个配置旋钮都写进随包发布的 `cordis.patch.yml` 注释；`.gitignore` 排除其它插件的运行数据。

### Fixed（对抗性审查回归，2026-09-30）

一轮"已确认并复现"的缺陷修复，每条都先补**会失败的回归测试**再修：

- **归因高水位在真实路径上是空转的**：`tools/result` 与 `agent/request-error` 写信号时不带 `step`，
  `failureSteps` 恒为空 → `applyOutcome` 不加 `step <= ?`（"失败之后才注入的记忆被记为失败"仍然存在）。
  现在 `agent/pre-step` 把当前 step 记进 `SessionState`，两类信号都从那里取；高水位只取**硬失败**
  （工具失败/返工/请求错误）的最早 step，`user-correction` 不再把它压回 step 1（那是"少归因"的另一半）。
- **`memory_forget({ olderThanDays: 0 })` 会归档整库**：`0`/负数/NaN 现在一律视为"未提供"，
  不构成判据也不加时间条件，仍受"至少一个判据"守卫。
- **自动冻结没有质量门**：新增 `eval.autoFreezeMinSuccessRate`（默认 0.5）与 `eval.autoFreezeMaxRework`
  （默认 3）；窗口不健康则**不落盘**、只 `log('info')` 说明，`memory_stats` 也不再承诺"下次自动冻结"。
  （真机库里已存在的那条糟糕快照需要人工决定是否删除，插件不动真机数据。）
- **`learn.promoteAfterRecalls` / `promoteMinSuccessRatio` 是死配置**：两个 `consolidate()` 调用点
  （工具 + 惰性巩固）现在从 config 传入；`test/patch.test.ts` 增加"关键旋钮必须被 src 引用"的断言，
  防止再出现"写在 patch 注释里但没人读"。
- **置信度重算不受 `maxStep` 约束**：重算只针对本次真正 bump 过的 `record_id`，被豁免的记录
  confidence 与计数完全不变。
- **提交内导出在 store 未打开时静默 no-op**：导出前先 `registry.open(scope)`；导出返回 `false` 时 `warn`
  （含 scope 与原因）——pre-sync 检查点与 session 结束这两条路径都曾命中。
- 同类小缺陷：空库首开会 latch 掉健康度行；`isGitIgnored` 把"探测失败"当成"未被忽略"（新增 `unknown`）；
  `installSkillDraft` 的符号链接可写到 `skills/` 之外（改为 realpath 包含性判断）；提交锁加同主机
  存活检查 + 阶段边界心跳，`acquireCommitLock(root, undefined)` 不再死循环（回落默认值）；
  `renderReport` 补渲染 `promotedByUse`；`profileFilePath` 自己校验名字白名单；`promoteByUse` 归一负计数；
  高熵脱敏豁免带词边界的长标识符；`skillNameOf` 解析 YAML 引号与行尾注释。

### Verified

- `npm test` **全量测试全绿**（`node --test test/*.test.ts`，本文件不写死用例数——写死的数字会立刻过期）；
  `tsc` 零错误。
- **真机验证**（宿主 dsh 0.2.0-rc.2，nvim-tui e2e，人为构造一个忽略 `.dsh/` 的仓库）：
  ```
  memory: /private/tmp/…/.dsh/memory is git-ignored in this repository — project memory is machine-local …
  memory: global store — 94 records (39 active / 55 pending), 59% pending — mostly unvetted candidates: …
  memory: injected 4 record(s) (~598 tok) …  → 模型据 memory_stats 回答"积累 5 个任务指标后可冻结基线"
  ```
- 真实语料上的晋升演练（复制真实库）：dry-run 零改动，正式巩固只晋升 5 条"被用过"的记录。

### Notes

- 仍未做的事：ANN 索引（数万条规模才需要）、文本视图只存证据的"类型×次数"而非细节（刻意取舍，
  避免把原始输出推进 git）、以及多宿主并发下的会话级覆盖不持久（`memory_config` 仅当次进程有效）。
- 已准备好但**未发布 tag**：v0.3.0 待明确指示后打标签。

## [0.3.1] — 2026-09-30

### Added

- **坏基线的检测与可选自愈**（回应"如果有错误的基线，插件能不能自己修复？"）。
  上一版给自动冻结加了质量门，但**只对"即将冻结的窗口"生效**：一条**已经**冻在表里的坏基线
  （真机实测 `success_rate 0.122 / avg_rework 6.12`）既没有检测、也没有修复路径——幂等设计规定
  "已有快照绝不重冻"，于是门禁永远拿它当基准，真实退化读成 PASS（橡皮图章）。现在分两层处理：
  - **检测（始终生效，只报警）**：`memory_stats` 用**同一条质量门判据**（`eval.autoFreezeMinSuccessRate`
    默认 0.5、`eval.autoFreezeMaxRework` 默认 3；**null 视为不达标**——"没有数据"不是"健康"的证据）
    复核**已存在的快照**，不达标就打印 `⚠ the frozen baseline itself is UNHEALTHY`，列出实际值与阈值、
    说明"门禁拿它比较，verdict 不可信"，并给出可复制的补救命令
    `memory_stats({ setBaseline: true, baselineReason: "…" })` 与自动修复旋钮名。
    快照**过旧**（早于 `eval.windowDays` 的 3 倍，`STALE_BASELINE_WINDOW_MULTIPLE`）另给一行提示，
    与"不健康"分开：旧≠坏。
  - **自愈（默认关闭）**：新增 `eval.autoRepairUnhealthyBaseline`（默认 `false`）。打开后，仅当
    **①已有快照不健康 ②当前窗口通过同一条质量门 ③当前窗口任务指标数 ≥ `eval.proposeFreezeAfterTasks`**
    三条同时成立，才**替换**该快照（`DELETE` 旧行 + 写入新快照，同一事务；`note` 写明
    `auto-repair: replaced an unhealthy baseline (was success X / rework Y)`，并 `log('info')` 留痕）。
    任一条件不满足则不动：当前窗口不健康时**明确拒绝**并把原因写进日志与报告（绝不用一个坏窗口
    盖掉另一个坏窗口）；子代理调用 `memory_stats` 同样不会触发写入（沿用 `resolver.mayWrite` 守卫）。

### Notes

- 新增测试 8 例（红→绿）：坏基线+修复关只报警不改写、坏基线+修复开+当前窗口健康则替换且
  `note`/日志可追溯、当前窗口不健康则拒绝且日志写明原因、好基线不被无谓替换、数据不足时不替换、
  子代理零写入、过旧提示与不健康不混淆、以及 `assessBaselineHealth` 的 null 判据。

## [0.2.3] — 2026-09-30

### Changed

- **适配 dsh `0.2.0-rc.2`**：peerDependencies / devDependencies 精确锚定 `0.2.0-rc.1` → `0.2.0-rc.2`。
- **新增来源类型的刻意处理**：rc.2 给 `MessageSourceMap` 增加了 `user-question-reply`
  （问题工具的作答，载荷是 `callId` + `outcome` 的结构化结果）。其文本是"选项 token"而非用户的
  任务陈述，因此**不再参与召回查询**（`NON_TASK_SOURCES` / `isTaskBearing`）：否则一个光秃秃的
  `B` 会稀释由真实任务文本构造的查询。消息内容本身不受影响，仍完整落在会话里。

### Verified

- `0.2.0-rc.1` → `0.2.0-rc.2` API 面逐包比对：五个直接依赖**只差 package.json 版本号**；
  `dsh-llm/lib/typert.host.js` 的 2 行差异即上面那个新增来源类型（生成的类型注册表）。
  → 除该来源类型外**无 API 变化**。
- **真机验证**（宿主 0.2.0-rc.2，nvim-tui e2e）：插件未被 peer 门禁跳过、
  `memory: ready`、94 条真实语料引导导入、**自动召回注入 4 条 / 572 tok**（即 rc.2 的会话格式
  仍接受本插件自定义的 `source.kind = 'dsh-memory'`）、模型调用 `memory_search` 命中 7 条、
  会话指标落账。
- `npm test` 179 例全绿（召回查询用例新增"结构化来源不参与查询"的断言）。

### Notes

- 同 profile 的 `dsh-chat-interaction@0.1.8` 仍被门禁跳过：它声明的是
  `^0.1.5-rc.1 || ^0.1.7-rc.1 || ^0.1.7-rc.2`，未覆盖 `0.2.x`。
- 未打 tag（按约定：版本发布等待明确指示）。

## [0.2.2] — 2026-09-29

### Changed

- **适配 dsh `0.2.0-rc.1`**：peerDependencies / devDependencies 由 `0.1.7-rc.2` 精确锚定升级为
  `0.2.0-rc.1`（rc.2 起的 peer 门禁会**跳过**锚定不符的 bundle，不升级即等于插件不加载）。
  **无需改代码**：本版本只改锚定与文档。

### Verified

- `0.1.7-rc.2` → `0.2.0-rc.1` API 面逐包比对（解包 tarball 做差异）：
  `dsh-llm` / `dsh-tools` / `dsh-system-prompt` / `dsh-agent` **只差 package.json 版本号**；
  `dsh-session` 唯一实质变化是**新增导出** `ToolCallRecovery`（中断工具调用修复）与
  `lib/index.js` 的相应接线。全部为新增，无破坏性变更。
- `tsc` 对 0.2.0-rc.1 类型零错误；`npm test` 179 例全绿（含 peer 锚定守卫）。
- **真机验证**（宿主 0.2.0-rc.1，nvim-tui e2e）：插件未被 peer 门禁跳过、93 条真实语料引导导入、
  自动召回注入 4 条 / 583 tok、模型连续调用 `memory_search`（命中 8 条）与 `memory_stats`
  （93 条 / active 38 / pending 55 / 门禁 verdict UNKNOWN）、会话指标落账。

### Notes

- 同 profile 的 `dsh-chat-interaction@0.1.6` 在该宿主下被门禁跳过（其 peer 声明为
  `^0.1.5-rc.1 || ^0.1.7-rc.1`，未覆盖 0.2.x）。需要它的话要么升到声明 0.2.x 的版本，
  要么 `dsh plugin allow-version` 显式豁免。
- 观察（非本版本问题）：本机记忆库 93 条里 **pending 55 条**——蒸馏产物按设计进 pending（§7 仅提示），
  但除"复现提升"外没有自动晋升通道，长期会让 pending 占比偏高。召回不受影响（active+pending 都可搜），
  但值得后续做一次"复现 N 次后自动晋升"或把 pending 纳入巩固的晋升候选。

## [0.2.1] — 2026-09-28

### Changed

- **适配 dsh `0.1.7-rc.2`**：peerDependencies / devDependencies 由 `0.1.7-rc.1` 精确锚定升级为
  `0.1.7-rc.2`。

### Verified

- rc.1 → rc.2 的 API 面**逐包比对**（解包两个版本的 tarball 做差异）：`dsh-llm` 新增
  `projectToolUpdates()` / `ProjectedToolUpdates`；`dsh-tools` 的工具定义新增可选 `displayReason`
  （`PreToolDecision.ask` 的本地化审批文案，本插件不产出该决策，故不适用）；`dsh-session` 新增
  `toolHistory()` 与 `ToolHistory` 投影；`dsh-system-prompt` / `dsh-agent` 无 API 变化。
  **全部为新增，无破坏性变更**，本插件无需改代码。
- `tsc` 对 rc.2 类型零错误；`npm test` 178 例全绿。
- **真机验证**（宿主 dsh 0.1.7-rc.2，nvim-tui 官方 e2e 模式）：插件加载且**未被执行器跳过**，
  91 条真实语料引导导入、自动召回注入（3–4 条 / 482–590 tok）、模型真实调用 `memory_search`
  命中教训、轮次与会话收尾自动提交。

### Notes

- rc.2 新增 **peer 版本强制校验**：peer 与运行时版本不符的 bundle 会被加载器**跳过**并在启动时告警
  （可用 `dsh plugin allow-version` 显式豁免）。本插件因本次锚定升级而正常加载；同 profile 中仍锚定
  rc.1 的三个插件（`dsh-role-guard` / `dsh-spec-gate` / `dsh-test-design-gate`）在该版本下被跳过。
  新增测试 `peer anchors track the installed dsh runtime` 用于在本地捕获"升级 dsh 后忘记改锚"。
- rc.2 起默认模型改为条目配置（`agent-default-model`），不再读取全局 `settings.yaml`；
  若网关不提供内置默认模型 `deepseek-flash`，需在 profile patch 里覆盖（本机配置见
  `docs/RELEASE.md`「默认模型」一节）。

## [0.1.1] — 2026-09-17

### Fixed

- **发布阻断：`cordis.patch.yml` 缩进错误导致安装后无法启动**。新增配置项时注释块插错了层级，
  `consolidate.usageRetentionDays` / `semantic` 掉到了 `insert:` 条目级（被 loader 静默忽略），
  紧随其后的键缩进错位使 YAML 解析直接失败：

  ```
  dsh: failed to parse overlay …/cordis.patch.yml: YAMLException:
       bad indentation of a mapping entry (38:21)
  ```

  即 `v0.1.0` **不可安装**（打 tag 后从 GitHub 安装时才发现，本地测试从不解析这个文件）。
  现已修正结构并补齐此前丢失的 `sqlite.fallback` / `sqlite.maxOpenRoots` /
  `prompt.indexSummary.profileBudgetTokens`。

  处理方式：**删除并重建了 `v0.1.0` tag**（在维护分支 `release/v0.1.0` 上，只带该修复、版本号不变），
  main 分支的实现随本版本发布。两个 tag 现均验证可安装。

### Added

- `test/patch.test.ts`：用真实 YAML 解析器校验随包发布的 `cordis.patch.yml`——
  ① 能解析且结构正确（条目级只允许 `insert`/`config`，避免键掉层级被静默忽略）；
  ② 声明的每个配置键都存在于解析后的配置中（拼写错误/放错区块当场失败）；
  ③ 新旋钮确实随包发布。此类回归从此在 `npm test` 就会暴露，而不是等到安装时。

## [0.1.0] — 2026-09-14

> 该版本最初打出的 tag 带有一个发布阻断问题（`cordis.patch.yml` 缩进错误，安装后无法启动）。
> **该 tag 已删除并在维护分支 [`release/v0.1.0`](https://github.com/kovey/dsh-memory/tree/release/v0.1.0)
> 上重建**（提交 `1c9a8c1`：内容与 0.1.0 一致，仅含该修复，版本号仍为 0.1.0），
> 现已验证可安装、可启动。需要 v0.1.1 的新增修复请用 v0.1.1。

首个发布版本。分层记忆（5+1 层）+ 严格的项目/全局双库隔离 + 任务前自动召回 + 任务后持续学习。

### Added

- **分层记忆模型**：L0 工作记忆、L1 情节（JSONL 落盘）、L2 项目语义、L3 全局语义、L4 程序性（技能）、
  L5 身份/偏好；外加评估用的元层（基线快照 + 指标台账），层间有晋升与降级通道。
- **双库物理隔离**：项目记忆只写 `<repo>/.dsh/memory`，全局记忆只写 `~/.dsh/memory`；
  跨作用域写入被守卫硬阻断（`assertDraftScope` / `assertInsideScope`），项目记忆永不回落到全局。
- **三级召回**：① 常驻段（协议 + 索引摘要 + L5 偏好，逐行裁剪）；② `agent/pre-step` 自动召回
  （按本轮用户消息检索，注入为 plugin-source 消息）；③ 模型按需调用工具。中文用 CJK bigram 索引，
  中英粘连词（`npm包`/`git仓库`）按 ASCII 段前缀 + CJK 段 bigram 查询。
- **持续学习闭环**：工具失败/用户纠正/返工信号 → L1 情节 → 有界蒸馏（日预算 200k tok、每会话 3 次、
  超时与取消可中断）→ 门控（去重合并、证据分级、置信度封顶）→ 落库。
- **质量工序**：衰减、过期归档（归档≠删除）、矛盾检测与消解、晋升提案；每日/每 N 任务惰性巩固，
  并在同一趟里执行保留策略清理（episodic 90 天、usage 180 天、旧模型向量 30 天宽限）。
- **召回后的负反馈**：注入记账（usage）→ 轮次结果归因 → 反复失败的记忆下调置信度（跨库归因）。
- **评估门禁**：四项指标（成功率 / 耗时 / 打扰 / 返工）与冻结基线对比，三态 `pass / regression / unknown`；
  冻结基线需理由参数 + 审计日志，子代理不可执行。
- **文本视图即 SSOT**：`lessons/*.md`、`MEMORY.md`、`profile/`、`metrics.jsonl` 进 Git；
  SQLite 是派生索引，可由文本视图完整重建（`memory_reindex({ rebuild: true })` 保留不可再生的 sidecar 数据）。
- **Git 化同步**：路径作用域的 add/commit、冲突按规则合并（多冲突块安全）、rebase 冲突端到端可用；
  **绝不自动 push**。
- **语义召回（可选，默认关）**：OpenAI 兼容 `/embeddings` + 混合排序；增量向量缓存（按内容哈希）、
  维度校验、整轮预算、失败静默降级为词法。本机已实测 bge-m3（见下）。
- **蒸馏运行器**：`inline`（默认，有界 await）与 `jobs`（交给 `ctx.jobs`，轮次立即结束）+
  **补蒸馏**机制：作业被取消或进程中断的信号会在下一会话首轮以 inline 补跑，教训不丢。
- **11 个工具**：`memory_save` / `memory_search` / `memory_recall` / `memory_get` / `memory_stats` /
  `memory_forget` / `memory_consolidate` / `memory_sync` / `memory_reindex` / `memory_config`（会话级降噪）/
  `memory_import`（外部 lesson 导入）。
- **子代理写保护**：写类工具统一拒绝子代理会话（可由 `routing.subagentWrite` 打开）。
- **会话级工具输出预算**：单次工具与**会话累计**双重上限，防止模型循环调用填满自身上下文。

### Fixed

一次全面代码审查（59 条发现，记录于 [`docs/REVIEW-2026-09-14.md`](docs/REVIEW-2026-09-14.md)）后的修复，
其中影响最大的一批：

- **数据丢失 / 静默损坏**：重建不再把归档记录当孤儿删除、导出不再剪除兜底脚本写的教训、
  写失败不再连带删除旧文件、采纳只插缺失 id、slug 撞车不再整条覆盖、sync 冲突路径不再写到作用域外
  或把冲突标记提交进记忆仓、重建不再清空只有库内才有的信号。
- **学习正确性**：失败判定只对命令执行类工具生效（避免把"文档里提到错误串"当成失败）、
  疼痛信号不再记到过期轮次、合并取更高置信度且正文取更新、蒸馏产物以 pending 入库、
  负反馈真正接到归因路径。
- **召回正确性**：中英粘连词查询从 0 命中修好、会话幂等去重不再挤掉新命中、包级 token 预算真正成立、
  跨作用域同名 id 不再错标归属。
- **接线**：`scope: 'global'` 不再等价于 `all`、`distillTimeoutMs` 上限不再小于默认值、
  任务指标自动入账、90 天保留策略真正执行、`job.cancel()` 真正取消 LLM 调用。
- **打包**：构建产物随仓库入库（`dist/`），`github:` 安装免构建可用；`prepack` 保证 pack/publish 产物为最新；
  peerDependencies 带版本范围、devDependencies 含 peer（干净 clone 可自行构建）。

### Verified

三轮真实宿主验证（nvim-tui 官方 e2e 模式 / headless / web，隔离记忆根）：

- 插件加载、能力探测、真实语料引导导入、首轮自动召回注入（实测 55 次注入：中位 234 tok、最大 592 tok，
  上限 600）；
- 真实模型调用工具链（`memory_search` → `memory_save` → `memory_stats`）；
- 完整学习飞轮：失败命令 → 信号 → 蒸馏（真实 flash 模型）→ 门控 → 导出 → 自动提交；
- 本地 bge-m3 语义召回对照实验（19 条真实教训）：Top-3 8/9 → 9/9、改写问法 5/6 → 6/6，
  代价 +33ms 与 +35% 注入 token；CJK 修复后词法基线升到 7/9，语义边际收益归零（默认保持关闭）；
- 从 GitHub 安装并启动（`dsh plugin add github:kovey/dsh-memory`）。

### Known limits

- **语义召回需要真实的 embedding 端点**：本机网关没有 embedding 通道，需另接（如本地 Ollama + bge-m3）。
- **ANN 索引未实现**：当前为内存内全量余弦，数万条规模以内足够。
- **归档不等于删除**：记录只增不减是刻意的取舍（教训不丢），检索质量由合并阈值与巩固提案控制。
- 库中已存在的历史重复 id 不会自动删除（import 只保证不再新增），需要显式 dedupe。
- `tui` 等生产面只消费发布版本（tag/NPM），不走本地 link。

[0.4.1]: https://github.com/kovey/dsh-memory/releases/tag/v0.4.1
[0.4.0]: https://github.com/kovey/dsh-memory/releases/tag/v0.4.0
[0.3.2]: https://github.com/kovey/dsh-memory/releases/tag/v0.3.2
[0.3.1]: https://github.com/kovey/dsh-memory/releases/tag/v0.3.1
[0.3.0]: https://github.com/kovey/dsh-memory/releases/tag/v0.3.0
[0.2.3]: https://github.com/kovey/dsh-memory/releases/tag/v0.2.3
[0.2.2]: https://github.com/kovey/dsh-memory/releases/tag/v0.2.2
[0.2.1]: https://github.com/kovey/dsh-memory/releases/tag/v0.2.1
[0.1.1]: https://github.com/kovey/dsh-memory/releases/tag/v0.1.1
[0.1.0]: https://github.com/kovey/dsh-memory/releases/tag/v0.1.0
