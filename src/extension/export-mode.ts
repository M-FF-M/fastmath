/** State is local to the open source document. Switching tabs restores its
 * mode, while closing and reopening a document always resets to export-only. */
export class ExportModes<T extends object> {
  private compile = new WeakSet<T>();

  includesBuild(doc: T) {
    return this.compile.has(doc);
  }

  choose(doc: T, compile: boolean | undefined) {
    if (compile === undefined) return;
    if (compile) this.compile.add(doc);
    else this.compile.delete(doc);
  }
}
