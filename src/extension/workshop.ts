import * as vscode from 'vscode';
import { requestBuild } from './build';

export async function compileExport(target: vscode.Uri, tex: string) {
  const warning = await requestBuild({
    trusted: () => vscode.workspace.isTrusted,
    async activate() {
      const extension = vscode.extensions.getExtension('James-Yu.latex-workshop');
      if (!extension) return false;
      await extension.activate();
      return (await vscode.commands.getCommands()).includes('latex-workshop.build');
    },
    async open() {
      await vscode.window.showTextDocument(target, { preview: false, preserveFocus: false });
    },
    async confirmSaves() {
      // Workshop 10.20.1 uses workspace.saveAll() during recipe preparation.
      // Keep other editors intact if the user only intended to write the export.
      if (!vscode.workspace.textDocuments.some(doc => doc.isDirty)) return true;
      const answer = await vscode.window.showWarningMessage(
        'LaTeX Workshop may save all open files before building.',
        { modal: true, detail: 'Your TeX file is already exported. Cancel to leave unsaved edits alone.' },
        'Continue Build');
      return answer === 'Continue Build';
    },
    isCurrent() {
      const doc = vscode.window.activeTextEditor?.document;
      return doc?.uri.toString() === target.toString() && doc.languageId === 'latex' &&
        !doc.isDirty && doc.getText().replace(/\r\n/g, '\n') === tex.replace(/\r\n/g, '\n');
    },
    async build() {
      await vscode.commands.executeCommand('latex-workshop.build');
    },
  });
  if (warning) {
    void vscode.window.showWarningMessage(`Exported ${target.fsPath}. ${warning}`);
  } else {
    vscode.window.setStatusBarMessage(`Exported ${target.fsPath} and requested a LaTeX Workshop build.`, 6000);
  }
}
