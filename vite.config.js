import { defineConfig } from 'vite';

// base relativa: la misma compilación funciona en usuario.github.io/<repo>/, en un dominio propio o en local.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined) } },
  },
});
