const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const APP_USER_MODEL_ID = 'com.3dl.calculadora';
const APP_TITLE = 'Calculadora 3DL';

app.setName(APP_TITLE);
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_USER_MODEL_ID);
}

function sanitizePdfFileName(rawName) {
  const cleaned = String(rawName || 'Orcamento-3DL.pdf')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  const base = cleaned || 'Orcamento-3DL.pdf';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

function registerIpcHandlers() {
  ipcMain.handle('quote-a4:generate-pdf', async (event) => {
    try {
      const pdfBuffer = await event.sender.printToPDF({
        pageSize: 'A4',
        landscape: false,
        printBackground: true,
        preferCSSPageSize: true,
        margins: {
          marginType: 'none',
        },
      });
      return {
        ok: true,
        base64: pdfBuffer.toString('base64'),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Falha ao gerar o PDF A4.',
      };
    }
  });

  ipcMain.handle('quote-a4:save-pdf', async (event, payload) => {
    try {
      const base64 = payload && typeof payload.base64 === 'string' ? payload.base64 : '';
      if (!base64) {
        return { ok: false, error: 'Conteúdo PDF inválido.' };
      }

      const defaultFileName = sanitizePdfFileName(payload.defaultFileName);
      const ownerWindow = BrowserWindow.fromWebContents(event.sender) || undefined;
      const result = await dialog.showSaveDialog(ownerWindow, {
        title: 'Salvar Orçamento A4 em PDF',
        defaultPath: path.join(app.getPath('documents'), defaultFileName),
        filters: [{ name: 'Documento PDF', extensions: ['pdf'] }],
      });

      if (result.canceled || !result.filePath) {
        return { ok: false, canceled: true };
      }

      fs.writeFileSync(result.filePath, Buffer.from(base64, 'base64'));
      return { ok: true, filePath: result.filePath };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Falha ao salvar o PDF.',
      };
    }
  });

  ipcMain.handle('quote-a4:open-pdf-external', async (_event, payload) => {
    try {
      const base64 = payload && typeof payload.base64 === 'string' ? payload.base64 : '';
      if (!base64) {
        return { ok: false, error: 'Conteúdo PDF inválido.' };
      }

      const fileName = sanitizePdfFileName(payload.defaultFileName);
      const tempDir = path.join(os.tmpdir(), 'calculadora-3dl-pdf');
      fs.mkdirSync(tempDir, { recursive: true });
      const tempPath = path.join(tempDir, `${Date.now()}-${fileName}`);
      fs.writeFileSync(tempPath, Buffer.from(base64, 'base64'));

      const openError = await shell.openPath(tempPath);
      if (openError) {
        return { ok: false, error: openError };
      }
      return { ok: true, filePath: tempPath };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Falha ao abrir o PDF no visualizador do sistema.',
      };
    }
  });
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 640,
    backgroundColor: '#181030',
    title: APP_TITLE,
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      plugins: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
