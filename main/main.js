import { app, BrowserWindow, ipcMain, nativeImage } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import screenshot from 'screenshot-desktop';
import { desktopCapturer } from 'electron';
import sharp from 'sharp'; // This is the key to preventing truncation
import { postChatCompletion } from './llmApi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (process.platform === 'win32') {
  app.setAppUserModelId('com.electron-ai-chat.app');
}

function createWindow() {
  const windowOptions = {
    width: 1000,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  };

  if (process.platform === 'win32') {
    windowOptions.icon = path.join(app.getAppPath(), 'build', 'icon.ico');
  }

  const win = new BrowserWindow(windowOptions);

  const loadPage = app.isPackaged
    ? win.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'))
    : win.loadURL('http://localhost:5173');

  loadPage.catch((error) => {
    console.error('Failed to load app window:', error);
  });
}

ipcMain.handle('chat-completion', (_event, baseUrl, request) => {
  return postChatCompletion(baseUrl, request);
});

// Handle the screenshot request from the UI
ipcMain.handle('capture-screen', async () => {
  try {
    // 1. Capture the raw screenshot (as a buffer)
    const imgBuffer = await screenshot({ format: 'png' });

    // 2. Use sharp to convert PNG -> JPEG and compress it slightly
    // This makes the Base64 string small enough to pass through IPC safely
    const compressedBuffer = await sharp(imgBuffer)
      .jpeg({ quality: 80 }) // 80% quality is plenty for AI vision and much smaller
      .toBuffer();

    // 3. Return the Base64 string
    return compressedBuffer.toString('base64');
  } catch (err) {
    console.error("Screenshot Error:", err);
    return null;
  }
});

app.whenReady().then(() => {
  if (process.platform === 'darwin' && !app.isPackaged) {
    const iconPath = path.join(__dirname, '..', 'assets', 'app-icon.png');
    const icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
      throw new Error(`Could not load the macOS development app icon: ${iconPath}`);
    }
    app.dock.setIcon(icon);
  }

  createWindow();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
