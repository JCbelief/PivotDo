/*
 * 管理整个窗口
 */

import { app, BrowserWindow, screen, ipcRenderer, ipcMain } from 'electron';
import path from 'node:path';

// 路径基准：开发时 __dirname = src/manager（往上两级到项目根）；
// 打包后 __dirname = .vite/build，渲染进程在同级 .vite/renderer，图标在 .vite/build/assets
const isPackaged = app.isPackaged;
const rendererBase = isPackaged
  ? path.join(__dirname, '../renderer')
  : path.join(__dirname, '../..');
const assetsBase = isPackaged ? __dirname : path.join(__dirname, '../..');

let mainWindow: BrowserWindow | null = null;

export function getMainWindow() {
  return mainWindow;
}

export function createMainWindow() {
  // 如果窗口已存在且未销毁，直接复用或聚焦
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    return mainWindow;
  }

  const cursorPoint = screen.getCursorScreenPoint();
  const currentDisplay = screen.getDisplayNearestPoint(cursorPoint);
  const { width: workAreaWidth, height: workAreaHeight } = currentDisplay.workAreaSize;

  // 动态计算尺寸逻辑保持不变
  const scaleFactor = 0.45; 
  const dynamicHeight = Math.round(workAreaHeight * scaleFactor);
  const dynamicWidth = Math.round(dynamicHeight * (400 / 600)); 

  const margin = 16;
  const x = currentDisplay.bounds.x + workAreaWidth - dynamicWidth - margin;
  const y = currentDisplay.bounds.y + workAreaHeight - dynamicHeight - margin;
  
  mainWindow = new BrowserWindow({
    icon: path.join(assetsBase, 'assets/icon/tray.png'),
    width: dynamicWidth,
    height: dynamicHeight,
    x,
    y,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    frame: false,
    skipTaskbar: true,
    minWidth: 400,
    minHeight: 450,
    transparent: true,
    show: false, // 先不显示，加载完再显示体验更好
  });

  // 加载页面
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(rendererBase, `${MAIN_WINDOW_VITE_NAME}/index.html`),
    ).catch((err) => {
      console.error('[mainWindow] loadFile 失败:', err);
    });
  }

  // 页面加载完成后显示，防止白屏闪烁
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // 监听渲染进程崩溃
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error(`[mainWindow] 加载失败 (${errorCode}): ${errorDescription}`);
  });

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error(`[mainWindow] 渲染进程异常退出: ${details.reason} (exitCode=${details.exitCode})`);
  });

  // 窗口关闭时置空引用，允许重新创建
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // 仅开发模式自动打开 DevTools
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }
  return mainWindow;
}

export function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow();
  } else {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
}

export function hideMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
    mainWindow.hide();
  }
}

//#region 信号
export function registerWindowIpcHandlers() {
    // 监听来自前端的“最小化到托盘”请求
  ipcMain.on('window-minimize-to-tray', () => {
    if (mainWindow) {
      mainWindow.hide();

      if (process.platform === 'darwin') {
        app.dock?.hide();
      }
    }
  });

  // 获取主窗口当前尺寸
  ipcMain.handle('window:get-main-size', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const [width, height] = mainWindow.getSize();
      return { width, height };
    }
    return null;
  });

  // 设置主窗口尺寸
  ipcMain.handle('window:set-main-size', (_e, width: number, height: number) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setSize(width, height);
    }
  });

  // 开机自启
  ipcMain.handle('app:get-auto-launch', () => {
    return app.getLoginItemSettings().openAtLogin;
  });
  ipcMain.handle('app:set-auto-launch', (_e, enable: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enable });
  });
}
//#endregion

//#region 托盘拓展界面
let windowMap = new Map<string, BrowserWindow>();   // map对应三个托盘界面
export function openPanel(type: string): void {
  // 1. 判断是否已存在
  const existing = windowMap.get(type);
  if(existing && !existing.isDestroyed()) {
    if(existing.isMinimized()) existing.restore();
    existing.focus();
    return;
  }

  // 2. 创建窗口（日历需要更大空间：左月历 + 右详情）
  const size = type === 'calendar'
    ? { width: 720, height: 560 }
    : { width: 360, height: 480 };
  const win = new BrowserWindow({
    width: size.width,
    height: size.height,
    frame: false,
    transparent: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });

  // 3. 绑定html
  if(PANEL_VITE_DEV_SERVER_URL) {
    win.loadURL(`${PANEL_VITE_DEV_SERVER_URL}/panel.html?panel=${type}`);

  } else {
    win.loadFile(
      path.join(rendererBase, `${PANEL_VITE_NAME}/panel.html`),
      { query: { panel: type } },   // 生产环境用 query 传参
    ).catch((err) => {
      console.error(`[panel:${type}] loadFile 失败:`, err);
    });
  }

  // 4. 创建回调
  win.once('ready-to-show', () => win.show());
  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error(`[panel:${type}] 加载失败 (${errorCode}): ${errorDescription}`);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error(`[panel:${type}] 渲染进程异常退出: ${details.reason} (exitCode=${details.exitCode})`);
  });
  win.on('closed', () => windowMap.delete(type));

  // 5. 存入map
  windowMap.set(type, win);
}
//#endregion