import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  checkDockerfilePins,
  type DockerfilePinCode,
  type DockerfilePinProblem,
  dockerfilePinMessages,
  formatDockerfilePinProblem,
} from '../../scripts/dockerfile-pins.ts';

// The pin check on Dockerfile base images (TASK-25.5). Every Dockerfile here is test text or a fixture; no
// image is pulled and nothing is built.

/** A real 64-character lowercase hex digest, the one the real Dockerfile pins. */
const hex = '4a5807762790d6e489c993634938788d597859e636be4c5219f4f3690119ba2f';
const pinned = `node@sha256:${hex}`;

/** The problems of a text as [line, code] pairs, in the order the check returns them. */
const found = (text: string): [number, DockerfilePinCode][] =>
  checkDockerfilePins(text).map((problem) => [problem.line, problem.code]);

/**
 * An unpinned FROM appended to a case whose own lines should give nothing, so the case expects exactly this line's
 * problem and also shows the check ran: a check that refuses nothing fails it.
 */
const tail = 'FROM node\n';

const fixture = (name: string): string =>
  readFileSync(new URL(`../fixtures/dockerfiles/${name}`, import.meta.url), 'utf8');

const realDockerfile = (): string => readFileSync(new URL('../../Dockerfile', import.meta.url), 'utf8');

/** The 1-based number of the only line of `text` that equals `line`. */
const lineNumberOf = (text: string, line: string): number => {
  const lines = text.split('\n').map((entry) => entry.replace(/\r$/, ''));
  expect(lines.filter((entry) => entry === line)).toHaveLength(1);
  return lines.indexOf(line) + 1;
};

describe('C1: lines', () => {
  it('gives [] for the empty string and for text with no problem', () => {
    expect(checkDockerfilePins('')).toEqual([]);
    expect(checkDockerfilePins(`FROM ${pinned} AS base\nRUN echo ok\n`)).toEqual([]);
  });

  it('numbers lines from 1 and returns problems in ascending line order', () => {
    const text = [
      '# syntax=docker/dockerfile:1',
      'FROM node',
      'RUN echo ok',
      'FROM ${IMAGE}',
      'FROM node:26 \\',
      '  AS x',
    ];
    expect(found(text.join('\n'))).toEqual([
      [1, 'syntax-directive'],
      [2, 'unpinned-image'],
      [4, 'variable-image'],
      [5, 'continued-from'],
    ]);
  });

  it('gives CRLF text the same result as LF text', () => {
    const lines = [
      '# syntax=x',
      `FROM ${pinned} AS base`,
      'RUN echo \\',
      '  from node',
      'FROM base',
      'FROM node:26',
      '',
    ];
    const lf = lines.join('\n');
    const crlf = lines.join('\r\n');
    expect(found(lf)).toEqual([
      [1, 'syntax-directive'],
      [6, 'unpinned-image'],
    ]);
    expect(checkDockerfilePins(crlf)).toEqual(checkDockerfilePins(lf));
  });

  it('gives at most one problem for a line that breaks more than one rule', () => {
    expect(found('FROM ${IMAGE} \\\n  AS base\n')).toEqual([[1, 'continued-from']]);
  });

  it('throws for no string input', () => {
    for (const text of ['\\', 'FROM', '\n\n\n', '\r', '#', 'FROM \\', '\u0000FROM node']) {
      expect(() => checkDockerfilePins(text)).not.toThrow();
    }
  });
});

describe('C2: comments, blanks and continuations', () => {
  it('never reads a comment line as an instruction', () => {
    expect(found(`# FROM node\n${tail}`)).toEqual([[2, 'unpinned-image']]);
    expect(found(`   # FROM node:26\n${tail}`)).toEqual([[2, 'unpinned-image']]);
  });

  it('reads no instruction from blank lines', () => {
    expect(found('\n   \n\t\nFROM node\n\n')).toEqual([[4, 'unpinned-image']]);
  });

  it('treats a line after a non-comment line ending in a backslash as a continuation, not a FROM', () => {
    expect(found(`RUN echo \\\n  from x\n${tail}`)).toEqual([[3, 'unpinned-image']]);
    expect(found(`RUN echo \\   \nFROM node\n${tail}`)).toEqual([[3, 'unpinned-image']]);
  });

  it('skips comment lines inside a continuation without ending it', () => {
    expect(found(`RUN echo \\\n# a note\n  FROM node\n${tail}`)).toEqual([[4, 'unpinned-image']]);
  });

  it('ends the continuation at a line that does not end in a backslash', () => {
    expect(found('RUN echo \\\n  more\nFROM node\n')).toEqual([[3, 'unpinned-image']]);
  });

  it('does not start a continuation from a comment line ending in a backslash', () => {
    expect(found('# a note \\\nFROM node\n')).toEqual([[2, 'unpinned-image']]);
  });

  it('does not honour the escape directive: the continuation character is always a backslash', () => {
    expect(found('# escape=`\nRUN echo `\nFROM node\n')).toEqual([[3, 'unpinned-image']]);
    expect(found(`# escape=\`\nRUN echo \\\nFROM node\n${tail}`)).toEqual([[4, 'unpinned-image']]);
  });
});

