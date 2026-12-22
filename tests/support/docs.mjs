// Reads the repository's documents and finds a section in one, for the tests that assert what a document says.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
export const read = (...parts) => readFileSync(join(repoRoot, ...parts), 'utf8');

// The lines of the section under the heading that equals `heading`, up to the next heading of the same or a
// higher level.
export function section(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) return [];
  const level = heading.match(/^#+/)[0].length;
  const end = lines.findIndex((line, index) => {
    if (index <= start) return false;
    const match = /^(#+)\s/.exec(line);
    return match !== null && match[1].length <= level;
  });
  return lines.slice(start + 1, end < 0 ? lines.length : end);
}

// A section's lines joined with one space, every run of whitespace collapsed to one space.
export const sectionText = (text, heading) => section(text, heading).join(' ').replace(/\s+/g, ' ');
