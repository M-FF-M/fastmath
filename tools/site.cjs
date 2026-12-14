// Simulate Pages at /fastmath/ using only the root entry point and site/.
// Only the test page gets the browser checks. Run with --serve for manual use.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');

const project = path.resolve(__dirname, '..');
const assets = path.join(project, 'site');
const out = path.join(project, '.test-output');
const edge = process.env.BROWSER_EXECUTABLE ||
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const prefix = '/fastmath/';
const manual = process.argv.includes('--serve');
const screenshot = process.argv.includes('--screenshot');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.html': 'text/html', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const requests = new Set();
const server = http.createServer((request, response) => {
  const name = request.url.slice(prefix.length) || 'index.html';
  if (!request.url.startsWith(prefix)) return response.writeHead(404).end();
  requests.add(name);
  // Headless Chromium can silently clamp the viewport to 500 px while
  // cropping its screenshot. A sized frame gives the editor the exact width.
  const frame = name.match(/^frame-(\d+)x(\d+)$/);
  if (!manual && frame) {
    response.setHeader('content-type', 'text/html');
    return response.end(`<!doctype html><body style="margin:0;overflow:hidden">
      <iframe width="${frame[1]}" height="${frame[2]}" style="border:0" src="./"></iframe>
      <script>window.onmessage = event => {
        if (event.origin === location.origin) document.body.dataset.result = event.data;
      }</script>`);
  }
  response.setHeader('content-type', types[path.extname(name)] || 'text/plain');
  if (!manual && name === 'check.js') {
    const { parseDocument } = require('../dist/document/document');
    const { exportDocument } = require('../dist/export/tex');
    const sample = fs.readFileSync(path.join(project, 'examples/squares.fmmd'), 'utf8');
    const expected = exportDocument(parseDocument(sample)).tex;
    return response.end('const expected = ' + JSON.stringify(expected) + ';\n' +
      fs.readFileSync(path.join(project, 'tests/browser/site.js'), 'utf8'));
  }
  const file = path.resolve(project, name);
  if (name !== 'index.html' && !file.startsWith(assets + path.sep)) return response.writeHead(404).end();
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end();
  if (!manual && !screenshot && name === 'index.html') {
    const html = fs.readFileSync(file, 'utf8').replace('</body>', '<script defer src="check.js"></script></body>');
    return response.end(html);
  }
  return response.end(fs.readFileSync(file));
});

async function loadPage(url, width, height) {
  const child = spawn(edge, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--disable-background-networking',
    '--user-data-dir=' + path.join(out, 'site-profile'), '--window-size=' + width + ',' + height,
    '--virtual-time-budget=4000', screenshot ? '--screenshot=' + path.join(out, `site-${width}.png`) : '--dump-dom',
    url,
  ], { windowsHide: true, timeout: 30000 });
  let html = '', errors = '';
  child.stdout.on('data', bytes => { html += bytes; });
  child.stderr.on('data', bytes => { errors += bytes; });
  await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
  if (child.exitCode !== 0) throw new Error(errors.slice(-500));
  return html;
}

async function checkFile(name) {
  const url = pathToFileURL(path.join(project, name));
  const html = await loadPage(url.href, 1366, 800);
  for (const [, asset] of html.matchAll(/<(?:link|script)\b[^>]*\b(?:href|src)="([^"]+)"/g)) {
    if (!fs.existsSync(new URL(asset, url))) throw new Error(`Missing ${asset} in ${name}`);
  }
  if (!html.includes('class="katex"')) throw new Error(`No rendered math in ${name}`);
  console.log(`PASS ${name} via file:///`);
}

async function check(url, width, height) {
  requests.clear();
  const html = await loadPage(url + `frame-${width}x${height}`, width, height);
  const result = html.match(/data-result="([^"]+)"/)?.[1];
  const pass = screenshot || result === `PASS ${width}x${height}`;
  if (!pass || ![...requests].some(file => file.endsWith('.woff2'))) {
    throw new Error([result, [...requests].join(' '), html.slice(-300)].join('\n'));
  }
  console.log(`PASS ${width}×${height} at ${url} including local fonts`);
}

server.listen(manual ? 8080 : 0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${server.address().port}${prefix}`;
  if (manual) return console.log(url);
  try {
    fs.mkdirSync(out, { recursive: true });
    if (!screenshot) {
      await checkFile('index.html');
      await checkFile('src/web/index.html');
      await checkFile('dist/web/index.html');
    }
    await check(url, 1366, 800);
    await check(url, 390, 844);
    await check(url, 320, 640);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
