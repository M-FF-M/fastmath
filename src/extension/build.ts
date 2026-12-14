export interface Workshop {
  trusted(): boolean;
  activate(): Promise<boolean>;
  open(): Promise<void>;
  confirmSaves(): Promise<boolean>;
  isCurrent(): boolean;
  build(): Promise<void>;
}

/** Workshop resolves its own root from the active editor. Check focus after
 * the last await, immediately before sending its argument-free build command.
 * A successful request says nothing about the asynchronous compiler result. */
export async function requestBuild(workshop: Workshop): Promise<string | undefined> {
  try {
    if (!workshop.trusted()) return 'Compilation requires a trusted workspace.';
    if (!await workshop.activate()) return 'Install or enable LaTeX Workshop to compile.';
    await workshop.open();
    if (!await workshop.confirmSaves()) return 'Build cancelled.';
    if (!workshop.trusted() || !workshop.isCurrent()) {
      return 'Could not verify the active LaTeX file. Build the exported file manually.';
    }
    await workshop.build();
  } catch (error) {
    return `LaTeX Workshop could not start the build. ${String(error)}`;
  }
}
