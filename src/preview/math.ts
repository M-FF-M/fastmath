import { render } from 'katex';
import type { KatexOptions } from 'katex';
import type { Formula } from '../document/source';
import { dottedUnions } from '../document/commands';
import { horizontalPipe } from '../parser/symbols';

/** Adapt commands for the HTML renderer only. KaTeX accepts double
 * brackets at their natural size but rejects delimiter sizing commands. */
export function previewLatex(latex: string): string {
  // KaTeX has no \rotatebox. Center a rule with the height and stroke
  // of a vertical bar on the math axis, leaving the TeX export untouched.
  return latex.replaceAll(horizontalPipe, '\\mathord{\\rule[0.23em]{1em}{0.04em}}')
    .replace(/\\midd(?![A-Za-z])/g, '\\middle')
    // Keep an automatic pair balanced even when only one side uses a
    // double bracket. Put its ordinary glyph inside an invisible delimiter.
    .replace(/\\left(\\(?:ll|rr)bracket)(?![A-Za-z])/g, '\\left.$1')
    .replace(/\\right(\\(?:ll|rr)bracket)(?![A-Za-z])/g, '$1\\right.')
    .replace(/\\[bB]igg?(\\(?:ll|rr)bracket)(?![A-Za-z])/g, '$1');
}

export function mathOptions(displayMode: boolean): KatexOptions {
  return {
    displayMode, throwOnError: true, trust: false, strict: 'error',
    maxExpand: 1000, maxSize: 20, output: 'htmlAndMathml',
    macros: {
      '\\cupdot': dottedUnions.cupdot, '\\bigcupdot': dottedUnions.bigcupdot,
      // KaTeX's \mathbb digits look like ordinary numbers in HTML. Use a
      // visible bold approximation here only. TeX retains \mathbbm.
      '\\mathbbm': '\\mathbf',
    },
  };
}

export type MathView = Pick<Formula, 'text' | 'display' | 'latex' | 'failed'>;

/** Errors affect one formula only. The fallback always uses textContent,
 * including for messages from the renderer, which may quote the input. */
export function renderFormula(formula: MathView): HTMLElement {
  const box = document.createElement(formula.display ? 'div' : 'span');
  box.className = formula.display ? 'display-math' : 'inline-math';
  try {
    if (formula.failed) throw new Error('Could not parse this formula.');
    render(previewLatex(formula.latex), box, mathOptions(formula.display));
  } catch (error) {
    box.classList.add('math-error');
    box.textContent = formula.text;
    box.title = error instanceof Error ? error.message : 'Unsupported formula.';
    box.setAttribute('aria-label', box.title);
  }
  return box;
}
