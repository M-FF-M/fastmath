# Working on FastMath

The first priority is a VS Code extension for Markdown documents containing FastMath
formulas. A static browser editor comes second. See [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md)
for the design, measurements and release checks. Leave commits and all other Git history
changes to the user. Keep testing and packaging local unless asked to publish.

## Repository map

- Read [README.md](README.md) for document syntax, installation and the integration checks.
  The original notes at the end of the file include unimplemented proposals.
- [src/parser/symbols.ts](src/parser/symbols.ts) defines the token spellings, LaTeX mappings,
  categories, priorities and flags. Append new spellings to `additions` to preserve
  the token IDs assigned to `definitions` and earlier additions. Keep them here so other
  features such as highlighting can reuse them. The build generates
  [SYMBOLS.md](SYMBOLS.md) from the compiled definitions and parser examples.
  Edit [tools/symbol-notes.cjs](tools/symbol-notes.cjs) for optional usage notes.
- [src/parser/parser.ts](src/parser/parser.ts) handles individual formulas. `parseMath` runs
  `tokenizeMath`, `groupTokens`, `applyArguments` and `generateLatex` in order. It returns a
  LaTeX fragment. `parseFormula` also exposes each intermediate tree.
- [src/document/](src/document/) owns Markdown parsing, delimiter precedence, original
  source positions, formula diagnostics, shared syntax colors and matching.
  Derive argument highlights from the bound tree. A name such as `sin` has no argument.
  [statements.ts](src/document/statements.ts) pairs top-level fences after Markdown
  parsing. [numbering.ts](src/document/numbering.ts) resolves labels for both previews,
  Go to Definition and TeX. Only a validated, unique key may become a destination.
  Use [references.fmmd](examples/references.fmmd) to check numbering and forward links.
- [src/preview/](src/preview/) and [src/export/](src/export/) render the document as
  local KaTeX and as standalone TeX. Keep compatibility mappings out of the parser.
- [src/extension/](src/extension/) contains the VS Code adapters. [package.json](package.json)
  declares the language, command guards and generated grammar. Keep native bracket
  pairs in [language-configuration.json](language-configuration.json). [src/web/](src/web/)
  is the standalone browser editor.
- [tools/bundle.cjs](tools/bundle.cjs) builds the extension and static files. Edit
  `src/web/index.html` and the other sources, then rebuild. Root `index.html`
  and `site/` are generated files intended for version control with `.nojekyll`
  so the repository root works on GitHub Pages. Keep `dist/` and `.test-output/`
  ignored. Use `npm run test:site` to check the root page and local file URLs.
- `npm run package` refreshes [the downloadable VSIX](downloads/fastmath.vsix).
  Check it with `npm run test:host -- --vsix` before release.
- [TeX results](tools/tex-analysis/tex-results.md) record usage frequencies that can
  help prioritize examples and tests. [The analyzer](tools/tex-analysis/tex-analyzer.js)
  scans a hard-coded directory outside this repository.

## Parser and editor work

- Follow the existing two-space indentation and JSDoc conventions in TypeScript and JavaScript.
- Preserve whitespace inside formulas. For example, `sqrt x+1` gives `\sqrt{x+1}` while
  `sqrt x + 1` gives `\sqrt{x}+1`. Tabs and runs of four or eight spaces are spacing tokens.
- Preserve source positions for highlighting and diagnostics. `startIdx` is inclusive and
  `endIdx` is exclusive, relative to the formula. The parser's `inline` flag controls LaTeX
  grouping and is independent of the document's inline or display math mode.
- Keep parsing and rendering reusable across VS Code and the browser. The preview must
  update from unsaved edits. Only the dedicated file type gets FastMath editor features,
  and only a button click may write a `.tex` file or request compilation. The static
  editor downloads files locally. Keep both previews usable offline.
- The standalone parser interprets `$` as an escape. The document layer maps `§`
  inside formulas before tokenization and preserves the original offsets.
- Respect dirty output files and workspace trust. Workshop may save all open editors
  or build watched files independently. Preserve the warnings and never modify the
  user's settings. The optional host tests use their own profiles under `.test-output/`.

## Parser checks

From the repository root, install the locked dependencies and run the checks.

```sh
npm ci
npm run check
```

This type-checks, builds and runs Node tests. After building, `node --test tests/reference.test.cjs`
checks the production parser against fixed data without loading the old parser.
[tests/parity.test.cjs](tests/parity.test.cjs) also compares typing prefixes and seeded
combinations against the frozen JavaScript in `tests/legacy/`.
Keep the original fixtures intact. [tests/expected-output.cjs](tests/expected-output.cjs)
lists deliberate changes to fixed cases and typing prefixes. Review new behavior
in [tests/grouping.test.cjs](tests/grouping.test.cjs). The seeded test also checks
the exact set of differences by digest. Set `FASTMATH_SHOW_CHANGES=1` to inspect them.
Set `FASTMATH_STRESS=1` in the test environment to run the larger 50,000-formula
seed and 20,000 partially typed documents instead of the usual 5,000 and 1,000.
[tests/reference-parser.cjs](tests/reference-parser.cjs) loads both scripts into
one VM context and initializes once. [tests/examples.cjs](tests/examples.cjs) lists
hand-checked examples and additional inputs. [tests/reference.json](tests/reference.json)
records each pass before later passes can mutate it. Check `tokens`, `grouped` and
`bound` in order, then compare `compact` and `spaced` including leading and trailing spaces.

To extend the baseline, add inputs and run `node tests/capture.cjs --write` against the
original JavaScript only. Review both fixture files, including [tests/symbols.json](tests/symbols.json),
and rerun the suite. Document intentional syntax changes in the README.
