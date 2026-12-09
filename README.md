# WebUI Lab

Web Programming課程實作專案。

## 學號
113321078

## 專案內容
- `index.html`：首頁，入口連到尋路頁
- `pathfinder/`：尋路／迷宮視覺化（HTML + CSS + JavaScript，全部在瀏覽器執行，不需要後端）
  - 地圖編輯：畫牆、鋪泥地（進入成本 5）、拖曳起點與終點
  - 尋路：BFS、DFS、Dijkstra、A*，逐格播放探索過程，可調速度、暫停
  - 迷宮：DFS 回溯、隨機 Prim
  - 統計：探索格數、路徑長度、路徑成本、計算耗時

### 程式架構
| 檔案 | 負責 |
|---|---|
| `pathfinder/js/board.js` | 地圖狀態、DOM 渲染、滑鼠編輯 |
| `pathfinder/js/algorithms/` | 尋路與迷宮演算法（純函式，不碰 DOM） |
| `pathfinder/js/animator.js` | `requestAnimationFrame` 逐格播放 |
| `pathfinder/js/main.js` | 把控制列、地圖、演算法、動畫接起來 |
| `tests/` | 演算法測試（Node 內建 `node:test`） |

## 本機執行
需要 Node.js 20 以上，不需要安裝任何套件。
```bash
npm run dev   # 只給本機看：http://localhost:7777/
npm test      # 執行演算法測試
```

## 公開部署
課程 IIS 反向代理會把 `https://demo.wke.csie.ncnu.edu.tw/s113321078/` 轉到 `http://<本機 IP>:7777/`。
```bash
npm start     # 綁定 0.0.0.0:7777，讓 IIS 連得進來
```
頁面裡的路徑都是相對路徑，伺服器補斜線的轉址也是相對路徑，所以在 `/s113321078/` 前綴下也能正常載入。
