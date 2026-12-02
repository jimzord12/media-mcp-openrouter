import { Writable } from 'node:stream';
import { createLogger, type Logger } from '../../src/logger.ts';

export interface CapturedLog {
  logger: Logger;
  /** Everything written so far, as one string. */
  text: () => string;
  /** Every line written so far, parsed. */
  records: () => Record<string, unknown>[];
}

/** An info-level logger that writes to memory, so a test can read what an operator would see. */
export function captureLog(): CapturedLog {
  const lines: string[] = [];
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  return {
    logger: createLogger({ logLevel: 'info', nodeEnv: 'test' }, sink),
    text: () => lines.join(''),
    records: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
  };
}
