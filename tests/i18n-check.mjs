// Structural checks for translated reports: same URL count and order as the Chinese
// source, same importance scores in the same order, and the same xsec_token values.
import fs from 'node:fs';
import path from 'node:path';

const URL_RE = /\]\((https?:\/\/[^)\s]+)\)/g;

export const urlsIn = (text) => [...String(text).matchAll(URL_RE)].map((m) => m[1]);
export const markersIn = (text) => [...String(text).matchAll(/〔[^〕]*?([1-5])[^〕]*?〕/g)].map((m) => m[1]);

export function tokensIn(text) {
  return [...String(text).matchAll(/xsec_token=([^&\s)]+)/g)].map((m) => m[1]);
}

/**
 * Compare a Chinese report with its translation. Returns a list of human-readable
 * problems; an empty list means the structure matches.
 */
export function compareReport(zhText, enText) {
  const problems = [];
  const a = urlsIn(zhText);
  const b = urlsIn(enText);
  if (a.length !== b.length) problems.push(`link count ${b.length} != ${a.length}`);
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      problems.push(`link #${i + 1} differs: ${a[i]} != ${b[i]}`);
      break;
    }
  }
  const ma = markersIn(zhText).join(',');
  const mb = markersIn(enText).join(',');
  if (ma !== mb) problems.push(`importance markers differ: [${mb}] != [${ma}]`);
  const ta = tokensIn(zhText).sort().join('\n');
  const tb = tokensIn(enText).sort().join('\n');
  if (ta !== tb) problems.push('xsec_token values differ');
  return problems;
}

export function reportFiles(root, kind, lang) {
  const dir = lang === 'en' ? path.join(root, 'src/content/en', kind) : path.join(root, 'src/content', kind);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
}
