#!/usr/bin/env node
// 用法: node scripts/add-daily-en.mjs path/to/brief.en.md [--force]
// 英文日报，与同一天的中文日报配对（src/content/daily/YYYY-MM-DD.md）。
// 输入 Markdown 需带 frontmatter: date (YYYY-MM-DD)、title、summary 可选；sources/tags 从中文日报复制。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [file, ...rest] = process.argv.slice(2);
if (!file) { console.error('用法: node scripts/add-daily-en.mjs brief.en.md [--force]'); process.exit(1); }
const raw = fs.readFileSync(file, 'utf8');
const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
if (!m) { console.error('缺少 frontmatter'); process.exit(1); }
const fm = {}; for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) fm[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
const date = (fm.date || '').replace(/['"]/g, '');
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { console.error('date 必须是 YYYY-MM-DD'); process.exit(1); }
const zh = path.join(root, 'src/content/daily', `${date}.md`);
if (!fs.existsSync(zh)) { console.error(`找不到中文日报 ${zh}，请先发布中文版`); process.exit(1); }
const zhRaw = fs.readFileSync(zh, 'utf8');
const arr = (v) => (zhRaw.match(new RegExp(`^${v}:\\s*(.*)$`, 'm'))?.[1] ?? '[]');
const q = (s) => JSON.stringify(s);
const title = (fm.title || `Dexterous hand daily brief · ${date}`).replace(/^['"]|['"]$/g, '');
const summary = (fm.summary || '').replace(/^['"]|['"]$/g, '');
const body = m[2].trim() + '\n';
const out = `---\ntitle: ${q(title)}\nlang: en\n${summary ? `summary: ${q(summary)}\n` : ''}date: ${date}\nsources: ${arr('sources')}\ntags: ${arr('tags')}\n---\n\n${body}`;
const dest = path.join(root, 'src/content/en/daily', `${date}.md`);
fs.mkdirSync(path.dirname(dest), { recursive: true });
if (fs.existsSync(dest) && !rest.includes('--force')) { console.error(`已存在 ${dest}，加 --force 覆盖`); process.exit(1); }
fs.writeFileSync(dest, out); console.log('已写入', dest);
