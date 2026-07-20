import { contextBridge, ipcRenderer } from 'electron';
import type { ElectronAPI } from './types';

contextBridge.exposeInMainWorld('electronAPI', {
  // 最小化到托盘
  minimizeToTray: () => {
    ipcRenderer.send('window-minimize-to-tray');
  },
  // 待办数据接口（日期格式 YYYY-MM-DD）
  getTodos: (date: string) => ipcRenderer.invoke('todo:get', date),
  getTodosByMonth: (year: string, month: string) => ipcRenderer.invoke('todo:getMonth', year, month),
  addTodo: (text: string, date: string) => ipcRenderer.invoke('todo:add', text, date),
  toggleTodo: (id: string, date: string) => ipcRenderer.invoke('todo:toggle', id, date),
  deleteTodo: (id: string, date: string) => ipcRenderer.invoke('todo:delete', id, date),
  editTodo: (id: string, text: string, date: string) => ipcRenderer.invoke('todo:edit', id, text, date),
  // 隔天拷贝数据
  copyTodo: (date: string) => ipcRenderer.invoke('todo:copy', date),
  // 主窗口尺寸
  getMainWindowSize: () => ipcRenderer.invoke('window:get-main-size'),
  setMainWindowSize: (width: number, height: number) =>
    ipcRenderer.invoke('window:set-main-size', width, height),
  // 开机自启
  getAutoLaunch: () => ipcRenderer.invoke('app:get-auto-launch'),
  setAutoLaunch: (enable: boolean) => ipcRenderer.invoke('app:set-auto-launch', enable),
});