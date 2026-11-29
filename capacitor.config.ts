import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'br.com.trid.calculadora3dl',
  appName: 'Calculadora 3DL',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#181030',
  },
  plugins: {
    CapacitorUpdater: {
      // Modo 100% self-hosted controlado pelo app (sem nuvem externa)
      autoUpdate: false,
      statsUrl: '',
      // Se um novo APK nativo for instalado por cima, volta automaticamente para o bundle novo embutido
      resetWhenUpdate: true,
    },
  },
};

export default config;
