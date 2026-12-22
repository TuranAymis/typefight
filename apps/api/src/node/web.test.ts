import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Database } from '../db';
import { createHandler, trustProxyAddress } from './handler';
import { webApp } from './web';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'typefight-web-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'index.html'), '<div id="root"></div>');
  writeFileSync(join(root, 'assets', 'app-1a2b.js'), 'run()');
});
afterEach(() => rmSync(root, { recursive: true }));

const get = (path: string, method = 'GET') => new Request(`http://localhost${path}`, { method });

describe('webApp', () => {
  it('serves the page fresh and the hashed assets from the cache', async () => {
    const web = webApp(root);
    const page = web(get('/?ref=portal'));
    expect(await page.text()).toBe('<div id="root"></div>');
    expect(page.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(page.headers.get('Cache-Control')).toBe('no-cache');
    expect(page.headers.get('X-Content-Type-Options')).toBe('nosniff');

    const asset = web(get('/assets/app-1a2b.js'));
    expect(asset.headers.get('Content-Type')).toContain('text/javascript');
    expect(asset.headers.get('Cache-Control')).toContain('immutable');
  });

  it.each(['/assets/old.js', '/index.html', '/../package.json', '/%2e%2e/package.json'])(
    'answers 404 to %s',
    (path) => {
      expect(webApp(root)(get(path)).status).toBe(404);
    },
  );

  it('answers 405 to a write, and stops the start without a built page', () => {
    expect(webApp(root)(get('/', 'POST')).status).toBe(405);
    expect(() => webApp(join(root, 'assets'))).toThrow('No index.html');
  });
});

describe('createHandler', () => {
  it('sends /api and /health to the API and the rest to the web app', async () => {
    const handle = createHandler({ DB: {} as Database }, webApp(root));
    expect(await (await handle(get('/health'))).json()).toEqual({ status: 'ok' });
    expect((await handle(get('/api/admin/metrics'))).status).toBe(404);
    expect(await (await handle(get('/'))).text()).toContain('root');
    expect((await handle(get('/apiary'))).headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});

describe('trustProxyAddress', () => {
  it('takes only the address the proxy added', () => {
    const headers = new Headers({
      'CF-Connecting-IP': '1.1.1.1',
      'X-Forwarded-For': '2.2.2.2, 203.0.113.7',
    });
    trustProxyAddress(headers);
    expect(headers.get('CF-Connecting-IP')).toBe('203.0.113.7');
  });

  it('drops a forged address when there is no proxy', () => {
    const headers = new Headers({ 'CF-Connecting-IP': '1.1.1.1' });
    trustProxyAddress(headers);
    expect(headers.has('CF-Connecting-IP')).toBe(false);
  });
});
