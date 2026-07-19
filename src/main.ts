import { app } from 'electron';
import started from 'electron-squirrel-startup';
import { createMainWindow, registerWindowIpcHandlers } from './manager/windowManager';
import { createTray } from './manager/trayManager';
import { registerTodoIpcHandlers } from './manager/todoManager';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', () => {
  createTray();   // 创建托盘
  createMainWindow();   // 创建窗口
  registerWindowIpcHandlers();   // 注册最小化到托盘窗口事件
  registerTodoIpcHandlers();     // 注册待办数据接口
});

// macOS 特有逻辑：点击 Dock 图标重新打开窗口
app.on('activate', () => {
  if (app.isReady()) {
    createMainWindow();
  }
});

//#region macos
// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
//#endregion

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.