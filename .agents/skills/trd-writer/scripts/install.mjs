import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const sourceMarker = '.aicoding-source';
const skillEntryMarker = '<!-- AICoding 安装脚本生成 -->';
const agentEntryMarker = '# AICoding 安装脚本生成';

function fileInfo(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false });
}

function readText(file) {
  return fileInfo(file)?.isFile() ? fs.readFileSync(file, 'utf8') : '';
}

function linkMatches(link, source) {
  return fileInfo(link)?.isSymbolicLink()
    && path.resolve(path.dirname(link), fs.readlinkSync(link)) === source;
}

function sourceRoot() {
  const localSkill = path.resolve(path.dirname(fs.realpathSync(fileURLToPath(import.meta.url))), '..');
  const originalSkill = readText(path.join(localSkill, sourceMarker)).trim() || localSkill;
  const root = path.resolve(originalSkill, '../..');
  if (path.basename(root) !== '.agents' || !fileInfo(path.join(root, 'skills', 'trd-writer', 'SKILL.md'))?.isFile()) {
    throw new Error('找不到 AICoding 源文件，请从源仓库运行安装命令。');
  }
  return root;
}

function sourcePackages(root, entryName) {
  return fs.readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && fileInfo(path.join(root, entry.name, entryName))?.isFile())
    .map(entry => ({ name: entry.name, source: path.join(root, entry.name) }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function copyPackage(source, destination) {
  fs.cpSync(source, destination, {
    recursive: true,
    filter(entry) {
      if (['node_modules', '.DS_Store', sourceMarker].includes(path.basename(entry))) return false;
      if (fileInfo(entry).isSymbolicLink()) throw new Error(`源文件包含软链接：${entry}`);
      return true;
    },
  });
  fs.writeFileSync(path.join(destination, sourceMarker), `${source}\n`);
}

function checkDestination(directory, repository) {
  const relative = path.relative(repository, directory);
  if (relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`))) {
    throw new Error('请指定工具的用户级 skills 目录。');
  }
}

function directoryAt(directory) {
  if (!fileInfo(directory)) fs.mkdirSync(directory);
  if (!fileInfo(directory).isDirectory()) throw new Error(`需要实际目录：${directory}`);
}

function isLegacyTrd(destination, source) {
  const rules = readText(path.join(destination, 'SKILL.md'));
  return rules.includes(skillEntryMarker) && (linkMatches(path.join(destination, 'source.md'), path.join(source, 'SKILL.md'))
    || linkMatches(path.join(destination, 'source'), source));
}

function isLegacyAgent(destination, source) {
  const role = readText(destination);
  return role.startsWith(`name = ${JSON.stringify(path.basename(source))}\n`)
    && role.includes(path.join(source, 'AGENT.md'));
}

function checkReplacement(destination, source, entryType) {
  const current = fileInfo(destination);
  if (!current || linkMatches(destination, source)) return;
  if (current.isDirectory() && readText(path.join(destination, sourceMarker)).trim() === source) return;
  if (current.isDirectory() && entryType === 'trd' && isLegacyTrd(destination, source)) return;
  if (current.isFile() && entryType === 'role'
      && (readText(destination).startsWith(`${agentEntryMarker}\n`) || isLegacyAgent(destination, source))) return;
  throw new Error(`已有其他安装，请先核对 ${destination}`);
}

function writeAgentConfig(agent, rules, file) {
  const original = readText(path.join(agent.source, 'AGENT.md'));
  const metadata = original.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const description = metadata?.[1].match(/^description:\s*(.+)$/m)?.[1].trim();
  if (!description) throw new Error(`缺少审查代理描述：${agent.source}`);
  const instructions = `开始审查时读取并遵循 ${rules} 的完整规则，从规则文件所在目录解析相对引用。保持只读，审查调用方指定的目标项目。`;
  fs.writeFileSync(file, [
    agentEntryMarker,
    `name = ${JSON.stringify(agent.name)}`,
    `description = ${JSON.stringify(description)}`,
    `developer_instructions = ${JSON.stringify(instructions)}`,
    '',
  ].join('\n'));
}

function installDependencies(scripts) {
  const result = spawnSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--no-bin-links'], {
    cwd: scripts,
    stdio: 'inherit',
  });
  if (result.error) throw new Error(`无法运行 npm：${result.error.message}`);
  if (result.status !== 0) throw new Error('计划工具的依赖安装失败，原安装保留。');
}

function install(skillsDirectory, source) {
  const repository = path.dirname(source);
  checkDestination(skillsDirectory, repository);
  fs.mkdirSync(path.dirname(skillsDirectory), { recursive: true });
  const home = fs.realpathSync(path.dirname(skillsDirectory));
  const skills = path.join(home, path.basename(skillsDirectory));
  const agents = path.join(home, 'agents');
  checkDestination(skills, repository);
  if (skills === agents) throw new Error('skills 和 agents 必须使用不同目录。');
  directoryAt(skills);
  directoryAt(agents);

  const skillPackages = sourcePackages(path.join(source, 'skills'), 'SKILL.md');
  const agentPackages = sourcePackages(path.join(source, 'agents'), 'AGENT.md');
  const staging = fs.mkdtempSync(path.join(home, '.aicoding-install-'));
  const lock = path.join(home, '.aicoding-install.lock');
  const entries = [];
  let locked = false;
  let keepPrevious = false;

  function add(destination, packageSource, type) {
    checkReplacement(destination, packageSource, type);
    const candidate = path.join(staging, `next-${entries.length}`);
    const previous = path.join(staging, `previous-${entries.length}`);
    entries.push({ destination, packageSource, type, candidate, previous });
    return candidate;
  }

  try {
    try {
      fs.mkdirSync(lock);
      locked = true;
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error(`安装目录已锁定：${lock}`);
      throw error;
    }
    let planScripts;
    for (const skill of skillPackages) {
      const target = path.join(skills, skill.name);
      const candidate = add(target, skill.source, skill.name === 'trd-writer' ? 'trd' : 'skill');
      copyPackage(skill.source, candidate);
      if (skill.name === 'trd-writer') planScripts = path.join(candidate, 'scripts');
    }
    for (const agent of agentPackages) {
      const target = path.join(agents, agent.name);
      copyPackage(agent.source, add(target, agent.source, 'agent'));
      if (path.basename(home) !== '.claude') {
        const config = add(path.join(agents, `${agent.name}.toml`), agent.source, 'role');
        writeAgentConfig(agent, path.join(target, 'AGENT.md'), config);
      }
    }
    installDependencies(planScripts);

    const changed = [];
    try {
      for (const entry of entries) {
        checkReplacement(entry.destination, entry.packageSource, entry.type);
        if (fileInfo(entry.destination)) fs.renameSync(entry.destination, entry.previous);
        changed.push(entry);
        fs.renameSync(entry.candidate, entry.destination);
      }
    } catch (error) {
      for (const entry of changed.reverse()) {
        try {
          if (fileInfo(entry.destination)) fs.renameSync(entry.destination, entry.candidate);
          if (fileInfo(entry.previous)) fs.renameSync(entry.previous, entry.destination);
        } catch {
          keepPrevious = true;
        }
      }
      if (keepPrevious) throw new Error(`安装回退失败，原文件保存在 ${staging}：${error.message}`);
      throw error;
    }
  } finally {
    try {
      if (!keepPrevious) fs.rmSync(staging, { recursive: true, force: true });
    } finally {
      if (locked) fs.rmdirSync(lock);
    }
  }

  console.log(`已安装 ${skillPackages.length} 个 skills 和 ${agentPackages.length} 个审查代理：${home}`);
  console.log(`已复制的 skills：${skillPackages.map(skill => skill.name).join('、')}`);
}

try {
  if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('请先安装 Node.js 22 或更高版本。');
  const { values } = parseArgs({ options: { 'skills-dir': { type: 'string' } } });
  const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
  install(path.resolve(values['skills-dir'] || path.join(codexHome, 'skills')), sourceRoot());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
