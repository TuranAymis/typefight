import type { IncomingMessage, RequestListener } from 'node:http';

/** Far above the largest valid submit (5000 key events). */
export const MAX_BODY_BYTES = 1024 * 1024;

/**
 * The body, or undefined when it is too large. The rest is read and dropped: leaving the loop early
 * would destroy the socket before the client gets its 413.
 */
const readBody = async (request: IncomingMessage): Promise<Buffer | undefined> => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
  }
  return size <= MAX_BODY_BYTES ? Buffer.concat(chunks) : undefined;
};

/** Serves a fetch-style handler (the Hono app) with `node:http`. */
export const toRequestListener =
  (handle: (request: Request) => Response | Promise<Response>): RequestListener =>
  async (incoming, outgoing) => {
    try {
      const headers = new Headers();
      for (const [name, value] of Object.entries(incoming.headersDistinct)) {
        for (const item of value ?? []) headers.append(name, item);
      }
      const method = incoming.method ?? 'GET';
      const init: RequestInit = { method, headers };
      if (method !== 'GET' && method !== 'HEAD') {
        const body = await readBody(incoming);
        if (!body) {
          outgoing.writeHead(413, { Connection: 'close' }).end();
          return;
        }
        if (body.length > 0) init.body = new Uint8Array(body);
      }
      const response = await handle(new Request(`http://localhost${incoming.url ?? '/'}`, init));
      outgoing.statusCode = response.status;
      response.headers.forEach((value, name) => outgoing.appendHeader(name, value));
      outgoing.end(new Uint8Array(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      if (!outgoing.headersSent) outgoing.writeHead(500);
      outgoing.end();
    }
  };
