# AI Coding 维护约定

- 每条执行规则由负责该项工作的 skill 或审查代理维护。跨职责时，调用方在需要这项能力的步骤直接链接负责方。模板随产出它的 skill 维护。
- [工作流](.agents/skills/develop-work-flow/SKILL.md)负责选择阶段、安排交接和确认范围。[PRD](.agents/skills/prd-writer/SKILL.md)负责业务规则与验收场景。[TRD](.agents/skills/trd-writer/SKILL.md)负责概要设计、API 与数据结构设计、数据库设计和逐步计划。新增或变更的 API 由 [api-first](.agents/skills/api-first/SKILL.md#layer-contracts) 设计，按场景交付 Controller、Repository、DAO 的接口方法、所用协议类型（Param、Query、DTO）及 PO 的字段声明。TRD 确定数据读写语义、字段及表列映射，并引用同一份声明。编码实施由主代理委派 [coder 子代理](.agents/agents/coder/AGENT.md)，附本批任务、TRD 段落、接口契约、文件边界和验证命令；子代理读取 [coder 规则](.agents/skills/coder/SKILL.md) 适用章节、本批 TRD 与 plan 任务、契约及范围内源码，实现、测试和修正代码，不回溯证据链，[e2e-validator](.agents/skills/e2e-validator/SKILL.md)负责独立验收。
- 文档编写与审查按负责 skill 的模板，核对格式、章节、业务逻辑及已确认决定是否同步到正文。详见[文档质量要求](.agents/agents/doc-reviewer/references/document-quality.md)与[文档审查职责](.agents/agents/doc-reviewer/AGENT.md)。
- 执行技能时按需读取技能包内规则及目标项目的需求、代码、测试与证据。`design-docs/workflow.md` 说明维护入口，`design-docs/AI Coding 设计说明.md` 解释架构与工具边界。两者仅供维护者查阅。
- 所有文档直接描述当前完整方案，读者无需了解先前的设计、版本对比或迁移过程。公开示例使用 `${user.home}` 等通用占位符，Shell 中使用 `${HOME}`，不包含个人用户名或机器路径。
- skill 的目录与其 `name` 保持一致。改动职责或文件位置时，同步更新调用方、审查入口、相关文档和模板。
- 新增或更新自有 skill 时，把用户会说的任务名称、常用说法和必要的技术词写进 `SKILL.md` 顶部的 `description`。把最能识别该任务的说法放在前面。仅限特定项目、运行模式或必须明确点名的 skill，在同一描述中写清触发条件。
- 自有 skills、agents、脚本和模板的唯一源是 `.agents/`。通过项目软链接访问时先解析真实路径，只定位包内资源和关联技能，不回源仓库查找设计文档。
- 第三方 skills 和运行依赖安装到用户家目录，不复制进本仓库。
- 业务项目采用工作流后，默认按用户需求独立维护需求目录，命名遵循[需求目录命名规则](.agents/skills/develop-work-flow/references/deliverables.md#requirement-directory-naming)；每个需求必须有 technical.md、plan.yaml 及生成的 plan.md、task-status.md；写作前先确认需求性质，未明确标识则主动提示并询问。业务需求以 PRD 为入口并使用 full；明确的内部技术需求可使用 lite，直接进入获准的技术设计。技术需求省文件可使用工具lite布局，但真实复杂度和验证深度不能降低；历史批准依据保持可追溯。用户明确路径优先。本仓库自身设计文档仍在 `design-docs/`。
- 每次新需求独立建立需求目录并重新编写本次文档，重复内容引用相关文档具体章节；不将新功能、优化或改造追加进旧需求。文档边界见[文档归属](.agents/skills/develop-work-flow/references/deliverables.md#requirement-document-boundary)。以下模式切换、编号与任务承接仅限同一需求的修订和继续执行。
- 同一需求的纯技术小迭代只更新原 TRD；产品逻辑小变更同步原 PRD，相关场景、技术设计、计划和状态按影响更新；原本按规则省略 PRD 且仍符合条件时在 TRD 维护规则。沿用原目录与布局，不因小改自动切换 full/lite；独立新需求才新建目录。业务需求扩大需改用 full 时引用原 TRD 的可复核版本，补齐必要文档，未变内容引用。TRD 编号为 TRD-<需求目录>，R/S/T 保留，详细承接见[迭代承接](.agents/skills/trd-writer/references/planning.md#iteration)。
- 未完成任务沿用编号结转，必要已完成前置及传递依赖保留并标明基线；退出本轮需记录明确的范围决定。验收打回一并阻塞所有传递依赖，旧证据标为失效，按依赖复验恢复。
- 并行执行指定一名协调记录者更新 plan.yaml、evidence.md 和生成视图，其他执行者回传结果；Git 追溯精确匹配 Task trailer。
- 两种模式均在需求目录持续维护 evidence.md，逐环节记录上下文、输入、输出、实际结果和可定位证据；各阶段执行者更新，e2e 验收汇总核对。缺失或未执行如实说明，不复制规则和任务状态。
- 首次计划交付在需求目录生成[任务状态表](.agents/skills/trd-writer/references/planning.md#task-status)，实施与验收阶段核对状态是否与本轮计划一致。
- 测试设计逐维考虑 RIGHT-BICEP，按适用性实施，并保留真实 RED/GREEN 与验收证据；详细规则以[测试设计](.agents/skills/e2e-validator/references/verification.md#right-bicep)为准。
- AI 从需求意图识别简单或复杂，从当前代码分析新需求或老需求，不按需求名称分类。文档深度不能豁免阶段交接授权；各环节产出后先报告结论并获得进入下一环节的明确授权，极简无歧义例外、复杂方案评估及环境成组授权统一遵循[阶段与环境授权](.agents/skills/develop-work-flow/references/authorization.md)。历史逻辑的具体代码设计要求另见[存量变更确认](.agents/skills/trd-writer/references/design-decisions.md#existing-confirmation)；新功能同样需要取得用户对实施范围的确认。
- 维护工作流本身不意味着授权实施业务项目；业务执行以对应项目的具体授权范围为准。

## 更新 skill 必须回源、安装并验证（全局规则）

1. 修改前先定位该 skill 的权威源码。AICoding 自有 skill 在源仓库的 `.agents/skills/<名称>/`，配套审查代理在 `.agents/agents/<名称>/`；可通过安装包的 `.aicoding-source` 或软链接的真实路径核实来源。所有修改都写回源码，包括 `SKILL.md`、引用文件、模板和脚本。
2. 源码修改并检查后，使用该项目的安装命令重新安装到当前 Codex 实际使用的用户目录。AICoding 在源仓库根目录运行 `node install.mjs`，默认安装到 `~/.codex/skills/` 和 `~/.codex/agents/`；设置了 `CODEX_HOME` 时核对对应目录。
3. 安装后从用户目录打开实际入口，核对来源标记，逐项比对本次改动的文件，并验证改动项：规则和模板核对加载内容，脚本运行对应检查。涉及发现或缓存时，在新会话确认实际加载的版本。安装失败、内容不一致或仍加载旧版时，修正后重新安装并复验。交付时列出源码位置、安装位置和验证结果；验证通过才算完成。
