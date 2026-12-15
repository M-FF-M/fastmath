import { safeLink, type Content } from '../document/content';
import { kindName } from '../document/numbering';
import { renderFormula } from './math';

function target(className: string, name: string, key?: string) {
  const node = document.createElement('div');
  node.className = className;
  node.setAttribute('role', 'group');
  node.setAttribute('aria-label', name);
  if (key) {
    node.id = 'fm-' + key;
    node.tabIndex = -1;
  }
  return node;
}

/** Place the proof marker after prose or beside a final unnumbered
 * display. Lists and numbered displays get a separate right-aligned line. */
function endProof(node: HTMLElement) {
  const square = document.createElement('span');
  square.className = 'qed';
  square.textContent = '□';
  square.setAttribute('role', 'img');
  square.setAttribute('aria-label', 'End of proof');
  const last = node.lastElementChild;
  if (last?.tagName === 'P') {
    last.classList.add('proof-end');
    last.append(square);
  } else if (last?.classList.contains('display-math')) {
    const row = document.createElement('div');
    row.className = 'equation-row';
    node.append(row);
    row.append(last, square);
  } else node.append(square);
}

/** Build DOM directly. User-authored HTML and code are always text. */
export function renderContent(item: Content, math = renderFormula): Node {
  if (typeof item === 'string') return document.createTextNode(item);
  if (item.tag === 'reference') {
    const link = document.createElement('a');
    link.className = 'fm-reference';
    link.setAttribute('href', '#fm-' + item.key);
    const number = item.kind === 'equation' ? `(${item.number})` : item.number;
    link.textContent = `${kindName(item.kind)} ${number}`;
    return link;
  }
  if (item.tag === 'statement') {
    let name = kindName(item.kind);
    if (item.number) name += ' ' + item.number;
    if (item.title) name += ' (' + item.title + ')';
    const block = target('statement ' + item.kind, name, item.key);
    const heading = document.createElement('h4');
    heading.textContent = name;
    block.append(heading);
    for (const child of item.children) block.append(renderContent(child, math));
    if (item.kind === 'proof') endProof(block);
    return block;
  }
  if (item.tag === 'math') {
    const box = math(item);
    box.dataset.offset = String(item.offset);
    box.dataset.length = String(item.length);
    if (item.number) {
      const row = target('equation-row', `Equation (${item.number})`, item.key);
      const tag = document.createElement('span');
      tag.className = 'equation-number';
      tag.textContent = `(${item.number})`;
      row.append(box, tag);
      return row;
    }
    return box;
  }
  const node = document.createElement(item.tag);
  if (item.href && safeLink(item.href)) {
    node.setAttribute('href', item.href);
    node.setAttribute('rel', 'noreferrer noopener');
  }
  if (item.start !== undefined) node.setAttribute('start', String(item.start));
  if (item.align) node.className = 'align-' + item.align;
  for (const child of item.children) node.appendChild(renderContent(child, math));
  if (item.tag === 'table') {
    const scroll = document.createElement('div');
    scroll.className = 'table-scroll';
    scroll.appendChild(node);
    return scroll;
  }
  return node;
}
