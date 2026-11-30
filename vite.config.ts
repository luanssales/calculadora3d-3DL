import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function loadBuildMeta() {
  const pkgPath = path.resolve(__dirname, 'package.json');
  const otaPath = path.resolve(__dirname, 'ota.config.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  const ota = fs.existsSync(otaPath)
    ? JSON.parse(fs.readFileSync(otaPath, 'utf-8'))
    : {
        buildCode: 1,
        minNativeBuildCode: 1,
        publicBaseUrl: 'https://luanssales.github.io/calculadora3d-3DL',
      };

  const baseUrl = (
    process.env.VITE_OTA_BASE_URL ||
    process.env.OTA_BASE_URL ||
    ota.publicBaseUrl ||
    'https://luanssales.github.io/calculadora3d-3DL'
  ).replace(/\/+$/, '');

  const rawPlan = (process.env.VITE_APP_PLAN || 'dev_open').trim().toLowerCase();
  const planMode =
    rawPlan === 'free' || rawPlan === 'full' || rawPlan === 'dev_open' ? rawPlan : 'dev_open';

  return {
    version: String(pkg.version || '1.0.0'),
    buildCode: Math.max(1, Math.floor(Number(ota.buildCode) || 1)),
    minNativeBuildCode: Math.max(1, Math.floor(Number(ota.minNativeBuildCode) || 1)),
    manifestUrl: process.env.VITE_OTA_MANIFEST_URL || `${baseUrl}/version.json`,
    planMode,
  };
}

const buildMeta = loadBuildMeta();

export default defineConfig({
  plugins: [react()],
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(buildMeta.version),
    __APP_BUILD_CODE__: JSON.stringify(buildMeta.buildCode),
    __MIN_NATIVE_BUILD_CODE__: JSON.stringify(buildMeta.minNativeBuildCode),
    __OTA_MANIFEST_URL__: JSON.stringify(buildMeta.manifestUrl),
    __APP_PLAN_MODE__: JSON.stringify(buildMeta.planMode),
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          icons: ['lucide-react'],
          pdf: ['jspdf', 'jspdf-autotable'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
