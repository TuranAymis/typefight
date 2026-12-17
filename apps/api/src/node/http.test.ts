import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_BODY_BYTES, toRequestListener } from './http';

let server: Server | undefined;

const serve = async (handle: (request: Request) => Promise<Response>): Promise<string> => {
  const started = createServer(toRequestListener(handle));
  server = started;
  await new Promise<void>((resolve) => started.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(started.address() as AddressInfo).port}`;
};

afterEach(() => {
  vi.restoreAllMocks();
  server?.closeAllConnections();
  server?.close();
});

describe('toRequestListener', () => {
  it('passes method, path, headers and body through, and the response back', async () => {
    const base = await serve(async (request) =>
      Response.json(
        {
          method: request.method,
          path: new URL(request.url).pathname + new URL(request.url).search,
          token: request.headers.get('Authorization'),
          body: await request.text(),
        },
        { status: 201, headers: { 'X-Test': 'yes' } },
      ),
    );
    const response = await fetch(`${base}/api/x?a=1`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer t' },
      body: 'ığ',
    });
    expect(response.status).toBe(201);
    expect(response.headers.get('X-Test')).toBe('yes');
    expect(await response.json()).toEqual({
      method: 'PUT',
      path: '/api/x?a=1',
      token: 'Bearer t',
      body: 'ığ',
    });
  });

  it('answers 413 to an oversized body and 500 to a crash', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const base = await serve(() => Promise.reject(new Error('secret detail')));
    const large = await fetch(base, { method: 'POST', body: 'x'.repeat(3 * MAX_BODY_BYTES) });
    expect(large.status).toBe(413);
    const crash = await fetch(base);
    expect(crash.status).toBe(500);
    expect(await crash.text()).toBe('');
    expect(log).toHaveBeenCalledOnce();
  });
});
