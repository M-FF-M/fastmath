// Run real DOM checks without installing a browser automation framework.
const { buildSync } = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const out = path.join(root, '.test-output');
const edge = process.env.BROWSER_EXECUTABLE ||
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
fs.mkdirSync(out, { recursive: true });
const html = path.join(out, 'preview.html');
const uri = file => pathToFileURL(path.resolve(root, file)).href;
buildSync({ entryPoints: [path.join(root, 'tests/browser/preview.ts')],
  outfile: path.join(out, 'browser-check.js'), bundle: true, platform: 'browser' });
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${uri('node_modules/katex/dist/katex.min.css')}">
<link rel="stylesheet" href="${uri('src/preview/preview.css')}">
<main class="preview" style="max-width:375px"></main>
<script type="application/json" id="sample">${JSON.stringify(
  fs.readFileSync(path.join(root, 'examples/squares.fmmd'), 'utf8')).replaceAll('<', '\\u003c')}</script>
<script src="browser-check.js"></script>`);

const result = spawnSync(edge, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--disable-background-networking',
  '--user-data-dir=' + path.join(out, 'browser'), '--window-size=375,1000',
  '--dump-dom', uri(html),
], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
const message = result.stdout?.match(/data-result="([^"]+)"/)?.[1];
if (message !== 'PASS') {
  console.error(message, result.error, result.stderr?.slice(-500), result.stdout?.slice(-500));
  process.exitCode = 1;
} else console.log('PASS narrow browser preview, KaTeX, literal HTML and error isolation');
