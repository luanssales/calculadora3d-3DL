import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { isNativeOtaSupported, notifyOtaAppReady } from './utils/ota';
import './index.css';

// Confirma o boot o mais cedo possível no Android nativo para evitar rollback falso do OTA
void notifyOtaAppReady();

// Registra o Service Worker PWA apenas na Web (evita conflito com file:// no Electron e com bundles OTA no Android)
if (
  !isNativeOtaSupported() &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Silencioso em ambientes que não suportam SW
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