describe('C3: what a FROM is', () => {
  it.each(['FROM node', 'from node', 'From node', '   FROM node', '\tFROM\tnode'])('reads %j as a FROM', (line) => {
    expect(found(`RUN echo ok\n${line}\n`)).toEqual([[2, 'unpinned-image']]);
  });

  it('reads a FROM in any case with a pinned reference as passing', () => {
    expect(found(`from ${pinned}\nFrom ${pinned} as base\n${tail}`)).toEqual([[3, 'unpinned-image']]);
  });

  it('does not read an instruction whose first token only starts with FROM', () => {
    expect(found(`FROMAGE node\n${tail}`)).toEqual([[2, 'unpinned-image']]);
  });

  it('skips flags, whatever they hold, to find the reference', () => {
    expect(found('FROM --platform=linux/amd64 node\n')).toEqual([[1, 'unpinned-image']]);
    expect(found(`FROM --platform=linux/amd64 ${pinned}\n${tail}`)).toEqual([[2, 'unpinned-image']]);
    expect(found(`FROM --platform=$BUILDPLATFORM ${pinned}\n${tail}`)).toEqual([[2, 'unpinned-image']]);
    expect(found(`FROM --platform=linux/amd64 --other=\${X} ${pinned} AS base\n${tail}`)).toEqual([
      [2, 'unpinned-image'],
    ]);
  });

  it('reads the stage name after AS in any case', () => {
    expect(found(`FROM ${pinned} as base\nFROM base\n${tail}`)).toEqual([[3, 'unpinned-image']]);
    expect(found(`FROM ${pinned} As base\nFROM base\n${tail}`)).toEqual([[3, 'unpinned-image']]);
  });

  it('reads no stage name when the token after the reference is not AS', () => {
    expect(found(`FROM ${pinned} base\nFROM base\n`)).toEqual([[2, 'unpinned-image']]);
  });

  it('ignores tokens after the stage name', () => {
    expect(found(`FROM ${pinned} AS base extra \${JUNK} node:26\n${tail}`)).toEqual([[2, 'unpinned-image']]);
  });
});

describe('C4: a continued FROM is refused', () => {
  it('gives continued-from on the FROM line and does not classify its reference', () => {
    expect(found('RUN echo ok\nFROM node:26 \\\n  AS base\n')).toEqual([[2, 'continued-from']]);
    expect(found(`FROM ${pinned} \\\n  AS base\n`)).toEqual([[1, 'continued-from']]);
    expect(found('FROM scratch \\   \n  AS base\n')).toEqual([[1, 'continued-from']]);
  });

  it('still counts an AS name on the continued line as a stage for later FROMs', () => {
    expect(found(`FROM ${pinned} AS base \\\n  --nothing\nFROM base AS build\n`)).toEqual([[1, 'continued-from']]);
  });
});

describe('C5: a variable reference is refused', () => {
  it.each(['${IMAGE}', '$IMAGE', 'node:${TAG}', `\${REGISTRY}/${pinned}`])(
    'gives variable-image for %j',
    (reference) => {
      expect(found(`FROM ${reference} AS base\n`)).toEqual([[1, 'variable-image']]);
    },
  );

  it('refuses the variable even when its ARG default is pinned', () => {
    expect(found(`ARG IMAGE=${pinned}\nFROM \${IMAGE}\n`)).toEqual([[2, 'variable-image']]);
  });

  it('does not count a $ in a flag', () => {
    expect(found(`FROM --platform=$BUILDPLATFORM ${pinned}\n${tail}`)).toEqual([[2, 'unpinned-image']]);
    expect(found('FROM --platform=$BUILDPLATFORM node\n')).toEqual([[1, 'unpinned-image']]);
  });
});

