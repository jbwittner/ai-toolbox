#!/usr/bin/env node
// Skill validator for the agentskills.io format and the ai-toolbox plugin rules.
// No dependencies: Node >= 20 only.
//
// Usage: node validate_skill.mjs <skill-dir>... [--strict] [--convention <file>]

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const STANDARD_KEYS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 1024;
const MIN_DESCRIPTION_LENGTH = 80;
const MAX_COMPATIBILITY_LENGTH = 500;
const MAX_BODY_LINES = 500;
const MIN_CASES_PER_TYPE = 2;
// Written as an escape so this file does not contain the character it forbids.
const EM_DASH = '\u2014';
const MAX_REPORTED_LINES = 10;
const SUPPORT_DIRS = ['references', 'templates', 'scripts', 'tests', 'assets'];
const DIRS_TO_CITE = ['references', 'templates'];

// Markers that show trigger situations in the description.
const TRIGGER_MARKERS = /(use (it |this skill )?(when|if|for|to|whenever)|when the user|whenever|as soon as)/i;
// Markers that show near misses (close requests that must not load the skill).
const NEAR_MISS_MARKERS = /\b(not for|not when|do not use|don't use)\b/i;
const VAGUE_TERMS = [
  'various', 'miscellaneous', 'stuff', 'things', 'etc.', 'and more', 'general help', 'any kind of',
  'generic utility', 'general tasks', 'multi-purpose', 'and so on',
];
// Platform-specific tool names, detected only between backticks.
const PLATFORM_TOOLS = new Set([
  'Bash', 'Read', 'Write', 'Edit', 'MultiEdit', 'Grep', 'Glob', 'LS', 'WebFetch', 'WebSearch',
  'TodoWrite', 'Task', 'Agent', 'NotebookEdit', 'AskUserQuestion', 'Skill',
  'str_replace_editor', 'str_replace_based_edit_tool', 'run_in_terminal', 'apply_patch', 'read_file',
  'create_file', 'replace_string_in_file', 'insert_edit_into_file', 'semantic_search', 'file_search',
  'grep_search', 'fetch_webpage', 'terminal', 'execute_code', 'skill_view', 'skill_manage',
]);

// ---------------------------------------------------------------------------
// Minimal YAML parser (the subset needed for skill front matter)
// ---------------------------------------------------------------------------

class YamlError extends Error {
  constructor(message, line) {
    super(`line ${line}: ${message}`);
  }
}

export function parseYaml(source, offset) {
  const lines = source.split(/\r?\n/);
  let i = 0;
  const indentOf = (l) => l.match(/^ */)[0].length;
  const skippable = (l) => /^\s*(#.*)?$/.test(l);
  const lineNo = () => i + offset;
  const skip = () => { while (i < lines.length && skippable(lines[i])) i++; };

  function scalar(raw, ln) {
    let v = raw.trim();
    if (v === '') return null;
    if (v.startsWith('"')) {
      const m = v.match(/^"((?:[^"\\]|\\.)*)"\s*(#.*)?$/);
      if (!m) throw new YamlError('unclosed double-quoted string', ln);
      try { return JSON.parse(`"${m[1]}"`); } catch { throw new YamlError('invalid escape sequence', ln); }
    }
    if (v.startsWith("'")) {
      const m = v.match(/^'((?:[^']|'')*)'\s*(#.*)?$/);
      if (!m) throw new YamlError('unclosed single-quoted string', ln);
      return m[1].replace(/''/g, "'");
    }
    if (v.startsWith('[')) {
      const m = v.match(/^\[(.*)\]\s*(#.*)?$/);
      if (!m) throw new YamlError('unclosed inline list', ln);
      if (m[1].trim() === '') return [];
      return m[1].split(',').map((e) => scalar(e, ln));
    }
    if (v.startsWith('{')) throw new YamlError('inline mapping "{...}" is not supported', ln);
    const comment = v.search(/\s#/);
    if (comment >= 0) v = v.slice(0, comment).trim();
    if (/^[&*!%@`|>]/.test(v)) throw new YamlError(`value starts with "${v[0]}": quote the value`, ln);
    if (/:\s/.test(v) || v.endsWith(':')) {
      throw new YamlError('unprotected ":" in a value: quote the value', ln);
    }
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v === 'null' || v === '~') return null;
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    return v;
  }

  function textBlock(indicator, parentIndent) {
    const style = indicator[0];
    const chomp = indicator.includes('-') ? '-' : indicator.includes('+') ? '+' : '';
    const content = [];
    let blockIndent = null;
    while (i < lines.length) {
      const l = lines[i];
      if (/^\s*$/.test(l)) { content.push(''); i++; continue; }
      const ind = indentOf(l);
      if (ind <= parentIndent) break;
      if (blockIndent === null) blockIndent = ind;
      if (ind < blockIndent) throw new YamlError('inconsistent indentation in a text block', lineNo());
      content.push(l.slice(blockIndent));
      i++;
    }
    let trailing = 0;
    while (content.length && content[content.length - 1] === '') { content.pop(); trailing++; }
    let text;
    if (style === '|') {
      text = content.join('\n');
    } else {
      text = '';
      for (const l of content) {
        if (l === '') text += '\n';
        else if (text === '' || text.endsWith('\n')) text += l;
        else text += ` ${l}`;
      }
    }
    if (text === '') return '';
    if (chomp === '-') return text;
    if (chomp === '+') return text + '\n'.repeat(trailing + 1);
    return `${text}\n`;
  }

  function list(indent) {
    const array = [];
    for (;;) {
      skip();
      if (i >= lines.length) break;
      const l = lines[i];
      const ind = indentOf(l);
      if (ind < indent) break;
      if (ind > indent) throw new YamlError('unexpected indentation in a list', lineNo());
      const t = l.slice(ind);
      if (!t.startsWith('-')) break;
      const m = t.match(/^-(?:\s+(.*))?$/);
      if (!m) throw new YamlError(`unrecognized list item: "${t}"`, lineNo());
      const v = (m[1] ?? '').trim();
      if (v === '') throw new YamlError('empty or nested list item is not supported', lineNo());
      if (/^[^"'\s][^:]*:(\s|$)/.test(v)) throw new YamlError('list of mappings is not supported', lineNo());
      array.push(scalar(v, lineNo()));
      i++;
    }
    return array;
  }

  function mapping(indent) {
    const object = {};
    for (;;) {
      skip();
      if (i >= lines.length) break;
      const l = lines[i];
      if (/^\s*\t/.test(l) || /^ *\t/.test(l)) throw new YamlError('tab characters are not allowed in indentation', lineNo());
      const ind = indentOf(l);
      if (ind < indent) break;
      if (ind > indent) throw new YamlError('unexpected indentation (for a multi-line value, quote it or use a ">" block)', lineNo());
      const m = l.slice(ind).match(/^([A-Za-z0-9_][\w.-]*|"[^"]+"|'[^']+')\s*:(?:\s+(.*))?$/);
      if (!m) throw new YamlError(`unrecognized line: "${l.trim()}"`, lineNo());
      const key = m[1].replace(/^["']|["']$/g, '');
      if (Object.hasOwn(object, key)) throw new YamlError(`duplicate key "${key}"`, lineNo());
      const rest = (m[2] ?? '').trim();
      const ln = lineNo();
      i++;
      if (/^[|>][-+]?\s*(#.*)?$/.test(rest)) {
        object[key] = textBlock(rest, ind);
      } else if (rest === '' || rest.startsWith('#')) {
        skip();
        const next = lines[i];
        if (next !== undefined && indentOf(next) > ind) {
          const t = next.trim();
          object[key] = t === '-' || t.startsWith('- ') ? list(indentOf(next)) : mapping(indentOf(next));
        } else if (next !== undefined && indentOf(next) === ind && /^-(\s|$)/.test(next.trim())) {
          object[key] = list(ind);
        } else {
          object[key] = null;
        }
      } else {
        object[key] = scalar(rest, ln);
      }
    }
    return object;
  }

  return mapping(0);
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

export function extractFrontMatter(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines[0] !== '---') return null;
  const end = lines.indexOf('---', 1);
  if (end === -1) return null;
  return {
    yaml: lines.slice(1, end).join('\n'),
    body: lines.slice(end + 1).join('\n'),
  };
}

function withoutCodeBlocks(text) {
  return text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '');
}

function inlineCode(text) {
  return [...withoutCodeBlocks(text).matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
}

function markdownLinks(text) {
  return [...withoutCodeBlocks(text).matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1]);
}

const hasPlaceholder = (p) => /[<>*{}$]/.test(p);

function citedPaths(body) {
  const supportPattern = new RegExp(`^(?:\\./)?(?:${SUPPORT_DIRS.join('|')})/[^\\s]+$`);
  const paths = new Set();
  for (const code of inlineCode(body)) {
    const first = code.split(/\s+/)[0];
    if (supportPattern.test(first) && !hasPlaceholder(first)) paths.add(first.replace(/^\.\//, ''));
  }
  for (const link of markdownLinks(body)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith('#') || hasPlaceholder(link)) continue;
    let decoded;
    try { decoded = decodeURI(link.split('#')[0]); } catch { decoded = link.split('#')[0]; }
    paths.add(decoded.replace(/^\.\//, ''));
  }
  paths.delete('');
  return [...paths];
}

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => path.join(e.parentPath ?? e.path, e.name));
}

// Convention: <prefix><domain>-<verb>[-<object>], domain and verb taken from a closed vocabulary.
function checkConvention(name, convention, error) {
  const { prefix, domains, verbs, source } = convention;
  if (!name.startsWith(prefix)) {
    error('name', `"${name}" does not start with the prefix "${prefix}"`);
    return;
  }
  const segments = name.slice(prefix.length).split('-').filter(Boolean);
  const format = `${prefix}<domain>-<verb>[-<object>]`;
  if (segments.length < 2) {
    error('name', `"${name}" does not follow the format ${format}`);
    return;
  }
  const [domain, verb] = segments;
  if (!Object.hasOwn(domains, domain)) {
    error('name', `domain "${domain}" is not in the vocabulary (${Object.keys(domains).join(', ')}); `
      + `to add one, edit ${source}`);
  }
  if (!Object.hasOwn(verbs, verb)) {
    const hint = Object.hasOwn(domains, verb) && Object.hasOwn(verbs, domain) ? ' (domain and verb swapped?)' : '';
    error('name', `verb "${verb}" is not in the vocabulary${hint} (${Object.keys(verbs).join(', ')}); `
      + `to add one, edit ${source}`);
  }
}

function loadConvention(file) {
  let raw;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`cannot read the naming convention file (${file}): ${e.message}`);
  }
  const word = /^[a-z0-9]+$/;
  const problems = [];
  if (typeof raw.prefix !== 'string' || !/^[a-z0-9]+-$/.test(raw.prefix)) {
    problems.push('"prefix" must be lowercase and end with a hyphen (e.g. "jbw-")');
  }
  for (const listName of ['domains', 'verbs']) {
    const value = raw[listName];
    if (typeof value !== 'object' || value === null || Array.isArray(value) || Object.keys(value).length === 0) {
      problems.push(`"${listName}" must be a non-empty table { "term": "definition" }`);
      continue;
    }
    for (const [term, definition] of Object.entries(value)) {
      if (!word.test(term)) problems.push(`${listName}: "${term}" must be a single lowercase ASCII word`);
      if (typeof definition !== 'string' || definition.trim() === '') problems.push(`${listName}: "${term}" has no definition`);
    }
  }
  if (problems.length) throw new Error(`invalid naming convention file (${file}):\n  - ${problems.join('\n  - ')}`);
  const source = path.relative(process.cwd(), file) || file;
  return { prefix: raw.prefix, domains: raw.domains, verbs: raw.verbs, source };
}

function validateSkill(skillDir, convention) {
  const findings = [];
  const error = (field, message) => findings.push({ level: 'error', field, message });
  const warn = (field, message) => findings.push({ level: 'warning', field, message });
  const info = (field, message) => findings.push({ level: 'info', field, message });

  const root = path.resolve(skillDir);
  const dirName = path.basename(root);

  if (!existsSync(root) || !statSync(root).isDirectory()) {
    error('directory', `directory not found: ${skillDir}`);
    return findings;
  }

  // --- SKILL.md and front matter ------------------------------------------
  const skillFile = path.join(root, 'SKILL.md');
  if (!existsSync(skillFile)) {
    error('SKILL.md', 'SKILL.md is missing (exact name, uppercase)');
    return findings;
  }
  const text = readFileSync(skillFile, 'utf8');
  const fm = extractFrontMatter(text);
  if (!fm) {
    error('front matter', 'SKILL.md must start with a YAML block between two "---" lines');
    return findings;
  }
  let meta;
  try {
    meta = parseYaml(fm.yaml, 2);
  } catch (e) {
    error('front matter', `invalid YAML, ${e.message}`);
    return findings;
  }

  for (const key of Object.keys(meta)) {
    if (!STANDARD_KEYS.has(key)) {
      warn('front matter', `non-standard key "${key}": move it under "metadata"`);
    }
  }

  // --- name ---------------------------------------------------------------
  const name = meta.name;
  if (typeof name !== 'string' || name.trim() === '') {
    error('name', '"name" is missing or empty');
  } else {
    if (name.length > MAX_NAME_LENGTH) error('name', `${name.length} characters (max ${MAX_NAME_LENGTH})`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      error('name', `"${name}": lowercase letters, digits and hyphens only, no leading, trailing or double hyphen`);
    }
    if (name !== dirName) error('name', `"${name}" differs from the directory name "${dirName}"`);
    checkConvention(name, convention, error);
    if (/(anthropic|claude)/.test(name)) warn('name', 'the words "anthropic" and "claude" are reserved on some platforms');
  }

  // --- description --------------------------------------------------------
  const description = typeof meta.description === 'string' ? meta.description.trim() : meta.description;
  if (typeof description !== 'string' || description === '') {
    error('description', '"description" is missing or empty');
  } else {
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      error('description', `${description.length} characters (max ${MAX_DESCRIPTION_LENGTH})`);
    }
    if (description.length < MIN_DESCRIPTION_LENGTH) {
      error('description', `too short (${description.length} characters, min ${MIN_DESCRIPTION_LENGTH}): say what the skill does and when to use it`);
    }
    if (/[<>]/.test(description)) error('description', 'angle brackets "<" or ">" are not allowed (rejected by some platforms)');
    if (!TRIGGER_MARKERS.test(description)) {
      warn('description', 'no explicit trigger situation: add "Use when..." followed by concrete cases');
    }
    if (!NEAR_MISS_MARKERS.test(description)) {
      warn('description', 'no near miss: end with "Not for..." and the close requests that belong elsewhere, with the sibling skill in parentheses');
    }
    const lower = description.toLowerCase();
    const vague = VAGUE_TERMS.filter((t) => lower.includes(t));
    if (vague.length) warn('description', `vague terms: ${vague.map((t) => `"${t}"`).join(', ')}`);
    if (/\b(you|your|we|our)\b/i.test(description) || /\bI\b/.test(description)) {
      warn('description', 'write in the third person (no "I", "you" or "we")');
    }
  }

  // --- other standard keys --------------------------------------------------
  if (meta.license !== undefined && typeof meta.license !== 'string') error('license', 'must be a string');
  if (meta.compatibility !== undefined) {
    if (typeof meta.compatibility !== 'string') error('compatibility', 'must be a string');
    else if (meta.compatibility.length > MAX_COMPATIBILITY_LENGTH) {
      error('compatibility', `${meta.compatibility.length} characters (max ${MAX_COMPATIBILITY_LENGTH})`);
    }
  }
  if (meta.metadata !== undefined && meta.metadata !== null) {
    if (typeof meta.metadata !== 'object' || Array.isArray(meta.metadata)) {
      error('metadata', 'must be a key-value table');
    } else {
      for (const [key, value] of Object.entries(meta.metadata)) {
        if (typeof value !== 'string') {
          info('metadata', `"${key}" is not a string: the spec recommends text values (tolerated)`);
        }
      }
    }
  }
  // --- metadata.depends-on: other skills this skill follows during its steps ---
  const dependsOn = meta.metadata && typeof meta.metadata === 'object' ? meta.metadata['depends-on'] : undefined;
  if (dependsOn !== undefined) {
    if (typeof dependsOn !== 'string') {
      error('depends-on', 'metadata.depends-on must be a string of comma-separated skill names');
    } else {
      for (const dependency of parseDependsOn(dependsOn)) {
        if (dependency === name) error('depends-on', `"${dependency}" is the skill itself`);
        else if (!existsSync(path.join(path.dirname(root), dependency, 'SKILL.md'))) {
          error('depends-on', `"${dependency}" is not a skill of this repository (no ${dependency}/SKILL.md next to this skill)`);
        }
      }
    }
  }

  if (meta['allowed-tools'] !== undefined) {
    warn('allowed-tools', 'experimental field, not portable across platforms: avoid it');
  }

  // --- body ---------------------------------------------------------------
  const body = fm.body;
  if (body.trim() === '') {
    error('body', 'the SKILL.md body is empty');
  } else {
    const lineCount = body.split(/\r?\n/).length;
    if (lineCount > MAX_BODY_LINES) {
      warn('body', `${lineCount} lines (recommended: under ${MAX_BODY_LINES}); move details to references/`);
    }
  }

  const codes = inlineCode(body);
  const tools = [...new Set(codes.filter((c) => PLATFORM_TOOLS.has(c)))];
  if (tools.length) {
    warn('body', `platform-specific tool names: ${tools.map((o) => `"${o}"`).join(', ')}; describe the action, not the tool`);
  }
  for (const code of codes) {
    const first = code.split(/\s+/)[0];
    if (hasPlaceholder(first)) continue;
    if (/^(\/|~\/|[A-Za-z]:\\)/.test(first)) {
      warn('paths', `absolute path "${first}": cite paths relative to the skill root`);
    } else if (/^(\.\/)?skills\/[a-z0-9-]+\//.test(first)) {
      warn('paths', `path from the repository root "${first}": cite paths relative to the skill root`);
    }
  }

  // --- cited files ----------------------------------------------------------
  const cited = citedPaths(body);
  for (const relative of cited) {
    const absolute = path.resolve(root, relative);
    if (!absolute.startsWith(root + path.sep) && absolute !== root) {
      warn('files', `"${relative}" is outside the skill directory`);
      continue;
    }
    if (!existsSync(absolute)) error('files', `cited file not found: ${relative}`);
  }
  const citedNormalized = new Set(cited.map((c) => path.normalize(c.replace(/\/$/, ''))));
  for (const subDir of DIRS_TO_CITE) {
    for (const file of listFiles(path.join(root, subDir))) {
      const relative = path.relative(root, file);
      if (!citedNormalized.has(path.normalize(relative))) {
        warn('files', `"${relative.split(path.sep).join('/')}" is not cited anywhere in SKILL.md`);
      }
    }
  }

  // --- tests/test-cases.json --------------------------------------------------
  const testsFile = path.join(root, 'tests', 'test-cases.json');
  if (!existsSync(testsFile)) {
    error('tests', 'tests/test-cases.json is missing');
  } else {
    let data;
    try {
      data = JSON.parse(readFileSync(testsFile, 'utf8'));
    } catch (e) {
      error('tests', `tests/test-cases.json: invalid JSON (${e.message})`);
    }
    if (data !== undefined) checkTestCases(data, name, error, warn);
  }

  // --- typography: em dash forbidden in every skill file --------------------
  for (const file of listFiles(root)) {
    const content = readFileSync(file);
    if (content.includes(0)) continue; // binary file
    const relative = path.relative(root, file).split(path.sep).join('/');
    const lines = content.toString('utf8').split(/\r?\n/);
    const bad = [];
    lines.forEach((l, k) => { if (l.includes(EM_DASH)) bad.push(k + 1); });
    if (bad.length) {
      const shown = bad.slice(0, MAX_REPORTED_LINES).join(', ');
      const more = bad.length > MAX_REPORTED_LINES ? ` (+ ${bad.length - MAX_REPORTED_LINES} more)` : '';
      error('typography', `em dash (U+2014) in ${relative}, line(s) ${shown}${more}: `
        + 'use ":", ",", parentheses or a plain hyphen');
    }
  }

  return findings;
}

export function parseDependsOn(value) {
  return value.split(',').map((d) => d.trim()).filter(Boolean);
}

function checkTestCases(data, name, error, warn) {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    error('tests', 'the root must be an object { "skill": ..., "cases": [ ... ] }');
    return;
  }
  if (data.skill !== name) error('tests', `"skill" is "${data.skill}" instead of "${name}"`);
  if (!Array.isArray(data.cases) || data.cases.length === 0) {
    error('tests', '"cases" must be a non-empty array');
    return;
  }
  const ids = new Set();
  const count = { positive: 0, negative: 0 };
  data.cases.forEach((c, index) => {
    const ref = `cases[${index}]`;
    if (typeof c !== 'object' || c === null) { error('tests', `${ref} must be an object`); return; }
    if (typeof c.id !== 'string' || c.id.trim() === '') error('tests', `${ref}: "id" is missing`);
    else if (ids.has(c.id)) error('tests', `${ref}: duplicate "id" "${c.id}"`);
    else ids.add(c.id);
    if (c.type !== 'positive' && c.type !== 'negative') error('tests', `${ref}: "type" must be "positive" or "negative"`);
    else count[c.type]++;
    for (const field of ['query', 'expected']) {
      if (typeof c[field] !== 'string' || c[field].trim() === '') error('tests', `${ref}: "${field}" is missing or empty`);
    }
  });
  for (const type of ['positive', 'negative']) {
    if (count[type] < MIN_CASES_PER_TYPE) {
      warn('tests', `${count[type]} ${type} case(s): add at least ${MIN_CASES_PER_TYPE}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

const HELP = `Skill validator (agentskills.io spec, ai-toolbox plugin rules)

Usage:
  node validate_skill.mjs <skill-dir>... [--strict] [--convention <file>]

Options:
  --strict              warnings become blocking (CI mode)
  --convention <f>      naming convention file
                        (default: skills/jbw-skill-forge/references/naming-convention.json of the
                        current Git working copy, else the one next to this script)
  --help, -h            show this help

Checks:
  - SKILL.md present, valid YAML front matter, standard keys only
  - name: kebab-case, <= ${MAX_NAME_LENGTH} characters, equal to the directory,
    format <prefix><domain>-<verb>[-<object>] with domain and verb from the vocabulary
  - description: present, ${MIN_DESCRIPTION_LENGTH} to ${MAX_DESCRIPTION_LENGTH} characters, no angle brackets,
    with trigger situations ("Use when..."), near misses ("Not for..."), no vague terms, third person
  - non-empty body, <= ${MAX_BODY_LINES} lines recommended, no platform tool names
  - paths relative to the skill root; cited files exist;
    files in references/ and templates/ are cited
  - metadata.depends-on, if present: comma-separated names of existing skills
  - tests/test-cases.json present, valid, with >= ${MIN_CASES_PER_TYPE} positive and >= ${MIN_CASES_PER_TYPE} negative cases
  - no em dash (U+2014) in the skill text files (blocking error)

Exit codes: 0 valid, 1 invalid, 2 usage error.`;

const SCRIPT_CONVENTION = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)), '..', 'references', 'naming-convention.json',
);

// Prefer the convention of the working copy the command runs in (where a new term may have
// just been added), and fall back to the copy next to this script (installed plugin).
function defaultConvention() {
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (top.status === 0) {
    const local = path.join(top.stdout.trim(), 'skills', 'jbw-skill-forge', 'references', 'naming-convention.json');
    if (existsSync(local)) return local;
  }
  return SCRIPT_CONVENTION;
}

function main(argv) {
  const dirs = [];
  let strict = false;
  let conventionFile = null;
  for (let k = 0; k < argv.length; k++) {
    const a = argv[k];
    if (a === '--strict') strict = true;
    else if (a === '--help' || a === '-h') { console.log(HELP); return 0; }
    else if (a === '--convention') {
      if (argv[k + 1] === undefined) { console.error('Option --convention: missing value.'); return 2; }
      conventionFile = path.resolve(argv[++k]);
    } else if (a.startsWith('--convention=')) conventionFile = path.resolve(a.slice('--convention='.length));
    else if (a.startsWith('-')) { console.error(`Unknown option: ${a}\n\n${HELP}`); return 2; }
    else dirs.push(a);
  }
  if (dirs.length === 0) { console.error(`No skill directory given.\n\n${HELP}`); return 2; }

  let convention;
  try {
    convention = loadConvention(conventionFile ?? defaultConvention());
  } catch (e) {
    console.error(`✖ ${e.message}`);
    return 2;
  }

  const symbols = { error: '✖', warning: '⚠', info: 'ℹ' };
  let invalid = 0;
  for (const dir of dirs) {
    const findings = validateSkill(dir, convention);
    const errorCount = findings.filter((c) => c.level === 'error').length;
    const warningCount = findings.filter((c) => c.level === 'warning').length;
    const failed = errorCount > 0 || (strict && warningCount > 0);
    if (failed) invalid++;
    const label = path.relative(process.cwd(), path.resolve(dir)) || '.';
    const status = failed ? '✖ INVALID' : '✔ valid';
    console.log(`${status}: ${label} (${errorCount} error(s), ${warningCount} warning(s)${strict ? ', strict mode' : ''})`);
    for (const c of findings) console.log(`  ${symbols[c.level]} [${c.field}] ${c.message}`);
  }
  if (dirs.length > 1) {
    console.log(`\n${dirs.length - invalid}/${dirs.length} skill(s) valid.`);
  }
  return invalid > 0 ? 1 : 0;
}

// Run only when called directly, so other scripts can import the helpers above.
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
