import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALGORITHMS } from '../pathfinder/js/algorithms/pathfinding.js';

const map = (extra = {}) => ({ rows: 9, cols: 11, walls: [], weights: [], start: [4, 1], end: [4, 9], ...extra });
const NAMES = Object.keys(ALGORITHMS);
const SHORTEST = ['dijkstra', 'astar'];

// 路徑合法：頭尾是起終點、每步相鄰、不穿牆、不出界
function assertValidPath(json, path) {
  assert.deepEqual(path[0], json.start);
  assert.deepEqual(path.at(-1), json.end);
  const walls = new Set(json.walls.map(([r, c]) => `${r},${c}`));
  for (let k = 0; k < path.length; k++) {
    const [r, c] = path[k];
    assert.ok(r >= 0 && r < json.rows && c >= 0 && c < json.cols, `出界 ${r},${c}`);
    assert.ok(!walls.has(`${r},${c}`), `穿牆 ${r},${c}`);
    if (k > 0) {
      const [pr, pc] = path[k - 1];
      assert.equal(Math.abs(r - pr) + Math.abs(c - pc), 1, `不相鄰 ${pr},${pc} → ${r},${c}`);
    }
  }
}

test('空地圖：BFS、Dijkstra、A* 都走曼哈頓距離', () => {
  const json = map();
  for (const name of ['bfs', ...SHORTEST]) {
    const { path, cost } = ALGORITHMS[name](json);
    assertValidPath(json, path);
    assert.equal(path.length, 8 + 1, name);
    assert.equal(cost, 8, name);
  }
});

test('DFS 找得到合法路徑', () => {
  const json = map();
  const { path } = ALGORITHMS.dfs(json);
  assertValidPath(json, path);
});

test('終點被牆圍住：四種演算法都回傳空路徑', () => {
  const json = map({ walls: [[3, 9], [5, 9], [4, 8], [4, 10]] });
  for (const name of NAMES) {
    const { path, cost, visited } = ALGORITHMS[name](json);
    assert.deepEqual(path, [], name);
    assert.equal(cost, Infinity, name);
    assert.ok(visited.length > 0, name);
  }
});

test('泥地帶：Dijkstra、A* 繞開泥地，成本低於 BFS', () => {
  // 第 4 行是一條鋪滿泥地的直走廊（上下第 3、5 行是牆），走廊外繞路比較遠但沒有泥地
  const cols = [2, 3, 4, 5, 6, 7, 8];
  const walls = cols.flatMap((c) => [[3, c], [5, c]]);
  const weights = cols.map((c) => [4, c, 5]);
  const json = map({ walls, weights });

  const b = ALGORITHMS.bfs(json);
  assert.equal(b.path.length - 1, 8); // BFS 只看步數，直接穿過走廊
  assert.equal(b.cost, 7 * 5 + 1);

  for (const name of SHORTEST) {
    const { path, cost } = ALGORITHMS[name](json);
    assertValidPath(json, path);
    assert.equal(cost, 12, name); // 繞上去再下來：8 + 4 步，每步成本 1
    assert.ok(!path.some(([r, c]) => r === 4 && c >= 2 && c <= 8), `${name} 不應踩泥地`);
  }
});

test('A* 和 Dijkstra 成本相同，且探索格數不多於 Dijkstra', () => {
  const walls = [];
  for (let r = 1; r < 8; r++) walls.push([r, 4]);
  for (let r = 1; r < 8; r++) walls.push([r, 7]);
  const weights = [[0, 4, 5], [8, 7, 5], [8, 5, 5]];
  const json = map({ walls, weights });
  const d = ALGORITHMS.dijkstra(json);
  const a = ALGORITHMS.astar(json);
  assertValidPath(json, a.path);
  assert.equal(a.cost, d.cost);
  assert.ok(a.visited.length <= d.visited.length);
});

test('起點在泥地上不算成本，終點在泥地上要算', () => {
  const json = map({ start: [0, 0], end: [0, 2], weights: [[0, 0, 5], [0, 2, 5]] });
  assert.equal(ALGORITHMS.dijkstra(json).cost, 1 + 5);
});
