import * as vscode from 'vscode';
import { Previews } from './preview';
import { highlights, tokenTypes } from './highlighting';
import { isFastMath, snapshot } from './documents';
import { Diagnostics } from './diagnostics';
import { registerActions } from './actions';
import { exportFile } from './export';

export function activate(context: vscode.ExtensionContext) {
  const diagnostics = new Diagnostics();
  const previews = new Previews(context.extensionUri, diagnostics);
  context.subscriptions.push(diagnostics);
  const legend = new vscode.SemanticTokensLegend([...tokenTypes]);
  context.subscriptions.push(vscode.languages.registerDocumentSemanticTokensProvider(
    { language: 'fastmath', pattern: '**/*.fmmd' },
    {
      provideDocumentSemanticTokens(document) {
        if (!isFastMath(document)) return;
        const builder = new vscode.SemanticTokensBuilder(legend);
        for (const { from, to, type } of highlights(snapshot(document))) {
          builder.push(new vscode.Range(document.positionAt(from), document.positionAt(to)), type);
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
  const modes = registerActions(context, exportFile);
  if (context.extensionMode === vscode.ExtensionMode.Test) return { painted: previews.painted, modes };
}
