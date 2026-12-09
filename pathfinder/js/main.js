// 把控制列、地圖、演算法、動畫接在一起
import { Board } from './board.js';
import { ALGORITHMS } from './algorithms/pathfinding.js';
import { MAZES } from './algorithms/maze.js';
import { Animator } from './animator.js';

const $ = (id) => document.getElementById(id);

// 依畫面寬度決定格數（保持奇數，產生迷宮才對齊）
function gridSize() {
  const odd = (n) => (n % 2 === 0 ? n - 1 : n);
  const cols = odd(Math.max(15, Math.min(51, Math.floor($('grid').clientWidth / 22))));
  return [23, cols];
}

const board = new Board($('grid'), ...gridSize());
const animator = new Animator();
animator.setSpeed(Number($('speed').value));

let marked = false; // 地圖上目前有探索／路徑的標記

// ---------- 統計與訊息 ----------
function showStats({ visited = '–', path = '–', cost = '–', ms = '–' } = {}) {
  $('stat-visited').textContent = visited;
  $('stat-path').textContent = path;
  $('stat-cost').textContent = cost;
  $('stat-ms').textContent = ms;
}

function showMessage(text = '') {
  $('message').textContent = text;
}

// ---------- 播放狀態 ----------
function setPlaying(on) {
  board.locked = on; // 播放中不能編輯地圖
  board.el.classList.toggle('locked', on);
  $('pause').disabled = !on;
  $('pause').textContent = '暫停';
}

// 停掉動畫並清掉舊結果
function reset() {
  animator.cancel();
  setPlaying(false);
  board.clearMarks();
  marked = false;
  showStats();
  showMessage();
}

// ---------- 尋路 ----------
function run() {
  reset();
  const solve = ALGORITHMS[$('algorithm').value];

  const t0 = performance.now();
  const { visited, path, cost } = solve(board.toJSON());
  const ms = performance.now() - t0;

  const found = path.length > 0;
  showStats({
    visited: visited.length,
    path: found ? path.length - 1 : '–', // 步數
    cost: found ? cost : '–',
    ms: `${ms.toFixed(2)} ms`,
  });
  if (!found) showMessage('無法抵達終點');

  const steps = [
    ...visited.map((pos) => ['visited', pos]),
    ...path.map((pos) => ['path', pos]),
  ];
  marked = true;
  setPlaying(true);
  animator.play(
    steps,
    ([cls, [r, c]]) => {
      if (!board.isEndpoint(r, c)) board.cells[r][c].classList.add(cls);
    },
    () => setPlaying(false),
  );
}

// ---------- 控制列 ----------
$('run').addEventListener('click', run);

$('pause').addEventListener('click', () => {
  if (animator.paused) {
    animator.resume();
    $('pause').textContent = '暫停';
  } else {
    animator.pause();
    $('pause').textContent = '繼續';
  }
});

$('speed').addEventListener('input', (e) => animator.setSpeed(Number(e.target.value)));

document.querySelectorAll('input[name="brush"]').forEach((radio) => {
  radio.addEventListener('change', () => { board.brush = radio.value; });
});

$('gen-maze').addEventListener('click', () => {
  reset();
  board.clearMud();
  // 避開起終點：不在上面放牆，並接通到迷宮
  board.setWalls(MAZES[$('maze').value](board.rows, board.cols, Math.random, [board.start, board.end]));
});

$('clear-path').addEventListener('click', reset);

$('clear-all').addEventListener('click', () => {
  reset();
  board.clearWalls();
  board.clearMud();
});

// 編輯地圖後，舊的探索結果就不對了，直接清掉
board.onEdit = () => {
  if (marked) reset();
};
