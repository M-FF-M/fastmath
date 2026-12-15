// Entry point for the VS Code extension test host, run in a disposable profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');

const output = path.resolve(__dirname, '../../.test-output');
const report = path.join(output, 'host-result.txt');
const log = message => fs.appendFileSync(report, message + '\n');

async function open(name, text = 'For $x in RR$ we have\n\n  x^2 >= 0\n') {
  const file = path.join(output, name);
  fs.writeFileSync(file, text);
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
  await vscode.window.showTextDocument(doc, { preview: false });
  return doc;
}

async function waitFor(check, description) {
  const deadline = Date.now() + 15000;
  while (!check()) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for ' + description);
    await new Promise(resolve => setTimeout(resolve, 20));
  }
}

async function benchmark(previews, numbered = false) {
  const text = Array.from({ length: 200 }, (_, i) => [
    numbered ? `::: Lemma {#lem:a${i}}` : `## Example ${i}`,
    numbered ? `By {@lem:a${(i + 1) % 200}}` : '',
    `For $x_${i}^2 >= 0$ we have`, 'a nonnegative square.', numbered ? ':::' : '',
  ]).flat().join('\n');
  const doc = await open(numbered ? 'numbered-timing.fmmd' : 'timing.fmmd', text);
  const key = doc.uri.toString();
  const painted = () => previews.painted.get(key)?.version === doc.version;
  await vscode.commands.executeCommand('fastmath.preview');
  await waitFor(painted, 'benchmark preview');
  assert.equal(doc.lineCount, 1000);
  assert.equal(previews.painted.get(key).count, 200);
  const samples = [];
  for (let i = 0; i < 105; i++) {
    const line = i * 5 + 2;
    // Alternate changes inside a formula and immediately beside it.
    const pos = new vscode.Position(line, i % 2 ? 0 : 6);
    const start = performance.now();
    await vscode.window.activeTextEditor.edit(edit => edit.insert(pos, i % 2 ? 'A' : 'y'));
    await waitFor(painted, 'edit ' + i);
    const paint = previews.painted.get(key);
    if (i >= 5) samples.push({ ...paint, elapsed: paint.received - start });
  }
  const timing = samples.map(p => p.elapsed).sort((a,b) => a - b);
  const total = field => samples.reduce((sum, p) => sum + p[field], 0);
  const stats = { cpu: require('node:os').cpus()[0].model, p50: timing[49], p95: timing[94],
    max: timing.at(-1), hits: total('hits'), changed: total('changed'), typeset: total('typeset') };
  log(JSON.stringify({ numbered, ...stats }));
  await vscode.commands.executeCommand('workbench.action.files.revert');
  assert.ok(stats.p95 < 100);
}

async function workshopTest(mode) {
  const workshop = vscode.extensions.getExtension('James-Yu.latex-workshop');
  assert.ok(workshop, 'LaTeX Workshop was not loaded');
  log(`Workshop ${workshop.packageJSON.version}, ${mode}`);
  const stamp = Date.now();
  const decoy = await open(`decoy-${stamp}.tex`, '\\documentclass{article}\n\\begin{document}Wrong root\\end{document}\n');
  await workshop.activate();
  const auto = vscode.workspace.getConfiguration('latex-workshop').get('latex.autoBuild.run');
  assert.equal(auto, mode === 'auto' ? 'onFileChange' : 'never');
  const extension = await vscode.extensions.getExtension('fastmath.fastmath').activate();
  const sample = fs.readFileSync(path.join(__dirname, '../../examples/squares.fmmd'), 'utf8');
  const source = await open(`build-${stamp}.fmmd`, sample);
  const base = source.uri.fsPath.slice(0, -5);
  const pdf = base + '.pdf';
  assert.equal(await vscode.commands.executeCommand('fastmath.preview'), true);
  const painted = () => extension.painted.get(source.uri.toString());
  await waitFor(painted, 'sample preview');
  assert.equal(painted().errors, 0);
  log(`Preview rendered ${painted().count} formulas`);
  assert.equal(fs.existsSync(base + '.tex'), false);
  assert.equal(await vscode.commands.executeCommand('fastmath.exportAndCompile'), true);
  const active = vscode.window.activeTextEditor.document;
  assert.equal(active.uri.fsPath, base + '.tex');
  assert.equal(active.languageId, 'latex');
  assert.match(fs.readFileSync(base + '.tex', 'utf8'), /Squares over/);
  if (mode === 'missing') {
    await new Promise(resolve => setTimeout(resolve, 2000));
    assert.ok(!fs.existsSync(pdf));
    assert.ok(fs.existsSync(base + '.tex'));
    log('PASS absent engine preserves export');
  } else {
    const finished = () => fs.existsSync(pdf) && fs.readFileSync(pdf, 'latin1').includes('%%EOF');
    await waitFor(finished, pdf);
    assert.ok(!fs.existsSync(decoy.uri.fsPath.replace(/\.tex$/, '.pdf')));
    log('PASS built ' + pdf + ' with another root open');
    // Simulate an external write to the watched test file, independently
    // of the export handler, to measure Workshop's automatic behavior.
    await new Promise(resolve => setTimeout(resolve, 1200));
    const time = fs.statSync(pdf).mtimeMs;
    fs.appendFileSync(base + '.tex', '\n% external edit\n');
    const rebuilt = () => finished() && fs.statSync(pdf).mtimeMs > time;
    if (mode === 'auto') await waitFor(rebuilt, 'Workshop automatic build');
    else await new Promise(resolve => setTimeout(resolve, 2500));
    assert.equal(rebuilt(), mode === 'auto');
    log('PASS external change, automatic rebuild ' + rebuilt());
  }
}

