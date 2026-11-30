import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

function markdownFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules' || name === 'dist') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) markdownFiles(path, out);
    else if (name.endsWith('.md')) out.push(path);
  }
  return out;
}

function headingSlug(text) {
  return text.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s/g, '-');
}

function prose(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

test('relative markdown links resolve to a file and, when hashed, a heading', () => {
  const broken = [];
  for (const file of markdownFiles('.')) {
    const text = prose(readFileSync(file, 'utf8'));
    for (const match of text.matchAll(/!?\[[^\]]*]\(([^)\s]+)\)/g)) {
      const raw = match[1];
      if (/^(https?:|mailto:)/.test(raw)) continue;
      const [pathPart, hash] = raw.split('#');
      const target = pathPart ? resolve(dirname(file), pathPart) : file;
      if (!existsSync(target)) { broken.push(`${file} -> ${raw}`); continue; }
      if (!hash || !target.endsWith('.md')) continue;
      const destination = pathPart ? prose(readFileSync(target, 'utf8')) : text;
      const headings = [...destination.matchAll(/^#{1,6}\s+(.+)$/gm)].map(item => headingSlug(item[1]));
      if (!headings.includes(hash)) broken.push(`${file} -> ${raw}`);
    }
  }
  assert.deepEqual(broken, []);
});
