#!/usr/bin/env node
// 市场校验器：校验双宿主清单、插件包、skill 与 rule 规范；本地与 CI 共用。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import {
  ROOT,
  CLAUDE_MANIFEST,
  CODEX_MANIFEST,
  readJson,
  parseFrontmatter,
  loadCatalog,
} from './catalog.mjs';

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const PERSONAL_PATH_RE = /\/Users\/|\/home\//;
const TEXT_EXT_RE = /\.(md|sh|py|mjs|js|json|tpl|jq|ya?ml)$/;

const rel = (p) => relative(ROOT, p);

function readManifest(path, label) {
  if (!existsSync(path)) {
    fail(`${label}: 文件不存在`);
    return null;
  }
  try {
    return readJson(path);
  } catch (e) {
    fail(`${label}: JSON 解析失败：${e.message}`);
    return null;
  }
}

function walk(dir, cb) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, cb);
    else cb(p);
  }
}

function listMdFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => e.name);
}

function checkSkill(file, dirName) {
  const where = rel(file);
  const fm = parseFrontmatter(readFileSync(file, 'utf8'));
  if (!NAME_RE.test(dirName)) fail(`${where}: skill 目录名必须是小写 kebab-case`);
  if (!fm) return fail(`${where}: 缺少 YAML frontmatter`);
  if (fm.name !== dirName) fail(`${where}: frontmatter 的 name 必须等于目录名 "${dirName}"`);
  if (!fm.description) fail(`${where}: frontmatter 缺少 description`);
}

function checkRule(file) {
  const where = rel(file);
  const text = readFileSync(file, 'utf8');
  const fm = parseFrontmatter(text);
  if (!fm) fail(`${where}: 缺少 YAML frontmatter`);
  else if (!fm.description) fail(`${where}: frontmatter 缺少 description`);
}

// ---------- 1. Claude Code 清单 ----------
const claudePlugins = new Map();
const claude = readManifest(CLAUDE_MANIFEST, '.claude-plugin/marketplace.json');
if (claude) {
  if (!NAME_RE.test(claude.name ?? '')) fail('.claude-plugin/marketplace.json: name 必须是小写 kebab-case');
  if (!claude.owner?.name) fail('.claude-plugin/marketplace.json: 缺少 owner.name');
  if (!claude.description) warnings.push('.claude-plugin/marketplace.json: 缺少 description');
  if (!Array.isArray(claude.plugins)) {
    fail('.claude-plugin/marketplace.json: plugins 必须是数组');
  } else {
    for (const entry of claude.plugins) {
      if (!NAME_RE.test(entry?.name ?? '')) {
        fail(`${entry?.name ?? '?'}: 插件名必须是小写 kebab-case`);
        continue;
      }
      if (claudePlugins.has(entry.name)) {
        fail(`插件 ${entry.name}: 在 Claude 清单中重复登记`);
        continue;
      }
      if (typeof entry.source !== 'string' || !entry.source.startsWith('./plugins/')) {
        fail(`插件 ${entry.name}: source 必须是相对路径 ./plugins/<插件id>`);
        continue;
      }
      const dir = resolve(ROOT, entry.source);
      if (!existsSync(dir)) {
        fail(`插件 ${entry.name}: source 目录不存在 ${entry.source}`);
        continue;
      }
      if (!entry.description) fail(`插件 ${entry.name}: 清单条目缺少 description`);
      claudePlugins.set(entry.name, { dir, entry });
    }
  }
}

// ---------- 2. Codex 清单 ----------
const codexPlugins = new Map();
const codex = readManifest(CODEX_MANIFEST, '.agents/plugins/marketplace.json');
if (codex) {
  if (codex.name !== claude?.name) fail('.agents/plugins/marketplace.json: name 必须与 Claude 清单一致');
  if (!Array.isArray(codex.plugins)) {
    fail('.agents/plugins/marketplace.json: plugins 必须是数组');
  } else {
    for (const entry of codex.plugins) {
      if (!NAME_RE.test(entry?.name ?? '')) {
        fail(`${entry?.name ?? '?'}: 插件名必须是小写 kebab-case`);
        continue;
      }
      if (codexPlugins.has(entry.name)) {
        fail(`插件 ${entry.name}: 在 Codex 清单中重复登记`);
        continue;
      }
      const src = entry.source;
      if (src?.source !== 'local' || typeof src.path !== 'string' || !src.path.startsWith('./plugins/')) {
        fail(`插件 ${entry.name}: source 必须是 { source: "local", path: "./plugins/<插件id>" }`);
        continue;
      }
      const dir = resolve(ROOT, src.path);
      if (!existsSync(dir)) {
        fail(`插件 ${entry.name}: source 目录不存在 ${src.path}`);
        continue;
      }
      codexPlugins.set(entry.name, { dir, entry });
    }
  }
}

// 两侧登记集合与目录一致
for (const name of claudePlugins.keys()) {
  if (codex && !codexPlugins.has(name)) fail(`插件 ${name}: 仅登记在 Claude 清单，Codex 清单缺失`);
}
for (const name of codexPlugins.keys()) {
  if (claude && !claudePlugins.has(name)) fail(`插件 ${name}: 仅登记在 Codex 清单，Claude 清单缺失`);
}
for (const [name, c] of claudePlugins) {
  const x = codexPlugins.get(name);
  if (x && x.dir !== c.dir) fail(`插件 ${name}: 两侧清单指向的目录不一致`);
}

// ---------- 3. 插件包 ----------
const skillNames = new Map();
const ruleNames = new Map();
const catalog = loadCatalog();

