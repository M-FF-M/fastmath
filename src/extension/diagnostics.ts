import * as vscode from 'vscode';
import type { Issue } from '../document/source';
import { isFastMath, snapshot } from './documents';

/** Combine recoverable parser warnings with preview errors from the current
 * webview revision. An edit immediately clears any obsolete renderer reports. */
export class Diagnostics implements vscode.Disposable {
  private collection = vscode.languages.createDiagnosticCollection('fastmath');
  private events = [
    vscode.workspace.onDidOpenTextDocument(doc => this.update(doc)),
    vscode.workspace.onDidChangeTextDocument(event => {
      if (event.contentChanges.length) this.update(event.document);
    }),
    vscode.workspace.onDidCloseTextDocument(doc => this.collection.delete(doc.uri)),
  ];

  constructor() {
    vscode.workspace.textDocuments.forEach(doc => this.update(doc));
  }

  update(doc: vscode.TextDocument, preview: Issue[] = []) {
    if (!isFastMath(doc) || doc.isClosed) return;
    const issues = snapshot(doc).formulas.flatMap(formula => formula.diagnostics);
    const messages = [...issues, ...preview].map(({ from, to, message }) => {
      const range = new vscode.Range(doc.positionAt(from), doc.positionAt(to));
      const diagnostic = new vscode.Diagnostic(range, message, vscode.DiagnosticSeverity.Warning);
      diagnostic.source = 'FastMath';
      return diagnostic;
    });
    this.collection.set(doc.uri, messages);
  }

  dispose() {
    this.events.forEach(event => event.dispose());
    this.collection.dispose();
  }
}
