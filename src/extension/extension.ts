import * as vscode from 'vscode';
import { Previews } from './preview';
import { highlights, tokenTypes } from '../document/highlighting';
import { matchesAt } from '../document/matching';
import { definitionAt } from '../document/numbering';
import { isFastMath, snapshot } from './documents';
import { Diagnostics } from './diagnostics';
import { registerActions } from './actions';
import { exportFile } from './export';

/** TextMate works one line at a time. Only the document parser knows
 * whether a gap at the end of a paragraph reaches EOF or an indented
 * block is math. Semantic colors alone don't clear Markdown italics. */
function protectMathStyle(context: vscode.ExtensionContext) {
  const normal = vscode.window.createTextEditorDecorationType({
    fontStyle: 'normal', rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
  });
  function update(editor: vscode.TextEditor) {
    const doc = editor.document;
    if (!isFastMath(doc)) return;
    const ranges = snapshot(doc).formulas
      .filter(f => f.delimiter !== 'dollars' && /[_*]/.test(f.text))
      .map(f => new vscode.Range(doc.positionAt(f.offsets[0]), doc.positionAt(f.offsets.at(-1)!)));
    editor.setDecorations(normal, ranges);
  }
  context.subscriptions.push(normal,
    vscode.window.onDidChangeVisibleTextEditors(editors => editors.forEach(update)),
    vscode.workspace.onDidChangeTextDocument(({ document, contentChanges }) => {
      if (!contentChanges.length || !isFastMath(document)) return;
      for (const editor of vscode.window.visibleTextEditors)
        if (editor.document === document) update(editor);
    }));
  vscode.window.visibleTextEditors.forEach(update);
}

export function activate(context: vscode.ExtensionContext) {
  protectMathStyle(context);
  const diagnostics = new Diagnostics();
  const previews = new Previews(context.extensionUri, diagnostics);
  context.subscriptions.push(diagnostics);
  const selector = { language: 'fastmath', pattern: '**/*.fmmd' };
  context.subscriptions.push(vscode.languages.registerDefinitionProvider(selector, {
    provideDefinition(document, position) {
      if (!isFastMath(document)) return;
      const label = definitionAt(snapshot(document), document.offsetAt(position));
      if (label) return new vscode.Location(document.uri,
        new vscode.Range(document.positionAt(label.from), document.positionAt(label.to)));
    },
  }));
  const legend = new vscode.SemanticTokensLegend([...tokenTypes], ['math']);
  context.subscriptions.push(vscode.languages.registerDocumentHighlightProvider(selector, {
    provideDocumentHighlights(document, position) {
      if (!isFastMath(document)) return [];
      return matchesAt(snapshot(document), document.offsetAt(position)).map(({ from, to }) =>
        new vscode.DocumentHighlight(new vscode.Range(document.positionAt(from), document.positionAt(to))));
    },
  }));
  context.subscriptions.push(vscode.languages.registerDocumentSemanticTokensProvider(
    selector,
    {
      provideDocumentSemanticTokens(document) {
        if (!isFastMath(document)) return;
        const builder = new vscode.SemanticTokensBuilder(legend);
        for (const { from, to, type } of highlights(snapshot(document))) {
          if (type === 'bracket') continue;
          builder.push(new vscode.Range(document.positionAt(from), document.positionAt(to)), type,
            type === 'operator' ? ['math'] : []);
        }
        return builder.build();
      },
    }, legend));
  context.subscriptions.push(previews, vscode.commands.registerCommand('fastmath.preview', (resource?: vscode.Uri) => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !isFastMath(editor.document)) return false;
    if (resource && editor.document.uri.toString() !== resource.toString()) return false;
    previews.open(editor.document);
    return true;
  }));
  registerActions(context, exportFile);
  if (context.extensionMode === vscode.ExtensionMode.Test) return { painted: previews.painted };
}
