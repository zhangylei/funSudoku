(function () {
  'use strict';

  const canvas = document.getElementById('board');
  const controls = document.getElementById('controls');
  const buttons = new Map();
  // 弹窗的读屏标题与画布标题保持一致。
  const titles = { new: '新游戏', records: '本地战绩', rules: '怎么玩', pause: '棋局已暂停', win: '解题成功' };
  let currentSheet = '';
  let returnFocus = '';
  let app;

  /** 获取浏览器视口大小。 */
  function screen() {
    return { width: window.innerWidth, height: window.innerHeight, pixelRatio: window.devicePixelRatio };
  }

  /** 从当前浏览器配置读取预览存档。 */
  function readStorage(key) {
    return localStorage.getItem(key);
  }

  /** 将预览存档写入当前浏览器配置。 */
  function writeStorage(key, value) {
    localStorage.setItem(key, value);
  }

  /** 给每个可点击区域生成稳定的 DOM 标识。 */
  function keyOf(area) {
    return area.name + ':' + (area.name === 'close' ? area.label : area.value);
  }

  /** 创建带键盘焦点和读屏语义的透明按钮。 */
  function createButton(area, key) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'game-button';
    button.dataset.action = area.name;
    button.dataset.key = key;
    button.addEventListener('click', function () { app.activate(area.name, area.value); });
    controls.appendChild(button);
    buttons.set(key, button);
    return button;
  }

  /** 同步按钮位置和状态，保留棋盘上的键盘焦点。 */
  function render(areas, sheet) {
    const focused = document.activeElement;
    const focusedKey = focused && focused.dataset.key;
    const focusedCell = focused && focused.dataset.action === 'cell';
    if (sheet && !currentSheet) returnFocus = focusedKey;
    const active = new Set();
    let selectedCell;
    areas.forEach(function (area) {
      const key = keyOf(area);
      const button = buttons.get(key) || createButton(area, key);
      button.setAttribute('aria-label', area.label);
      if (area.pressed !== undefined) {
        button.setAttribute('aria-pressed', area.pressed);
      }
      if (area.name === 'cell') {
        button.tabIndex = area.pressed ? 0 : -1;
        if (area.pressed) selectedCell = button;
      }
      button.style.left = area.x + 'px';
      button.style.top = area.y + 'px';
      button.style.width = area.width + 'px';
      button.style.height = area.height + 'px';
      active.add(key);
    });
    buttons.forEach(function (button, key) {
      if (active.has(key)) return;
      button.remove();
      buttons.delete(key);
    });

    if (currentSheet !== sheet) {
      controls.setAttribute('role', sheet ? 'dialog' : 'group');
      controls.setAttribute('aria-label', sheet ? titles[sheet] : '棋局操作');
      if (sheet) {
        controls.setAttribute('aria-modal', 'true');
        controls.firstElementChild.focus();
      } else {
        controls.removeAttribute('aria-modal');
        const target = buttons.get(returnFocus) || selectedCell;
        if (target) target.focus();
      }
      currentSheet = sheet;
    } else if (focusedCell && selectedCell && focused !== selectedCell) {
      selectedCell.focus();
    }
  }

  /** 处理快捷键，在弹窗内循环键盘焦点。 */
  function keydown(event) {
    document.body.classList.add('keyboard');
    if (currentSheet && event.key === 'Tab') {
      const first = controls.firstElementChild;
      const last = controls.lastElementChild;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    app.keydown(event);
  }

  /** 在浏览器标签页切换时同步计时状态。 */
  function updateVisibility() {
    app.setVisible(!document.hidden);
  }

  /** 使用触摸或鼠标操作时隐藏键盘焦点轮廓。 */
  function usePointer() {
    document.body.classList.remove('keyboard');
  }

  app = window.createSudokuApp({
    canvas: canvas, screen: screen, storage: { read: readStorage, write: writeStorage }, onRender: render
  });
  window.addEventListener('resize', app.resize);
  window.addEventListener('keydown', keydown);
  window.addEventListener('pagehide', function () { app.setVisible(false); });
  window.addEventListener('pageshow', updateVisibility);
  window.addEventListener('pointerdown', usePointer);
  document.addEventListener('visibilitychange', updateVisibility);
  updateVisibility();
})();
