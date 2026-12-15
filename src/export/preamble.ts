import type { FastMathDocument, Issue } from '../document/source';
import { dottedUnions } from '../document/commands';

/** Additional commands needed by the original symbol table, kept out of the
 * standalone formula parser so its fragments remain byte-for-byte compatible. */
const aliases: Record<string, string> = {
  midd: '\\middle',
  ...dottedUnions,
  Alpha: 'A', Beta: 'B', Epsilon: 'E', Zeta: 'Z', Eta: 'H', Iota: 'I',
  Kappa: 'K', Mu: 'M', Nu: 'N', Omicron: 'O', Rho: 'P', Tau: 'T', Chi: 'X', omicron: 'o',
};

/** Invisible groups can still leave nested TeX braces in \mathbbm{1{3}5}.
 * Stop at the closing brace so digits elsewhere don't change the font. */
function needsMoreDigits(latex: string): boolean {
  for (const match of latex.matchAll(/\\mathbbm\s*\{/g)) {
    let depth = 1;
    for (let i = match.index! + match[0].length; i < latex.length && depth; i++) {
      const ch = latex[i];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (/[03-9]/.test(ch)) return true;
    }
  }
  return false;
}

export function preamble(doc: FastMathDocument, links: boolean, diagnostics: Issue[]): string[] {
  const commands = new Set<string>();
  for (const formula of doc.formulas) {
    for (const match of formula.latex.matchAll(/\\([A-Za-z]+)/g)) commands.add(match[1]);
    if (/^\s*\\limits\b/.test(formula.latex)) {
      diagnostics.push({ from: formula.from, to: formula.to,
        message: 'A limits clause needs a preceding math operator.' });
    }
  }

  const packages = ['amsmath', 'amssymb'];
  if (doc.root.children.some(node => node.statement)) packages.push('amsthm');
  if (commands.has('rotatebox')) packages.push('graphicx');
  if (commands.has('llbracket') || commands.has('rrbracket')) packages.push('stmaryrd');
  // The original bbm font only contains 1 and 2. Select a complete digit
  // alphabet only when needed. Loading bboldx.sty would also change \mathbb
  // for ordinary sets, so bind just \mathbbm to its font definition.
  const allDigits = commands.has('mathbbm') && doc.formulas.some(f => needsMoreDigits(f.latex));
  if (commands.has('mathbbm') && !allDigits) packages.push('bbm');
  const lines = packages.map(name => `\\usepackage{${name}}`);
  if (allDigits) lines.push(
    '\\IfFileExists{Ubboldx.fd}{%',
    '  \\DeclareMathAlphabet{\\mathbbm}{U}{bboldx}{m}{n}%',
    '}{%',
    '  \\PackageWarningNoLine{FastMath}{Install bboldx for double-struck digits. Using bold instead}%',
    '  \\let\\mathbbm\\mathbf',
    '}',
  );
  if (packages.includes('stmaryrd')) lines.push('\\SetSymbolFont{stmry}{bold}{U}{stmry}{m}{n}');
  // The default calligraphic fonts and mathrsfs lack lowercase letters.
  const alphabets = [];
  if (commands.has('mathcal')) alphabets.push('cal=dutchcal');
  if (commands.has('mathscr')) alphabets.push('scr=boondox');
  if (alphabets.length) lines.push(`\\usepackage[${alphabets.join(',')}]{mathalpha}`);
  if (links) lines.push('\\usepackage{hyperref}');
  if (links && doc.references.some(ref => ref.target)) lines.push('\\hypersetup{linkbordercolor={0.1 0.4 0.5}}');
  if (doc.targets.some(target => target.kind !== 'equation')) {
    // Match the document-wide counter in the preview. Equation numbers
    // belong to amsmath's independent equation counter.
    lines.push(
      '\\newtheorem{theorem}{Theorem}',
      '\\newtheorem{lemma}[theorem]{Lemma}',
      '\\newtheorem{corollary}[theorem]{Corollary}',
      '\\theoremstyle{definition}',
      '\\newtheorem{definition}[theorem]{Definition}',
    );
  }
  for (const [command, definition] of Object.entries(aliases)) {
    if (commands.has(command)) lines.push(`\\providecommand{\\${command}}{${definition}}`);
  }
  return lines;
}
