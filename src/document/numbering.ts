import type { DocumentNode, FastMathDocument, Issue, Label, Reference, Target, TargetKind } from './source';

const prefixes: Record<TargetKind, string> = {
  equation: 'eq', definition: 'def', theorem: 'thm', lemma: 'lem', corollary: 'cor',
};
const keyPattern = /^(eq|def|thm|lem|cor):[A-Za-z][A-Za-z0-9.-]*$/;

export function kindName(kind: TargetKind | 'proof'): string {
  return kind[0].toUpperCase() + kind.slice(1);
}

/** Build the complete index before resolving even the first reference.
 * Numbers belong to blocks, including unlabeled ones. Only unique keys
 * become link destinations, so a duplicate never silently wins. */
export function numberDocument(root: DocumentNode, references: Reference[], issues: Issue[]): Target[] {
  let equation = 0, statement = 0;
  const targets: Target[] = [];
  const labels = new Map<string, Target[]>();

  function warn({ from, to }: Label, message: string) {
    issues.push({ from, to, message });
  }

  function register(node: DocumentNode, kind: TargetKind, label?: Label) {
    const number = kind === 'equation' ? ++equation : ++statement;
    const target = { kind, number, label };
    node.target = target;
    targets.push(target);
    if (!label) return;
    if (!keyPattern.test(label.key) || !label.key.startsWith(prefixes[kind] + ':')) {
      warn(label, `Expected {#${prefixes[kind]}:name} with a letter followed by letters, digits, dots or hyphens.`);
      return;
    }
    const group = labels.get(label.key) ?? [];
    group.push(target);
    labels.set(label.key, group);
  }

  function visit(node: DocumentNode) {
    const block = node.statement;
    if (block?.kind === 'proof') {
      if (block.label) warn(block.label, 'Proofs cannot have labels.');
    } else if (block) register(node, block.kind, block.label);
    if (node.formula?.equation) register(node, 'equation', node.formula.equation.label);
    node.children.forEach(visit);
  }
  visit(root);
  for (const [key, group] of labels) {
    if (group.length === 1) group[0].key = key;
    else for (const target of group) warn(target.label!, `Duplicate label “${key}”.`);
  }
  for (const ref of references) {
    const group = labels.get(ref.key);
    if (!keyPattern.test(ref.key)) warn(ref, 'Invalid reference. Use {@eq:name}, {@def:name}, {@thm:name}, {@lem:name} or {@cor:name}.');
    else if (!group) warn(ref, `Unknown reference “${ref.key}”.`);
    else if (group.length > 1) warn(ref, `Ambiguous reference “${ref.key}”.`);
    else ref.target = group[0];
  }
  return targets;
}

/** The destination is the full authored label, even for forward references. */
export function definitionAt(doc: FastMathDocument, offset: number): Label | undefined {
  return doc.references.find(ref => ref.from <= offset && offset < ref.to)?.target?.label;
}
