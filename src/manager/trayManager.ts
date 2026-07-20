/*
 * 管理右下角最小化托盘
 */

import { Tray, Menu, app, nativeImage } from 'electron';
import path from 'node:path';
import { showMainWindow, hideMainWindow, openPanel } from './windowManager';

let tray: Tray | null = null;

export function createTray() {
  // macOStra 图标用 ASCII 文件名，避免中文路径问题
  const iconFile = process.platform === 'darwin' ? 'tray.png' : '苦瓜.png';
  const iconPath = path.join(
    app.isPackaged ? __dirname : path.join(__dirname, '../..'),
    `assets/icon/${iconFile}`,
  );
  
  const icon = nativeImage.createFromPath(iconPath);

  if (process.platform === 'darwin') {
    // macOS 菜单栏图标需要缩小到 16x16，并设为模板图（自动适配深色模式）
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
        showMainWindow();
    });
  }
}