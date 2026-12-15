import type { DocumentNode, FastMathDocument, Range, StatementKind, TargetKind } from './source';

/** A small, serializable vocabulary shared by the preview and TeX exporter.
 * Only these tags are emitted, even when the input contains raw HTML. */
export type Tag = 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'em' | 'strong'
  | 'a' | 'code' | 'pre' | 'br' | 'hr' | 'blockquote' | 'ul' | 'ol' | 'li'
  | 'table' | 'thead' | 'tbody' | 'tr' | 'th' | 'td';

export type Content = string | {
  tag: Tag;
  children: Content[];
  href?: string;
  start?: number;
  align?: 'left' | 'right' | 'center';
} | {
  tag: 'reference';
  kind: TargetKind;
  key: string;
  number: number;
} | {
  tag: 'statement';
  kind: StatementKind;
  title?: string;
  number?: number;
  key?: string;
  children: Content[];
} | {
  tag: 'math';
  number?: number;
  key?: string;
  display: boolean;
  text: string;
  latex: string;
  failed?: boolean;
  // Relative offsets allow blocks to be reused after earlier edits.
  offset: number;
  length: number;
};

export interface Block extends Range {
  body: Content;
}

function element(tag: Tag, children: Content[] = []) {
  return { tag, children };
}

const entities: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©',
  ndash: '–', mdash: '—', hellip: '…', times: '×', plusmn: '±',
};

function decodeEntity(text: string): string {
  const name = text.slice(1, -1);
  if (!name.startsWith('#')) return Object.hasOwn(entities, name) ? entities[name] : text;
  const point = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '\ufffd';
}

