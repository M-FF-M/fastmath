// esbuild keeps production packages independent of a node_modules installation.
const { buildSync } = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function bundle(entry, output, platform) {
  buildSync({
    absWorkingDir: root, entryPoints: [entry], outfile: output,
    platform, target: 'es2022', bundle: true, minify: platform === 'browser',
    loader: { '.fmmd': 'text' },
    external: platform === 'node' ? ['vscode'] : [],
  });
}

function assets(directory) {
  const dist = path.resolve(root, directory);
  fs.mkdirSync(dist, { recursive: true });
  const katex = path.dirname(require.resolve('katex'));
  fs.copyFileSync(path.join(katex, 'katex.min.css'), path.join(dist, 'katex.min.css'));
  fs.cpSync(path.join(katex, 'fonts'), path.join(dist, 'fonts'), { recursive: true });
  fs.copyFileSync(path.join(root, 'src/preview/preview.css'), path.join(dist, 'preview.css'));
}

bundle('src/extension/extension.ts', 'dist/extension/extension.js', 'node');
bundle('src/preview/webview.ts', 'dist/assets/preview.js', 'browser');
assets('dist/assets');
require('./grammar.cjs');

// Keep the notices alongside the bundled code, even when node_modules is absent.
const bundled = ['@lezer/common', '@lezer/highlight', '@lezer/markdown', 'katex'];
const notices = bundled.map(name => {
  const folder = path.join(root, 'node_modules', name);
  const { version } = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8'));
  return `${name} ${version}\n\n` + fs.readFileSync(path.join(folder, 'LICENSE'), 'utf8');
}).join('\n\n');
fs.writeFileSync(path.join(root, 'dist/THIRD_PARTY_NOTICES.txt'), notices);

// The repository root is the GitHub Pages publishing source. Keep its browser
// assets separate from ignored build output and use one HTML template throughout.
bundle('src/web/editor.ts', 'site/editor.js', 'browser');
assets('site/assets');
for (const name of ['editor.css', 'mark.svg']) {
  fs.copyFileSync(path.join(root, 'src/web', name), path.join(root, 'site', name));
}
fs.writeFileSync(path.join(root, 'site/THIRD_PARTY_NOTICES.txt'), notices);
const html = fs.readFileSync(path.join(root, 'src/web/index.html'), 'utf8');
const banner = '<!-- Generated from src/web/index.html by npm run build. -->\n';
fs.writeFileSync(path.join(root, 'index.html'), banner + html.replaceAll('../../site/', 'site/'));

// Keep the portable, single-directory distribution for other static hosts.
fs.cpSync(path.join(root, 'site'), path.join(root, 'dist/web'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/web/index.html'), html.replaceAll('../../site/', ''));
