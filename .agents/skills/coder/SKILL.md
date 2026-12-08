---
name: coder
description: 主代理和子代理在写代码、改代码前必须使用本 skill。召回关键词：直接实现功能、改一行代码、修 bug、重构、写测试、接通调用方、前后端联调、代码审查、编写接口或数据类型声明。按获批设计实现、测试和修正代码，发现设计缺口先报告。
---

# 代码实现与验证

每位实际写代码的代理都必须在动手前读取本 skill，按改动内容读取下方列出的适用规范，并在实现、联调、测试和修正中严格遵守。直接接手小改、编写接口或类型声明、按计划实施时，都按本次授权和已确认的设计执行。

<a id="implementation-scope"></a>
## 按设计实施，发现问题先报告

项目自有 Java 的日期、时间字段及其方法参数和返回值统一使用装箱类型 `Long`，值为自 Unix 纪元起的 UTC 毫秒数。PO、DAO、领域对象及接口协议使用相同单位，数据库以 `BIGINT` 存储；允许为空的时间用 `null`。接口文档和列注释注明毫秒。对接外部固定格式时，在接入或输出边界完成转换。

以用户本轮明确同意的任务、现行设计和接口定义为依据，沿用项目现有的框架、模块分工和业务处理顺序。可以自行决定已定行为的局部实现，例如用哪个私有函数复用同一段计算。

只实现本轮设计或用户指令已经确定的业务逻辑。新增、删除或更改业务接口、请求或响应字段、数据模型及其含义，调整框架、模块职责或业务流程，都要有对应的明确依据。例如，设计只要求订单列表按状态筛选，未经确认就不能增加“缺省只看已支付”、在响应中加统计字段，或把查询改走新的消息链路。

发现原设计不合理、有遗漏、与现有代码冲突，或必须改变上述内容才能继续时，**先暂停受影响部分，直接向用户报告，等用户明确确认改法和范围后再动手**。说清在哪个文件或调用场景发现了什么、按原设计会发生什么、涉及哪些调用方或数据，以及建议怎么改。建议的行为也不要先写进声明、实现或测试。产品行为由 PRD 承接，方案与框架调整由 TRD 承接，接口与协议由 api-first 承接。其他已获准且不依赖该决定的工作可以继续。

<a id="common-reuse"></a>
## 优先复用 common 库

实现功能时，先查项目当前依赖的 common 库、公共协议类型和已有调用方式。common 库是可信的公共实现。已有方法覆盖需求时直接调用，按其约定使用返回值、校验结果和异常。业务代码不得重复实现同一逻辑，也不得自行加严校验、添加兜底、改写异常或扩展公共方法的行为。确有缺口时，指出现有方法缺少什么，仅实现需求已明确且获准的部分。审查新增工具方法或包装层时，同样检查能否直接复用 common。

例如，认证入口已取得登录用户，且业务约定租户 ID 可用 `Long` 表示时，直接调用登录对象上返回数值租户 ID 的方法（如 `getLongTenantId()`）；该方法只做类型转换，无需先校验格式或将转换失败包装成业务异常。使用字符串租户 ID 的业务直接读取对应的字符串取值方法。在框架已保证登录的入口，业务代码直接用项目公共库的当前用户读取方法取得登录用户。模拟登录由认证过滤器处理，业务层不要为判断登录而注入 `Environment`、读取模拟登录开关，或另写重复的认证逻辑。业务用例继续检查当前用户对目标租户、资源和操作的权限。

Java 业务校验统一使用项目公共库的断言方法（如 `Asserts.isTrue`）抛出业务异常。先核对实际类名、重载和触发条件（条件为真时抛出的业务异常类型、错误枚举的实现以目标项目为准）。原先用 `if` 判断后直接抛异常的地方，把失败条件直接传给断言，如 `Asserts.isTrue(param == null || param.sourceType() == null, ErrorCode.INVALID_INPUT);`。保留判空和短路求值顺序、原错误码及错误参数，确保正常输入仍能继续执行。

