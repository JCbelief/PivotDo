/**
 * 关于页面
 * @author: pjc
 * @date: 2026-07-19
 */

export function renderAbout(container: HTMLElement): void {
  container.innerHTML = `
    <div class="about">
      <p>PivotDo - 你的个人待办管理助手</p>
      <p>作者：pjc</p>
      <p>工作室：PivotStudio</p>
      <p>开发起始日期：2026-07-12</p>
      <p class="ver">版本 1.0.0</p>
    </div>
  `;
}
