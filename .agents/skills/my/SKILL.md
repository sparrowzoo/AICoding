---
name: my
description: 用 /my 后接任务描述，或按用户要求通过 Workflow 调度一组任务。召回关键词：多代理协作、多智能体协同、把任务拆给多个 agent、让子代理并行执行、按指定顺序串行执行。支持依次运行，或全部并行完成后汇总结果。
allowed-tools:
  - Bash
  - Read
  - Write
  - Edit
  - Grep
  - Glob
  - Agent
  - Skill
  - Workflow
---

# my

脚本：`.claude/skills/my/scripts/pipeline.js`

## 用法

```
Workflow({ scriptPath: '...pipeline.js', args: { mode, items } })
```

| 参数 | 说明 |
|------|------|
| `mode` | `'serial'` 串行 / `'parallel'` 并行 |
| `items` | `[{ id: string }]` |

## 两种模式

| mode | 写法 | 行为 |
|------|------|------|
| `serial` | `for...await` | 一个接一个，后面等前面 |
| `parallel` | `parallel(thunks)` | 全部同时启动，全完成返回 |
