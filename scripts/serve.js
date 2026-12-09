// 靜態檔案伺服器（不需要安裝任何套件）
//   npm run dev    只給本機看：http://localhost:7777/
//   npm start      綁定 0.0.0.0，讓 IIS 反向代理（https://demo.wke.csie.ncnu.edu.tw/s113321078/）連得進來
// ES module 的 <script type="module"> 不能從 file:// 載入，所以要經過 HTTP。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT ?? 7777);
// --host 0.0.0.0 或 HOST=0.0.0.0 → 接受外部連線；預設只接受本機
const hostArg = process.argv.indexOf('--host');
const host = hostArg > -1 ? process.argv[hostArg + 1] : (process.env.HOST ?? '127.0.0.1');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = resolve(root, `.${pathname}`);

  // 不送出 repo 以外的檔案，也不送 .git、node_modules 這類內容
  const inside = file === root || file.startsWith(root + sep);
  const hidden = pathname.split('/').some((part) => part.startsWith('.') || part === 'node_modules');
  if (!inside || hidden) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  try {
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) {
        // 用相對路徑轉址：經過 IIS 時瀏覽器看到的是 /s113321078/pathfinder，
        // 寫成絕對路徑 /pathfinder/ 會把學號前綴弄丟
        const last = pathname.split('/').pop();
        res.writeHead(301, { Location: `${encodeURIComponent(last)}/` }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, host, () => {
  console.log(`listening on ${host}:${port}`);
  console.log(`  本機：http://localhost:${port}/`);
  if (host !== '127.0.0.1' && host !== 'localhost') {
    console.log('  公開：https://demo.wke.csie.ncnu.edu.tw/s113321078/');
  }
});
