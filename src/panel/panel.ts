import './panel.css';
import { renderCalendar } from './calendar';
import { renderSettings } from './settings';
import { renderAbout } from './about';

const type = new URLSearchParams(location.search).get('panel');

const titles: Record<string, string> = {
  calendar: '日历',
  setting: '设置',
  about: '关于',
};

const title = titles[type ?? 'about'] ?? '未知';

document.body.innerHTML = `
  <div id="app">
    <div class="titlebar">
      <span>${title}</span>
      <div class="window-control">
        <button id="close-btn" title="关闭">✕</button>
      </div>
    </div>
    <div class="content" id="panel-content"></div>
  </div>
`;

document.getElementById('close-btn')?.addEventListener('click', () => {
  window.close();
});

const content = document.getElementById('panel-content');
if (content) {
  switch (type) {
    case 'calendar': renderCalendar(content); break;
    case 'setting':  renderSettings(content); break;
    default:         renderAbout(content);    break;
  }
}
