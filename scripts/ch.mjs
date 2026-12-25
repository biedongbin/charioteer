#!/usr/bin/env node
// charioteer CLI：把市场里的 plugins / skills / rules 直装到多个 AI coding agent（零依赖）
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog, stripFrontmatter } from './catalog.mjs';

const ALL_HOSTS = ['claude', 'codex', 'opencode', 'agy', 'dsh'];
const VALID_HOSTS = [...ALL_HOSTS, 'agents'];

const USAGE = `charioteer — 跨宿主 AI Agent 插件市场 CLI

用法：
  node scripts/ch.mjs list [--json]
  node scripts/ch.mjs info <名称>
  node scripts/ch.mjs install <名称...> [--host <宿主>] [--scope user|project] [--project <目录>] [--lang zh|en|auto] [--force]
  node scripts/ch.mjs uninstall <名称...> [--host <宿主>] [--scope user|project] [--project <目录>]
  node scripts/ch.mjs validate

参数：
  --host      目标宿主，逗号分隔：claude,codex,opencode,agy,dsh,agents，或 all（默认 claude）
  --scope     user（默认，装到本机用户目录）或 project（装到目标项目）
  --project   project 作用域下的项目根目录，默认当前目录
  --lang      规则/技能文档语言：zh|en|auto（默认 auto：CHARIOTEER_LANG > LC_ALL > LC_MESSAGES > LANG；
              zh* → zh，其余已设置 → en，未设置 → zh）
  --force     覆盖已存在的同名 skill / rule（旧文件改名为 *.bak-<时间戳>）
  --json      list 输出 JSON

宿主落位：
  claude    skills -> ~/.claude/skills（或 <p>/.claude/skills），rules -> ~/.claude/rules/*.md（或 <p>/.claude/rules/）
  codex     skills -> ~/.agents/skills（或 <p>/.agents/skills），rules -> ~/.codex/AGENTS.md 区块（或 <p>/AGENTS.md）
  opencode  skills -> ~/.config/opencode/skills（或 <p>/.opencode/skills），rules -> ~/.config/opencode/AGENTS.md 区块（或 <p>/AGENTS.md）
  agy       skills -> ~/.gemini/config/skills（或 <p>/.agents/skills），rules -> ~/.gemini/config/rules/*.md（或 <p>/.agents/rules/）
  dsh       skills -> ~/.dsh/skills（或 <p>/.agents/skills），rules -> ~/.dsh/AGENTS.md 区块（或 <p>/.agents/rules/）
  agents    任意读取 .agents/skills + AGENTS.md 的 agent：skills -> ~/.agents/skills（或 <p>/.agents/skills），rules -> AGENTS.md 区块

示例：
  node scripts/ch.mjs install flash-rules --host all --scope user
  node scripts/ch.mjs install flash-rules --host all --scope user --lang en
  node scripts/ch.mjs install flash-rules --host claude --scope project --project .
  node scripts/ch.mjs install retell --host claude --scope user
  node scripts/ch.mjs install workflow --host codex --scope project --project .
`;

function fail(msg) {
  console.error(`✖ ${msg}`);
  process.exit(2);
}

function normalizeLang(raw) {
  const s = String(raw).toLowerCase();
  if (s === 'auto') return 'auto';
  if (s === 'zh' || s.startsWith('zh-') || s.startsWith('zh_')) return 'zh';
  if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en';
  fail(`--lang 只能是 zh|en|auto，收到 "${raw}"`);
}

function resolveLang(lang) {
  if (lang !== 'auto') return lang;
  const env =
    process.env.CHARIOTEER_LANG ||
    process.env.LC_ALL ||
    process.env.LC_MESSAGES ||
    process.env.LANG ||
    '';
  if (/^zh/i.test(env)) return 'zh';
  if (env.trim()) return 'en';
  return 'zh';
}

function parseArgs(argv) {
  const opts = {
    host: 'claude',
    hosts: [],
    scope: 'user',
    project: process.cwd(),
    lang: 'auto',
    force: false,
    json: false,
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--host' || a === '--scope' || a === '--project' || a === '--lang') {
      const v = argv[++i];
      if (!v) fail(`${a} 缺少参数值`);
      opts[a.slice(2)] = v;
    } else if (a === '--force' || a === '-f') {
      opts.force = true;
    } else if (a === '--json') {
      opts.json = true;
    } else if (a === '--help' || a === '-h') {
      opts.help = true;
    } else if (a.startsWith('--')) {
      fail(`未知参数：${a}`);
    } else {
      pos.push(a);
    }
  }
  if (!['user', 'project'].includes(opts.scope)) fail('--scope 只能是 user|project');
  opts.lang = normalizeLang(opts.lang);
  const rawHosts = opts.host.toLowerCase() === 'all' ? ALL_HOSTS : opts.host.toLowerCase().split(',');
  const hosts = [...new Set(rawHosts.map((s) => s.trim()).filter(Boolean))];
  for (const h of hosts) {
    if (!VALID_HOSTS.includes(h)) fail(`未知宿主 "${h}"，可选：${VALID_HOSTS.join(', ')} 或 all`);
  }
  opts.hosts = hosts;
  return { opts, pos };
}