describe('C6: what passes', () => {
  it('(a) passes a stage named by AS on an earlier FROM, in any case, with or without --platform', () => {
    const text = [
      `FROM ${pinned} AS base`,
      'FROM base AS build',
      'FROM BASE AS x',
      'FROM --platform=linux/amd64 Base AS y',
      'FROM build',
      tail,
    ].join('\n');
    expect(found(text)).toEqual([[6, 'unpinned-image']]);
  });

  it('(a) passes a stage whose AS name has capitals, named again in another case', () => {
    expect(found(`FROM ${pinned} AS Base\nFROM base\nFROM BASE\n${tail}`)).toEqual([[4, 'unpinned-image']]);
  });

  it('(a) counts a stage named on an earlier FROM that was itself refused', () => {
    expect(found('FROM node AS base\nFROM base\n')).toEqual([[1, 'unpinned-image']]);
  });

  it('(a) does not count a name set only on the same line', () => {
    expect(found('FROM build AS build\n')).toEqual([[1, 'unpinned-image']]);
  });

  it('(a) does not count a name set only on a later line', () => {
    expect(found(`FROM later\nFROM ${pinned} AS later\n`)).toEqual([[1, 'unpinned-image']]);
  });

  it.each(['scratch', 'SCRATCH', 'Scratch'])('(b) passes %j', (reference) => {
    expect(found(`FROM ${reference}\n${tail}`)).toEqual([[2, 'unpinned-image']]);
  });

  it.each([
    `node@sha256:${hex}`,
    `node:26-bookworm-slim@sha256:${hex}`,
    `docker.io/library/node@sha256:${hex}`,
    `registry.example.test:5000/team/node:26@sha256:${hex}`,
  ])('(c) passes the digest reference %j', (reference) => {
    expect(found(`FROM ${reference} AS base\n${tail}`)).toEqual([[2, 'unpinned-image']]);
  });
});

describe('C7: anything else is refused as unpinned', () => {
  it.each([
    ['tag only', 'node:26-bookworm-slim'],
    ['no tag', 'node'],
    ['uppercase hex', `node@sha256:${hex.toUpperCase()}`],
    ['63 hex characters', `node@sha256:${hex.slice(1)}`],
    ['65 hex characters', `node@sha256:${hex}0`],
    ['a non-hex character', `node@sha256:${hex.slice(1)}g`],
    ['another algorithm', `node@sha512:${hex}${hex}`],
    ['an empty digest', 'node@sha256:'],
  ])('refuses a reference with %s', (_what, reference) => {
    expect(found(`FROM ${reference} AS base\n`)).toEqual([[1, 'unpinned-image']]);
  });

  it('refuses a FROM with no reference at all', () => {
    expect(found('FROM\n')).toEqual([[1, 'unpinned-image']]);
    expect(found('FROM --platform=linux/amd64\n')).toEqual([[1, 'unpinned-image']]);
  });
});

describe('C8: a syntax directive is refused anywhere', () => {
  it.each(['# syntax=docker/dockerfile:1', '#syntax = x', '# SYNTAX=x', '#\tSyntax\t=x'])(
    'refuses %j on the first line',
    (line) => {
      expect(found(`${line}\nFROM ${pinned}\n`)).toEqual([[1, 'syntax-directive']]);
    },
  );

  it('refuses a syntax line after other comments', () => {
    expect(found(`# a note\n# escape=\`\n# syntax=docker/dockerfile:1\nFROM ${pinned}\n`)).toEqual([
      [3, 'syntax-directive'],
    ]);
  });

  it('refuses a syntax line after instructions', () => {
    expect(found(`FROM ${pinned}\nRUN echo ok\n# syntax=docker/dockerfile:1\n`)).toEqual([[3, 'syntax-directive']]);
  });

  it.each(['# escape=`', '# check=skip=all', '# syntaxes=x', '# the syntax is fine', 'RUN echo syntax=x'])(
    'gives nothing for %j',
    (line) => {
      expect(found(`${line}\nFROM ${pinned}\n${tail}`)).toEqual([[3, 'unpinned-image']]);
    },
  );
});

describe('C9: format', () => {
  it('formats a problem as file:line message', () => {
    const problem: DockerfilePinProblem = {
      line: 2,
      code: 'unpinned-image',
      message: dockerfilePinMessages['unpinned-image'],
    };
    expect(formatDockerfilePinProblem('Dockerfile', problem)).toBe(
      'Dockerfile:2 FROM names an image without an @sha256 digest',
    );
    expect(formatDockerfilePinProblem('a/b.Dockerfile', { ...problem, line: 17 })).toBe(
      'a/b.Dockerfile:17 FROM names an image without an @sha256 digest',
    );
  });
});