魔法变量统一在项目约定的常量定义处管理。遇到业务上限、状态值、协议标记或分隔符，先查已有定义；含义和单位一致时直接引用，缺少时在对应定义处按用途命名，再由业务代码引用。不要在调用处硬编码或另建局部常量。例如，项目的公共符号定义在协议常量类（如 `Symbol`）里，逗号分隔符用对应的 `COMMA` 常量。业务上限按约束对象和单位命名，即使取值相同，可独立调整的上限也各自定义。

<a id="database-queries"></a>
## 数据库查询

- 禁止使用 JOIN，包括同一张表起两个别名的自连接。需要关联数据时，先查主表，收集并去重关联键，再按键批量查询、在应用层组装。确实必须使用 JOIN 时，先向用户说明涉及的查询、单表方案无法满足的原因和影响，得到用户对本次例外的明确同意后才可使用。
- 每次查询一次取齐本次操作需要的字段，复用已经查到或新增时返回的 ID、文本等值。例如保存标签时，查询命中就沿用返回的 ID 和规范文本；新增成功就沿用生成的 ID 和已确定的规范文本。处理一组记录时，按需批量查询缺少的数据，避免重复读取同一条记录或在循环中逐条查库。并发冲突需要重新读取时，核实并读取最终生效的值。

<a id="start-rules"></a>
## 开始条件与规则入口

