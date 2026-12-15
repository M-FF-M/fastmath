# FastMath development plan

**Goal** — Open a Markdown document with FastMath formulas in VS Code, type into the
source and see the result beside it immediately. Export a complete LaTeX document
only on request. Reuse the same parser and preview in the static browser editor.

**Status** — All 47 original chunks are complete. The A3–F3 session took **55 min 57 s**
through final verification, within the 90-minute limit. A3 through F3 took
**47 min 17 s** and the cross-checks and fixes after F3 took **8 min 40 s**.

| Milestone | Status | Measured time |
| --- | --- | ---: |
| [Record current parser behavior](#a-capture-the-current-behavior) | Complete | 7 min 11 s |
| [Replace the formula parser with TypeScript](#b-port-the-formula-parser) | Complete | 5 min 53 s |
| [Parse mixed documents](#c-parse-full-documents) | Complete | 6 min 39 s |
| [Preview and highlight in VS Code](#d-deliver-the-vs-code-preview-and-highlighting) | Complete | 13 min 40 s |
| [Export, compile and package](#e-export-compile-and-package-the-extension) | Complete | 14 min 22 s |
| [Build the static editor](#f-static-browser-editor-second-priority) | Complete | 4 min 48 s |

The total for the 47 chunks is **52 min 33 s**, including 5 min 16 s for A1
and A2 in the previous session. [Phase G](#phase-g-numbered-equations-and-mathematical-statements)
adds numbered equations, statements, proofs and links.

## FastMath 0.4.1

**Current download** — [FastMath 0.4.1](downloads/fastmath.vsix).
An indented display now accepts `{#eq:name}` on its own first indented line.
The [example](README.md#numbered-equations-and-statements) shows how to
reference several aligned rows with one number. The label stays outside
the formula. Both display styles share numbering, validation, navigation
and TeX export. The explicit-only option still disables indentation syntax.

All 155 tests passed. An isolated VS Code profile upgraded from 0.4.0
and exported a linked indented equation. The browser checks covered
local files and the Pages path. Two pdfLaTeX passes resolved the
reference to a multiline indented display at the end of a proof.

## FastMath 0.4.0

See the [authoring guide](README.md#numbered-equations-and-statements) and
[worked example](examples/references.fmmd). Statement names accept any
capitalization. Both previews show the same numbers, including forward
references. Activate a link with the mouse or keyboard. In the VS Code
source, **Go to Definition** jumps from a reference to its label.
Compilation remains an explicit action. No npm dependencies were added.

## FastMath 0.3.1

Added `limsup`, `liminf`, `log`, `ln`, `exp`, `det`, `rank`, `tr`, `ker`, `dim`,
`gcd` and `lcm` to both editors and TeX export. Like `sin`, each leaves the
next group untouched. `rank`, `tr` and `lcm` use `\operatorname` from the
existing `amsmath` package. The [symbol reference](SYMBOLS.md) now lists
311 spellings.

## FastMath 0.3.0
The [updated guide](README.md#functions-vectors-and-differentials) and
[generated reference](SYMBOLS.md) cover 299 spellings. Existing token IDs
are stable. No runtime or development dependencies were added.

- **Migration** — `sup` now always means `\sup`. Change the old standalone
  superset relation to `supset` for ⊃. The longer relations `sup=`, `sup!=`,
  `!sup` and `!sup=` keep their meanings.
- **Names and symbols** — Added `max`, `min`, `inf`, `argmax` and `argmin`.
  Like `sin` and `sup`, these take ordinary scripts and leave the next group
  alone. The two arg operators use `\operatorname*` with a thin space.
  `bf` consumes one group or an attached letter or digit, including `bf1`.
  `A^TT` typesets a small sans-serif transpose. `ii` prints a bold imaginary i.
- **Differentials** — `dd` and `ddd` work alone or with one attached letter.
  Only that letter is an argument for highlighting. `dd over ddx` gives
  `\frac{\mathrm{d}}{\mathrm{d}x}` without warnings. `ddd` adds a thin space
  before the d. `partial` and `part` both give `\partial`.
- **Grouping and layout** — A qualifier needs a recognized adjacent delimiter.
  `P(r, s)` now gives `P\left(r, s\right)`, preserving the separator after
  the comma. Four and eight spaces inside math work like one and two tabs.
  `--` exports `\rotatebox[origin=c]{90}{$|$}` and includes `graphicx` on demand.
  KaTeX uses a centered rule. Longer arrows still win.
- **Editing** — A final unmatched triple-space opener can extend to the
  physical end of the document. The shared parser keeps preview, coloring,
  diagnostics and export in sync, including CRLF positions and table cells.
  The VS Code grammar protects paired space-delimited formulas from Markdown
  emphasis. Parser-based styling also covers whitespace formulas that require
  document context, including the unfinished last line.

### Verification for 0.3.0

The original fixtures remain intact. [Reviewed differences](tests/expected-output.cjs)
include intermediate trees for partial spellings. The random comparison now
checks the exact changed tokens, grouping, argument binding and both LaTeX
outputs. [Vocabulary tests](tests/vocabulary.test.cjs) cover collisions with
arrows, `ddot`, `ddag`, `ddots` and the superset relations.

- Node 22.16.0 passed all 135 checks. The Node 18.18.2 stress run passed all
  135 with 50,000 seeded formulas and 20,000 partially typed documents.
- pdfLaTeX compiled 351 formulas in four fixtures with shell escape disabled
  and no missing characters or font warnings. Edge passed the preview and
  editor tests at three widths and all three local HTML entry points.
- Compared all 71 extension files in the VSIX with the local build and all
  66 assets in `site/` with the portable copy. The two HTML files use their
  own relative paths. No publishing or changes to the user's profile.
- VS Code 1.150.0 passed a fresh install and an upgrade from 0.2.1 in
  disposable profiles. One early bracket test timed out. The test now waits
  for the editor to confirm the cursor move before jumping. Both installation
  paths passed again, including all 11 native pairs, argument highlighting,
  Markdown emphasis, preview and manual export.
- With 200 formulas in 1,000 lines, 100 edits reached the preview in a
  median **29.3 ms**, **45.2 ms** at the 95th percentile and **53.5 ms**
  at most on the test machine. Only the 50 formula edits required typesetting.

## Phase G. Numbered equations and mathematical statements

The [original syntax notes](README.md#special-characters) suggested `Theorem`
and `Definition` with titles and `Proof … qed`. The implemented syntax keeps
these familiar names and uses explicit block boundaries. That lets authors
start an ordinary paragraph with “Theorem” or “Proof” and include multiple
Markdown paragraphs in a statement. Closing a proof supplies the square.

### Example document

```fmmd
By {@lem:square} and {@eq:expand} we obtain {@thm:bound}.

::: definition {#def:nonnegative} Nonnegative number
A real number $x$ is **nonnegative** if $x >= 0$.
:::

::: lemma {#lem:square}
For every real $x$, the square $x^2$ is nonnegative in the sense of {@def:nonnegative}.
:::

$$ {#eq:expand}
(a-b)^2 &= a^2 - 2 a b + b^2 //
&= a^2 + b^2 - 2 a b
$$

::: theorem {#thm:bound} A product bound
For real $a$ and $b$, we have $2 a b <= a^2 + b^2$.
:::

::: proof
Apply {@lem:square} to $a-b$. Substitute {@eq:expand} and add $2 a b$
to both sides.
:::

::: corollary {#cor:unit}
Taking $b = 1$ in {@thm:bound} gives $2 a <= a^2 + 1$.
:::

Equality holds in {@cor:unit} when $a = 1$.
```

The opening sentence reads “By **Lemma 2** and **Equation (1)** we
obtain **Theorem 3**.” Each bold phrase here represents a single clickable
link. The first statement is **Definition 1 (Nonnegative number)**. The
proof ends with □ and the next heading is **Corollary 4**.

### Authoring rules

| Construct | Source | Numbering and links |
| --- | --- | --- |
| Equation | Open with `$$ {#eq:expand}` and close with `$$`, or put `{#eq:expand}` alone on the first line of an indented display. | One right-aligned number per labeled display, including all rows joined with `//`. Use separate blocks to number rows individually. |
| Definition | `::: definition {#def:name} Optional title` | Upright body. Refer with `{@def:name}`. |
| Theorem | `::: theorem {#thm:name} Optional title` | Emphasized body. Refer with `{@thm:name}`. |
| Lemma | `::: lemma {#lem:name} Optional title` | Same style as a theorem. Refer with `{@lem:name}`. |
| Corollary | `::: corollary {#cor:name} Optional title` | Same style as a theorem. Refer with `{@cor:name}`. |
| Proof | `::: proof`, body, then `:::` | Unnumbered, no label, automatic open square. A proof can contain links to other targets. |

- Keep unlabeled dollar displays and indented displays unnumbered. The
  optional first-line label is outside formula syntax. A labeled display
  still supports `&`, `//`, matrices and the existing grouping conventions.
- The four statement types share a document-wide counter in reading order.
  Equations have a separate counter. Both start at 1 and continue across
  headings. A statement may omit the title, the label or both. Unlabeled
  statements still take a number. Only explicit labels are reference targets.
- Use a top-level opener and a line containing only `:::` as the closer.
  `::: Definition`, `::: definition` and `::: DEFINITION` are equivalent.
  This applies to every statement type and to proofs. Titles are plain
  text. The body accepts Markdown, code, lists, paragraphs and displays.
  Put proofs after their statements. A new opener interrupts an unfinished
  block. A `:::` inside fenced code or a display cannot close the surrounding
  block.
- Use case-sensitive keys of the form `kind:name`. Require the matching
  prefix from the table and let the name match `[A-Za-z][A-Za-z0-9.-]*`.
  References work before and after the target, including in another
  statement, a caption-like paragraph or a table cell. Use `\{@eq:expand}`
  for literal text. Leave code, math, link destinations and existing links
  alone. This avoids ambiguity with Markdown's square-bracket links.
- Report incomplete fences, duplicate keys, wrong prefixes, proof labels
  and unresolved references at the authored ranges. Keep an unfinished
  opener literal so it cannot hide later sections. Show an unresolved or
  ambiguous reference as its original text. Suppress ambiguous anchors
  and TeX labels so no link silently leads to the wrong statement.

### Implementation

1. [Display parsing](src/document/display.ts) keeps labels outside formula
   input. [Statement parsing](src/document/statements.ts) pairs top-level
   markers after Markdown has protected code and math. Delimiters, labels,
   titles and bodies retain their original UTF-16 ranges, including CRLF.
2. [Numbering](src/document/numbering.ts) assigns both counters and indexes
   labels before resolving references. Only validated, unique keys can
   supply IDs or TeX labels. The shared document snapshot also powers
   semantic highlighting, diagnostics and Go to Definition.
3. [Preview rendering](src/preview/render.ts) places the number outside the
   scrolling formula and builds headings from text nodes. The webview and
   browser handle links locally, moving focus to the target. Numbers are
   part of the block cache key. The separate KaTeX cache reuses unchanged
   formula bodies even when every number changes.
4. [TeX export](src/export/tex.ts) wraps labeled displays in `equation`,
   preserving `aligned` and `gathered`. `amsthm` shares the `theorem` counter
   with `lemma`, `corollary` and `definition`. Escaped titles are grouped
   inside optional arguments. Each reference uses one `\hyperref` containing
   `\ref*`. An outer `\mbox` keeps the name and number on one line.
5. The proof environment supplies one open square. A final unnumbered
   display uses `\qedhere`. Lists and numbered displays get the square on
   a separate line. Both HTML previews mirror that placement. The local
   test runs pdfLaTeX twice for labeled documents. Workshop's chosen recipe
   controls reruns during ordinary use.

### Phase G verification on 2026-12-14

All six chunks are complete. Elapsed time was about **19 minutes** within
the 90-minute limit. The individual times are rounded to the nearest half
minute and include local checks. The original estimates totaled 105 minutes.

| Chunk | Estimate | Approx. elapsed | Verified result |
| --- | ---: | ---: | --- |
| G1 ✓ | 15 min | 3 min | Labeled displays, escapes, table cells, links and exact source ranges. |
| G2 ✓ | 20 min | 1 min 30 s | Five case-insensitive block names, plain titles, Markdown bodies and recovery from incomplete fences. |
| G3 ✓ | 15 min | 1 min 30 s | Separate counters, forward links, edits, duplicate labels, invalid names and proof restrictions. |
| G4 ✓ | 20 min | 4 min | Both previews, local focus, source highlighting, Go to Definition, narrow screens and cached math after renumbering. |
| G5 ✓ | 20 min | 3 min | Two-pass TeX export, five PDF destinations and one square per proof. |
| G6 ✓ | 15 min | 6 min | README, example, stress tests, benchmarks, static editor, clean VSIX installation and upgrade from 0.3.1. |

- Node 22.16.0 passed 152 tests. The Node 18.18.2 stress run passed the
  same suite with 50,000 formulas and 20,000 partially typed documents.
  [Numbering tests](tests/numbering.test.cjs) cover all 705 prefixes of the
  worked example. An additional local check exercised 20,000 mixtures of
  incomplete fences, labels, links, Markdown and math.
- In VS Code 1.150.0, the installed VSIX navigated to all five targets,
  reported both broken links during an unsaved rename, cleared them on
  undo and exported eight references only on request. Both installation
  paths used isolated profiles without Workshop. All 72 extension files
  matched the build, including the new example.
- Both 1,000-line benchmarks used 200 formulas and 100 measured edits
  on an Intel Core i7-1260P. The original workload measured 32.1 ms median
  and 37.8 ms at the 95th percentile. With 200 linked lemmas the median
  was 23.9 ms and the 95th percentile was 37.8 ms. Both stayed below the
  100 ms target and only the 50 formula edits triggered new typesetting.
- Edge passed the local-file checks and the simulated Pages path at
  1366, 390 and 320 pixels. Tab and Enter moved focus to a statement
  and an equation. A long equation scrolled independently of its number.
  Checked all 66 site assets against the portable build.
- pdfLaTeX compiled six fixtures with 367 formulas and shell escape
  disabled. The two labeled fixtures resolved on the second pass. Verified
  the five named destinations and inspected the PDFs for unbroken links
  and a single square after prose, lists, single and multiline displays,
  and a numbered display. No missing characters or font warnings appeared.

## FastMath 0.2.1 delimiter sizes

The 0.2.0 and 0.2.1 work took **40 min 15 s** together through package verification
and cleanup on 2026-12-14. This is separate from the original A–F timings.

The [README examples](README.md#keeping-the-letters-l-and-r) explain how
`l ( r )` preserves both letters with automatic parentheses, `§(` gives
a single plain parenthesis, and `l §( r §)` exports literally as `l(r)`.

- Added `big`, `Big`, `bigg` and `Bigg` to [symbols.ts](src/parser/symbols.ts).
  They follow the original 280 token IDs. [SYMBOLS.md](SYMBOLS.md) now lists
  284 spellings. A prefix requires a complete attached delimiter. Longer
  words, spaces, relations, arrows and matrix openers retain their meanings.
- Size belongs to one delimiter. `big(` works by itself. `big(x big)` emits
  `\big(x\big)` and groups the contents for argument binding. Bare parentheses
  remain automatic. In `big(x)` the closing `\right)` needs an invisible
  partner, so the full output is `\left.\big(x\right)`. Escaping that closer
  gives `big(x§)` → `\big(x)`. Single and double bars with a size stay neutral.
- Both editors color the prefix. VS Code highlights the full paired
  delimiters. KaTeX displays double square brackets at their natural size,
  retaining invisible partners for mixed automatic and fixed delimiters.
  The export keeps the size commands. [Delimiter tests](tests/delimiters.test.cjs)
  cover the four sizes, escaped brackets, mixed pairs, argument ranges and
  compatibility with neighboring syntax.
- Node 22.16.0 passed 127 checks. The Node 18.18.2 stress run passed all 127
  with 50,000 generated formulas and 20,000 partially typed documents. Light+
  and Dark+ gave all visible symbols a distinct foreground from prose. Edge
  verified the updated local pages and project subpath at the three widths.
  pdfLaTeX compiled 331 formulas without font warnings or missing characters.
  A separate simulation of a missing `bboldx` definition produced a warning
  and a complete PDF with bold digits.
- Delayed navigation checks caught a semantic color splitting the first
  letter from `l||` and `l<`. Keep native multi-character delimiters together
  in both the grammar and semantic highlighting. The VS Code host verifies
  all 11 native pairs after semantic colors have loaded.
- Verified a clean VSIX installation and upgrades from both 0.1.0 and
  0.2.0 to 0.2.1 without uninstalling. Each disposable profile exercised
  the installed grammar, arguments, preview, export and missing Workshop.
  Compared all 70 packaged content files with the build and the tracked web
  assets with `dist/web/`. No publishing or user-profile changes were made.

## FastMath 0.2.0 follow-up

The changes below supersede the matching parts of the original A–F implementation
record. The parser, browser editor and VS Code extension share the same formula
tree and source offsets. No new npm dependencies were added.

### Grouping decisions

| Input | Current LaTeX | Decision |
| --- | --- | --- |
| `a over sqrt b` | `\frac{a}{\sqrt{b}}` | Complete a bare prefix command before handing it to the caller. |
| `sqrt sqrt x` | `\sqrt{\sqrt{x}}` | The inner root takes x. |
| `a over root 3 sqrt b+c` | `\frac{a}{\sqrt[3]{\sqrt{b+c}}}` | Complete both slots in order. Spaces still determine the extent of the last run. |
| `sqrt sin x` | `\sqrt{\sin}x` | Named functions print a name and consume nothing. Use `sqrt [sin x]` for both. |
| `[x+y]^2` | `x+y^{2}` | Preserve existing invisible grouping. Write `(x+y)^2` to print parentheses. |
| `x^2_i` and `x_i^2` | `x_{i}^{2}` | Both scripts share a base. A repeated slot starts a new pair on the result. |
| `sum a to b to c of d` | `\sum_{a}^{b to c}d` | The first `to` separates the bounds. Keep later occurrences in the upper bound. |
| `sum a + sum of c` | `\sum a+\sum c` | The inner sum claims `of`. Neither operator has a bound to consume. |
| `l\|\|x r\|\|` | `\left\lVert x\right\rVert` | Choose one delimiter per side. Unqualified and middle double bars use `\Vert`. |
| `bb [1]` | `\mathbbm{1}` | Look through invisible groups. Keep `\mathbb` for mixed content and visible parentheses. |

[Argument binding](src/parser/arguments.ts) uses one cursor per list. Recursion
for an unfilled prefix takes arguments from that list. Brackets and whitespace
runs keep their own boundaries. For instance, `sqrt [sqrt] x` still diagnoses the
missing inner argument. [Emission](src/parser/latex.ts) keeps source order in the
tree for editing and emits paired scripts in subscript-first order.

### Editing and output

- [Language configuration](language-configuration.json) supplies native bracket
  navigation and colors for visible, invisible and multi-character pairs. The
  grammar keeps delimiters such as `[:` together. The document highlight provider
  also looks up actual bracket partners, including mixed endpoints like `l[0,1 r)`.
- [Argument highlights](src/document/matching.ts) use the bound tree, including
  nested prefixes, both infix arguments, attached letters, bounds, quotes and
  escapes. Omit missing slots, synthetic delimiters and Markdown line prefixes.
  `sin` and `cos` receive syntax colors only. VS Code's occurrence highlight
  settings control automatic highlighting.
- [Syntax categories](src/document/highlighting.ts) feed semantic tokens, the
  generated TextMate grammar and the browser. Operators, relations, arrows and
  large operators use the same colored scope as `over`. Constants and symbols
  have a separate category. Themes determine the final colors.
- [Browser highlighting](src/web/syntax.ts) colors the existing line-number
  mirror with text nodes and spans. The native textarea handles selection,
  caret, keyboard input and accessibility. Forced colors use the plain textarea.
  Rebuilt the tracked `site/` bundle. The [README](README.md#aligned-display-formulas-and-matrices)
  shows how to align equations at `&` with `//` row breaks. Rebuilt [SYMBOLS.md](SYMBOLS.md).
- Preview, **Export to .tex** and **Export & Compile** have three direct title
  actions. Removed the picker, stored mode and context key. Both exports retain
  source, overwrite and trust checks. Only the compile action requests a build.
- Both KaTeX previews locally alias `\mathbbm` to `\mathbf` because KaTeX's
  `\mathbb` digits look ordinary. Exported formulas retain `\mathbbm`. Testing
  all ten digits revealed missing glyphs for 0 and 3–9 in `bbm`. Documents
  using only 1 and 2 still load `bbm`. For the other digits the
  [preamble](src/export/preamble.ts) binds `\mathbbm` to the `bboldx` font,
  preserving the regular `\mathbb` alphabet. If the font definition is missing,
  TeX warns and prints bold digits. Raw TeX may need additional packages.

### Verification

- The original fixtures and legacy scripts remain unchanged. Eight fixed typing
  prefixes have explicit [expected output changes](tests/expected-output.cjs).
  The seeded tests compare every token and group, restrict changed cases to
  the reviewed features and check the exact differences by count and digest.
  Use `FASTMATH_SHOW_CHANGES=1` to inspect differences before updating expectations.
- All 123 Node tests passed with `FASTMATH_STRESS=1`, including 50,000 generated
  formulas and 20,000 partially typed documents. The latter also check selection
  ranges. [Highlight tests](tests/highlighting.test.cjs) cover all 280 spellings
  and every one of the 38 argument-taking patterns. The installed Light+ and
  Dark+ themes gave every visible spelling a non-default fallback color.
- VS Code 1.150.0 verified bracket jumps, consumed arguments, semantic operators,
  unsaved changes, diagnostics and the command guards. The 100-edit benchmark
  on the original machine measured 41–76 ms at p95 across three runs. The
  last run, alongside browser tests, measured 46 ms median and 333 ms maximum.
- LaTeX Workshop 10.20.1 built the requested file with another root open,
  honored its own automatic build settings and left the export intact with
  a missing engine. pdfLaTeX compiled the sample, grouping examples and
  vocabulary document (313 formulas) with no missing glyphs or font warnings.
- Edge passed the narrow preview, three local file URLs and the project
  subpath at 1366×800, 390×844 and 320×640. Checks include exact source text,
  reclassification after fence edits, scrolling and wrapping, safe literal HTML,
  KaTeX, error recovery and download fidelity.
- Tested a fresh 0.2.0 install and an in-place update from 0.1.0 using
  `npm run test:host -- --vsix --upgrade-from path/to/previous.vsix`.
  Both ran in separate disposable VS Code profiles without Workshop.

## Parser behavior for review

The following legacy conventions remain unchanged after the 0.2.0 review.

| Input | Current LaTeX | Review point |
| --- | --- | --- |
| `l[xr]` | `\left[xr}` | The word `xr` consumes the closing qualifier. The ordinary group closer leaves mismatched TeX. Use `l[x r]`. |
| `sum i=1 "to" n "of" x` | `\sum_{i=1}^{n}x` | Quoted markers still bind limits. |
| `sum i=1 to n i^2` | `\sum_{i=1}^{n i^{2}}` | Without `of`, the summand becomes part of the upper bound. |
| `x^ 2+1` | `x^{}2+1` | A space on one side of the operator leaves its exponent empty. Use `x^2+1` or `x^[2+1]`. |
| `hatx^2` | `\hat{x}^{2}` | An attached letter completes the accent. With a space, `hat x^2` yields `\hat{x^{2}}`. |
| `\frac{a}{b}` | `\frac\left\{a\right\}\left\{b\right\}` | Direct commands pass through, but their braces are parsed. Use `\frac[a][b]`. |

Two other conventions are intentional in the original syntax. Tabs produce
spacing commands, so a tab immediately after `sqrt` can become its argument.
The pairs `epsilon` and `varepsilon`, and `phi` and `varphi`, exchange the
corresponding TeX command names.

## Original implementation on 2026-12-14

- A3 and A4 cover all 280 spellings in both output modes, with 56 detailed
  fixtures. A clean install, strict type check, build and Node tests passed.
- B1–B9 moved the formula parser to strict TypeScript. The original scripts live in
  [tests/legacy](tests/legacy) for differential testing only. Both implementations
  agreed on every recorded input, its typing prefixes and 5,000 cases from seed
  `0xf45a71`. A failing nested-bound case (`sqrt sum i to n of k`) was fixed
  before switching. The duplicate delimiters were preserved for comparison
  until the 0.2.0 review.
- C1 selected `@lezer/markdown` 1.8.3. The nested list, fenced code and inline
  extension trial retained offsets, including math inside a link label. Its
  table rule split `$x |-> y$` across cells and missing references were parsed
  as links. The document layer protects formula pipes and preserves the
  brackets around unresolved references.
  The two transitive packages are `@lezer/common` and `@lezer/highlight`.
  Together the three unbundled JavaScript modules occupy about 201 KiB.
- C2–C9 added the shared document parser, dollar and whitespace delimiters,
  explicit-only mode, original UTF-16 offsets, table pipe protection, display
  wrappers and recoverable diagnostics. The [example proof](examples/squares.fmmd)
  and README snippets pass the mixed-document tests. All 95 checks at this stage passed.
- D1–D12 delivered a bundled side-by-side VS Code preview, incremental DOM
  updates, Markdown and math highlighting and source diagnostics. The real
  VS Code 1.150.0 test host verified unsaved edits, undo, switching documents,
  warning locations and correction. A 375 px Edge test confirmed literal HTML,
  nested lists, tables and recovery from unsupported formulas. TextMate scopes
  were checked with the installed light and dark themes. Renaming to `.md` disabled the
  FastMath commands in the host.
- KaTeX 0.19.1 rendered 274 of 280 original token examples directly. The preview
  uses `\middle` for `\midd`, fixed-size double brackets and the same dotted
  unions as the TeX preamble, giving **279 of 280** after the final review.
  The remaining `lims` example needs a preceding operator. Numeric `\mathbbm`
  originally produced a preview warning, addressed in 0.2.0.
- D9 measured 52 ms at the 95th percentile from update to paint acknowledgement.
  With diagnostics enabled, a second run timed the entire edit request through
  the webview's second animation frame. On an i7-1260P, 100 edits after five
  warm-ups in a 1,000-line file with 200 formulas took 32 ms median, 40 ms
  at p95 and 358 ms maximum. Fifty edits reused cached math and fifty typeset
  one new formula each. The final clean-build run measured **32 ms median,
  44 ms at p95 and 483 ms maximum**. The percentile target was met, with
  occasional slower edits. The benchmark includes VS Code and browser
  scheduling. It does not isolate a cause for the slowest edit.
  Run `npm run test:host -- --bench` to repeat.
- E1–E4 added standalone TeX export, text escaping, code, tables, links,
  formula wrappers and conditional font packages. The sample and vocabulary
  documents compiled with TeX Live 2023 pdfLaTeX, with shell escape disabled.
  The vocabulary test covers all 280 commands and fails on missing glyphs
  or font warnings. It caught the default script font dropping lowercase letters.
- E5–E7 added the two title actions, per-document mode picker, overwrite
  prompts, dirty target protection and trusted workspace build checks.
  The VS Code test host confirmed an explicit export included unsaved text
  without saving the source. Save and mode changes wrote no TeX file.
  A test double verified focus, trust and missing Workshop behavior.
- E8–E9 tested LaTeX Workshop 10.20.1 with a second standalone root open.
  Only the requested PDF appeared. Changing a watched output separately
  rebuilt it with `onFileChange` and left it alone with `never`. An unavailable
  test engine left the TeX intact. Test settings applied to a disposable
  profile only. The 17-formula sample rendered without errors in the host.
  The Edge preview and Workshop PDF agreed on the two different radical
  groupings, title, numbered proof, quote, table, literal code and matrix.
  The test recipe used pdfLaTeX with shell escape disabled, T1 font encoding,
  `amsmath` and `amssymb`.
- E10 packaged the extension with local fonts, licenses, grammar and webview
  bundles. The distributable now lives in [downloads/fastmath.vsix](downloads/fastmath.vsix).
  A fresh VS Code profile loaded the installed
  copy without Workshop, reported an unsupported command, cleared the warning
  and exported on request. The source checkout was excluded from activation.
- F1–F3 built `dist/web/`. The standalone editor loads the example, handles
  unsaved changes and offers local source and TeX downloads. Headless Edge
  loaded it under `/fastmath/` at 1366×800, 390×844 and 320×640. Tests checked
  focus, overflow, the local fonts, error recovery, UTF-8 BOM and CRLF round
  trips, the save shortcut and equality with the same TeX exporter used by
  VS Code. No website or extension was published.

### Timing method

Each row measures elapsed time from the previous checkpoint through that
chunk's focused checks. The estimates reflect what was expected when work
on each chunk started. The TypeScript port took under six minutes, so the
remaining estimates were reduced to 4–10 minutes apiece starting with C1.
Timings apply to this machine and repository. Packaging used a temporary
Node 22.16.0 and VSCE 3.6.2 installation. These tools are outside the runtime
dependency tree.

## Design

| Decision | Recommendation |
| --- | --- |
| File type | Use `notes.fmmd` for FastMath Markdown, with VS Code language ID `fastmath`. |
| Markdown | Start with CommonMark and add GitHub-style pipe tables. Keep Markdown headings, lists, links and code. |
| Math | Support both dollar delimiters and whitespace shortcuts. Give ambiguous documents an explicit-only mode. |
| Parser | Port to strict TypeScript in small steps. Require compatibility with the original JavaScript before switching over. |
| Preview | Render formulas locally with KaTeX. Update the open preview from unsaved edits. |
| Export | Provide **Export to .tex** and **Export & Compile** as separate buttons beside Preview. |

### Why `.fmmd`

[GitHub renders `.mmd` as Mermaid](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files#displaying-mermaid-files),
and [Mathpix Markdown](https://mathpix.com/docs/mathpix-markdown/how-to-mmd-vscode)
already uses it in VS Code. The shorter `.fmd` also has an existing use for
[Ansys FM databases](https://ansyshelp.ansys.com/public/Views/Secured/corp/v242/en/discovery/UDA/user_manual/general/topics/c_settings_file.html).
I found no comparable conflict for `.fmmd`. It adds two letters to `.md`.
Register only `.fmmd` and leave `.md`, `.mmd` and `.tex` associations alone.

## Document syntax

The following two inputs produce the same paragraph and display formula.
The second example contains literal spaces.

```text
# Squares

For $x in RR$ we have

$$
x^2 >= 0
$$

This also holds for zero.
```

```text
# Squares

For   x in RR   we have

  x^2 >= 0

This also holds for zero.
```

### Boundaries and precedence

1. **Protect Markdown structure.** Keep fenced code, inline code, link destinations,
   autolinks and raw HTML tags literal with respect to math. Respect list and quote
   structure before interpreting indentation. Allow inline math in headings, ordinary
   prose, link labels and [table cells](https://github.github.com/gfm/#tables-extension-).
   Identify math before splitting cells so `$x |-> x^2$` stays in one column.
2. **Explicit display math.** Accept `$$x^2$$` on a line by itself or paired `$$`
   lines surrounding a block. Allow these inside lists and quotes after removing
   their Markdown prefixes. Allow adjacent prose. Treat an unmatched
   opener as literal text so it cannot hide later sections.
3. **Indented display math.** At the top level, recognize a run of nonblank lines
   each starting with at least two ASCII spaces or a tab. Require a blank or
   whitespace-only line on each side, counting file boundaries. Strip one prefix
   of two spaces or one tab per line. Preserve the remaining input, including tabs.
   If a line lacks the prefix or the block is a Markdown heading, list, quote,
   table or fence, let Markdown handle the block. Use `$$` to resolve ambiguity.
4. **Inline dollars.** Pair single unescaped `$` signs on one line. Require nonblank
   content, no whitespace just inside the pair and no digit immediately after the
   closing dollar. Thus `$5 and $10` stays prose. Use `\$` for a literal dollar.
5. **Inline spaces.** Pair runs of exactly three ASCII spaces within one line of
   prose. Require text on both outer sides and nonempty content. Preserve normal
   word spacing around the result, with no added gap before closing punctuation.
   Leave longer runs outside formulas and indentation to Markdown's block rules.
   At the physical end of a file, allow a closing triple without following
   prose or omit it entirely. A newline, paragraph end or table separator
   cannot supply the missing closer. Use dollars to end a line with math
   before a newline. Explicit math takes precedence and delimiters
   inside a recognized formula never start nested math.

**How this affects Markdown.** CommonMark permits up to three leading spaces
in many blocks. [Four spaces](https://spec.commonmark.org/0.31.2/#indented-code-blocks)
or a [leading tab](https://spec.commonmark.org/0.31.2/#tabs) can start indented code.
Blank lines alone cannot disambiguate these cases. Also, [two or more trailing spaces](https://spec.commonmark.org/0.31.2/#hard-line-breaks)
can create a hard break. The shortcuts deliberately give eligible isolated
blocks to math in `.fmmd` files. Indented prose and aligned columns can also look like
math. Use fenced code for literal blocks. For imported Markdown, use a first-line
`<!-- fastmath explicit -->` directive to disable both whitespace shortcuts and
restore ordinary indentation throughout that file. Omit the directive from preview
and export. Storing this choice in the source keeps all three consumers consistent.

### Formula compatibility and escaping

Check the [parser](src/parser/parser.ts) and [symbol table](src/parser/symbols.ts)
against the [frozen JavaScript](tests/legacy/). The [README](README.md) contains tentative ideas.
Keep the standalone `parseMath` behavior outside the reviewed release changes,
including its `$` escape, both spacing modes and recovery from incomplete input.

Use **`§` as the one-character escape in document formulas**. It is absent from
the current token table and leaves backslashes available for direct TeX commands.
For example, `$a§*b$` passes the equivalent of `a$*b` to the old parser and yields
`a*b`. Ordinary `$a*b$` yields `a\cdot b`. Recognize escapes during scanning, skip
quoted strings and preserve direct TeX such as `\$`. Use `§` in all document math
forms. Also accept the legacy `$` escape inside a multiline `$$` block, where a
single dollar cannot end the block. Test both spellings. Never rewrite prose.

The document layer supplies the display environment. Keep newlines as formula
whitespace, `//` as an explicit row break and `&` as alignment. Use `aligned` for
top-level alignment and `gathered` for multiple unaligned rows. Ignore separators
inside matrices, cases, strings and escapes when deciding on a wrapper.

These examples were checked against the original JavaScript with default spacing.

| Formula input | Expected LaTeX |
| --- | --- |
| `sqrt x+1` | `\sqrt{x+1}` |
| `sqrt x + 1` | `\sqrt{x}+1` |
| `sqrt [x + 1]` | `\sqrt{x+1}` |
| `a over b+c` | `\frac{a}{b+c}` |
| `a over b + c` | `\frac{a}{b}+c` |
| `sum i=1 to n of i^2` | `\sum_{i=1}^{n}i^{2}` |
| `[: 1 & 0 // 0 & 1 :]` | `\begin{matrix}1&0\\0&1\end{matrix}` |
| `a over` | `\frac{a}{}` |
| `(x` | `\left(x\right.` |

## Architecture and maintenance

Keep one TypeScript project. The following directories describe responsibilities,
with no separate npm packages or services required.

| Area | Responsibility |
| --- | --- |
| `src/parser/` | Pure formula tokenizer, grouping, argument binding and LaTeX generation. Expose `parseMath` and `parseFormula` with tokens and intermediate trees. The document layer adds diagnostics. |
| `src/document/` | Parse Markdown and math boundaries once per source version. Retain the bound formula tree, authored ranges and syntax categories for matching and highlighting. |
| `src/preview/` | Turn document nodes into HTML elements and render math. Share this code and its styles between the webview and browser. |
| `src/export/` | Convert the same document tree into a complete LaTeX string on request. Keep output-specific macros and package choices here. |
| `src/extension/` | Own the VS Code commands, preview panel, document cache, highlighting, file writes and optional Workshop integration. |
| `src/web/` | Provide a textarea, preview and local file controls for the static site. |

Keep half-open UTF-16 ranges `[start, end)` in original source coordinates. Record
offsets through CRLF handling, removed prefixes and escapes. Preserve lexical tokens
before grouping or argument binding mutates them. Zero-width recovery nodes should
never color real text. The parser's `inline` flag controls grouping in LaTeX and is
independent of inline versus display mode in the document.

### Dependencies

- The two direct runtime libraries are [Lezer Markdown](https://github.com/lezer-parser/markdown)
  and KaTeX. The document layer uses Lezer's source positions, block and inline
  hooks and table extension. It handles unresolved references and pipes inside
  table cells. Keep the example tests in place when changing parser versions.
- Bundle [KaTeX](https://katex.org/docs/api), CSS and fonts locally. Test generated
  commands against its [support table](https://katex.org/docs/support_table).
  Keep compatibility mappings separate from the formula parser. For instance, test
  `\middle` for `\midd` and check `\mathbbm`, `\llbracket` and custom commands explicitly.
  Show source and a local diagnostic when a faithful preview is unavailable.
- Use TypeScript, necessary type declarations, Node's built-in test runner and one
  build tool such as esbuild if needed for browser assets. Use native VS Code APIs
  and browser DOM APIs. Avoid a UI framework, language server, CDN and remote requests.
- Pin exact direct versions, keep the npm lockfile, install with `npm ci` and include
  redistribution notices. Review transitive packages and asset sizes before adopting
  a library. Revisit versions for relevant security fixes, host compatibility issues
  or a needed feature. Pinning cannot guarantee a maintenance-free installation.

## VS Code behavior

**Preview.** Open beside the source and follow its URI. Send versioned updates from
the editor buffer. Keep the webview alive while editing, replace changed blocks,
reuse unchanged formula renders and preserve scroll position. Discard stale updates.
Start with full document parsing and measure before adding incremental complexity.
Target a 95th percentile below **100 ms** from edit to visible update on a warm
1,000-line example with 200 formulas. Record the machine and measurement method.
No preview step should write a file, run a compiler or need a network connection.

Treat input as untrusted. Render Markdown text as text nodes, show raw HTML literally,
validate link schemes and block remote resources by default. Restrict the
[webview](https://code.visualstudio.com/api/extension-guides/webview) to bundled assets
with a content security policy. Use [KaTeX options](https://katex.org/docs/options)
with `trust: false`, bounded expansion and size, and isolated macros per formula.

**Highlighting.** Use a [TextMate grammar](https://code.visualstudio.com/api/language-extensions/syntax-highlight-guide)
scoped to FastMath with Markdown scopes for prose and a fallback for explicit math.
Add [semantic tokens](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide)
from the same source ranges as the preview. Map `sum`, `sqrt`, `over` and `>=`
to operators and `to` and `of` to keywords in bounds. Distinguish functions,
named symbols, variables, numbers, strings and escapes. Use theme styles and
keep heuristic whitespace matching out of the fallback grammar. Only highlight
arguments that appear in the bound tree.

### Export button and optional compilation

1. Show Preview, **Export to .tex** and **Export & Compile** in the
   [editor title](https://code.visualstudio.com/api/references/contribution-points#contributesmenus).
   The actions use consecutive positions `navigation@2.41` through `navigation@2.43`.
   Other extensions can contribute to the same group, and VS Code can move
   actions into the overflow menu in narrow editors. Select the requested action
   directly. There is no persistent compilation mode.
2. Check both the file suffix and language ID in the UI and command handlers.
   Convert a snapshot of unsaved text to a standalone sibling file, e.g.
   `notes.fmmd` → `notes.tex`. Confirm replacement of unrelated or externally
   modified files and protect unsaved edits in an open target. Abort cleanly on
   cancellation or write failure. Never export on open, edit, save or preview.
3. For **Export & Compile**, after a successful write in a
   [trusted workspace](https://code.visualstudio.com/api/extension-guides/workspace-trust),
   check for `James-Yu.latex-workshop`. Open the generated standalone file, verify
   the active URI and invoke `latex-workshop.build` once. Its
   [command registration](https://github.com/James-Yu/LaTeX-Workshop/blob/master/src/main.ts)
   forwards no target URI. Test [root selection](https://github.com/James-Yu/LaTeX-Workshop/wiki/Compile#multi-file-projects)
   with another TeX project open. If targeting is unreliable, leave the file ready
   for a manual build. Report export and build request separately. Keep the export
   if Workshop is missing or fails. Never fall back to a shell command.
4. Workshop's [automatic builds](https://github.com/James-Yu/LaTeX-Workshop/wiki/Compile)
   can react independently to a watched `.tex` file changing. Explain this before
   overwriting a potentially watched file with auto-build enabled. Offer another
   destination or cancellation. Document `latex-workshop.latex.autoBuild.run` set
   to `never` for strictly manual builds. Never change the user's Workshop settings.
5. The tested Workshop version can save all dirty files while preparing its
   build. Confirm before handing off when editors have unsaved changes.
   Declining leaves the exported file in place.

## Work breakdown

Work through each group in order unless a dependency is stated. The minutes
include the change, focused tests and a brief note of the result. **Stop each
chunk at 90 minutes.** If the estimate no longer fits, split out a smaller tested
change and record a follow-up before continuing. A trial ends with evidence and
a decision. Completed rows retain their last estimates for comparison.

### A. Capture the current behavior

**Measured on 2026-12-14** — A1 took 1 min 54 s and A2 took 3 min 22 s.
Together they took **5 min 16 s** from the start of the session through the final
passing test run, excluding the subsequent plan update. The original combined
estimate was 90 minutes.

The initial [reference suite](tests/reference.test.cjs) passed all 55 tests on Node 18.18.2.
It checked 16 hand-verified examples and the first [37 recorded formulas](tests/reference.json)
across three parser stages and both spacing modes. The fixtures reproduced in
reverse order. Deliberate in-memory changes to each stage and output were detected.
See [AGENTS.md](AGENTS.md#parser-checks) for the test and recording commands.

| ID | Estimate (min) | Actual | Work | Done when |
| --- | ---: | ---: | --- | --- |
| A1 ✓ | 30 | 1 min 54 s | Load the current scripts in one Node VM context. | The harness initializes once, reports 280 valid entries and runs all examples above. |
| A2 ✓ | 60 | 3 min 22 s | Save expected outputs for both spacing modes and a normalized view of tokens, groups, arguments and ranges. | Fixtures distinguish grouping, invisible brackets, attached arguments and script order. |
| A3 ✓ | 30 | 1 min 9 s | Generate examples by token category and add hand-picked exceptions. | Every symbol has a case or documented reason for exclusion. Include escapes, quotes, tabs, direct TeX, bounds, matrices and partial input. |
| A4 ✓ | 45 | 46 s | Set up strict TypeScript, reproducible builds and Node tests. | A clean install can type-check, build and run the reference tests without VS Code or TeX. |

### B. Port the formula parser

Keep the JavaScript available as a reference throughout B. Use named helpers,
typed node variants and a short comment for each parsing pass. Explain why unusual
rules exist and give input/output examples beside them. Compare each pass with its
reference fixtures before moving on. Separate intentional bug fixes from the port.

| ID | Estimate (min) | Actual | Work | Done when |
| --- | ---: | ---: | --- | --- |
| B1 ✓ | 60 | 45 s | Type the symbol definitions, flags and lookup indexes. | Keys, argument templates, bracket pairs and reserved words agree with the reference. |
| B2 ✓ | 75 | 45 s | Port token matching, fallback strings and single-letter arguments. | Longest matches, token boundaries, escapes, quoted text and direct TeX match the token fixtures. |
| B3 ✓ | 60 | 29 s | Port bracket qualification and whitespace tracking. | Explicit, implied and middle qualifiers and tab spacing preserve their ranges. |
| B4 ✓ | 75 | 39 s | Port whitespace grouping, recursive brackets and recovery. | The group trees agree on nested, empty and unbalanced cases. |
| B5 ✓ | 60 | 33 s | Port right-to-left `to` and `of` binding. | Sums, products and integrals with missing, nested and complete bounds match. |
| B6 ✓ | 60 | 37 s | Port ordinary argument binding and script grouping. | Prefix, infix, missing arguments and repeated scripts match, including `inline` flags. |
| B7 ✓ | 75 | 42 s | Port LaTeX emission and provide the compatibility entry point. | Both spacing modes match byte for byte, including computed mappings and safe token joins. |
| B8 ✓ | 60 | 24 s | Compare both implementations on the fixtures, their typing prefixes and seeded combinations. | Record the seed and first differing stage for every mismatch. Require identical grouping and LaTeX output before switching. |
| B9 ✓ | 45 | 59 s | Switch to TypeScript, keep the reference fixtures and review comments and public APIs. | One production parser remains. Tests still run independently. Update source links and the workflow in `AGENTS.md`. |

### C. Parse full documents

Start C1 and C2 once A is ready. Integrate the TypeScript parser after B9.

| ID | Estimate (min) | Actual | Work | Done when |
| --- | ---: | ---: | --- | --- |
| C1 ✓ | 4 | 52 s | Trial the Markdown library on nested lists, links, fences and a table containing a mapsto arrow. | Record source ranges, extension hooks, table behavior, dependency cost and any deviations from CommonMark. |
| C2 ✓ | 4 | 1 min 19 s | Define document nodes, line offsets and the explicit-only directive. | Tests round-trip slices after CRLF, emoji, removed prefixes and repeated identical text. |
| C3 ✓ | 6 | 54 s | Recognize inline dollars, quoted text and document escapes. | Test currency, escaped dollars, `§*`, unmatched delimiters and two formulas on one line. |
| C4 ✓ | 6 | 47 s | Recognize single-line and multiline `$$` displays. | Headings after an unfinished block remain visible. Explicit displays work inside lists and quotes. |
| C5 ✓ | 4 | 27 s | Add the three-space inline form. | Paired runs work beside punctuation. Other runs, hard breaks, code and URLs stay intact. |
| C6 ✓ | 6 | 28 s | Add isolated indented displays and the whitespace opt-out. | Test 1–5 spaces, tabs, whitespace-only separators, file boundaries, list continuations, fences and indented code in explicit mode. |
| C7 ✓ | 6 | 26 s | Integrate table parsing with math ranges. | Arrows, absolute values and escaped pipes inside cells preserve column counts. Test ordinary Markdown tables too. |
| C8 ✓ | 5 | 45 s | Attach formula results and diagnostics to document nodes. | Both example documents produce equivalent math. Nested matrix separators do not trigger outer alignment. |
| C9 ✓ | 4 | 41 s | Add mixed-document regression fixtures and document the approved syntax. | README examples parse, including a proof with a list, code sample, table and incomplete formula. |

### D. Deliver the VS Code preview and highlighting

| ID | Estimate (min) | Actual | Work | Done when |
| --- | ---: | ---: | --- | --- |
| D1 ✓ | 6 | 2 min 48 s | Register the language, command guards and development launch configuration. | The extension host offers FastMath actions only for `.fmmd`, including after rename or editor switch. |
| D2 ✓ | 5 | 36 s | Run representative generated formulas through locally bundled KaTeX. | Record supported, adaptable and unsupported commands. Include frequent patterns from [tex-results.md](tools/tex-analysis/tex-results.md). |
| D3 ✓ | 6 | 31 s | Implement the formula renderer, tested mappings and local error display. | Inline and display formulas work offline. A malformed or unsupported formula leaves siblings visible. |
| D4 ✓ | 6 | 1 min 30 s | Render paragraphs, headings, breaks, emphasis, links and code using DOM nodes. | Check escaping, link schemes, literal HTML and unresolved reference links. |
| D5 ✓ | 6 | 1 min 18 s | Render lists, quotes, tables, rules and image alternatives. | Nested content and math in cells render in a narrow pane without losing content. |
| D6 ✓ | 8 | 1 min 11 s | Connect a side-by-side webview to the shared renderer and packaged fonts. | Preview works offline under the content security policy. Closing the panel releases listeners. |
| D7 ✓ | 6 | 43 s | Send versioned editor changes and reject stale results. | Unsaved typing, undo, paste and rapid switching between two documents show the right revision. |
| D8 ✓ | 7 | 37 s | Patch changed blocks, cache formula renders and preserve scroll. | A one-character edit reuses unrelated formulas. Scrolling and caret position remain stable. |
| D9 ✓ | 5 | 46 s | Measure edit latency on the warm fixture and stress incomplete inputs. | Report the 95th percentile across at least 100 edits, cache hits and any missed target. Split out measured bottlenecks. |
| D10 ✓ | 5 | 1 min 14 s | Add the scoped Markdown and math TextMate grammar. | Inspect scopes in light and dark themes with semantic highlighting off. Ordinary Markdown stays unchanged. |
| D11 ✓ | 6 | 1 min 33 s | Emit semantic tokens from lexical ranges and argument context. | Both delimiter styles, nested groups and bounds have correct, nonoverlapping colors. Code samples receive no math tokens. |
| D12 ✓ | 6 | 53 s | Connect diagnostics to source positions and test theme contrast. | Correcting incomplete input clears the message. A preview error points to the right occurrence in the file. |

### E. Export, compile and package the extension

The pure exporter can start after C9. Its VS Code controls also need D1.

| ID | Estimate (min) | Actual | Work | Done when |
| --- | ---: | ---: | --- | --- |
| E1 ✓ | 6 | 54 s | Create the standalone document template, text escaping and math wrappers. | A golden file contains a preamble, document body, escaped prose and unchanged formula fragments. |
| E2 ✓ | 6 | 29 s | Translate headings, emphasis, links, lists, quotes, rules and breaks. | A nested sample preserves hierarchy and handles TeX-sensitive characters in text and URLs. |
| E3 ✓ | 6 | 22 s | Translate code spans, fenced blocks, tables and image alternatives. | Literal code stays literal. Table separators and math alignment coexist in one exported document. |
| E4 ✓ | 7 | 1 min 49 s | Check packages and define export equivalents for special commands. | Test `\midd`, number sets, double brackets, matrices and Unicode prose. Report unsupported output with source locations. |
| E5 ✓ | 6 | 47 s | Implement the original primary action and mode picker. | Selection alone wrote nothing. Superseded by the two direct export buttons in 0.2.0. |
| E6 ✓ | 7 | 3 min 36 s | Write the current snapshot with overwrite checks and cancellation. | Test fresh, modified, dirty, read-only and alternate targets. No failed write proceeds to a build. |
| E7 ✓ | 6 | 33 s | Add the optional Workshop adapter and trust checks. | A test double observes one command for an explicit successful build request and zero for other actions, missing Workshop or lost focus. |
| E8 ✓ | 10 | 2 min 12 s | Verify target selection and auto-build behavior in a real extension host. | Try two TeX roots, auto-build on and off, and a missing toolchain. Record actual results and use manual fallback if targeting is uncertain. |
| E9 ✓ | 8 | 32 s | Compare the mixed-document preview and a PDF built through the button. | Verify formula grouping, tables, code and headings. Record the tested engine and packages or any unverified environment requirement. |
| E10 ✓ | 8 | 3 min 8 s | Package a local VSIX and update installation, syntax and troubleshooting notes. | A clean profile can preview and export offline without Workshop. Check bundled licenses and confirm no automatic writes. |

### F. Static browser editor, second priority

| ID | Estimate (min) | Actual | Work | Done when |
| --- | ---: | ---: | --- | --- |
| F1 ✓ | 6 | 2 min 18 s | Build a split textarea and preview using the shared document and rendering modules. | The same sample works from a static server without Node or VS Code APIs in the page. |
| F2 ✓ | 5 | 1 min 20 s | Add local open and download controls for `.fmmd` and explicit `.tex` export. | The browser round-trips the source locally and generates the same TeX as the extension. |
| F3 ✓ | 6 | 1 min 10 s | Check responsive layout, keyboard access and a GitHub Pages subpath. | A locally served build loads fonts and scripts under a project path. Document the publishing steps without deploying. |

## Release checks

The original release review tightened the Workshop save warning, tested actions after
focus changes, corrected handling of escaped dollars in whitespace math,
blank quoted lines, one-column tables and unresolved reference labels,
and checked both legacy script hashes against Git. Both hashes matched.
The rebuilt VSIX passed the isolated installation test.

The original 113 Node tests passed on 18.18.2 and
22.16.0. With `FASTMATH_STRESS=1`, 50,000 formulas from seed `0xeca3d9`
also matched every reference stage. Another 20,000 partially typed documents
from seed `3675201` produced valid ranges and exportable strings. These
checks cover parser compatibility and recovery, without claiming that every
partial expression will compile in TeX.

Repeat these checks before distributing a new build.

- **Parser compatibility** — Check frozen JavaScript results and the reviewed
  exceptions through 0.4.0. New document syntax remains outside the standalone formula API.
- **Editing** — Check the same mixed document in preview, highlighting and export.
  Meet the latency target, recover from partial formulas and leave unrelated files alone.
- **Explicit actions** — Verify no FastMath export or build on typing, saving, opening,
  switching editors or previewing. Verify export works independently of Workshop.
- **Distribution** — Install the local extension package and test the static site
  separately. Record missing external checks as pending. Leave Git history and
  publishing to the repository owner.
