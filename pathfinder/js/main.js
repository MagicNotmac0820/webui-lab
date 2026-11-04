// 目前只顯示畫面：畫出地圖，控制列與地圖編輯都先停用（尋路、迷宮、動畫尚未實作）
import { Board } from './board.js';

const $ = (id) => document.getElementById(id);

// 依畫面寬度決定格數（保持奇數，之後產生迷宮才對齊）
function gridSize() {
  const odd = (n) => (n % 2 === 0 ? n - 1 : n);
  const cols = odd(Math.max(15, Math.min(51, Math.floor($('grid').clientWidth / 22))));
  return [23, cols];
}

const board = new Board($('grid'), ...gridSize());

// 鎖住地圖：pointerdown 時 Board 會直接忽略，不能畫牆或拖曳起終點
board.locked = true;
board.el.classList.add('locked');
