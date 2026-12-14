import type { TextDocument } from 'vscode';
import { parseDocument } from '../document/document';
import type { FastMathDocument } from '../document/source';

/** Menu visibility alone cannot protect commands invoked programmatically. */
export function isFastMath(document: TextDocument): boolean {
  return document.languageId === 'fastmath' && document.uri.path.endsWith('.fmmd');
}

// Highlighting, diagnostics, preview and export share the same parse. Document
// identity distinguishes a newly opened file from an earlier version of its URI.
const cache = new WeakMap<TextDocument, { version: number; parsed: FastMathDocument }>();

export function snapshot(document: TextDocument): FastMathDocument {
  const previous = cache.get(document);
  if (previous?.version === document.version) return previous.parsed;
  const parsed = parseDocument(document.getText());
  cache.set(document, { version: document.version, parsed });
  return parsed;
}
