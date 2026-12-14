// Runs in a dedicated local profile. Override VSCODE_EXECUTABLE on other installations.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const output = path.join(root, '.test-output');
const report = path.join(output, 'host-result.txt');
const exe = process.env.VSCODE_EXECUTABLE || path.join(process.env.LOCALAPPDATA || '',
  'Programs', 'Microsoft VS Code', 'Code.exe');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(report, 'Waiting for the test host');
// An integrated terminal may inherit the CLI's Node-only Electron mode.
const env = { ...process.env };
const workshop = process.argv.includes('--workshop');
const vsix = process.argv.includes('--vsix');
const area = vsix ? fs.mkdtempSync(path.join(output, 'install-')) : output;
const profile = path.join(area, workshop ? 'profile-workshop' : 'profile');
const extensions = path.join(area, workshop ? 'extensions-workshop' : 'extensions');
let development = root;
if (workshop) {
  const home = path.join(require('node:os').homedir(), '.vscode', 'extensions');
  const installed = process.env.WORKSHOP_PATH || path.join(home, fs.readdirSync(home)
    .find(folder => /^james-yu\.latex-workshop-\d/i.test(folder)) || 'missing');
  const copy = path.join(extensions, path.basename(installed));
  if (!fs.existsSync(copy)) fs.cpSync(installed, copy, { recursive: true });
  const auto = process.argv.includes('--auto');
  const missing = process.argv.includes('--missing');
  env.FASTMATH_WORKSHOP_TEST = auto ? 'auto' : missing ? 'missing' : 'manual';
  fs.mkdirSync(path.join(profile, 'User'), { recursive: true });
  // Only the isolated test profile receives a recipe. The installed extension
  // deliberately leaves every user's Workshop settings alone.
  fs.writeFileSync(path.join(profile, 'User', 'settings.json'), JSON.stringify({
    'latex-workshop.latex.autoBuild.run': auto ? 'onFileChange' : 'never',
    'latex-workshop.latex.tools': [{ name: 'test', command: missing ? 'fastmath-nonexistent-engine' : 'pdflatex',
      args: ['-interaction=nonstopmode', '-halt-on-error', '-no-shell-escape', '%DOC%'] }],
    'latex-workshop.latex.recipes': [{ name: 'FastMath integration test', tools: ['test'] }],
    'latex-workshop.view.pdf.viewer': 'tab',
  }));
}
if (process.argv.includes('--bench')) env.FASTMATH_BENCH = '1';
delete env.ELECTRON_RUN_AS_NODE;
delete env.VSCODE_IPC_HOOK_CLI;
if (vsix) {
  if (workshop) throw new Error('The VSIX test requires an empty profile');
  // VS Code requires a development path to run tests. Use an empty fixture
  // here so the FastMath source tree cannot shadow the installed extension.
  development = path.join(area, 'runner');
  fs.mkdirSync(development);
  fs.writeFileSync(path.join(development, 'package.json'), JSON.stringify({
    name: 'runner', publisher: 'local', version: '0.0.1', engines: { vscode: '^1.90.0' },
  }));
  const dir = path.dirname(exe);
  const cli = process.env.VSCODE_CLI_JS || ['', ...fs.readdirSync(dir)]
    .map(folder => path.join(dir, folder, 'resources', 'app', 'out', 'cli.js'))
    .find(file => fs.existsSync(file));
  if (!cli) throw new Error('Set VSCODE_CLI_JS to the local VS Code resources/app/out/cli.js');
  const older = process.argv.indexOf('--upgrade-from');
  const packages = [path.join(root, 'downloads', 'fastmath.vsix')];
  if (older !== -1) packages.unshift(path.resolve(process.argv[older + 1]));
  for (const file of packages) {
    const install = spawnSync(exe, [cli, '--user-data-dir=' + profile, '--extensions-dir=' + extensions,
      '--install-extension', file], {
      env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8', windowsHide: true, timeout: 60000,
    });
    if (install.status !== 0) throw install.error || new Error(install.stderr || install.stdout);
    console.log(install.stdout.trim());
  }
  env.FASTMATH_INSTALLED_TEST = extensions;
}
const result = spawnSync(exe, [
  ...workshop || vsix ? [] : ['--disable-extensions'], '--skip-welcome', '--skip-release-notes', '--disable-updates',
  '--disable-telemetry', '--disable-gpu', '--no-cached-data',
  '--user-data-dir=' + profile,
  '--extensions-dir=' + extensions,
  '--extensionDevelopmentPath=' + development,
  '--extensionTestsPath=' + path.join(root, 'tests', 'host', 'run.cjs'),
], { env, encoding: 'utf8', windowsHide: true, timeout: 120000 });
const text = fs.readFileSync(report, 'utf8');
console.log(text);
if (result.status !== 0 || !/^PASS/m.test(text)) {
  console.error(result.error || result.stderr || result.stdout);
  process.exitCode = 1;
}