export function safeLink(raw: string): string | undefined {
  const href = raw.replace(/^<(.+)>$/, '$1');
  return /^(https?:\/\/|mailto:|#)/i.test(href) && !/[\u0000-\u0020]/.test(href) ? href : undefined;
}

function label(text: string) {
  return text.replace(/^\[|\]$/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Resolve named links once. Lezer also emits Link nodes for unknown
 * references, which should stay readable as authored text. */
export function contentBlocks(doc: FastMathDocument): Block[] {
  const { source } = doc;
  const raw = (node: Range) => source.slice(node.from, node.to);
  const references = new Map<string, string>();
  function collect(node: DocumentNode) {
    if (node.name === 'LinkReference') {
      const key = node.children.find(n => n.name === 'LinkLabel');
      const url = node.children.find(n => n.name === 'URL');
      if (key && url && !references.has(label(raw(key)))) references.set(label(raw(key)), raw(url));
    }
    node.children.forEach(collect);
  }
  collect(doc.root);
  let blockStart = 0;

  // Inline text occupies gaps between child nodes, including punctuation
  // skipped by the Markdown syntax tree. Consume each gap exactly once.
  function inline(node: DocumentNode, from = node.from, to = node.to): Content[] {
    const out: Content[] = [];
    let last = from;
    for (const child of node.children) {
      if (child.from < from || child.to > to) continue;
      if (last < child.from) out.push(source.slice(last, child.from));
      out.push(...convert(child));
      last = child.to;
    }
    if (last < to) out.push(source.slice(last, to));
    return out;
  }

  function link(node: DocumentNode): Content[] {
    const [open, close] = node.children.filter(n => n.name === 'LinkMark');
    if (!close) return [raw(node)];
    const text = source.slice(open.to, close.from);
    const ref = node.children.find(n => n.name === 'LinkLabel');
    const url = node.children.find(n => n.name === 'URL');
    const destination = url ? raw(url) : references.get((ref && label(raw(ref))) || label(text));
    const children = node.name === 'Autolink' ? [text] : inline(node, open.to, close.from);
    if (destination === undefined) {
      // Unresolved references retain their brackets. A formula or emphasis
      // inside the label is still ordinary inline content.
      if (children.length === 1 && children[0] === text) return [raw(node)];
      return [source.slice(node.from, open.to), ...children, source.slice(close.from, node.to)];
    }
    if (node.name === 'Image') return children;
    const href = safeLink(destination);
    return href ? [{ tag: 'a', href, children }] : children;
  }

  function table(node: DocumentNode): Content {
    const header = node.children.find(n => n.name === 'TableHeader')!;
    const divider = node.children.find(n => n.name === 'TableDelimiter')!;
    const columns = raw(divider).trim().replace(/^\||\|$/g, '').split('|').map(col => col.trim());
    function row(line: DocumentNode, tag: 'th' | 'td') {
      // Empty cells have no TableCell node. Count actual delimiter nodes to
      // preserve them without splitting a vertical bar inside math or code.
      const cells: Content[][] = columns.map(() => []);
      let column = raw(line).trimStart().startsWith('|') ? -1 : 0;
      for (const part of line.children) {
        if (part.name === 'TableDelimiter') column++;
        if (part.name === 'TableCell' && column >= 0 && column < cells.length)
          cells[column] = inline(part);
      }
      return element('tr', cells.map((children, index): Content => {
        const col = columns[index];
        const align = !col.endsWith(':') ? 'left' : col.startsWith(':') ? 'center' : 'right';
        return { tag, align, children };
      }));
    }
    return element('table', [
      element('thead', [row(header, 'th')]),
      element('tbody', node.children.filter(n => n.name === 'TableRow').map(n => row(n, 'td'))),
    ]);
  }

  function convert(node: DocumentNode): Content[] {
    const { name, children, formula, statement, reference, target } = node;
    // Send only resolved numbers and validated keys. Absolute label positions
    // would invalidate the preview cache whenever unrelated prose moves.
    if (reference) {
      if (!reference.target) return [raw(reference)];
      const { kind, number } = reference.target;
      return [{ tag: 'reference', key: reference.key, kind, number }];
    }
    if (statement) return [{
      tag: 'statement', kind: statement.kind, title: statement.title && raw(statement.title),
      number: target?.number, key: target?.key, children: children.flatMap(convert),
    }];
    if (formula) {
      const { text, latex, display, failed, from, to } = formula;
      const item: Content = { tag: 'math', text, latex, display, failed,
        offset: from - blockStart, length: to - from };
      if (target) {
        item.number = target.number;
        item.key = target.key;
      }
      if (formula.delimiter !== 'spaces') return [item];
      const before = /[([{]/.test(source[from - 1]) ? '' : ' ';
      const after = to === source.length || /[.,;:!?)\]}]/.test(source[to]) ? '' : ' ';
      return [before, item, after];
    }

    const level = /^(?:ATX|Setext)Heading([1-6])$/.exec(name);
    if (level) {
      const [first, last] = children.filter(n => n.name === 'HeaderMark');
      const start = name.startsWith('ATX') ? first.to : node.from;
      const end = name.startsWith('ATX') ? last?.from ?? node.to : first.from;
      const body = source.slice(start, end);
      return [element(`h${level[1]}` as Tag,
        inline(node, end - body.trimStart().length, start + body.trimEnd().length))];
    }
    switch (name) {
      case 'Paragraph': return [element('p', inline(node))];
      case 'Emphasis': return [element('em', inline(node))];
      case 'StrongEmphasis': return [element('strong', inline(node))];
      case 'Escape': return [raw(node).slice(1)];
      case 'Entity': return [decodeEntity(raw(node))];
      case 'HardBreak': return [element('br')];
      case 'HorizontalRule': return [element('hr')];
      case 'Blockquote': return [element('blockquote', children.flatMap(convert))];
      case 'BulletList': return [element('ul', children.flatMap(convert))];
      case 'OrderedList': return [{
        tag: 'ol', start: parseInt(raw(node).trimStart(), 10), children: children.flatMap(convert),
      }];
      case 'ListItem': return [element('li', children.flatMap(convert))];
      case 'Table': return [table(node)];
      case 'Link': case 'Image': case 'Autolink': return link(node);
      case 'InlineCode': {
        const [start, end] = children.filter(n => n.name === 'CodeMark');
        let text = source.slice(start.to, end.from).replace(/\r\n?|\n/g, ' ');
        if (text.startsWith(' ') && text.endsWith(' ') && text.trim()) text = text.slice(1, -1);
        return [element('code', [text])];
      }
      case 'FencedCode': case 'CodeBlock': {
        const text = children.filter(n => n.name === 'CodeText').map(raw).join('');
        return [element('pre', [element('code', [text])])];
      }
      case 'EmphasisMark': case 'QuoteMark': case 'ListMark': case 'LinkReference': return [];
      default: return [raw(node)];
    }
  }

  const blocks: Block[] = [];
  for (const child of doc.root.children) {
    blockStart = child.from;
    for (const body of convert(child)) blocks.push({ from: child.from, to: child.to, body });
  }
  return blocks;
}