async function checkEmphasis() {
  // Token inspection is available in recent VS Code builds. Use a disposable
  // file so the grammar is checked independently of semantic color overlays.
  if ((await vscode.commands.getCommands()).includes('_workbench.captureSyntaxTokens')) {
    const sample = await open('emphasis.fmmd', [
      'Prose *italics* and $a*h*i$ with $norm A]_oo = max_[i = 1, ..., m ]$.',
      'Test   a*h*i   and   norm A]_oo = max_[i = 1, ..., m ]   here.',
      'Code `Test   a*h*i   here`.',
    ].join('\n'));
    const capture = doc => vscode.commands.executeCommand('_workbench.captureSyntaxTokens', doc.uri);
    const scopes = await capture(sample);
    assert.deepEqual(scopes.filter(s => s.t.includes('markup.italic')).map(s => s.c), ['*', 'italics', '*']);
    const math = scopes.filter(s => s.t.includes('meta.math.fastmath')).map(s => s.c);
    for (const token of ['h', 'oo', 'max']) assert.equal(math.filter(c => c === token).length, 2, token);
    const explicit = await open('explicit.fmmd', '<!-- fastmath explicit -->\nTest   a*h*i   then $a*h*i$.');
    const tokens = await capture(explicit);
    assert.equal(tokens.filter(s => s.t.includes('meta.math.fastmath') && s.c === 'h').length, 1);
    const blocks = await open('fences.fmmd', [
      '::: DEFINITION {#def:X} Name', 'See {@eq:one}.', ':::',
      '$$ {#eq:one}', 'a &= b', '$$', '::: Proof', 'Done.', ':::',
    ].join('\n'));
    const marks = await capture(blocks);
    for (const token of ['::: DEFINITION', '::: Proof', '{#def:X}', '{#eq:one}', '{@eq:one}'])
      assert.ok(marks.some(s => s.c === token && /(?:constant\.language|keyword\.control)\.fastmath/.test(s.t)), token);
    log('PASS Markdown emphasis outside explicit and triple-space inline math');
  }
}

