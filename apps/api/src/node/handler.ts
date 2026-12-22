import app from '../index';
import type { Env } from '../types';

/**
 * The caller's address for the rate limits, in the header `rateLimit.ts` reads. The reverse proxy adds
 * the real address as the last `X-Forwarded-For` value; anything the client sent itself is dropped.
 */
export const trustProxyAddress = (headers: Headers): void => {
  headers.delete('CF-Connecting-IP');
  const address = headers.get('X-Forwarded-For')?.split(',').at(-1)?.trim();
  if (address) headers.set('CF-Connecting-IP', address);
};

/** The API and the web app on one origin, as the browser expects them (`apps/web/src/apiBase.ts`). */
export const createHandler =
  (env: Env, web: (request: Request) => Response) =>
  (request: Request): Response | Promise<Response> => {
    const { pathname } = new URL(request.url);
    if (!/^\/(api|health)(\/|$)/.test(pathname)) return web(request);
    trustProxyAddress(request.headers);
    return app.fetch(request, env);
  };
