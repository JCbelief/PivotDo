// 共享类型：preload 与 renderer 都引用，保证 window.electronAPI 两端类型一致

// 待办事项
export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
}

export interface ElectronAPI {
  minimizeToTray: () => void;
  // 待办数据接口（日期格式 YYYY-MM-DD）
  getTodos: (date: string) => Promise<Todo[] | null>;
  // 按月读取：返回 { 'YYYY-MM-DD': Todo[] }
  getTodosByMonth: (year: string, month: string) => Promise<Record<string, Todo[]>>;
  addTodo: (text: string, date: string) => Promise<Todo[]>;
  toggleTodo: (id: string, date: string) => Promise<Todo[]>;
  deleteTodo: (id: string, date: string) => Promise<Todo[]>;
  editTodo: (id: string, text: string, date: string) => Promise<Todo[]>;
  // 拷贝数据接口
  copyTodo: (date: string) => Promise<Todo[]>;
  // 主窗口尺寸
  getMainWindowSize: () => Promise<{ width: number; height: number } | null>;
  setMainWindowSize: (width: number, height: number) => Promise<void>;
  // 开机自启
  getAutoLaunch: () => Promise<boolean>;
  setAutoLaunch: (enable: boolean) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}