async function interactionTest() {
  const text = '$root 3 [a + (b)]$ and $a over sqrt b$ and $sin x$ and $l||x r||$'
    + ' and $[[x]]$ and $[: 1 & 2 :]$ and $|_x_|$ and ${x}$ and $l<y r>$'
    + ' and $sum i=1 to n of hatx$ and $stackrel a b$ and $x in RR$ and $Bigg(x big)$'
    + ' and $l|z r|$ and $|~x~|$ and ${: x :}$ and $ddx$ and $max y$ and $bf1$';
  const doc = await open('matching-' + Date.now() + '.fmmd', text);
  const editor = vscode.window.activeTextEditor;
  const at = word => doc.positionAt(text.indexOf(word));
  async function check(word, expected) {
    const hits = await vscode.commands.executeCommand('vscode.executeDocumentHighlights', doc.uri, at(word));
    assert.deepEqual((hits ?? []).map(hit => doc.getText(hit.range)), expected, word);
  }
  await check('oot', ['3', '[a + (b)]']);
  await check('ver', ['a', 'sqrt b']);
  await check('qrt', ['b']);
  await check('in x', []);
  await check('||x', ['l||', 'r||']);
  await check('um i', ['i=1', 'n']);
  await check('atx', ['x']);
  await check('tackrel', ['a', 'b']);
  await check('Bigg(', ['Bigg(', 'big)']);
  await check('ddx', ['x']);
  await check('max y', []);
  await check('bf1', ['1']);
  const tokens = await vscode.commands.executeCommand('vscode.provideDocumentSemanticTokens', doc.uri);
  const operators = [];
  let column = 0;
  for (let i = 0; i < tokens.data.length; i += 5) {
    column += tokens.data[i + 1];
    if (tokens.data[i + 4] === 1) operators.push(text.slice(column, column + tokens.data[i + 2]));
  }
  assert.deepEqual(operators, ['root', '+', 'over', 'sqrt', '&', 'sum', '=', 'in']);
  // VS Code first loads TextMate, then overlays semantic colors asynchronously.
  // Early jumps alone miss regressions where the overlay splits a delimiter.
  await new Promise(resolve => setTimeout(resolve, 1200));
  for (const [left, right] of [['[', ']'], ['(', ')'], ['{', '}'], ['[[', ']]'], ['[:', ':]'],
    ['|_', '_|'], ['l||', 'r||'], ['l<', 'r>'], ['l|z', 'r|$'], ['|~', '~|'], ['{:', ':}']]) {
    // The local selection property changes before the UI processes the
    // cursor move. Wait for the editor to confirm it before requesting a jump.
    let ready = false;
    const moved = vscode.window.onDidChangeTextEditorSelection(event => {
      if (event.textEditor === editor && event.selections[0].active.isEqual(at(left))) ready = true;
    });
    try {
      editor.selection = new vscode.Selection(at(left), at(left));
      await waitFor(() => ready, 'cursor on ' + left);
    } finally { moved.dispose(); }
    await vscode.commands.executeCommand('editor.action.jumpToBracket');
    await waitFor(() => editor.selection.active.isEqual(at(right)), 'jump from ' + left + ' to ' + right);
  }
  log('PASS native bracket jumps, bound arguments, no sin arguments and word operators');
  await checkEmphasis();
}

