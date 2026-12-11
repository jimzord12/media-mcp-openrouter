// What the specs that spy on `pg.Client.prototype.query` share, to read the statements a client ran.

/** The statement text of a `Client.query` call: the first argument when a string, else its `text`. */
function statementText(firstArgument: unknown): string {
  if (typeof firstArgument === 'string') return firstArgument;
  const text = (firstArgument as { text?: unknown } | null)?.text;
  return typeof text === 'string' ? text : '';
}

/** Normalizes a statement: lowercased, whitespace collapsed, a trailing `;` removed. */
function normalized(statement: string): string {
  return statement.toLowerCase().replace(/\s+/g, ' ').trim().replace(/;$/, '').trim();
}

export { normalized, statementText };
