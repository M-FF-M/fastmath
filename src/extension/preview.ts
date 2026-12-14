import * as vscode from 'vscode';
import { contentBlocks } from '../document/content';
import { snapshot } from './documents';
import type { Diagnostics } from './diagnostics';

export interface Paint {
  version: number;
  count: number;
  errors: number;
  changed: number;
  hits: number;
  typeset: number;
  elapsed: number;
  received: number;
}

function page(view: vscode.Webview, assets: vscode.Uri): string {
  const url = (file: string) => view.asWebviewUri(vscode.Uri.joinPath(assets, file));
  const local = view.cspSource;
  // KaTeX computes inline dimensions for its glyphs. Scripts and fonts can
  // only come from the extension's asset directory. All prose is sent as data.
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${local}; style-src ${local} 'unsafe-inline'; font-src ${local};">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${url('katex.min.css')}">
<link rel="stylesheet" href="${url('preview.css')}">
</head><body>
<main class="preview"></main>
<script src="${url('preview.js')}"></script>
</body></html>`;
}

/** One side panel per source URI. A hidden panel requests the newest
 * document again when VS Code restores its webview. */
export class Previews implements vscode.Disposable {
  private panels = new Map<string, vscode.WebviewPanel>();
  readonly painted = new Map<string, Paint>();

  constructor(private readonly extensionUri: vscode.Uri, private readonly diagnostics: Diagnostics) {}

  open(document: vscode.TextDocument) {
    const key = document.uri.toString();
    const previous = this.panels.get(key);
    if (previous) {
      previous.reveal(vscode.ViewColumn.Beside, true);
      return;
    }
    const assets = vscode.Uri.joinPath(this.extensionUri, 'dist', 'assets');
    const title = 'Preview ' + document.uri.path.split('/').pop();
    const panel = vscode.window.createWebviewPanel('fastmath.preview', title,
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
      { enableScripts: true, localResourceRoots: [assets] });
    this.panels.set(key, panel);
    let started = 0;
    const update = () => {
      if (!panel.visible || document.isClosed) return;
      started = performance.now();
      const blocks = contentBlocks(snapshot(document));
      void panel.webview.postMessage({ type: 'document', version: document.version, blocks });
    };
    const messages = panel.webview.onDidReceiveMessage(message => {
      if (message?.type === 'ready') update();
      if (message?.type === 'painted' && message.version === document.version) {
        const received = performance.now();
        this.painted.set(key, { ...message, elapsed: received - started, received });
        this.diagnostics.update(document, message.issues);
      }
    });
    const changes = vscode.workspace.onDidChangeTextDocument(event => {
      if (event.document === document && event.contentChanges.length) update();
    });
    const closed = vscode.workspace.onDidCloseTextDocument(closing => {
      if (closing === document) panel.dispose();
    });
    panel.onDidDispose(() => {
      messages.dispose();
      changes.dispose();
      closed.dispose();
      this.panels.delete(key);
      this.painted.delete(key);
      this.diagnostics.update(document);
    });
    panel.webview.html = page(panel.webview, assets);
  }

  dispose() {
    for (const panel of this.panels.values()) panel.dispose();
  }
}
