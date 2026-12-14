import { render } from 'katex';
import type { KatexOptions } from 'katex';
import type { Formula } from '../document/source';
import { dottedUnions } from '../document/commands';

/** Adapt commands for the HTML renderer only. KaTeX accepts the fixed-size
 * double brackets but rejects them as operands of \left and \right. */
export function previewLatex(latex: string): string {
  return latex.replace(/\\midd(?![A-Za-z])/g, '\\middle')
    .replace(/\\left\\llbracket(?![A-Za-z])/g, '\\llbracket')
    .replace(/\\right\\rrbracket(?![A-Za-z])/g, '\\rrbracket');
}

export function mathOptions(displayMode: boolean): KatexOptions {
  return {
    displayMode, throwOnError: true, trust: false, strict: 'error',
    maxExpand: 1000, maxSize: 20, output: 'htmlAndMathml',
    macros: { '\\cupdot': dottedUnions.cupdot, '\\bigcupdot': dottedUnions.bigcupdot },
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
