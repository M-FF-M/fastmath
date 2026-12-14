import * as vscode from 'vscode';
import { isFastMath } from './documents';
import { ExportModes } from './export-mode';

type Action = (document: vscode.TextDocument, compile: boolean) => Promise<boolean>;

/** The picker only changes the editor title. No selection, save or change
 * event can call the exporter. Only the two primary button handlers do so. */
export function registerActions(context: vscode.ExtensionContext, exportFile: Action) {
  const modes = new ExportModes<vscode.TextDocument>();
  function current(resource?: vscode.Uri) {
    const doc = vscode.window.activeTextEditor?.document;
    // A title click may come from a different group while focus is changing.
    // Never use the previous editor's contents for another resource's action.
    if (resource && doc?.uri.toString() !== resource.toString()) return;
    return doc && isFastMath(doc) ? doc : undefined;
  }
  function refresh() {
    const doc = current();
    return vscode.commands.executeCommand('setContext', 'fastmath.compile',
      doc ? modes.includesBuild(doc) : false);
  }
  async function pick(resource?: vscode.Uri) {
    const doc = current(resource);
    if (!doc) return;
    const items = [
      { label: 'Export to .tex', compile: false },
      { label: 'Export & Compile', compile: true },
    ].map(item => ({ ...item, description: item.compile === modes.includesBuild(doc) ? 'Current' : '' }));
    const selected = await vscode.window.showQuickPick(items, {
      title: 'FastMath export mode', placeHolder: 'Choose what the export button does for this file',
    });
    if (doc !== current()) return;
    modes.choose(doc, selected?.compile);
    await refresh();
  }
  async function run(compile: boolean, resource?: vscode.Uri) {
    const doc = current(resource);
    if (!doc || modes.includesBuild(doc) !== compile) return false;
    try {
      return await exportFile(doc, compile);
    } catch (error) {
      void vscode.window.showErrorMessage(`FastMath export failed. ${String(error)}`);
      return false;
    }
  }
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(refresh),
    vscode.commands.registerCommand('fastmath.exportMode', pick),
    vscode.commands.registerCommand('fastmath.export', resource => run(false, resource)),
    vscode.commands.registerCommand('fastmath.exportAndCompile', resource => run(true, resource)),
  );
  void refresh();
  return modes;
}