通过用户级软链接调用时，按本文件的真实位置查找规则。新任务先按[执行方式确认](../develop-work-flow/references/authorization.md#execution-choice)核对用户选择。按正式计划实施时，读取本需求的产品规则或已确认技术目标、TRD、设计源码、`plan.yaml` 及对应场景。在 `evidence.md` 中核对[完整计划的展示记录](../trd-writer/SKILL.md#plan-walkthrough)、设计文件版本、用户答复和本批获准任务。轻量技术布局从 TRD 读取设计、规则和内嵌场景；已存在的产品规则以确认的 PRD 为准。任务按[阶段授权](../develop-work-flow/references/authorization.md#stage-authorization)、[存量确认](../trd-writer/references/design-decisions.md#existing-confirmation)与[迭代承接](../trd-writer/references/planning.md#iteration)执行。

| 当代码涉及 | 实现与代码审查都直接读取 |
| --- | --- |
| 公共接口、跨模块调用和消息 | 核对沿用的接口和协议源码。新增或变更时，读取 [api-first](../api-first/SKILL.md) 交付的定义及影响，对照实际调用方实现 |
| 项目自有 Java 业务方法，包括模块内部方法 | [方法参数](#java-method-parameters) |
| Java 声明或协议源码 | [类型与 import](references/java-type-imports.md#java-type-imports)、[对象命名](references/java-object-naming.md#java-object-naming)（声明类型仅首字母小写，例如 `CampaignDAO campaignDAO`）、[协议分包](../api-first/references/java-protocol-layout.md#protocol-package-layout) |
| Spring MVC 或项目采用的 HTTP 接入 | [Controller、认证及统一响应](../api-first/references/engineering-contracts.md#http-controller) |
| 框架复用、失败重试、异步身份、连接和历史状态 | [实现与审查规则](references/implementation-boundaries.md) |
| Java 实体、DAO、保存、分页及对象转换 | [Java 持久化约定](references/java-persistence.md)，按实际改动读取相应章节 |
| React/Next.js 前端页面、组件与表单 | [前端实现](#frontend-implementation)；从 Java 类生成表单时用 [java-react-form](../java-react-form/SKILL.md) |

单独进行代码 review 时从本页的[代码审查](#code-review)进入。用户选择不走正式计划的已授权简单修改，按实际改动读取上述规则、核实影响、执行验证并交付事实；复杂新功能或存量变更仍需先评估具体方案与实施范围。新建或切换分支适用[分支规则](../develop-work-flow/references/authorization.md#requirement-branch)。

<a id="interface-code"></a>
## 接口源码按获准范围交付

收到声明任务时，核对委派方、已定定义、目标文件和本轮授权。API 方法及配套协议类型按 [api-first 的写入分工](../api-first/SKILL.md#declaration-owner)办理。Controller、Repository、DAO 方法及 PO 字段按 [api-first 确定的声明](../api-first/SKILL.md#layer-contracts)和本 skill 的编码规范编写。用 [TRD 的数据设计](../trd-writer/SKILL.md#data-structure-design)核对读写行为、内部结构和表列映射。现有声明能满足目标时直接引用。

按[接口源码交付规则](../api-first/SKILL.md#design-source-delivery)选择交付方式。仅获准声明时，按规则写入目标文件或交付可应用的源码差异，保留现有方法体和行为。只有新增方法且框架要求方法体时才使用明确的未实现占位。

已获准实现接口时，在同一批次写入接口、业务实现、运行装配、受影响的调用方和必要测试。直接交付可运行的接口源码及验证结果。承接 TRD 时，按[接口一致性要求](../api-first/SKILL.md#api-consistency)逐项核对实际代码、TRD 和 `api-first.md`，按授权同步受影响的说明。涉及库表操作仍需按具体对象取得授权。将源码位置、验证结果及未决项交还委派方，发现定义问题按[设计变更边界](#implementation-scope)处理。

## 接手接口与数据设计

按获批 [TRD 中的设计交付清单](../trd-writer/SKILL.md#design-source-delivery)核对实际工作树、用户修改及待应用差异的基线。接口、协议与 PO 字段以复用的现有源码或 api-first 交付的声明为准。按 TRD 核对内部数据结构、DAO 读写行为以及 PO 字段到表列的映射。检查本次涉及的前端、接口、业务和存储之间的实际调用、输入输出和副作用。二进制协议用独立样本核对完整帧。基线与已审版本有出入、设计不全或要改变公共签名时，按[设计变更边界](#implementation-scope)处理。新一轮 TRD 写入或修订须先说明原因、文件和范围并取得同意。

<a id="java-readability"></a>
## Java 语法与可读性

编写和审查 Java 实现、接口声明、测试及文档示例时，优先使用 JDK 1.8（Java 8）语法，可读性优先于语法糖。普通循环和条件判断能把业务步骤说清楚时，直接用 `for` 和 `if`，少用 `?:` 三元表达式——有多个分支或含副作用时用 `if`/`switch` 显式写清，只有单一简单取值且一眼可读时才用 `?:`。避免为缩短代码把筛选、转换和异常处理挤进一条 Stream 链或多层 lambda。只有项目配置支持且确实能让代码更易读时，才选用更新的语法。

<a id="java-method-parameters"></a>
## Java 业务方法的参数

项目自有 Java 业务方法最多接收三个参数，公开方法和私有方法均适用。优先复用职责匹配的现有类型，确需组合时按业务意图组织参数。框架覆写签名、装配构造器和既有数据载体构造器沿用原约定。如果满足此规则需要改变已确认的接口或数据结构，先按[设计变更边界](#implementation-scope)报告。

<a id="frontend-implementation"></a>
## React/Next.js 前端实现

前端采用 React + Next.js 脚手架。优先复用 common 包里已有的通用组件与校验、翻译设施，业务页面不改动 common 代码；确有缺口时先确认如何扩展，不在页面内重复造组件。

- 组件和表单按单一职责拆分：一个组件只负责输入、展示或编辑回填中的一件事，保存通过 `onSubmit` 交回调用页面，避免一个组件同时承担列表、查询、校验和保存。
- 后端接口、协议字段或语义变化时，同批同步修改前端调用、TypeScript 类型、字段映射与测试，不留过期前端。
- 可读性优先于语法糖（与 [Java 语法与可读性](#java-readability) 同理）：能用 `if`/`switch` 说清的分支不用 `?:` 或嵌套链式。

<a id="batch-execution"></a>
## 实施一个批次

1. 按[任务格式](../trd-writer/references/planning.md#dsl)验证正式计划。选取依赖已完成、属于本次获批范围的任务，核对文件边界和现有未提交修改，再将任务置为 `doing`。并行时按[记录归并](../develop-work-flow/SKILL.md#collaboration)指定唯一记录者。
2. 实现本批涉及的业务逻辑、存储操作、前后端调用和必要的运行装配。先核对项目框架版本和已有能力。选用现有接口与服务，保证同一请求的身份读取、校验、查询、转换、写入和外部调用各有明确责任层。需跨事务或因并发重复检查时说明时点和原因，保护幂等及必要清理。
3. 保持代码清楚可维护。用稳定的业务名称，持续迭代的业务类避免 Mvp、V1 等阶段名。正常路径前先处理无效前提，使用约定的异常或返回值。Java 写法遵循[语法与可读性约定](#java-readability)。修改已定义字段时同步获准的所有调用方、映射、请求样本及测试。
4. 按[环境授权](../develop-work-flow/references/authorization.md#environment-authorization)核对测试环境操作组。库表、字段、索引、约束变更以及数据迁移或清理，须先确认具体库表、操作、原因、影响和恢复方式；已有脚本、启动时自动迁移及本地测试库均适用。仅批准环境准备时，不执行其中未获批的数据库动作。
5. 按 TRD 测试设计和 [RIGHT-BICEP](../e2e-validator/references/verification.md#right-bicep) 将有行为的任务绑定到真实场景测试，按[编码任务的测试证据要求](references/test-evidence.md)记录真实 RED、GREEN 和审查结果。检查实际运行的目标测试、关键调用次数、返回数据及副作用，既有覆盖充分或无行为的任务写明 TDD 例外及替代验证。环境故障、空测试集和静态推断如实记为未验证。

<a id="code-review"></a>
## 代码审查

先按[审查与复审](../../agents/doc-reviewer/references/review.md#review-feedback)确定范围。通读实际 diff，沿调用方和被调用方验证下列事项。用户只要求 review 时保持只读；本批授权的编码自查可修正具体问题。按风险使用独立审查，如实区分独立审查和自审。

- 将新增的业务分支、接口或字段、数据结构和框架调整与本版设计或用户的明确变更逐项对照。找不到依据时，指出具体差异及影响，按[设计变更边界](#implementation-scope)交给用户决定。测试通过本身不能证明该改动已获批准。
- 代码和线上字段、协议、DAO 查询、PO 映射及返回值能否实现确认过的业务规则；从前端到数据库和事件验证名字、类型、可空、单位、标识来源及兼容性。
- 成功、异常、重复、并发和恢复分支的顺序与副作用；权限、可信身份、事务、幂等和重试是否与设计相符，错误语义和已有行为是否得到保留。
- 涉及 Java 持久化时，按[保存接口](references/java-persistence.md#save-param-long)、[Repository 与 Converter](references/java-persistence.md#repository-converter)等适用章节核对真实方法、映射与使用方。按项目技术栈检查实际装配、分层依赖、查询条件、前后端联调和相关回归。
- 用实际场景、输入、预期断言、命令和结果支持结论。交代哪些验证复用了用户提供的既有结果，这些结果对应哪一版，以及哪些范围仍未验证。

## 交付代码与验证结果

- 正式计划内的批次由指定记录者按任务维护状态、备注和 `evidence.md`，给出任务编号、代码位置、实际运行的检查、审查结果、失败或遗留项。按[计划工具用法](../trd-writer/references/planning.md#script-entry)生成阅读计划和[任务状态表](../trd-writer/references/planning.md#task-status)，检查与来源一致，按[文档评审状态](../../agents/doc-reviewer/references/review.md#document-review-status)维护末章。每批报告完成范围、未完成任务及下一环节。
- 单独获准的小改直接报告改动位置、执行的检查和遗留问题。
- 同一任务连续两次失败或被打回按[通知规则](../task-monitor/references/notifications.md#notify)处理。验收打回时按[依赖恢复](../e2e-validator/references/verification.md#rework)阻塞受影响的后续任务，保留旧证据并标明失效；获准返工后逐步复验。独立验收、提交、推送和部署各自按实际授权进入。获准提交时使用既有 Conventional Commits 和精确 Task trailer。
