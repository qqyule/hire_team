# hire_team

`hire_team` is a public OpenClaw skill that scaffolds a three-role content team:

`hire_team` 是一个公开的 OpenClaw skill，用来快速搭建 `Scout / Writer / Producer` 三角色协作团队。

- `Scout`: collect and de-noise source material
- `Writer`: rewrite into multiple publishing styles
- `Producer`: package delivery, prompts, and final output

The skill follows the current OpenClaw `SKILL.md` convention and is triggered through normal chat intent, not `openclaw run hire_team`.

## Install

安装方式支持共享安装和工作区局部安装。

Shared install:

```bash
git clone https://github.com/qqyule/hire_team.git ~/.openclaw/skills/hire_team
```

Workspace-local install:

```bash
git clone https://github.com/qqyule/hire_team.git <your-workspace>/skills/hire_team
```

Then start a new OpenClaw session or restart the gateway:

安装完成后，开启新会话或重启 gateway，让 OpenClaw 重新加载 skill：

```bash
openclaw skills list
openclaw gateway restart
```

## Trigger

通过自然语言触发，不依赖 `openclaw run hire_team`：

Examples:

```text
Create a Scout/Writer/Producer team for my content workflow.
```

```text
帮我搭一个 Scout、Writer、Producer 的多 Agent 内容团队。
```

## Direct script usage

You can also scaffold the team without launching OpenClaw:

即使还没接好 OpenClaw，本地也可以直接运行初始化脚本：

```bash
node scripts/init-team.js --target-dir ./my_hire_team --team-prefix creator-lab --lang bilingual
```

Safe mode is on by default. Existing files are skipped unless you add `--force`.

## Script options

参数说明：

- `--target-dir <path>`: output folder, defaults to the current directory
- `--team-prefix <name>`: prefix written into templates, defaults to `hire_team`
- `--lang <zh|en|bilingual>`: generated language mode, defaults to `bilingual`
- `--force`: overwrite managed files

## Generated output

默认会生成以下目录和文件：

The initializer creates:

- `workspace-scout/SOUL.md`
- `workspace-scout/MEMORY.md`
- `workspace-writer/SOUL.md`
- `workspace-writer/MEMORY.md`
- `workspace-producer/SOUL.md`
- `workspace-producer/MEMORY.md`
- `TEAM.md`
- `openclaw-setup.md`

## Local validation

```bash
npm run check
node scripts/init-team.js --target-dir ./demo-output --team-prefix hire_team --lang bilingual
```

验证重点：

- 首次运行会创建三角色工作区和根目录说明文件
- 再次运行默认跳过已有文件
- 只有加 `--force` 才会覆盖受管文件
