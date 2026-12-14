import * as vscode from 'vscode';
import { exportDocument } from '../export/tex';
import { snapshot } from './documents';
import { Exports } from './save';
import { compileExport } from './workshop';

const storage = new Exports<vscode.Uri>({
  async read(target) {
    try {
      return new TextDecoder('utf-8', { ignoreBOM: true }).decode(await vscode.workspace.fs.readFile(target));
    } catch (error) {
      if (error instanceof vscode.FileSystemError && error.code === 'FileNotFound') return;
      throw error;
    }
  },
  dirty(target) {
    return vscode.workspace.textDocuments.some(doc =>
      doc.isDirty && doc.uri.toString() === target.toString());
  },
  watched(target) {
    return !!vscode.extensions.getExtension('James-Yu.latex-workshop') &&
      vscode.workspace.getConfiguration('latex-workshop', target).get('latex.autoBuild.run') !== 'never';
  },
  async confirm(target, dirty, watched) {
    const reason = dirty ? 'This file has unsaved edits. Choose another destination.' :
      'Replace the existing TeX file?' + (watched
        ? ' LaTeX Workshop may automatically rebuild the file and save other open files, even in export-only mode.' : '');
    const choice = await vscode.window.showWarningMessage(reason,
      { modal: true, detail: target.fsPath }, ...dirty ? [] : ['Replace'], 'Save As…');
    if (choice === 'Replace') return 'replace';
    if (choice === 'Save As…') return 'alternate';
  },
  async choose(defaultUri) {
    return vscode.window.showSaveDialog({ defaultUri, filters: { LaTeX: ['tex'] } });
  },
  async write(target, tex) {
    await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(tex));
  },
});

export async function exportFile(document: vscode.TextDocument, compile: boolean): Promise<boolean> {
  // Capture unsaved edits before a modal dialog can change the active document.
  const { tex, diagnostics } = exportDocument(snapshot(document));
  const sibling = document.uri.with({ path: document.uri.path.replace(/\.fmmd$/, '.tex') });
  const target = await storage.save(document.uri.toString(), sibling, tex);
  if (!target) return false;
  vscode.window.setStatusBarMessage(`FastMath exported ${target.fsPath}`, 5000);
  if (diagnostics.length) {
    const issue = diagnostics[0];
    const pos = document.positionAt(issue.from);
    void vscode.window.showWarningMessage(
      `Exported with ${diagnostics.length} warning(s). Line ${pos.line + 1}, column ${pos.character + 1}. ${issue.message}`);
  }
  if (compile) await compileExport(target, tex);
  return true;
}
