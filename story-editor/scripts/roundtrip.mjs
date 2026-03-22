/**
 * Verifies JSON round-trip: parse → normalize child arrays → compact stringify === input (no BOM).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsonDir = path.join(__dirname, '..', '..', '卡塔西斯JSON');

function ensureNode(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return raw;
  }
  const o = { ...raw };
  const ch = o.child;
  o.child = Array.isArray(ch) ? ch.map(ensureNode) : [];
  return o;
}

function serialize(n) {
  const { child, ...rest } = n;
  return { ...rest, child: child.map(serialize) };
}

function stripBom(s) {
  if (s.length > 0 && s.charCodeAt(0) === 0xfeff) return s.slice(1);
  return s;
}

function main() {
  if (!fs.existsSync(jsonDir)) {
    console.error('Directory not found:', jsonDir);
    process.exit(1);
  }
  const files = fs
    .readdirSync(jsonDir)
    .filter((f) => f.startsWith('卡塔西斯') && f.endsWith('.json'));
  let failed = 0;
  for (const name of files) {
    const fp = path.join(jsonDir, name);
    const raw = fs.readFileSync(fp, 'utf8');
    const text = stripBom(raw);
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error('PARSE FAIL', name, e.message);
      failed++;
      continue;
    }
    if (!Array.isArray(data)) {
      console.error('NOT ARRAY', name);
      failed++;
      continue;
    }
    const norm = data.map(ensureNode);
    const out = JSON.stringify(norm.map(serialize));
    if (out !== text.trim()) {
      console.error('MISMATCH', name, 'len', text.trim().length, 'vs', out.length);
      failed++;
    } else {
      console.log('OK', name);
    }
  }
  if (failed) {
    console.error('\nFailed:', failed);
    process.exit(1);
  }
  console.log('\nAll', files.length, 'files round-trip OK.');
}

main();
