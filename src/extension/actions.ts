import * as vscode from 'vscode';
import { isFastMath } from './documents';

type Action = (document: vscode.TextDocument, compile: boolean) => Promise<boolean>;

/** Only the two explicit title actions can start an export. */
export function registerActions(context: vscode.ExtensionContext, exportFile: Action) {
  function current(resource?: vscode.Uri) {
    const doc = vscode.window.activeTextEditor?.document;
    // A title click may come from a different group while focus is changing.
    // Never use the previous editor's contents for another resource's action.
    if (resource && doc?.uri.toString() !== resource.toString()) return;
    return doc && isFastMath(doc) ? doc : undefined;
  }
  async function run(compile: boolean, resource?: vscode.Uri) {
    const doc = current(resource);
    if (!doc) return false;
    try {
      return await exportFile(doc, compile);
    } catch (error) {
      void vscode.window.showErrorMessage(`FastMath export failed. ${String(error)}`);
      return false;
    }
  }
  context.subscriptions.push(
    vscode.commands.registerCommand('fastmath.export', resource => run(false, resource)),
    vscode.commands.registerCommand('fastmath.exportAndCompile', resource => run(true, resource)),
  );
}
