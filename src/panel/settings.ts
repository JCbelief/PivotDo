/**
 * 设置页面
 * @author: pjc
 * @date: 2026-07-19
 */

export function renderSettings(container: HTMLElement): void {
  const api = window.electronAPI;

  container.innerHTML = `
    <div class="settings">
      <div class="form-row">
        <label for="set-width">主窗口宽度</label>
        <input type="number" id="set-width" min="300" max="2000" />
      </div>
      <div class="form-row">
        <label for="set-height">主窗口高度</label>
        <input type="number" id="set-height" min="450" max="2000" />
      </div>
      <div class="form-row">
        <label for="auto-launch">开机自启</label>
        <label class="switch" id="auto-launch-switch">
          <input type="checkbox" id="auto-launch" />
          <span class="slider"></span>
        </label>
      </div>
      <button id="apply-btn" class="apply-btn">应用</button>
    </div>
  `;

  const widthInput = document.getElementById('set-width') as HTMLInputElement;
  const heightInput = document.getElementById('set-height') as HTMLInputElement;
  const applyBtn = document.getElementById('apply-btn');
  const autoLaunchCheckbox = document.getElementById('auto-launch') as HTMLInputElement;

  // 预填当前主窗口尺寸
  api.getMainWindowSize().then((size) => {
    if (size) {
      widthInput.value = String(size.width);
      heightInput.value = String(size.height);
    }
  });

  // 读取当前开机自启状态
  api.getAutoLaunch().then((enabled) => {
    autoLaunchCheckbox.checked = enabled;
  });

  applyBtn?.addEventListener('click', async () => {
    const w = parseInt(widthInput.value, 10);
    const h = parseInt(heightInput.value, 10);
    if (w > 0 && h > 0) {
      await api.setMainWindowSize(w, h);
    }
  });

  // 切换开机自启即时生效
  autoLaunchCheckbox.addEventListener('change', () => {
    api.setAutoLaunch(autoLaunchCheckbox.checked);
  });
}
