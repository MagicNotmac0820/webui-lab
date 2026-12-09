import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAZES } from '../pathfinder/js/algorithms/maze.js';
import { bfs } from '../pathfinder/js/algorithms/pathfinding.js';

// 固定種子的亂數（mulberry32），讓測試結果可重現
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROWS = 23;
const COLS = 41;

for (const [name, generate] of Object.entries(MAZES)) {
  for (const seed of [1, 2, 3]) {
    test(`${name}（種子 ${seed}）：房間都打通且彼此連通`, () => {
      const walls = generate(ROWS, COLS, seeded(seed));
      const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));

      // 外圍一圈都是牆
      for (let c = 0; c < COLS; c++) assert.ok(wallSet.has(`0,${c}`) && wallSet.has(`${ROWS - 1},${c}`));
      for (let r = 0; r < ROWS; r++) assert.ok(wallSet.has(`${r},0`) && wallSet.has(`${r},${COLS - 1}`));

      // 所有房間都不是牆，且都能從 (1,1) 走到
      const visited = new Set(bfs({ rows: ROWS, cols: COLS, walls, start: [1, 1], end: [0, 0] })
        .visited.map(([r, c]) => `${r},${c}`));
      for (let r = 1; r < ROWS; r += 2) {
        for (let c = 1; c < COLS; c += 2) {
          assert.ok(!wallSet.has(`${r},${c}`), `房間 ${r},${c} 是牆`);
          assert.ok(visited.has(`${r},${c}`), `房間 ${r},${c} 不連通`);
        }
      }
    });
  }

  test(`${name}：起終點放在邊界、角落或偶數座標，不會變成牆且一定有路`, () => {
    const cases = [
      [[0, 0], [ROWS - 1, COLS - 1]], // 對角兩個角落
      [[0, 7], [ROWS - 1, 20]],       // 上下邊界
      [[10, 0], [12, COLS - 1]],      // 左右邊界
      [[4, 6], [18, 30]],             // 內部的偶數座標（原本是牆的位置）
    ];
    cases.forEach(([start, end], k) => {
      const walls = generate(ROWS, COLS, seeded(k + 10), [start, end]);
      const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));
      assert.ok(!wallSet.has(`${start}`), `起點 ${start} 被牆蓋住`);
      assert.ok(!wallSet.has(`${end}`), `終點 ${end} 被牆蓋住`);
      assert.ok(bfs({ rows: ROWS, cols: COLS, walls, start, end }).path.length > 0, `${start} → ${end} 沒有路`);
    });
  });

  test(`${name}：Board 預設的起點到終點一定有路`, () => {
    const mid = Math.floor(ROWS / 2) | 1;
    const json = { rows: ROWS, cols: COLS, walls: generate(ROWS, COLS, seeded(42)), start: [mid, 3], end: [mid, COLS - 4] };
    assert.ok(bfs(json).path.length > 0);
  });
}
