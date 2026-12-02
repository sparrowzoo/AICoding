---
name: verify-skill-loading
description: Use when asked to verify Codex skill discovery, whether a project loads skills from a shared source repo, or whether user and project skills are duplicated. 触发示例：验证项目 skill 是否生效、核对 AICoding 源技能、检查用户级和项目级 skill 重复。
---

# 验证 Codex skill 加载

用户只要求验证本技能是否被调用时，回复 `SKILL-LOAD-CHECK-8F2C1D`，无需运行命令。新会话的测试提示只写「用这个 skill 验证它自身是否被调用，只回复校验码」，并用技能选择器选中本技能。校验码只在本文件正文中。

项目检查按用户指定的项目与源仓库执行。已知本机的 AICoding 源目录为 `~/workspace/sparrow/AICoding/.agents/skills`。检查只读，修复另按用户授权执行。

1. 记录 Codex 版本和两个 Git 根目录。解析项目与源仓库的 `.agents/skills` 真实路径。共用目录时记录链接目标，独立目录时比较相关技能目录及资源文件，列出实际差异。遇到安装器生成的入口，沿其链接核对最终规则与资源，不把入口文字不同直接判成规则不同。
2. 用 Codex CLI 的 `codex app-server --listen stdio://` 实测项目根、源仓库根和一个无项目技能的对照目录。按 JSONL 协议发送 `initialize`、`initialized`，再发 `skills/list`，参数为 `{"cwds":[项目绝对路径,源仓库绝对路径,对照目录绝对路径],"forceReload":true}`。保持标准输入打开，收到对应请求 ID 的响应后结束进程。检查 `data[].errors` 并比对每条技能的 `name`、`path`、`scope` 和 `enabled`。
3. 若用户级入口可能掩盖项目链接是否能加载，用空的临时 `CODEX_HOME` 复查，并确认其他用户级来源是否仍有同名项。项目级发现通过的证据是两个项目都列出指向源文件的启用条目，而对照目录没有这些项目级条目。测试用的目录放在仓库之外。
4. 按名称检查重复。记录 Codex 实际列出几条、路径是否最终指向同一份规则、是否有正文或资源差异。区分「找到并启用」与「已在一次模型回合中调用」；后者用全新会话显式选择技能并检查可观察结果，只执行无副作用的测试路径。未运行的一律标注未验证。