describe('C10: messages', () => {
  it('has exactly the fixed message for each code', () => {
    expect(dockerfilePinMessages).toEqual({
      'unpinned-image': 'FROM names an image without an @sha256 digest',
      'variable-image': 'FROM names its image through a variable, which cannot be pinned',
      'continued-from': 'FROM is split across lines with a continuation, which the check does not read',
      'syntax-directive': 'a # syntax= directive pulls a frontend image by tag',
    });
  });

  it("gives each problem its code's fixed message, holding no text from the Dockerfile", () => {
    const text = [
      '# syntax=secret-frontend:1',
      'FROM secret-image:tag',
      'FROM ${SECRET_VAR}',
      'FROM secret-continued \\',
      '  AS x',
    ].join('\n');
    const problems = checkDockerfilePins(text);
    expect(problems.map((problem) => problem.code)).toEqual([
      'syntax-directive',
      'unpinned-image',
      'variable-image',
      'continued-from',
    ]);
    for (const problem of problems) {
      expect(problem.message).toBe(dockerfilePinMessages[problem.code]);
      expect(problem.message).not.toMatch(/secret/i);
    }
  });
});

describe('fixtures', () => {
  it('refuses a tag-only FROM (unpinned-tag.Dockerfile)', () => {
    expect(checkDockerfilePins(fixture('unpinned-tag.Dockerfile'))).toEqual([
      { line: 2, code: 'unpinned-image', message: dockerfilePinMessages['unpinned-image'] },
    ]);
  });

  it('refuses a FROM with no tag (unpinned-no-tag.Dockerfile)', () => {
    expect(checkDockerfilePins(fixture('unpinned-no-tag.Dockerfile'))).toEqual([
      { line: 1, code: 'unpinned-image', message: dockerfilePinMessages['unpinned-image'] },
    ]);
  });

  it('refuses a syntax line (syntax-line.Dockerfile)', () => {
    expect(checkDockerfilePins(fixture('syntax-line.Dockerfile'))).toEqual([
      { line: 1, code: 'syntax-directive', message: dockerfilePinMessages['syntax-directive'] },
    ]);
  });

  it('passes earlier-stage FROMs with and without --platform (stage-names.Dockerfile)', () => {
    expect(checkDockerfilePins(fixture('stage-names.Dockerfile'))).toEqual([]);
  });
});

describe('C12: the real Dockerfile', () => {
  const baseFrom = `FROM node:26-bookworm-slim@sha256:${hex} AS base`;
  const runtimeFrom = `FROM node:26-bookworm-slim@sha256:${hex} AS runtime`;

  it('pins its two image FROMs, keeps its stage FROMs and has no syntax line', () => {
    const text = realDockerfile();
    const lines = text.split('\n').map((line) => line.replace(/\r$/, ''));
    expect(lines.filter((line) => /^\s*#\s*syntax\s*=/i.test(line))).toEqual([]);
    expect(lines.filter((line) => /^\s*from\s/i.test(line))).toEqual([
      baseFrom,
      'FROM base AS build',
      'FROM base AS deps',
      runtimeFrom,
    ]);
  });

  it('passes the check', () => {
    expect(checkDockerfilePins(realDockerfile())).toEqual([]);
  });

  it('refuses a copy with the runtime digest removed, naming its line', () => {
    const text = realDockerfile();
    const line = lineNumberOf(text, runtimeFrom);
    const broken = text.replace(runtimeFrom, 'FROM node:26-bookworm-slim AS runtime');
    const problems = checkDockerfilePins(broken);
    expect(problems).toEqual([{ line, code: 'unpinned-image', message: dockerfilePinMessages['unpinned-image'] }]);
    expect(problems.map((problem) => formatDockerfilePinProblem('Dockerfile', problem))).toEqual([
      `Dockerfile:${line} FROM names an image without an @sha256 digest`,
    ]);
  });

  it('refuses a copy with a syntax line prepended, naming line 1', () => {
    const problems = checkDockerfilePins(`# syntax=docker/dockerfile:1\n${realDockerfile()}`);
    expect(problems).toEqual([
      { line: 1, code: 'syntax-directive', message: dockerfilePinMessages['syntax-directive'] },
    ]);
    expect(problems.map((problem) => formatDockerfilePinProblem('Dockerfile', problem))).toEqual([
      'Dockerfile:1 a # syntax= directive pulls a frontend image by tag',
    ]);
  });
});
