// 迷宮產生：回傳牆的座標陣列 [[r, c], ...]
// 奇數座標 (r, c 都是奇數) 是「房間」，其他格一開始都是牆，再把房間之間的牆打通。
// rows、cols 應為奇數，外圍才會是一圈完整的牆。
// rng 預設 Math.random；測試時可傳入固定種子的亂數，讓結果可重現。
// keep：要避開的格子（起點、終點）。這些格子不會變成牆，並且會打通一條短通道接到最近的房間，
//       所以就算起終點放在邊界或偶數座標上，也一定能走進迷宮。

const STEPS = [[-2, 0], [0, 2], [2, 0], [0, -2]];

// 離 n 最近的房間座標（1 ~ size-2 之間的奇數）
function nearestRoom(n, size) {
  let m = n % 2 === 1 ? n : n - 1;
  if (m < 1) m = 1;
  if (m > size - 2) m -= 2;
  return m;
}

function setup(rows, cols) {
  const open = new Uint8Array(rows * cols); // 1 = 已打通
  const isRoom = (r, c) => r > 0 && c > 0 && r < rows - 1 && c < cols - 1 && r % 2 === 1 && c % 2 === 1;
  const carve = (r, c) => { open[r * cols + c] = 1; };
  const isOpen = (r, c) => open[r * cols + c] === 1;
  // 相鄰（隔一格）的房間
  const rooms = (r, c) => STEPS.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => isRoom(nr, nc));

  // 從 (r, c) 先直走再橫走，打通到最近的房間；房間彼此都連通，所以接上一間就接上整個迷宮
  const connect = ([r, c]) => {
    const tr = nearestRoom(r, rows);
    const tc = nearestRoom(c, cols);
    carve(r, c);
    while (r !== tr) { r += Math.sign(tr - r); carve(r, c); }
    while (c !== tc) { c += Math.sign(tc - c); carve(r, c); }
  };

  const walls = (keep) => {
    for (const p of keep) connect(p);
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) if (!isOpen(r, c)) out.push([r, c]);
    }
    return out;
  };
  return { carve, isOpen, rooms, walls };
}

// DFS 回溯：從一個房間出發，隨機往沒去過的房間走，走不下去就回頭 → 長走廊、分岔少
export function backtracker(rows, cols, rng = Math.random, keep = []) {
  const m = setup(rows, cols);
  m.carve(1, 1);
  const stack = [[1, 1]];
  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const next = m.rooms(r, c).filter(([nr, nc]) => !m.isOpen(nr, nc));
    if (next.length === 0) {
      stack.pop();
      continue;
    }
    const [nr, nc] = next[Math.floor(rng() * next.length)];
    m.carve((r + nr) / 2, (c + nc) / 2); // 打通中間的牆
    m.carve(nr, nc);
    stack.push([nr, nc]);
  }
  return m.walls(keep);
}

// 隨機 Prim：維護一份「迷宮邊界上的牆」，每次隨機挑一道打通 → 分岔多、死路短
export function prim(rows, cols, rng = Math.random, keep = []) {
  const m = setup(rows, cols);
  const frontier = []; // [牆 r, 牆 c, 牆後的房間 r, 房間 c]
  const add = (r, c) => {
    m.carve(r, c);
    for (const [nr, nc] of m.rooms(r, c)) {
      if (!m.isOpen(nr, nc)) frontier.push([(r + nr) / 2, (c + nc) / 2, nr, nc]);
    }
  };

  add(1, 1);
  while (frontier.length > 0) {
    // 隨機取一個，和最後一個交換後 pop（O(1) 刪除）
    const k = Math.floor(rng() * frontier.length);
    [frontier[k], frontier[frontier.length - 1]] = [frontier[frontier.length - 1], frontier[k]];
    const [wr, wc, nr, nc] = frontier.pop();
    if (m.isOpen(nr, nc)) continue; // 房間已經接上迷宮了
    m.carve(wr, wc);
    add(nr, nc);
  }
  return m.walls(keep);
}

// key 對應 <select id="maze"> 的 option value
export const MAZES = { backtracker, prim };
