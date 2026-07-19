/**
 * 日历页面：左侧月历（可翻页、有待办的日期带圆点），右侧选中日详情
 * @author: pjc
 * @date: 2026-07-19
 */
import type { Todo } from '../types';

const api = window.electronAPI;

const p = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${p(m)}-${p(d)}`;

// 完成优先排前：completed 的排上面
function sortTodos(list: Todo[]): Todo[] {
  return list.slice().sort((a, b) => {
    if (a.completed === b.completed) return 0;
    return a.completed ? -1 : 1;
  });
}

export function renderCalendar(container: HTMLElement): void {
  container.classList.add('calendar-host');   // 让父容器撑满、去掉居中

  const today = new Date();
  const todayStr = ymd(today.getFullYear(), today.getMonth() + 1, today.getDate());

  // 视图状态
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth() + 1;      // 1-12
  let selectedDate = todayStr;               // 选中日
  let editMode = false;                       // 右栏是否可修改完成状态
  let monthData: Record<string, Todo[]> = {}; // 当前月缓存：'YYYY-MM-DD' → Todo[]

  // 骨架：左右两栏
  container.innerHTML = `
    <div class="calendar">
      <div class="cal-left">
        <div class="cal-header">
          <button class="cal-nav-btn" id="cal-prev" title="上一月">‹</button>
          <span class="cal-title" id="cal-title"></span>
          <button class="cal-nav-btn" id="cal-next" title="下一月">›</button>
        </div>
        <div class="cal-weekdays">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid" id="cal-grid"></div>
      </div>
      <div class="cal-right" id="cal-right"></div>
    </div>
  `;

  const titleEl = container.querySelector('#cal-title') as HTMLSpanElement;
  const gridEl = container.querySelector('#cal-grid') as HTMLDivElement;
  const rightEl = container.querySelector('#cal-right') as HTMLDivElement;

  container.querySelector('#cal-prev')?.addEventListener('click', () => changeMonth(-1));
  container.querySelector('#cal-next')?.addEventListener('click', () => changeMonth(1));

  // 翻月：借 Date 自动处理跨年
  function changeMonth(delta: number): void {
    const dt = new Date(viewYear, viewMonth - 1 + delta, 1);
    viewYear = dt.getFullYear();
    viewMonth = dt.getMonth() + 1;
    void loadMonth();
  }

  // 拉取当月数据并重画左栏
  async function loadMonth(): Promise<void> {
    monthData = (await api.getTodosByMonth(String(viewYear), p(viewMonth))) ?? {};
    renderGrid();
    renderRight();   // 翻月后右栏也刷新（选中日可能不在本月）
  }

  function renderGrid(): void {
    titleEl.textContent = `${viewYear} 年 ${p(viewMonth)} 月`;

    const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay(); // 0=周日
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

    gridEl.innerHTML = '';

    // 月初空格补齐
    for (let i = 0; i < firstWeekday; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-cell empty';
      gridEl.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const date = ymd(viewYear, viewMonth, d);
      const cell = document.createElement('div');
      cell.className = 'cal-cell';
      if (date === todayStr) cell.classList.add('today');
      if (date === selectedDate) cell.classList.add('selected');

      const num = document.createElement('span');
      num.className = 'cal-day-num';
      num.textContent = String(d);
      cell.appendChild(num);

      // 有待办 → 圆点
      if ((monthData[date]?.length ?? 0) > 0) {
        const dot = document.createElement('span');
        dot.className = 'cal-dot';
        cell.appendChild(dot);
      }

      cell.addEventListener('click', () => {
        selectedDate = date;
        editMode = false;       // 切换日期时退出编辑，防误触
        renderGrid();           // 更新 selected 高亮
        renderRight();
      });

      gridEl.appendChild(cell);
    }
  }

  function renderRight(): void {
    const list = sortTodos(monthData[selectedDate] ?? []);
    const [yy, mm, dd] = selectedDate.split('-').map(Number);

    rightEl.innerHTML = `
      <div class="cal-detail-header">
        <span class="cal-detail-title">${mm} 月 ${dd} 日</span>
        <button class="cal-edit-btn" id="cal-edit">${editMode ? '完成' : '编辑'}</button>
      </div>
      <ul class="cal-todo-list" id="cal-todo-list"></ul>
    `;

    const listEl = rightEl.querySelector('#cal-todo-list') as HTMLUListElement;

    if (list.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'cal-empty';
      empty.textContent = '这一天没有待办';
      listEl.appendChild(empty);
    } else {
      list.forEach((t) => listEl.appendChild(createDetailItem(t)));
    }

    rightEl.querySelector('#cal-edit')?.addEventListener('click', () => {
      editMode = !editMode;
      renderRight();
    });
  }

  function createDetailItem(todo: Todo): HTMLLIElement {
    const li = document.createElement('li');
    li.className = 'cal-todo-item' + (todo.completed ? ' done' : '');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = todo.completed;
    cb.disabled = !editMode;   // 只有编辑模式才能改
    if (editMode) {
      cb.addEventListener('change', async () => {
        // 更新该天数据并刷新（toggle 返回该天完整列表）
        monthData[selectedDate] = await api.toggleTodo(todo.id, selectedDate);
        renderRight();
      });
    }

    const text = document.createElement('span');
    text.className = 'cal-todo-text';
    text.textContent = todo.text;

    li.append(cb, text);
    return li;
  }

  void loadMonth();
}
