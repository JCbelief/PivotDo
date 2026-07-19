/*
 * 待办存储管理：按 data/年/月/日.json 存储（路径即日期索引）
 * 每条记录：id / text / completed / completedAt / createdAt
 */
import { app, ipcMain } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import type { Todo } from '../types';

// date 形如 2026-07-25，直接映射为 data/2026/07/25.json
function dayFile(date: string): string {
  const [y, m, d] = date.split('-');
  return path.join(app.getPath('userData'), 'data', y, m, `${d}.json`);
}

// 获取前一天
function prevDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);   // 月份从 0 开始，所以 m-1
  dt.setDate(dt.getDate() - 1);       // 减一天，跨月跨年自动处理
  const p = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}


async function readDay(date: string): Promise<Todo[]> {
  try {
    const raw = await fs.readFile(dayFile(date), 'utf-8');
    return JSON.parse(raw) as Todo[];
  } catch {
    return []; // 文件不存在或解析失败都视为空
  }
}

// 写临时文件再 rename，保证写入原子性，避免半截文件损坏
async function writeDay(date: string, todos: Todo[]): Promise<void> {
  const file = dayFile(date);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(todos, null, 2), 'utf-8');
  await fs.rename(tmp, file);
}

// meta 记录「最后结转的是哪天」，防止同天重复登录重复搬
function metaFile(): string {
  return path.join(app.getPath('userData'), 'data', 'meta.json');
}

async function readMeta(): Promise<string | null> {
  try {
    const raw = await fs.readFile(metaFile(), 'utf-8');
    const obj = JSON.parse(raw) as { lastCarry?: string };
    return obj.lastCarry ?? null;
  } catch {
    return null; // 文件不存在视为从未结转
  }
}

async function writeMeta(today: string): Promise<void> {
  await fs.mkdir(path.dirname(metaFile()), { recursive: true });
  await fs.writeFile(metaFile(), JSON.stringify({ lastCarry: today }, null, 2), 'utf-8');
}

export function registerTodoIpcHandlers(): void {
  // 读取某天全部待办
  ipcMain.handle('todo:get', async (_e, date: string) => readDay(date));

  // 读取整月：返回 { 'YYYY-MM-DD': Todo[] }，供日历一次性加载（画圆点 + 点击详情走缓存）
  ipcMain.handle('todo:getMonth', async (_e, year: string, month: string) => {
    const dir = path.join(app.getPath('userData'), 'data', year, month);
    const result: Record<string, Todo[]> = {};
    try {
      const files = await fs.readdir(dir);
      for (const f of files) {
        if (!f.endsWith('.json')) continue;   // 跳过 .tmp 等
        const day = f.slice(0, -5);           // 去掉 .json → '18'
        const date = `${year}-${month}-${day}`;
        result[date] = await readDay(date);
      }
    } catch {
      // 目录不存在（该月无任何记录）→ 返回空对象
    }
    return result;
  });

  // 新增一条
  ipcMain.handle('todo:add', async (_e, text: string, date: string) => {
    const todos = await readDay(date);
    todos.push({
      id: randomUUID(),
      text,
      completed: false,
      completedAt: null,
      createdAt: Date.now(),
    });
    await writeDay(date, todos);
    return todos;
  });

  // 切换完成状态
  ipcMain.handle('todo:toggle', async (_e, id: string, date: string) => {
    const todos = await readDay(date);
    const t = todos.find((x) => x.id === id);
    if (t) {
      t.completed = !t.completed;
      t.completedAt = t.completed ? Date.now() : null;
    }
    await writeDay(date, todos);
    return todos;
  });

  // 删除
  ipcMain.handle('todo:delete', async (_e, id: string, date: string) => {
    const next = (await readDay(date)).filter((x) => x.id !== id);
    await writeDay(date, next);
    return next;
  });

  // 双击编辑
  ipcMain.handle('todo:edit', async (_e, id: string, text: string, date: string) => {
    if(!text) return;
    const todos = await readDay(date);
    const t = todos.find((x) => x.id === id);
    if(t) {
      t.text = text;
    }
    await writeDay(date, todos);
    return todos;
  });

  // 拷贝：把上一个有记录的日期里未完成的，滚动到今天
  ipcMain.handle('todo:copy', async (_e, today: string) => {
    // 今天已经结转过 → 直接返回今天列表，避免同天重复登录重复搬
    if ((await readMeta()) === today) {
      return readDay(today);
    }

    const todos = await readDay(today);   // 获取今天已有的

    let before = prevDate(today);
    for (let i = 0; i < 365; ++i) {
      const beforeTodos = await readDay(before);
      // 第一个非空的日期，就是上一次有待办的日期
      if (beforeTodos.length > 0) {
        const movable = beforeTodos.filter((t) => !t.completed);
        for (const t of movable) {
          todos.push({
            id: randomUUID(),
            text: t.text,
            completed: false,
            completedAt: null,
            createdAt: Date.now(),
          });
        }
        break;
      }
      before = prevDate(before);
    }

    await writeDay(today, todos);   // 写回今天（原有 + 副本）
    await writeMeta(today);         // 记录今天已结转，防同天重登
    return todos;
  })
}
