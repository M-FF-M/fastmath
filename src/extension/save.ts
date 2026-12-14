interface Target {
  path: string;
  toString(): string;
}

type Answer = 'replace' | 'alternate' | undefined;

interface Storage<T> {
  read(target: T): Promise<string | undefined>;
  dirty(target: T): boolean;
  watched(target: T): boolean;
  confirm(target: T, dirty: boolean, watched: boolean): Promise<Answer>;
  choose(target: T): Promise<T | undefined>;
  write(target: T, tex: string): Promise<void>;
}

/** Only the last known export to this path can be replaced silently. Keep the
 * comparison in memory so restarting VS Code never implies consent to overwrite. */
export class Exports<T extends Target> {
  private last = new Map<string, { source: string; tex: string }>();

  constructor(private storage: Storage<T>) {}

  async save(source: string, initial: T, tex: string): Promise<T | undefined> {
    const io = this.storage;
    let target: T | undefined = initial;
    while (target) {
      if (!target.path.endsWith('.tex')) throw new Error('Choose a .tex output file.');
      const key = target.toString();
      const last = this.last.get(key);
      const old = await io.read(target);
      const dirty = io.dirty(target);
      const watched = old !== undefined && io.watched(target);
      if (dirty || watched || (old !== undefined && (last?.source !== source || last.tex !== old))) {
        const answer = await io.confirm(target, dirty, watched);
        if (!answer) return;
        if (answer === 'alternate') {
          target = await io.choose(target);
          continue;
        }
        // The confirmation may have been open while another editor wrote the file.
        if (dirty || await io.read(target) !== old || io.dirty(target)) {
          throw new Error('The output changed. Review it and try again.');
        }
      }
      await io.write(target, tex);
      this.last.set(key, { source, tex });
      return target;
    }
  }
}
