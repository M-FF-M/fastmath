import { contentBlocks, type Content } from '../document/content';
import { kindName } from '../document/numbering';
import type { FastMathDocument, Issue } from '../document/source';
import { preamble } from './preamble';

const escapes: Record<string, string> = {
  '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '$': '\\$', '&': '\\&', '#': '\\#',
  '%': '\\%', '_': '\\_', '^': '\\textasciicircum{}', '~': '\\textasciitilde{}', '\u00a0': '~',
};

/** Only formula fragments are TeX. Escape prose exactly once, including
 * backslashes and braces, before surrounding it with formatting commands. */
export function escapeText(text: string): string {
  return text.replace(/[\\{}$&#%_^~\u00a0]/g, ch => escapes[ch]);
}

export interface ExportResult {
  tex: string;
  diagnostics: Issue[];
}

/** Pure conversion. Only the extension's explicit action writes this string. */
export function exportDocument(doc: FastMathDocument): ExportResult {
  const diagnostics = [...doc.diagnostics];
  let links = false;

  function render(item: Content, listDepth = 0, proofEnd = false): string {
    if (typeof item === 'string') return escapeText(item);
    if (item.tag === 'reference') {
      links = true;
      const number = `\\ref*{${item.key}}`;
      const text = item.kind === 'equation' ? `(${number})` : number;
      // Keep even a long name such as "Definition" and its number in
      // one clickable fragment when the phrase falls at a line break.
      return `\\mbox{\\hyperref[${item.key}]{${kindName(item.kind)}~${text}}}`;
    }
    if (item.tag === 'statement') {
      const { kind, title, key } = item;
      const proof = kind === 'proof';
      // Protect closing square brackets inside optional titles. Only a
      // validated label can become a TeX argument, never the raw marker.
      const name = title && (proof ? `Proof (${title})` : title);
      const option = name ? `[{${escapeText(name)}}]` : '';
      const label = key ? `\\label{${key}}` : '';
      const blocks = item.children.map((child, i) =>
        render(child, listDepth, proof && i === item.children.length - 1));
      return `\\begin{${kind}}${option}${label}\n${blocks.join('\n\n')}\n\\end{${kind}}`;
    }
    if (item.tag === 'math') {
      if (item.number) {
        const label = item.key ? `\\label{${item.key}}` : '';
        const body = item.failed ? `\\text{${escapeText(item.text)}}` : item.latex;
        return `\\begin{equation}${label}\n${body}\n\\end{equation}`;
      }
      if (item.failed) return escapeText(item.text);
      // Numbered displays already occupy the right margin. In that case
      // amsthm places its automatic square on the line after the equation.
      const qed = proofEnd ? '\\qedhere' : '';
      return item.display ? `\\[\n${item.latex}${qed}\n\\]` : `\\(${item.latex}\\)`;
    }
    const level = listDepth + Number(item.tag === 'ol');
    const parts = item.children.map(child => render(child, level));
    const body = parts.join('');
    switch (item.tag) {
      case 'h1': return `\\section*{${body}}`;
      case 'h2': return `\\subsection*{${body}}`;
      case 'h3': return `\\subsubsection*{${body}}`;
      case 'h4': return `\\paragraph*{${body}}`;
      case 'h5': return `\\subparagraph*{${body}}`;
      case 'h6': return `\\noindent\\textbf{${body}}\\par`;
      case 'strong': return `\\textbf{${body}}`;
      case 'em': return `\\emph{${body}}`;
      case 'br': return '\\\\\n';
      case 'hr': return '\\noindent\\rule{\\linewidth}{0.4pt}';
      case 'blockquote': return `\\begin{quote}\n${parts.join('\n\n')}\n\\end{quote}`;
      case 'li': return `\\item ${parts.join('\n\n')}`;
      case 'ul': case 'ol': {
        const env = item.tag === 'ol' ? 'enumerate' : 'itemize';
        const counter = ['enumi', 'enumii', 'enumiii', 'enumiv'][level - 1];
        const start = item.start !== undefined && item.start !== 1 && counter
          ? `\\setcounter{${counter}}{${item.start - 1}}\n` : '';
        return `\\begin{${env}}\n${start}${parts.join('\n')}\n\\end{${env}}`;
      }
      case 'a':
        links = true;
        return `\\href{${escapeText(item.href ?? '')}}{${body}}`;
      case 'code': {
        // Avoid verbatim delimiters entirely. Even a code sample containing
        // \end{verbatim} must remain text, including inside table cells.
        const literal = body.replace(/\t/g, '    ').replace(/ /g, '\\ ')
          .replace(/\r\n?|\n/g, '\\mbox{}\\\\\n');
        return `\\texttt{${literal}}`;
      }
      case 'pre': return `\\par\\noindent ${body}\\par`;
      case 'table': {
        const header = item.children[0];
        const row = typeof header !== 'string' && header.tag === 'thead' && header.children[0];
        if (!row || typeof row === 'string' || row.tag !== 'tr') return body;
        const columns = row.children.map(cell => {
          if (typeof cell === 'string' || cell.tag !== 'th') return 'l';
          return cell.align === 'right' ? 'r' : cell.align === 'center' ? 'c' : 'l';
        }).join('');
        return `\\begin{center}\n\\begin{tabular}{${columns}}\n${body}\\end{tabular}\n\\end{center}`;
      }
      case 'thead': return body + '\\hline\n';
      case 'tr': return parts.join(' & ') + ' \\\\\n';
      case 'th': return `\\textbf{${body}}`;
      default: return body;
    }
  }

  const body = contentBlocks(doc).map(block => render(block.body)).join('\n\n');
  const tex = [
    '% Generated by FastMath',
    '\\documentclass{article}',
    '\\usepackage[T1]{fontenc}',
    ...preamble(doc, links, diagnostics),
    '', '\\begin{document}', body, '\\end{document}', '',
  ].join('\n');
  return { tex, diagnostics };
}
