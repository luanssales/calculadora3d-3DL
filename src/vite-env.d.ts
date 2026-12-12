/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __APP_BUILD_CODE__: number;
declare const __MIN_NATIVE_BUILD_CODE__: number;
declare const __OTA_MANIFEST_URL__: string;
declare const __APP_PLAN_MODE__: 'free' | 'full' | '';

interface ElectronPdfResult {
  ok: boolean;
  base64?: string;
  filePath?: string;
  canceled?: boolean;
  error?: string;
}

interface Window {
  desktop3DL?: {
    platform: string;
    isElectron: boolean;
    generateA4Pdf?: () => Promise<ElectronPdfResult>;
    saveA4Pdf?: (base64: string, defaultFileName: string) => Promise<ElectronPdfResult>;
    openA4PdfExternal?: (base64: string, defaultFileName: string) => Promise<ElectronPdfResult>;
  };
}