async function referenceTest(previews) {
  const sample = fs.readFileSync(path.resolve(__dirname, '../../examples/references.fmmd'), 'utf8');
  const doc = await open('references-' + Date.now() + '.fmmd', sample);
  const editor = vscode.window.activeTextEditor;
  const tex = doc.uri.fsPath.replace(/\.fmmd$/, '.tex');
  const diagnostics = () => vscode.languages.getDiagnostics(doc.uri).filter(d => d.source === 'FastMath');
  const target = async key => {
    const position = doc.positionAt(doc.getText().indexOf('{@' + key + '}') + 3);
    const locations = await vscode.commands.executeCommand('vscode.executeDefinitionProvider', doc.uri, position);
    return locations.map(location => doc.getText(location.range ?? location.targetSelectionRange));
  };
  assert.equal(await vscode.commands.executeCommand('fastmath.preview'), true);
  if (previews) {
    const paint = () => previews.painted.get(doc.uri.toString());
    await waitFor(() => paint()?.version === doc.version, 'numbered preview');
    assert.equal(paint().count, 13);
    assert.equal(paint().errors, 0);
    await editor.edit(edit => edit.insert(doc.positionAt(0), '::: THEOREM\nEarlier.\n:::\n\n'));
    await waitFor(() => paint()?.version === doc.version, 'renumbering');
    assert.equal(paint().typeset, 0);
    assert.ok(paint().changed > 1);
    await vscode.commands.executeCommand('undo');
    await waitFor(() => doc.getText() === sample, 'restoring numbering');
  }
  for (const key of ['eq:expand', 'def:nonnegative', 'thm:bound', 'lem:square', 'cor:unit'])
    assert.deepEqual(await target(key), ['{#' + key + '}']);
  const label = '{#eq:expand}';
  const index = sample.indexOf(label);
  const range = new vscode.Range(doc.positionAt(index), doc.positionAt(index + label.length));
  await editor.edit(edit => edit.replace(range, '{#eq:new}'));
  await waitFor(() => diagnostics().length === 2, 'missing equation diagnostics');
  assert.ok(diagnostics().every(d => doc.getText(d.range) === '{@eq:expand}'));
  assert.deepEqual(await target('eq:expand'), []);
  await vscode.commands.executeCommand('undo');
  await waitFor(() => doc.getText() === sample && !diagnostics().length, 'restored reference');
  assert.equal(fs.existsSync(tex), false);
  assert.equal(await vscode.commands.executeCommand('fastmath.export'), true);
  const output = fs.readFileSync(tex, 'utf8');
  assert.ok(output.includes('\\begin{proof}') && output.includes('\\label{eq:expand}'));
  assert.equal(output.match(/\\hyperref\[/g)?.length, 8);
  log('PASS numbered preview, Go to Definition, unsaved references, undo and manual export');
}

async function installedTest(extensions) {
  const extension = vscode.extensions.getExtension('fastmath.fastmath');
  assert.ok(extension);
  assert.equal(extension.packageJSON.version, require('../../package.json').version);
  assert.ok(fs.existsSync(path.join(extension.extensionPath, 'language-configuration.json')));
  log('FastMath ' + extension.packageJSON.version);
  assert.equal(path.dirname(extension.extensionPath).toLowerCase(), extensions.toLowerCase());
  assert.equal(vscode.extensions.getExtension('James-Yu.latex-workshop'), undefined);
  assert.ok(fs.existsSync(path.join(extension.extensionPath, 'examples', 'references.fmmd')));
  for (const asset of ['THIRD_PARTY_NOTICES.txt', 'assets/fonts/KaTeX_Main-Regular.woff2',
    'assets/preview.js', 'fastmath.tmLanguage.json']) {
    assert.ok(fs.existsSync(path.join(extension.extensionPath, 'dist', asset)), asset);
  }
  const doc = await open('installed-' + Date.now() + '.fmmd', 'Test $\\badcommand$');
  assert.equal(doc.languageId, 'fastmath');
  const tex = doc.uri.fsPath.replace(/\.fmmd$/, '.tex');
  assert.equal(await vscode.commands.executeCommand('fastmath.preview'), true);
  // A renderer-only error confirms the installed webview ran its local bundle.
  const diagnostics = () => vscode.languages.getDiagnostics(doc.uri).filter(d => d.source === 'FastMath');
  await waitFor(() => diagnostics().length === 1, 'packaged renderer');
  await vscode.window.activeTextEditor.edit(b => b.replace(doc.lineAt(0).range,
    'See {@eq:extra}.\n\n  {#eq:extra}\n  z = 3\n\n'
    + 'Test $sqrt x+1$ and $bb [1]$ and $Bigg(x Bigg)$ and $big(x)$ and $l §( r §)$'
    + ' and $--$ and $P(r, s)$ and $dd over ddx$ and   a*h*i   then   bf1'));
  await waitFor(() => diagnostics().length === 0, 'corrected formula');
  await doc.save();
  assert.equal(fs.existsSync(tex), false);
  assert.equal(await vscode.commands.executeCommand('fastmath.export'), true);
  const contents = fs.readFileSync(tex, 'utf8');
  for (const fragment of ['\\sqrt{x+1}', '\\Bigg(x\\Bigg)', '\\left.\\big(x\\right)', 'l(r)',
    '\\usepackage{graphicx}', '\\rotatebox[origin=c]{90}{$|$}', 'P\\left(r, s\\right)',
    '\\frac{\\mathrm{d}}{\\mathrm{d}x}', 'a\\cdot h\\cdot i', '\\mathbf{1}',
    '\\begin{equation}\\label{eq:extra}', '\\hyperref[eq:extra]'])
    assert.ok(contents.includes(fragment), fragment);
  const second = await open('compile-' + Date.now() + '.fmmd', '$bb [1]$');
  assert.equal(await vscode.commands.executeCommand('fastmath.exportAndCompile'), true);
  const output = fs.readFileSync(second.uri.fsPath.replace(/\.fmmd$/, '.tex'), 'utf8');
  assert.ok(output.includes('\\mathbbm{1}') && output.includes('\\usepackage{bbm}'));
  await interactionTest();
  await referenceTest();
  log('PASS installed VSIX preview, diagnostics, manual export and bundled assets without Workshop');
}

exports.run = async function () {
  fs.writeFileSync(report, `VS Code ${vscode.version}\n`);
  try {
    if (process.env.FASTMATH_INSTALLED_TEST) return await installedTest(process.env.FASTMATH_INSTALLED_TEST);
    if (process.env.FASTMATH_WORKSHOP_TEST) return await workshopTest(process.env.FASTMATH_WORKSHOP_TEST);
    const source = await open('sample.fmmd');
    assert.equal(source.languageId, 'fastmath');
    const extension = vscode.extensions.getExtension('fastmath.fastmath');
    const previews = await extension.activate();
    assert.equal(await vscode.commands.executeCommand('fastmath.preview'), true);
    const key = source.uri.toString();
    await waitFor(() => previews.painted.has(key), 'webview');
    assert.equal(previews.painted.get(key).count, 2);
    assert.equal(previews.painted.get(key).errors, 0);
    log('PASS webview painted both formulas');
    const editor = vscode.window.activeTextEditor;
    const painted = () => previews.painted.get(key)?.version === source.version;
    const original = source.getText();
    await editor.edit(builder => builder.insert(new vscode.Position(0, 0), 'New $y$.\n\n'));
    await waitFor(painted, 'unsaved edit');
    assert.ok(source.isDirty);
    assert.equal(previews.painted.get(key).count, 3);
    assert.equal(fs.readFileSync(source.uri.fsPath, 'utf8'), original);
    await vscode.commands.executeCommand('undo');
    await waitFor(painted, 'undo');
    assert.equal(previews.painted.get(key).count, 2);
    const other = await open('second.fmmd');
    await vscode.window.activeTextEditor.edit(builder => builder.insert(new vscode.Position(0, 0), '$a$ $b$\n\n'));
    assert.equal(previews.painted.get(key).count, 2);
    assert.equal(previews.painted.has(other.uri.toString()), false);
    await vscode.commands.executeCommand('undo');
    await vscode.window.showTextDocument(source, { preview: false });
    log('PASS unsaved edits, undo and switching documents');
    const warnings = () => vscode.languages.getDiagnostics(source.uri).filter(d => d.source === 'FastMath');
    const edit = '$a over$ and $\\unknownMath$.\n\n';
    await vscode.window.activeTextEditor.edit(b => b.insert(new vscode.Position(0, 0), edit));
    await waitFor(() => painted() && warnings().length === 2, 'parser and renderer diagnostics');
    assert.deepEqual(warnings().map(d => source.getText(d.range)).sort(), ['$\\unknownMath$', 'over']);
    await vscode.commands.executeCommand('undo');
    await waitFor(() => painted() && warnings().length === 0, 'corrected input');
    log('PASS diagnostics and correction');
    const file = await open('export-' + Date.now() + '.fmmd', 'Initial.');
    const target = file.uri.fsPath.replace(/\.fmmd$/, '.tex');
    const insert = text => vscode.window.activeTextEditor.edit(b => b.insert(new vscode.Position(0, 0), text));
    await insert('Saved ');
    await file.save();
    assert.equal(fs.existsSync(target), false);
    assert.equal(await vscode.commands.executeCommand('fastmath.exportAndCompile', other.uri), false);
    await insert('Unsaved ');
    assert.equal(await vscode.commands.executeCommand('fastmath.export', other.uri), false);
    assert.equal(await vscode.commands.executeCommand('fastmath.preview', other.uri), false);
    assert.equal(fs.existsSync(target), false);
    assert.equal(await vscode.commands.executeCommand('fastmath.export', file.uri), true);
    assert.ok(fs.readFileSync(target, 'utf8').includes('Unsaved Saved Initial.'));
    assert.equal(fs.readFileSync(file.uri.fsPath, 'utf8'), 'Saved Initial.');
    await vscode.commands.executeCommand('undo');
    log('PASS export of unsaved text, no writes on save or mismatched URI');
    const tokens = await vscode.commands.executeCommand('vscode.provideDocumentSemanticTokens', source.uri);
    assert.ok(tokens.data.length > 0);
    const from = (await open('rename-' + Date.now() + '.fmmd')).uri;
    const to = from.with({ path: from.path.replace(/\.fmmd$/, '.md') });
    const rename = new vscode.WorkspaceEdit();
    rename.renameFile(from, to);
    assert.ok(await vscode.workspace.applyEdit(rename));
    const renamed = await vscode.workspace.openTextDocument(to);
    await vscode.window.showTextDocument(renamed);
    assert.notEqual(renamed.languageId, 'fastmath');
    assert.equal(await vscode.commands.executeCommand('fastmath.preview'), false);
    assert.equal(await vscode.commands.executeCommand('fastmath.export'), false);
    log('PASS semantic tokens and rename to Markdown');
    for (const name of ['other.md', 'other.mmd', 'other.tex']) {
      const doc = await open(name);
      assert.notEqual(doc.languageId, 'fastmath');
      assert.equal(await vscode.commands.executeCommand('fastmath.export'), false);
      assert.equal(await vscode.commands.executeCommand('fastmath.exportAndCompile'), false);
      assert.equal(await vscode.commands.executeCommand('fastmath.preview'), false);
    }
    const forced = await vscode.languages.setTextDocumentLanguage(await open('forced.md'), 'fastmath');
    assert.equal(forced.languageId, 'fastmath');
    assert.equal(await vscode.commands.executeCommand('fastmath.preview'), false);
    log('PASS language and preview guards');
    await interactionTest();
    await referenceTest(previews);
    if (process.env.FASTMATH_BENCH) {
      await benchmark(previews);
      await benchmark(previews, true);
    }
  } catch (error) {
    log(error.stack);
    throw error;
  }
};
