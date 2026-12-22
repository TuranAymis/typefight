import { defineConfig } from 'vite';

/** Bundles the production server with its dependencies into dist/server.js: the image has no node_modules. */
export default defineConfig({
  build: { ssr: 'src/node/server.ts', outDir: 'dist', target: 'node22', sourcemap: true },
  ssr: { noExternal: true },
});
