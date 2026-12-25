// 市场目录加载与共用工具（零依赖，Node >= 18）
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const CLAUDE_MANIFEST = join(ROOT, '.claude-plugin/marketplace.json');
export const CODEX_MANIFEST = join(ROOT, '.agents/plugins/marketplace.json');

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

// 解析 Markdown 顶部 YAML frontmatter 的单层键值（够用即可，不引入 YAML 依赖）
export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!m) return null;
  const out = {};
  let key = null;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (kv) {
      key = kv[1];
      out[key] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    } else if (key && /^\s+\S/.test(line)) {
      out[key] = `${out[key]} ${line.trim()}`;
    }
  }
  return out;
}

export function stripFrontmatter(text) {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

function listDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function listMd(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => e.name)
    .sort();
}

function makeSkill(dir, name, plugin = null) {
  const file = join(dir, name, 'SKILL.md');
  if (!existsSync(file)) return null;
  const enFile = join(dir, name, 'SKILL.en.md');
  const fm = parseFrontmatter(readFileSync(file, 'utf8')) || {};
  return {
    name,
    dir: join(dir, name),
    file,
    enFile: existsSync(enFile) ? enFile : null,
    description: fm.description || '',
    plugin,
  };
}

function makeRule(file, plugin = null, enFile = null) {
  const name = file.split('/').pop().replace(/\.md$/, '');
  const fm = parseFrontmatter(readFileSync(file, 'utf8')) || {};
  return {
    name,
    file,
    enFile: enFile && existsSync(enFile) ? enFile : null,
    description: fm.description || '',
    plugin,
  };
}

// 扫描 plugins/、skills/、rules/，得到可安装单元
export function loadCatalog() {
  const plugins = [];
  const skills = [];
  const rules = [];

  const pluginsDir = join(ROOT, 'plugins');
  for (const id of listDirs(pluginsDir)) {
    const dir = join(pluginsDir, id);
    const pluginSkills = listDirs(join(dir, 'skills'))
      .map((n) => makeSkill(join(dir, 'skills'), n, id))
      .filter(Boolean);
    const rulesDir = join(dir, 'rules');
    const pluginRules = listMd(rulesDir).map((f) =>
      makeRule(join(rulesDir, f), id, join(rulesDir, 'en', f)),
    );
    let manifest = {};
    const manifestFile = join(dir, '.claude-plugin/plugin.json');
    if (existsSync(manifestFile)) {
      try {
        manifest = readJson(manifestFile);
      } catch {
        manifest = {};
      }
    }
    plugins.push({
      name: id,
      dir,
      description: manifest.description || '',
      version: manifest.version || '',
      skills: pluginSkills,
      rules: pluginRules,
    });
    skills.push(...pluginSkills);
    rules.push(...pluginRules);
  }

  for (const n of listDirs(join(ROOT, 'skills'))) {
    const s = makeSkill(join(ROOT, 'skills'), n, null);
    if (s) skills.push(s);
  }
  for (const f of listMd(join(ROOT, 'rules'))) {
    rules.push(makeRule(join(ROOT, 'rules', f), null, join(ROOT, 'rules', 'en', f)));
  }

  return { plugins, skills, rules };
}
