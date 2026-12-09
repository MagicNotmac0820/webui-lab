// 演算法共用的地圖工具：不碰 DOM，瀏覽器與 Node（測試）都能用
// 格子用編號 i = r * cols + c 表示，比字串 key 快

// 上、右、下、左（固定順序，結果才能重現）
const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

// 把 Board.toJSON() 的資料轉成方便查詢的格式
export function makeGrid({ rows, cols, walls = [], weights = [], start, end }) {
  const size = rows * cols;
  const wall = new Uint8Array(size);
  const weight = new Float64Array(size).fill(1);
  for (const [r, c] of walls) wall[r * cols + c] = 1;
  for (const [r, c, w] of weights) weight[r * cols + c] = w;
  return {
    rows,
    cols,
    size,
    wall,
    weight,
    start: start[0] * cols + start[1],
    end: end[0] * cols + end[1],
  };
}

export const toPos = (g, i) => [Math.floor(i / g.cols), i % g.cols];

// 曼哈頓距離（A* 的估計值）
export function manhattan(g, a, b) {
  const [ar, ac] = toPos(g, a);
  const [br, bc] = toPos(g, b);
  return Math.abs(ar - br) + Math.abs(ac - bc);
}

// 可以走的相鄰格：不出界、不是牆
export function neighbors(g, i) {
  const [r, c] = toPos(g, i);
  const out = [];
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= g.rows || nc < 0 || nc >= g.cols) continue;
    const j = nr * g.cols + nc;
    if (!g.wall[j]) out.push(j);
  }
  return out;
}

// 由 prev（父節點表）從終點回推到起點；走不到回傳 []
export function reconstruct(g, prev, found) {
  if (!found) return [];
  const path = [];
  for (let i = g.end; i !== -1; i = prev[i]) path.push(i);
  return path.reverse();
}

// 路徑成本：每進入一格加上該格成本，起點不算
export function pathCost(g, path) {
  let cost = 0;
  for (let k = 1; k < path.length; k++) cost += g.weight[path[k]];
  return cost;
}

// 二元最小堆，less(a, b) 回傳 a 是否應排在 b 前面
export class MinHeap {
  constructor(less) {
    this.less = less;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(item) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}
