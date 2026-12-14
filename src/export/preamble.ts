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
  if (commands.has('llbracket') || commands.has('rrbracket')) packages.push('stmaryrd');
  if (commands.has('mathbbm')) packages.push('bbm');
  const lines = packages.map(name => `\\usepackage{${name}}`);
  if (packages.includes('stmaryrd')) lines.push('\\SetSymbolFont{stmry}{bold}{U}{stmry}{m}{n}');
  // The default calligraphic fonts and mathrsfs lack lowercase letters.
  const alphabets = [];
  if (commands.has('mathcal')) alphabets.push('cal=dutchcal');
  if (commands.has('mathscr')) alphabets.push('scr=boondox');
  if (alphabets.length) lines.push(`\\usepackage[${alphabets.join(',')}]{mathalpha}`);
  if (links) lines.push('\\usepackage{hyperref}');
  for (const [command, definition] of Object.entries(aliases)) {
    if (commands.has(command)) lines.push(`\\providecommand{\\${command}}{${definition}}`);
  }
  return lines;
}
