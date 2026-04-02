const { app, BrowserWindow, shell, ipcMain, nativeTheme } = require('electron');
const path = require('path');

const NEON_CSS = `
  /* ===== NEON DOPAMINE WINDOW FRAME ===== */
  body {
    margin: 0;
    padding: 0;
    background: #0a0a1a;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }

  /* Custom Title Bar */
  .title-bar {
    height: 38px;
    background: linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 50%, #0a1a2e 100%);
    display: flex;
    align-items: center;
    justify-content: space-between;
    -webkit-app-region: drag;
    padding: 0 12px;
    border-bottom: 1px solid rgba(255, 100, 255, 0.15);
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 9999;
  }

  /* Neon glow strip at top */
  .title-bar::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg,
      #ff00ff, #00ffff, #ff00ff, #00ffff, #ff00ff
    );
    background-size: 300% 100%;
    animation: neonFlow 3s linear infinite;
  }

  @keyframes neonFlow {
    0% { background-position: 0% 50%; }
    100% { background-position: 300% 50%; }
  }

  .title-bar-title {
    font-size: 13px;
    font-weight: 600;
    background: linear-gradient(90deg, #ff00ff, #00ffff);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    letter-spacing: 0.5px;
  }

  .window-controls {
    display: flex;
    gap: 8px;
    -webkit-app-region: no-drag;
  }

  .win-btn {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: none;
    cursor: pointer;
    transition: all 0.2s;
  }

  .win-btn:hover {
    transform: scale(1.2);
    box-shadow: 0 0 8px currentColor;
  }

  .btn-close { background: #ff5f57; color: #5f0000; }
  .btn-min   { background: #ffbd2e; color: #5f4000; }
  .btn-max   { background: #28c840; color: #005f00; }

  /* ===== WEBVIEW CONTAINER ===== */
  .webview-container {
    position: fixed;
    top: 38px; /* below title bar */
    left: 0; right: 0; bottom: 0;
    background: #0a0a1a;
  }

  webview {
    width: 100%;
    height: 100%;
    border: none;
  }

  /* ===== NEON GLOW BORDER AROUND WEBVIEW ===== */
  .webview-container::before {
    content: '';
    position: absolute;
    inset: 0;
    border: 1px solid rgba(0, 255, 255, 0.1);
    pointer-events: none;
    z-index: 10;
  }

  /* Animated neon corner accents */
  .corner-accent {
    position: fixed;
    width: 60px;
    height: 60px;
    pointer-events: none;
    z-index: 20;
  }
  .corner-accent.tl {
    top: 38px; left: 0;
    border-top: 2px solid #ff00ff;
    border-left: 2px solid #ff00ff;
    box-shadow: -4px -4px 20px rgba(255,0,255,0.3), inset 4px 4px 20px rgba(255,0,255,0.1);
    animation: cornerPulse 2s ease-in-out infinite alternate;
  }
  .corner-accent.tr {
    top: 38px; right: 0;
    border-top: 2px solid #00ffff;
    border-right: 2px solid #00ffff;
    box-shadow: 4px -4px 20px rgba(0,255,255,0.3), inset -4px 4px 20px rgba(0,255,255,0.1);
    animation: cornerPulse 2s ease-in-out infinite alternate-reverse;
  }
  .corner-accent.bl {
    bottom: 0; left: 0;
    border-bottom: 2px solid #ff00ff;
    border-left: 2px solid #ff00ff;
    box-shadow: -4px 4px 20px rgba(255,0,255,0.3), inset 4px -4px 20px rgba(255,0,255,0.1);
    animation: cornerPulse 2s ease-in-out infinite alternate-reverse;
  }
  .corner-accent.br {
    bottom: 0; right: 0;
    border-bottom: 2px solid #00ffff;
    border-right: 2px solid #00ffff;
    box-shadow: 4px 4px 20px rgba(0,255,255,0.3), inset -4px -4px 20px rgba(0,255,255,0.1);
    animation: cornerPulse 2s ease-in-out infinite alternate;
  }

  @keyframes cornerPulse {
    from { opacity: 0.4; }
    to { opacity: 1; }
  }

  /* ===== HIDE GEMINI LOGOS ===== */
  /* These target common Gemini/Google logo elements */
  [aria-label="Google"],
  [aria-label="Google Gemini"],
  [aria-label="Go to Google Home"],
  header a[href="/"],
  .gb_za, .gb_ve, .gb_he, .gb_ya,
  img[src*="logo_google"],
  img[src*="product_logo"],
  [class*="ProductLogo"],
  [class*="GoogleLogo"],
  header img[height="24"],
  header svg[width="24"],
  a[aria-label="Google"],
  .gb_Ta,
  /* Gemini logo SVG */
  svg[viewBox="0 0 68 28"],
  [data-hide="logo"] {
    visibility: hidden !important;
    display: none !important;
    opacity: 0 !important;
    pointer-events: none !important;
  }

  /* Fix layout shift */
  header {
    max-height: 8px !important;
    overflow: hidden !important;
    padding: 0 !important;
    min-height: 0 !important;
    opacity: 0 !important;
  }
`;

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: false,          // 隐藏系统窗口边框
    backgroundColor: '#0a0a1a',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webviewTag: true,
      sandbox: false,
    },
  });

  // Load a minimal HTML that sets up the UI + webview
  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open external links in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const geminiDomain = 'gemini.google.com';
    if (!url.includes(geminiDomain)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// IPC for window controls (from renderer to main process)
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow?.close());
