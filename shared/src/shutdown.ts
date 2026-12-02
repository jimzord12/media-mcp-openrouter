/** The part of a Node HTTP server this needs. */
export interface ClosableServer {
  close(done: () => void): unknown;
  closeIdleConnections?(): void;
}

/**
 * Stops taking connections and resolves when the last one has ended. Node closes idle
 * keep-alive connections only at the moment `close` is called, so one that finishes its
 * request afterwards would hold the server open until its keep-alive timeout. Idle
 * connections are therefore closed again at a short interval until the server is done.
 */
export function closeHttpServer(server: ClosableServer, sweepMs = 100): Promise<void> {
  return new Promise<void>((resolve) => {
    const sweep = setInterval(() => server.closeIdleConnections?.(), sweepMs);
    server.close(() => {
      clearInterval(sweep);
      resolve();
    });
  });
}

export interface ShutdownSteps {
  /** Stops taking new connections. Resolves once every open connection has ended. */
  stopAccepting: () => Promise<void>;
  /** Ends the MCP exchanges and streams that are still open. */
  closeMcp: () => Promise<void>;
  closeDatabase: () => Promise<void>;
  /** How long in-flight requests get to finish before the open streams are ended. */
  graceMs: number;
}

/**
 * Closing the MCP handler ends every open exchange, including a tool call that is still
 * running, so it must not come first. Waiting only for the HTTP server is wrong too: a
 * listen stream never ends by itself. So in-flight requests get a grace period, and
 * whatever is still open after it is ended.
 */
export async function shutdownSequence({
  stopAccepting,
  closeMcp,
  closeDatabase,
  graceMs,
}: ShutdownSteps): Promise<void> {
  const closed = stopAccepting();
  let timer: NodeJS.Timeout | undefined;
  const grace = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, graceMs);
  });
  await Promise.race([closed, grace]);
  clearTimeout(timer);
  await closeMcp();
  await closed;
  await closeDatabase();
}
