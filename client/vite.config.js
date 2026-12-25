import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const port = loadEnv(mode, process.cwd(), '').PORT || 3000;
  return { build: { assetsInlineLimit: 32000 }, server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:' + port } } };
});
