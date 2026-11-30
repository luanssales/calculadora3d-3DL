/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __APP_BUILD_CODE__: number;
declare const __MIN_NATIVE_BUILD_CODE__: number;
declare const __OTA_MANIFEST_URL__: string;
declare const __APP_PLAN_MODE__: 'dev_open' | 'free' | 'full' | '';

interface Window {
  desktop3DL?: {
    platform: string;
    isElectron: boolean;
  };
}
