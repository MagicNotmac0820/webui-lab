// 格子畫面：地圖狀態（牆、泥地、起終點）+ DOM 渲染 + 滑鼠拖曳編輯

const key = (r, c) => `${r},${c}`;

export const MUD_COST = 5;

export class Board {
  constructor(el, rows, cols) {
    this.el = el;
    this.rows = rows;
    this.cols = cols;
    this.walls = new Set();
    this.weights = new Map(); // key -> 進入成本（泥地）
    this.brush = 'wall';      // 'wall' | 'mud'
    this.locked = false;      // 動畫播放中禁止編輯
    // rows/cols 為奇數時，起終點落在奇數座標 = 迷宮的「房間」，產生迷宮後不會被牆蓋住
    const mid = Math.floor(rows / 2) | 1;
    this.start = [mid, 3];
    this.end = [mid, cols - 4];
    this.build();
    this.bindPointer();
  }

  build() {
    this.el.style.setProperty('--cols', this.cols);
    this.el.replaceChildren();
    this.cells = [];
    const frag = document.createDocumentFragment();
    for (let r = 0; r < this.rows; r++) {
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        const div = document.createElement('div');
        div.className = 'cell';
        div.dataset.r = r;
        div.dataset.c = c;
        frag.append(div);
        row.push(div);
      }
      this.cells.push(row);
    }
    this.el.append(frag);
    this.paintEndpoints();
  }

  cell([r, c]) {
    return this.cells[r][c];
  }

  isEndpoint(r, c) {
    return (r === this.start[0] && c === this.start[1]) || (r === this.end[0] && c === this.end[1]);
  }

  paintEndpoints() {
    this.el.querySelectorAll('.start, .end').forEach((d) => d.classList.remove('start', 'end'));
    this.cell(this.start).classList.add('start');
    this.cell(this.end).classList.add('end');
  }

  setWall(r, c, on) {
    if (this.isEndpoint(r, c)) return;
    if (on) {
      this.setMud(r, c, false);
      this.walls.add(key(r, c));
    } else {
      this.walls.delete(key(r, c));
    }
    this.cells[r][c].classList.toggle('wall', on);
  }

  setWalls(list) {
    this.clearWalls();
    for (const [r, c] of list) this.setWall(r, c, true);
  }

  clearWalls() {
    for (const k of this.walls) {
      const [r, c] = k.split(',').map(Number);
      this.cells[r][c].classList.remove('wall');
    }
    this.walls.clear();
  }

  setMud(r, c, on) {
    if (this.isEndpoint(r, c)) return;
    if (on) {
      this.setWall(r, c, false);
      this.weights.set(key(r, c), MUD_COST);
    } else {
      this.weights.delete(key(r, c));
    }
    this.cells[r][c].classList.toggle('mud', on);
  }

  clearMud() {
    for (const k of this.weights.keys()) {
      const [r, c] = k.split(',').map(Number);
      this.cells[r][c].classList.remove('mud');
    }
    this.weights.clear();
  }

  clearMarks() {
    this.el.querySelectorAll('.visited, .path').forEach((d) => d.classList.remove('visited', 'path'));
  }

  // 交給演算法的地圖資料
  toJSON() {
    return {
      rows: this.rows,
      cols: this.cols,
      walls: [...this.walls].map((k) => k.split(',').map(Number)),
      weights: [...this.weights].map(([k, w]) => [...k.split(',').map(Number), w]),
      start: this.start,
      end: this.end,
    };
  }

  bindPointer() {
    let mode = null; // 'draw' | 'erase' | 'start' | 'end'

    const cellFromEvent = (e) => {
      // 拖曳時 e.target 固定是按下的那一格，所以改用座標找格子
      const div = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell');
      if (!div || !this.el.contains(div)) return null;
      return [Number(div.dataset.r), Number(div.dataset.c)];
    };

    const apply = ([r, c]) => {
      if (mode === 'start' || mode === 'end') {
        // 起終點可以放在泥地上（進入起點不算成本），但不能放在牆上
        const other = mode === 'start' ? this.end : this.start;
        if (this.walls.has(key(r, c)) || (r === other[0] && c === other[1])) return;
        this[mode] = [r, c];
        this.paintEndpoints();
      } else if (this.brush === 'mud') {
        this.setMud(r, c, mode === 'draw');
      } else {
        this.setWall(r, c, mode === 'draw');
      }
      this.onEdit?.();
    };

    this.el.addEventListener('pointerdown', (e) => {
      if (this.locked) return;
      const pos = cellFromEvent(e);
      if (!pos) return;
      const [r, c] = pos;
      if (r === this.start[0] && c === this.start[1]) mode = 'start';
      else if (r === this.end[0] && c === this.end[1]) mode = 'end';
      else {
        // 按下的格子已經是目前筆刷的類型 → 這次拖曳是擦除
        const painted = this.brush === 'mud' ? this.weights.has(key(r, c)) : this.walls.has(key(r, c));
        mode = painted ? 'erase' : 'draw';
      }
      this.el.setPointerCapture(e.pointerId);
      apply(pos);
    });

    this.el.addEventListener('pointermove', (e) => {
      if (!mode) return;
      const pos = cellFromEvent(e);
      if (pos) apply(pos);
    });

    const stop = () => { mode = null; };
    this.el.addEventListener('pointerup', stop);
    this.el.addEventListener('pointercancel', stop);
  }
}