function buildIndex(catalog) {
  return {
    plugins: new Map(catalog.plugins.map((p) => [p.name, p])),
    skills: new Map(catalog.skills.map((s) => [s.name, s])),
    rules: new Map(catalog.rules.map((r) => [r.name, r])),
  };
}

function knownNames(idx) {
  return [...idx.plugins.keys(), ...idx.skills.keys(), ...idx.rules.keys()].join(', ');
}

function resolveUnit(name, idx) {
  if (idx.plugins.has(name)) {
    const p = idx.plugins.get(name);
    return { kind: 'plugin', unit: p, skills: p.skills, rules: p.rules };
  }
  if (idx.skills.has(name)) {
    const s = idx.skills.get(name);
    return { kind: 'skill', unit: s, skills: [s], rules: [] };
  }
  if (idx.rules.has(name)) {
    const r = idx.rules.get(name);
    return { kind: 'rule', unit: r, skills: [], rules: [r] };
  }
  return null;
}

function hostTarget(host, scope, project) {
  const base = scope === 'project' ? resolve(project) : null;
  if (base && (!existsSync(base) || !statSync(base).isDirectory())) {
    fail(`项目目录不存在：${base}`);
  }
  const home = homedir();
  const codexHome = process.env.CODEX_HOME || join(home, '.codex');

  switch (host) {
    case 'claude':
      return {
        host,
        skillsDir: base ? join(base, '.claude/skills') : join(home, '.claude/skills'),
        ruleSink: { type: 'files', dir: base ? join(base, '.claude/rules') : join(home, '.claude/rules') },
      };
    case 'codex':
      return {
        host,
        skillsDir: base ? join(base, '.agents/skills') : join(home, '.agents/skills'),
        ruleSink: { type: 'agents', file: base ? join(base, 'AGENTS.md') : join(codexHome, 'AGENTS.md') },
      };
    case 'opencode':
      return {
        host,
        skillsDir: base ? join(base, '.opencode/skills') : join(home, '.config/opencode/skills'),
        ruleSink: {
          type: 'agents',
          file: base ? join(base, 'AGENTS.md') : join(home, '.config/opencode/AGENTS.md'),
        },
      };
    case 'agy':
      return {
        host,
        skillsDir: base ? join(base, '.agents/skills') : join(home, '.gemini/config/skills'),
        ruleSink: {
          type: 'files',
          dir: base ? join(base, '.agents/rules') : join(home, '.gemini/config/rules'),
        },
      };
    case 'dsh':
      return {
        host,
        skillsDir: base ? join(base, '.agents/skills') : join(home, '.dsh/skills'),
        ruleSink: base
          ? { type: 'files', dir: join(base, '.agents/rules') }
          : { type: 'agents', file: join(home, '.dsh/AGENTS.md') },
      };
    case 'agents':
      return {
        host,
        skillsDir: base ? join(base, '.agents/skills') : join(home, '.agents/skills'),
        ruleSink: {
          type: 'agents',
          file: base ? join(base, 'AGENTS.md') : join(home, '.agents/AGENTS.md'),
        },
      };
    default:
      fail(`未知宿主：${host}`);
  }
}

function backupPath(p, stamp) {
  let bak = `${p}.bak-${stamp}`;
  for (let i = 1; existsSync(bak); i++) bak = `${p}.bak-${stamp}-${i}`;
  return bak;
}

function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function installSkill(skill, destRoot, stamp, force, stats, lang) {
  const dest = join(destRoot, skill.name);
  if (stats.skills.has(dest)) return;
  stats.skills.add(dest);
  const copyInto = (target) => {
    cpSync(skill.dir, target, {
      recursive: true,
      filter: (src) => basename(src) !== 'SKILL.en.md',
    });
    if (lang === 'en' && skill.enFile) {
      writeFileSync(join(target, 'SKILL.md'), readFileSync(skill.enFile));
    }
  };
  if (existsSync(dest)) {
    if (!force) {
      console.log(`  [skip] skill ${skill.name} 已存在：${dest}（加 --force 覆盖）`);
      stats.skipped++;
      return;
    }
    const bak = backupPath(dest, stamp);
    renameSync(dest, bak);
    copyInto(dest);
    console.log(`  [ok]   skill ${skill.name} -> ${dest}（旧目录已备份为 ${bak}）`);
    stats.installed++;
    return;
  }
  mkdirSync(destRoot, { recursive: true });
  copyInto(dest);
  console.log(`  [ok]   skill ${skill.name} -> ${dest}`);
  stats.installed++;
}

