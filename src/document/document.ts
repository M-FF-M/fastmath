import { parser, Table } from '@lezer/markdown';
import { crossReferences, inlineMath } from './inline';
import { displayMath } from './display';
import { groupStatements, statementFences } from './statements';
import { numberDocument } from './numbering';
import { DocumentSource } from './source';
import type { DocumentNode, FastMathDocument, Formula, FormulaSource, Issue, Reference } from './source';
import { analyzeFormula } from './formula';

/** Lezer splits table rows before running inline parsers. When a table is
 * possible, find protected spans first and hide only their pipes. The second
 * parse reads a same-length copy. All slices still come from the original. */
function markdownTree(src: DocumentSource, spans: Map<number, FormulaSource>) {
  const markdown = parser.configure([
    inlineMath(src, spans), displayMath(src, spans), crossReferences, statementFences,
  ]);
  const tree = markdown.parse(src.text);
  if (!src.text.includes('|') || !/^[ \t>|:]*-+[ \t|:-]*$/m.test(src.text)) return tree;
  const pieces: string[] = [];
  let start = 0;
  tree.iterate({
    enter({ name, from, to }) {
      if (name !== 'InlineMath' && name !== 'InlineCode') return;
      // Only a closed span can protect a pipe. Otherwise a final unfinished
      // formula would hide table separators before cells have been identified.
      const span = spans.get(from);
      if (span?.delimiter === 'spaces' && span.offsets.at(-1) === span.to) return false;
      pieces.push(src.text.slice(start, from), src.text.slice(from, to).replaceAll('|', '.'));
      start = to;
      return false;
    },
  });
  pieces.push(src.text.slice(start));
  spans.clear();
  return markdown.configure(Table).parse(pieces.join(''));
}

/** Translate the Markdown syntax tree to plain source-backed nodes. Untagged
 * gaps between children are ordinary text. No editor or DOM APIs are needed. */
export function parseDocument(source: string): FastMathDocument {
  const src = new DocumentSource(source);
  const spans = new Map<number, FormulaSource>();
  const tree = markdownTree(src, spans);
  const stack: DocumentNode[] = [];
  const formulas: Formula[] = [];
  const references: Reference[] = [];
  const diagnostics: Issue[] = [];
  let root: DocumentNode | undefined;
  tree.iterate({
    enter({ name, from, to }) {
      const node: DocumentNode = {
        name, from: src.original(from), to: src.original(to), children: [],
      };
      if (name === 'InlineMath' || name === 'DisplayMath') {
        const span = spans.get(from);
        if (!span) throw new Error('Missing formula source range');
        node.formula = analyzeFormula(span);
        formulas.push(node.formula);
        diagnostics.push(...node.formula.diagnostics);
      } else if (name === 'UnclosedEquation') {
        diagnostics.push({ from: node.from, to: node.to, message: 'Missing closing $$ for equation.' });
      } else if (name === 'CrossReference'
        && !stack.some(parent => ['Link', 'Image', 'Autolink', 'LinkReference'].includes(parent.name))) {
        node.reference = { from: node.from, to: node.to, key: source.slice(node.from + 2, node.to - 1) };
        references.push(node.reference);
      }
      if (!root) root = node;
      else stack[stack.length - 1].children.push(node);
      stack.push(node);
    },
    leave() { stack.pop(); },
  });
  if (!root) throw new Error('Missing Markdown root');
  groupStatements(root, source, diagnostics);
  const targets = numberDocument(root, references, diagnostics);
  diagnostics.sort((a, b) => a.from - b.from);
  return { source, explicitOnly: src.explicitOnly, root, formulas, targets, references, diagnostics };
}
