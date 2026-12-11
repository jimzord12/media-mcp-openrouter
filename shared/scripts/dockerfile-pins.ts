// Checks that every image a Dockerfile pulls is pinned by digest, so a moved tag cannot change the build.
// It reads text only. `scripts/lint.mjs` runs it on the package's Dockerfile, through Node's type stripping,
// so this file keeps to erasable syntax.

export type DockerfilePinCode = 'unpinned-image' | 'variable-image' | 'continued-from' | 'syntax-directive';

export interface DockerfilePinProblem {
  /** 1-based line number in the text. */
  line: number;
  code: DockerfilePinCode;
  /** `dockerfilePinMessages[code]`: fixed text, nothing from the Dockerfile. */
  message: string;
}

export const dockerfilePinMessages: Readonly<Record<DockerfilePinCode, string>> = {
  'unpinned-image': 'FROM names an image without an @sha256 digest',
  'variable-image': 'FROM names its image through a variable, which cannot be pinned',
  'continued-from': 'FROM is split across lines with a continuation, which the check does not read',
  'syntax-directive': 'a # syntax= directive pulls a frontend image by tag',
};

const syntaxDirective = /^\s*#\s*syntax\s*=/i;
const pinnedDigest = /@sha256:[0-9a-f]{64}$/;

/** The problems in the text, in line order, at most one per line. */
export function checkDockerfilePins(text: string): DockerfilePinProblem[] {
  const problems: DockerfilePinProblem[] = [];
  const stages = new Set<string>();
  const report = (line: number, code: DockerfilePinCode) =>
    problems.push({ line, code, message: dockerfilePinMessages[code] });
  // True while the last non-comment line ended in a continuation, so the next one is not an instruction.
  let continued = false;

  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    const lineNumber = index + 1;
    if (line.trimStart().startsWith('#')) {
      // Docker reads a syntax directive only at the top; any position is refused here, on purpose.
      if (syntaxDirective.test(line)) report(lineNumber, 'syntax-directive');
      continue;
    }
    const trimmed = line.trimEnd();
    const isContinuation = continued;
    continued = trimmed.endsWith('\\');
    if (isContinuation || trimmed.trim() === '') continue;

    const tokens = (continued ? trimmed.slice(0, -1) : trimmed).trim().split(/\s+/);
    if (tokens[0]?.toLowerCase() !== 'from') continue;
    let position = 1;
    while (tokens[position]?.startsWith('--')) position += 1;
    const reference = tokens[position];
    const stage = tokens[position + 1]?.toLowerCase() === 'as' ? tokens[position + 2] : undefined;

    const code = classifyReference(reference, continued, stages);
    if (code !== null) report(lineNumber, code);
    // A name counts as a stage only for later FROMs.
    if (stage !== undefined) stages.add(stage.toLowerCase());
  }
  return problems;
}

function classifyReference(
  reference: string | undefined,
  continued: boolean,
  stages: ReadonlySet<string>,
): DockerfilePinCode | null {
  if (continued) return 'continued-from';
  if (reference === undefined) return 'unpinned-image';
  if (reference.includes('$')) return 'variable-image';
  const name = reference.toLowerCase();
  if (stages.has(name) || name === 'scratch' || pinnedDigest.test(reference)) return null;
  return 'unpinned-image';
}

/** One problem as `<file>:<line> <message>`. */
export function formatDockerfilePinProblem(file: string, problem: DockerfilePinProblem): string {
  return `${file}:${problem.line} ${problem.message}`;
}
