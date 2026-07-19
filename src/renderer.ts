/**
 * 渲染进程：待办列表 UI 与交互
 * 数据通过 window.electronAPI 经 IPC 由主进程读写（按 data/年/月/日.json 存储）
 */
import './index.css';
import type { Todo, ElectronAPI } from './types';

const api = window.electronAPI;

function todayStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const currentDate = todayStr();
let todos: Todo[] = [];

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

const pendingList = $('#pending-list') as HTMLUListElement;
const completedList = $('#completed-list') as HTMLUListElement;
const pendingCount = $('#pending-count');
const completedCount = $('#completed-count');
const pendingEmpty = $('#pending-empty');
const completedEmpty = $('#completed-empty');
const addInput = $('#add-input') as HTMLInputElement;

async function load(): Promise<void> {
  todos = await api.copyTodo(currentDate);
  render();
}

function render(): void {
  const pending = todos.filter((t) => !t.completed);
  const completed = todos.filter((t) => t.completed);

  pendingCount.textContent = String(pending.length);
  completedCount.textContent = String(completed.length);

  pendingList.innerHTML = '';
  completedList.innerHTML = '';
  pending.forEach((t) => pendingList.appendChild(createItem(t)));
  completed.forEach((t) => completedList.appendChild(createItem(t)));

  pendingEmpty.style.display = pending.length ? 'none' : 'block';
  completedEmpty.style.display = completed.length ? 'none' : 'block';
}

function createItem(todo: Todo): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' done' : '');

  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = todo.completed;

  // 点击勾选框，改变todo的状态(完成/未完成)
  cb.addEventListener('change', async () => {
    todos = await api.toggleTodo(todo.id, currentDate);
    render();
  });

  const text = document.createElement('span');
  text.className = 'text';
  text.textContent = todo.text;

  // 双击编辑事件(绑定text上)
  text.addEventListener('click', () => {
    startEdit(todo, text);
  })

  const del = document.createElement('button');
  del.className = 'del';
  del.textContent = '×';
  del.title = '删除';
  del.addEventListener('click', async () => {
    todos = await api.deleteTodo(todo.id, currentDate);
    render();
  });

  li.append(cb, text, del);
  return li;
}

// 回车保存输入
addInput.addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter') return;
  const text = addInput.value.trim();
  if (!text) return;
  addInput.value = '';
  todos = await api.addTodo(text, currentDate);
  render();
});

// 双击编辑的具体实现
function startEdit(todo: Todo, textEl: HTMLSpanElement) : void {
  // 1. 原来的span替换成input
  const input = document.createElement('input');
  input.type = 'text';
  input.value = todo.text;   // 预填旧文本
  input.className = 'text';   // 复用样式
  textEl.replaceWith(input);   // 替换span为input
  input.focus();
  input.select();   // 默认全选方便修改

  // 2. 绑定键盘enter事件，通过回车保存
  input.addEventListener('keydown', async (e) => {
    if(e.key == 'Enter') {
      const newText = input.value.trim();
      if(newText) {
        todos = await api.editTodo(todo.id, newText, currentDate);
      }
      render();
    }
  });

  // 3. 失焦保存兜底
  input.addEventListener('blur', async () => {
    const newText = input.value.trim();
    if(newText) {
      todos = await api.editTodo(todo.id, newText, currentDate);
    }
    render();
  });
}

// 给每个sectionheader添加点击事件，点击之后添加collapsed标签，用于表示css中的下拉显隐
document.querySelectorAll<HTMLElement>('.section-header').forEach((header) => {
  header.addEventListener('click', () => {
    (header.parentElement as HTMLElement).classList.toggle('collapsed');
  });
});

load();
