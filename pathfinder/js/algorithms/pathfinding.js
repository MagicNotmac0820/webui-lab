// 四種尋路演算法：輸入 Board.toJSON()，回傳 { visited, path, cost }
//   visited：探索順序（給動畫逐格上色）
//   path：起點到終點的路徑，找不到為 []
//   cost：路徑總成本（每進入一格加該格成本，起點不算）；找不到為 Infinity
import { makeGrid, manhattan, MinHeap, neighbors, pathCost, reconstruct, toPos } from './grid.js';

function result(g, order, prev, found) {
  const path = reconstruct(g, prev, found);
  return {
    visited: order.map((i) => toPos(g, i)),
    path: path.map((i) => toPos(g, i)),
    cost: found ? pathCost(g, path) : Infinity,
  };
}

// 廣度優先：一層一層往外擴，步數最少，不看格子權重
export function bfs(json) {
  const g = makeGrid(json);
  const prev = new Int32Array(g.size).fill(-1);
  const seen = new Uint8Array(g.size);
  const order = [];
  const queue = [g.start];
  seen[g.start] = 1;
  let found = false;

  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    order.push(u);
    if (u === g.end) { found = true; break; }
    for (const v of neighbors(g, u)) {
      if (seen[v]) continue;
      seen[v] = 1;
      prev[v] = u;
      queue.push(v);
    }
  }
  return result(g, order, prev, found);
}

// 深度優先：一路走到底再回頭，不保證最短，不看格子權重
export function dfs(json) {
  const g = makeGrid(json);
  const prev = new Int32Array(g.size).fill(-1);
  const seen = new Uint8Array(g.size);
  const order = [];
  const stack = [[g.start, -1]]; // [格子, 從哪一格來]
  let found = false;

  while (stack.length > 0) {
    const [u, from] = stack.pop();
    if (seen[u]) continue;
    seen[u] = 1;
    prev[u] = from;
    order.push(u);
    if (u === g.end) { found = true; break; }
    // 反向放入堆疊，彈出時才會依「上、右、下、左」的順序走
    const ns = neighbors(g, u);
    for (let k = ns.length - 1; k >= 0; k--) {
      if (!seen[ns[k]]) stack.push([ns[k], u]);
    }
  }
  return result(g, order, prev, found);
}

// Dijkstra 與 A* 共用：heuristic 為 0 時就是 Dijkstra
function bestFirst(json, heuristic) {
  const g = makeGrid(json);
  const prev = new Int32Array(g.size).fill(-1);
  const dist = new Float64Array(g.size).fill(Infinity);
  const done = new Uint8Array(g.size);
  const order = [];
  // f 小的先展開；f 相同時 h 小（離終點近）的先，再相同就先進先出
  const heap = new MinHeap((a, b) => (a.f - b.f || a.h - b.h || a.seq - b.seq) < 0);
  let seq = 0;
  let found = false;

  dist[g.start] = 0;
  const h0 = heuristic(g, g.start);
  heap.push({ i: g.start, f: h0, h: h0, seq: seq++ });

  while (heap.size > 0) {
    const { i: u } = heap.pop();
    if (done[u]) continue; // 舊的、比較差的紀錄
    done[u] = 1;
    order.push(u);
    if (u === g.end) { found = true; break; }
    for (const v of neighbors(g, u)) {
      const d = dist[u] + g.weight[v];
      if (d < dist[v]) {
        dist[v] = d;
        prev[v] = u;
        const h = heuristic(g, v);
        heap.push({ i: v, f: d + h, h, seq: seq++ });
      }
    }
  }
  return result(g, order, prev, found);
}

// Dijkstra：依總成本展開，會繞開泥地
export const dijkstra = (json) => bestFirst(json, () => 0);

// A*：總成本 + 曼哈頓距離估計，朝終點優先搜尋
// 四方向移動、每格成本至少 1，曼哈頓距離不會高估，所以仍保證最短
export const astar = (json) => bestFirst(json, (g, i) => manhattan(g, i, g.end));

// key 對應 <select id="algorithm"> 的 option value
export const ALGORITHMS = { bfs, dfs, dijkstra, astar };
