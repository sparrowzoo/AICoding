---
name: clean-project
description: 仅在用户明确要清空项目根目录时使用。召回关键词：清空项目、清理项目、清空项目目录、clean project。列出待删除项供确认，保留 .claude/、.agents/、.gitignore 和 .git/。仅清缓存或构建产物时不触发。
---

# 清空项目

删除项目根目录下所有文件和目录，保留 `.claude/`、`.agents/`、`.gitignore` 和 `.git/`。

## 执行

```bash
./.claude/skills/clean-project/clean.sh
```

脚本会先列出待删除内容，确认后执行。加 `-y` 跳过确认。
