import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    // Phaser sozinho tem ~1,4 MB (~360 KB gzip); orçamento do bundle inicial é 5 MB.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: (moduleId: string) =>
          moduleId.includes('node_modules/phaser') ? 'phaser' : undefined,
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
