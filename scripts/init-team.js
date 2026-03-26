#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

const DEFAULT_PREFIX = "hire_team";
const DEFAULT_LANG = "bilingual";
const VALID_LANGS = new Set(["zh", "en", "bilingual"]);

function parseArgs(argv) {
  const options = {
    targetDir: process.cwd(),
    teamPrefix: DEFAULT_PREFIX,
    lang: DEFAULT_LANG,
    force: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }

    if (arg === "--force") {
      options.force = true;
      continue;
    }

    if (arg === "--target-dir") {
      options.targetDir = argv[i + 1];
      i += 1;
      continue;
    }

    if (arg === "--team-prefix") {
      options.teamPrefix = argv[i + 1];
      i += 1;
      continue;
    }

    if (arg === "--lang") {
      options.lang = argv[i + 1];
      i += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!options.targetDir) {
    throw new Error("--target-dir requires a value");
  }

  if (!options.teamPrefix) {
    throw new Error("--team-prefix requires a value");
  }

  if (!VALID_LANGS.has(options.lang)) {
    throw new Error(`--lang must be one of: ${Array.from(VALID_LANGS).join(", ")}`);
  }

  return options;
}

function printHelp() {
  console.log(`hire_team initializer

Usage:
  node scripts/init-team.js [options]

Options:
  --target-dir <path>    Output directory. Defaults to the current directory.
  --team-prefix <name>   Team prefix written into templates. Defaults to "${DEFAULT_PREFIX}".
  --lang <mode>          One of: zh, en, bilingual. Defaults to "${DEFAULT_LANG}".
  --force                Overwrite managed files.
  --help, -h             Show this message.
`);
}

function resolveTemplate(templateName) {
  return path.join(__dirname, "..", "templates", templateName);
}

function readTemplate(templateName) {
  return fs.readFileSync(resolveTemplate(templateName), "utf8");
}

function renderTemplate(template, replacements) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => replacements[key] ?? "");
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function writeManagedFile(filePath, content, force, results) {
  const exists = fs.existsSync(filePath);

  if (exists && !force) {
    results.skipped.push(filePath);
    return;
  }

  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content, "utf8");
  results.created.push(filePath);
}

function detectBinary(name) {
  const result = spawnSync("which", [name], { encoding: "utf8" });
  if (result.status === 0) {
    return {
      found: true,
      path: result.stdout.trim(),
    };
  }

  return {
    found: false,
    path: "",
  };
}

function detectOpenClawConfig() {
  const homeDir = os.homedir();
  const candidates = [
    path.join(homeDir, ".openclaw"),
    path.join(homeDir, ".openclaw", "config.json"),
    path.join(homeDir, ".openclaw", "config.yaml"),
    path.join(homeDir, ".openclaw", "config.yml"),
  ];

  return candidates.some((candidate) => fs.existsSync(candidate));
}

function buildTeamDoc(prefix, langMode) {
  return `# ${prefix} Team Handoff

Language mode: ${langMode}

团队语言模式：${langMode}

## Roles

### Scout
- Input: raw source link, transcript, article, or notes
- Output: de-noised facts, source confidence, 3-7 key takeaways
- Must not: rewrite into final publishing copy

### Writer
- Input: Scout brief
- Output: 3 style variants for publishing
- Must not: invent unsupported facts or visual claims

### Producer
- Input: Writer variants plus the preferred angle
- Output: final packaging, art direction, and delivery checklist
- Must not: re-research or rewrite the whole brief from scratch

## Handoff contract

1. Scout -> Writer
   - Source summary
   - Key points
   - Claims needing verification
   - Suggested audience
2. Writer -> Producer
   - Selected variant
   - Tone label
   - Hook, body, CTA
   - Visual direction
3. Producer -> User
   - Final chosen copy
   - Visual prompt
   - Publishing checklist

## Working rule

Every role should stay inside its boundary and pass forward structured output instead of free-form dumping.

每个角色只做本职工作，交接时优先输出结构化结果，不要把原始材料整段倾倒给下游。
`;
}

