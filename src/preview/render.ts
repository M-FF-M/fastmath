import { safeLink, type Content } from '../document/content';
import { renderFormula } from './math';

/** Build DOM directly. User-authored HTML and code are always text. */
export function renderContent(item: Content, math = renderFormula): Node {
  if (typeof item === 'string') return document.createTextNode(item);
  if (item.tag === 'math') {
    const box = math(item);
    box.dataset.offset = String(item.offset);
    box.dataset.length = String(item.length);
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