function registerUnique(seen, name, where, kind) {
  if (seen.has(name)) {
    fail(`${kind} 名称冲突：${name}（${seen.get(name)} 与 ${where}）`);
  } else {
    seen.set(name, where);
  }
}

for (const plugin of catalog.plugins) {
  const id = plugin.name;
  const base = `plugins/${id}/`;

  if (!existsSync(join(plugin.dir, '.claude-plugin/plugin.json'))) fail(`${base}.claude-plugin/plugin.json: 文件不存在`);
  if (!existsSync(join(plugin.dir, '.codex-plugin/plugin.json'))) fail(`${base}.codex-plugin/plugin.json: 文件不存在`);

  const manifests = {
    claude: readManifest(join(plugin.dir, '.claude-plugin/plugin.json'), `${base}.claude-plugin/plugin.json`),
    codex: readManifest(join(plugin.dir, '.codex-plugin/plugin.json'), `${base}.codex-plugin/plugin.json`),
  };
  for (const [host, m] of Object.entries(manifests)) {
    if (!m) continue;
    if (m.name !== id) fail(`${base}.${host}-plugin/plugin.json: name 必须等于插件目录名 "${id}"`);
    if (!SEMVER_RE.test(m.version ?? '')) fail(`${base}.${host}-plugin/plugin.json: version 必须是 x.y.z`);
    if (!m.description) fail(`${base}.${host}-plugin/plugin.json: 缺少 description`);
  }
  if (manifests.claude && manifests.codex) {
    if (manifests.claude.version !== manifests.codex.version) {
      fail(`${base}: 两侧 plugin.json 的 version 不一致`);
    }
  }
  // 可选：Antigravity (agy) 插件清单
  const agyManifest = `${base}plugin.json`;
  if (existsSync(join(plugin.dir, 'plugin.json'))) {
    const m = readManifest(join(plugin.dir, 'plugin.json'), agyManifest);
    if (m && m.name !== id) fail(`${agyManifest}: name 必须等于插件目录名 "${id}"`);
  }

  if (!plugin.skills.length && !plugin.rules.length) {
    fail(`${base}: 插件至少包含 1 个 skill 或 1 条 rule`);
  }

  for (const skill of plugin.skills) {
    if (!NAME_RE.test(skill.name)) fail(`${base}skills/${skill.name}: 目录名必须是小写 kebab-case`);
    checkSkill(skill.file, skill.name);
    if (skill.enFile) checkSkill(skill.enFile, skill.name);
    registerUnique(skillNames, skill.name, `${base}skills/${skill.name}`, 'skill');
  }
  for (const rule of plugin.rules) {
    if (!NAME_RE.test(rule.name)) fail(`${base}rules/${rule.name}.md: 文件名必须是小写 kebab-case`);
    checkRule(rule.file);
    if (rule.enFile) checkRule(rule.enFile);
    registerUnique(ruleNames, rule.name, `${base}rules/${rule.name}.md`, 'rule');
  }
  for (const f of listMdFiles(join(plugin.dir, 'rules/en'))) {
    if (!existsSync(join(plugin.dir, 'rules', f))) {
      fail(`${base}rules/en/${f}: 没有对应的默认规则 ${base}rules/${f}`);
    }
  }
}

// ---------- 4. 顶层独立 skill / rule ----------
for (const skill of catalog.skills.filter((s) => !s.plugin)) {
  if (!NAME_RE.test(skill.name)) fail(`skills/${skill.name}: 目录名必须是小写 kebab-case`);
  checkSkill(skill.file, skill.name);
  if (skill.enFile) checkSkill(skill.enFile, skill.name);
  registerUnique(skillNames, skill.name, `skills/${skill.name}`, 'skill');
}
for (const rule of catalog.rules.filter((r) => !r.plugin)) {
  if (!NAME_RE.test(rule.name)) fail(`rules/${rule.name}.md: 文件名必须是小写 kebab-case`);
  checkRule(rule.file);
  if (rule.enFile) checkRule(rule.enFile);
  registerUnique(ruleNames, rule.name, `rules/${rule.name}.md`, 'rule');
}
for (const f of listMdFiles(join(ROOT, 'rules/en'))) {
  if (!existsSync(join(ROOT, 'rules', f))) fail(`rules/en/${f}: 没有对应的默认规则 rules/${f}`);
}

// 可安装单元重名（插件 vs 规则）
const unitNames = new Set();
for (const plugin of catalog.plugins) {
  if (unitNames.has(plugin.name)) fail(`安装单元重名：${plugin.name}`);
  unitNames.add(plugin.name);
}
for (const name of ruleNames.keys()) {
  if (unitNames.has(name)) fail(`安装单元重名：规则 "${name}" 与插件同名`);
}

// ---------- 5. 卫生检查 ----------
for (const dir of ['plugins', 'skills', 'rules']) {
  walk(join(ROOT, dir), (p) => {
    if (p.endsWith('.DS_Store')) fail(`${rel(p)}: 禁止提交 .DS_Store`);
  });
  walk(join(ROOT, dir), (p) => {
    if (!TEXT_EXT_RE.test(p)) return;
    const text = readFileSync(p, 'utf8');
    if (PERSONAL_PATH_RE.test(text)) fail(`${rel(p)}: 出现个人绝对路径（/Users 或 /home）`);
  });
}

// ---------- 输出 ----------
for (const w of warnings) console.log(`⚠ ${w}`);
if (errors.length) {
  console.error(`✖ 校验失败（${errors.length} 项）`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const skillCount = [...skillNames.keys()].length;
const ruleCount = ruleNames.size;
console.log(
  `✔ 校验通过：${catalog.plugins.length} 个插件、${skillCount} 个 skill、${ruleCount} 条规则`,
);