function installRuleFile(rule, dir, stamp, force, stats) {
  const dest = join(dir, `${rule.name}.md`);
  if (stats.ruleFiles.has(dest)) return;
  stats.ruleFiles.add(dest);
  if (existsSync(dest)) {
    if (!force) {
      console.log(`  [skip] rule ${rule.name} 已存在：${dest}（加 --force 覆盖）`);
      stats.skipped++;
      return;
    }
    const bak = backupPath(dest, stamp);
    renameSync(dest, bak);
    cpSync(rule.file, dest);
    console.log(`  [ok]   rule ${rule.name} -> ${dest}（旧文件已备份为 ${bak}）`);
    stats.installed++;
    return;
  }
  mkdirSync(dir, { recursive: true });
  cpSync(rule.file, dest);
  console.log(`  [ok]   rule ${rule.name} -> ${dest}`);
  stats.installed++;
}

function upsertRuleBlock(agentsFile, rule, stats) {
  const key = `${agentsFile}::${rule.name}`;
  if (stats.ruleBlocks.has(key)) return;
  stats.ruleBlocks.add(key);
  const content = readFileSync(rule.file, 'utf8');
  const start = `<!-- ch:rule:${rule.name}:start -->`;
  const end = `<!-- ch:rule:${rule.name}:end -->`;
  const body = stripFrontmatter(content).trim();
  const block = `${start}\n## Rule: ${rule.name}\n\n${body}\n${end}`;
  const old = existsSync(agentsFile) ? readFileSync(agentsFile, 'utf8') : '';
  const re = new RegExp(`${escRe(start)}[\\s\\S]*?${escRe(end)}`);
  mkdirSync(dirname(agentsFile), { recursive: true });
  if (re.test(old)) {
    writeFileSync(agentsFile, old.replace(re, () => block));
    console.log(`  [ok]   rule ${rule.name} -> 更新 ${agentsFile} 托管区块`);
  } else {
    const sep = old.length === 0 ? '' : old.endsWith('\n') ? '\n' : '\n\n';
    writeFileSync(agentsFile, `${old}${sep}${block}\n`);
    console.log(`  [ok]   rule ${rule.name} -> 追加 ${agentsFile} 托管区块`);
  }
  stats.installed++;
}

function removeRuleBlock(agentsFile, name, stats) {
  const key = `${agentsFile}::${name}`;
  if (stats.ruleBlocks.has(key)) return;
  stats.ruleBlocks.add(key);
  if (!existsSync(agentsFile)) return;
  const old = readFileSync(agentsFile, 'utf8');
  const start = `<!-- ch:rule:${name}:start -->`;
  const end = `<!-- ch:rule:${name}:end -->`;
  const re = new RegExp(`\\n?${escRe(start)}[\\s\\S]*?${escRe(end)}\\n?`);
  if (!re.test(old)) return;
  let next = old.replace(re, '\n');
  next = next.replace(/\n{3,}/g, '\n\n').trimStart();
  if (next && !next.endsWith('\n')) next += '\n';
  writeFileSync(agentsFile, next);
  console.log(`  [ok]   rule ${name} -> 移除 ${agentsFile} 托管区块`);
  stats.removed++;
}

function printList(catalog) {
  console.log('可安装单元（charioteer）\n');
  if (catalog.plugins.length) {
    console.log('PLUGIN');
    for (const p of catalog.plugins) {
      const parts = [];
      if (p.skills.length) parts.push(`${p.skills.length} skill`);
      if (p.rules.length) parts.push(`${p.rules.length} rule`);
      console.log(`  ${p.name.padEnd(18)} ${parts.join(' + ').padEnd(14)} ${p.description}`);
    }
    console.log('');
  }
  if (catalog.skills.length) {
    console.log('SKILL');
    for (const s of catalog.skills) {
      const owner = s.plugin ? `(${s.plugin})` : '';
      console.log(`  ${s.name.padEnd(18)} ${owner.padEnd(14)} ${s.description.split('\n')[0].slice(0, 90)}`);
    }
    console.log('');
  }
  if (catalog.rules.length) {
    console.log('RULE');
    for (const r of catalog.rules) {
      const owner = r.plugin ? `(${r.plugin})` : '';
      console.log(`  ${r.name.padEnd(18)} ${owner.padEnd(14)} ${r.description.split('\n')[0].slice(0, 90)}`);
    }
    console.log('');
  }
  console.log('用法：node scripts/ch.mjs install <名称> --host claude|codex|opencode|agy|dsh|all [--scope user|project]');
}

