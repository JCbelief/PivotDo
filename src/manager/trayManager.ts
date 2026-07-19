/*
 * 管理右下角最小化托盘
 */

import { Tray, Menu, app, nativeImage } from 'electron';
import path from 'node:path';
import { showMainWindow, hideMainWindow, openPanel } from './windowManager';

let tray: Tray | null = null;

export function createTray() {
  // 打包后图标在 .vite/build/assets/icon/，与 main 同目录；开发时在项目根 assets/
  const iconPath = path.join(
    app.isPackaged ? __dirname : path.join(__dirname, '../..'),
    'assets/icon/苦瓜.png',
  );
  
  // 兼容 macOS 的模板图像（自动适配深色模式）
  const icon = nativeImage.createFromPath(iconPath);
  if (process.platform === 'darwin') {
    icon.setTemplateImage(true);
  }

  tray = new Tray(icon);
  tray.setToolTip('PivotDo - 你的个人待办管理助手');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示',
      click: () => showMainWindow(),
    },
    {
      label: '隐藏',
      click: () => hideMainWindow(),
    },
    { type: 'separator' },
    {
      label: '日历',
      click: () => openPanel('calendar'),
    },
    {
      label: '设置',
      click: () => openPanel('setting'),
    },
    {
      label: '关于',
      click: () => openPanel('about'),
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => app.quit(),
    },
  ]);

  tray.setContextMenu(contextMenu);

  // macOS 点击托盘图标切换显示/隐藏
  if (process.platform === 'darwin') {
    tray.on('click', () => {
        // 简单的切换逻辑，或者统一调用 show
        showMainWindow();
    });
  }
  tray.on('click', () => {
    showMainWindow();
  });
}