function buildSetupDoc(targetDir, envInfo) {
  const scoutDir = path.join(targetDir, "workspace-scout");
  const writerDir = path.join(targetDir, "workspace-writer");
  const producerDir = path.join(targetDir, "workspace-producer");

  return `# OpenClaw Setup Guide

This scaffold does not modify your OpenClaw config automatically.

这个脚手架不会自动改写你的 OpenClaw 配置，接入动作保持手工确认。

## Environment check

- Node detected: ${envInfo.node.found ? `yes (${envInfo.node.path})` : "no"}
- OpenClaw detected: ${envInfo.openclaw.found ? `yes (${envInfo.openclaw.path})` : "no"}
- OpenClaw config detected: ${envInfo.openclawConfigFound ? "yes" : "no"}

## Recommended CLI flow

Run the interactive wizard once per agent:

推荐先用交互式命令逐个创建 agent：

\`\`\`bash
openclaw agents add scout
openclaw agents add writer
openclaw agents add producer
\`\`\`

When the wizard asks for each workspace, point it to:

当向导询问工作目录时，分别指向：

- Scout: ${scoutDir}
- Writer: ${writerDir}
- Producer: ${producerDir}

## Suggested role prompts

建议填写的角色职责提示词：

- Scout: Extract, de-noise, and summarize source material only.
- Writer: Rewrite the brief into multiple publication-ready styles.
- Producer: Package the final copy, visual prompt, and delivery checklist.

## Smoke test prompts

\`\`\`text
Create a Scout/Writer/Producer team for my content workflow.
Ask Scout to break down this source and hand it to Writer.
Let Producer package the final version with an image prompt.
\`\`\`

\`\`\`text
帮我创建一个 Scout / Writer / Producer 内容团队。
让 Scout 先拆解素材，再交给 Writer。
让 Producer 输出最终文案和配图提示词。
\`\`\`
`;
}

function buildMemoryDoc(roleName) {
  return `# ${roleName} Memory

- Preferred tone:
- Target audience:
- Things to avoid:
- Notes learned from recent runs:
`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  const skillRoot = path.resolve(__dirname, "..");
  const targetDir = path.resolve(options.targetDir);
  const replacements = {
    TEAM_PREFIX: options.teamPrefix,
    LANG_MODE: options.lang,
  };

  const envInfo = {
    node: detectBinary("node"),
    openclaw: detectBinary("openclaw"),
    openclawConfigFound: detectOpenClawConfig(),
  };

  const results = {
    created: [],
    skipped: [],
  };

  ensureDir(targetDir);

  const managedFiles = [
    {
      path: path.join(targetDir, "workspace-scout", "SOUL.md"),
      content: renderTemplate(readTemplate("scout_soul.md"), replacements),
    },
    {
      path: path.join(targetDir, "workspace-scout", "MEMORY.md"),
      content: buildMemoryDoc("Scout"),
    },
    {
      path: path.join(targetDir, "workspace-writer", "SOUL.md"),
      content: renderTemplate(readTemplate("writer_soul.md"), replacements),
    },
    {
      path: path.join(targetDir, "workspace-writer", "MEMORY.md"),
      content: buildMemoryDoc("Writer"),
    },
    {
      path: path.join(targetDir, "workspace-producer", "SOUL.md"),
      content: renderTemplate(readTemplate("producer_soul.md"), replacements),
    },
    {
      path: path.join(targetDir, "workspace-producer", "MEMORY.md"),
      content: buildMemoryDoc("Producer"),
    },
    {
      path: path.join(targetDir, "TEAM.md"),
      content: buildTeamDoc(options.teamPrefix, options.lang),
    },
    {
      path: path.join(targetDir, "openclaw-setup.md"),
      content: buildSetupDoc(targetDir, envInfo),
    },
  ];

  for (const file of managedFiles) {
    writeManagedFile(file.path, file.content, options.force, results);
  }

  console.log("=== hire_team summary ===");
  console.log(`Skill root: ${skillRoot}`);
  console.log(`Target dir: ${targetDir}`);
  console.log(`Team prefix: ${options.teamPrefix}`);
  console.log(`Language mode: ${options.lang}`);
  console.log(`Force overwrite: ${options.force ? "yes" : "no"}`);
  console.log("");
  console.log("Created:");
  if (results.created.length === 0) {
    console.log("- (none)");
  } else {
    for (const item of results.created) {
      console.log(`- ${item}`);
    }
  }
  console.log("");
  console.log("Skipped:");
  if (results.skipped.length === 0) {
    console.log("- (none)");
  } else {
    for (const item of results.skipped) {
      console.log(`- ${item}`);
    }
  }
  console.log("");
  console.log("Environment:");
  console.log(`- node: ${envInfo.node.found ? envInfo.node.path : "not found"}`);
  console.log(`- openclaw: ${envInfo.openclaw.found ? envInfo.openclaw.path : "not found"}`);
  console.log(`- openclaw config: ${envInfo.openclawConfigFound ? "detected" : "not detected"}`);
  console.log("");
  console.log("Next steps:");
  console.log("- Review TEAM.md and openclaw-setup.md.");
  console.log("- Run 'openclaw agents add scout', 'writer', and 'producer' if OpenClaw is installed.");
  console.log("- Point each agent to its generated workspace.");
}

try {
  main();
} catch (error) {
  console.error(`[hire_team] ${error.message}`);
  process.exit(1);
}