const { opts, pos } = parseArgs(process.argv.slice(2));
const [cmd = 'list', ...names] = pos;
const catalog = loadCatalog();
const idx = buildIndex(catalog);

if (opts.help || cmd === 'help') {
  console.log(USAGE);
  process.exit(0);
}

if (cmd === 'list') {
  if (opts.json) console.log(JSON.stringify(catalog, null, 2));
  else printList(catalog);
  process.exit(0);
}

if (cmd === 'validate') {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'validate.mjs');
  const r = spawnSync(process.execPath, [script], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}

if (cmd === 'info') {
  if (!names.length) fail('用法：ch info <名称>');
  const unit = resolveUnit(names[0], idx);
  if (!unit) fail(`未找到 "${names[0]}"，可安装：${knownNames(idx)}`);
  console.log(`${unit.unit.name}  (${unit.kind})`);
  if (unit.unit.version) console.log(`version: ${unit.unit.version}`);
  if (unit.unit.description) console.log(unit.unit.description);
  if (unit.kind === 'plugin') {
    console.log(`skills: ${unit.skills.map((s) => s.name).join(', ') || '-'}`);
    console.log(`rules:  ${unit.rules.map((r) => r.name).join(', ') || '-'}`);
    const hasEn = [...unit.skills, ...unit.rules].some((x) => x.enFile);
    console.log(`langs:  ${hasEn ? 'zh, en' : 'zh'}`);
    console.log(`dir:    ${unit.unit.dir}`);
  } else if (unit.kind === 'skill') {
    console.log(`langs:  ${unit.unit.enFile ? 'zh, en' : 'zh'}`);
    console.log(`dir:    ${unit.unit.dir}`);
  } else {
    console.log(`langs:  ${unit.unit.enFile ? 'zh, en' : 'zh'}`);
    console.log(`file:   ${unit.unit.file}`);
  }
  process.exit(0);
}

if (cmd !== 'install' && cmd !== 'uninstall') {
  console.error(`未知命令：${cmd}\n`);
  console.error(USAGE);
  process.exit(2);
}
if (!names.length) fail('请指定名称（先运行 list 查看可安装单元）');

const targets = opts.hosts.map((h) => hostTarget(h, opts.scope, opts.project));
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);

if (cmd === 'install') {
  const lang = resolveLang(opts.lang);
  const stats = { installed: 0, skipped: 0, skills: new Set(), ruleFiles: new Set(), ruleBlocks: new Set() };
  console.log(`文档语言：${lang}`);
  for (const name of names) {
    const unit = resolveUnit(name, idx);
    if (!unit) fail(`未找到 "${name}"，可安装：${knownNames(idx)}`);
    for (const t of targets) {
      for (const skill of unit.skills) installSkill(skill, t.skillsDir, stamp, opts.force, stats, lang);
      for (const rule of unit.rules) {
        const localized = lang === 'en' && rule.enFile ? { ...rule, file: rule.enFile } : rule;
        if (t.ruleSink.type === 'files') installRuleFile(localized, t.ruleSink.dir, stamp, opts.force, stats);
        else upsertRuleBlock(t.ruleSink.file, localized, stats);
      }
    }
  }
  console.log(`\n完成：安装/更新 ${stats.installed} 项，跳过 ${stats.skipped} 项。`);
  process.exit(0);
}

// uninstall
const stats = { removed: 0, ruleBlocks: new Set(), skills: new Set(), ruleFiles: new Set() };
for (const name of names) {
  const unit = resolveUnit(name, idx);
  if (!unit) fail(`未找到 "${name}"，可安装：${knownNames(idx)}`);
  for (const t of targets) {
    for (const skill of unit.skills) {
      const dest = join(t.skillsDir, skill.name);
      if (stats.skills.has(dest)) continue;
      stats.skills.add(dest);
      if (existsSync(dest)) {
        rmSync(dest, { recursive: true, force: true });
        console.log(`  [ok]   移除 skill ${skill.name}：${dest}`);
        stats.removed++;
      }
    }
    for (const rule of unit.rules) {
      if (t.ruleSink.type === 'files') {
        const dest = join(t.ruleSink.dir, `${rule.name}.md`);
        if (stats.ruleFiles.has(dest)) continue;
        stats.ruleFiles.add(dest);
        if (existsSync(dest)) {
          rmSync(dest, { force: true });
          console.log(`  [ok]   移除 rule ${rule.name}：${dest}`);
          stats.removed++;
        }
      } else {
        removeRuleBlock(t.ruleSink.file, rule.name, stats);
      }
    }
  }
}
console.log(`\n完成：移除 ${stats.removed} 项。`);
