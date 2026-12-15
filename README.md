# [Try FastMath in the online editor](https://m-ff-m.github.io/fastmath/)

**[Install the VS Code extension](#install-the-vs-code-extension)** · [Grouping and spacing](#grouping-and-spacing) · [Numbered equations and statements](#numbered-equations-and-statements) · [Symbol reference](SYMBOLS.md)

Write Markdown and math in the same `.fmmd` file. Type `$sqrt x+1$`, then
add spaces around `+`. The preview moves the 1 outside the square root.
Both editors preview as you type and can export a standalone LaTeX document.

## Math markup

Start with [the squares example](examples/squares.fmmd) or paste this into
the editor. Headings, lists, emphasis, links and quotes follow Markdown.
Pipe tables can contain formulas too.

```fmmd
# Squares

For $x in RR$ we have

$$
x^2 >= 0
$$
```

### Where a formula starts and ends

- **Inline math** uses single dollars on one line. Write `$x in RR$` without
  spaces just inside the delimiters. A digit immediately after the closing
  dollar prevents a match. Write `\$` for a dollar sign in prose.
- **Display math** uses `$$x^2 >= 0$$` on a line by itself or a pair of `$$`
  lines as above. Use this form inside lists and blockquotes.
- **Whitespace shortcuts** produce the same result below. Put exactly three
  spaces on each side of an inline formula, with prose or punctuation outside
  both runs. On the last line of the file, `For   x^2` already previews and
  exports the formula as you type. The end of the file can replace the closing
  three spaces. A newline ends this shortcut, so use `$x^2$` to keep a formula
  at the end of a line when you continue writing on the next one.
  For a display, indent every line
  with at least two spaces or one tab. Leave a blank line on each side.
  The beginning and end of the file also count as blank lines.

```fmmd
# Squares

For   x in RR   we have

  x^2 >= 0
```

An isolated indented block can take precedence over Markdown indented code.
Use backticks or fenced code blocks for literal examples. To turn off both
whitespace shortcuts, put `<!-- fastmath explicit -->` on the first line.

### Reading the symbols

The [complete symbol reference](SYMBOLS.md) gives input, type and generated
LaTeX for every spelling. The examples below show only the formula body.
For instance, type `$a over b$` to write a fraction in a paragraph.

| Formula | LaTeX | Meaning |
| --- | --- | --- |
| `x in RR` | `x\in\mathbb{R}` | A real number |
| `a*b` | `a\cdot b` | Multiplication |
| `a over b` | `\frac{a}{b}` | A stacked fraction |
| `root 3 [x + 1]` | `\sqrt[3]{x+1}` | A cube root |
| `n binom k` | `\binom{n}{k}` | A binomial coefficient |
| `alpha -> beta` | `\alpha\to\beta` | Greek letters and an arrow |

Spellings are case-sensitive. FastMath looks for the longest matching token,
so `*`, `**` and `***` have three different meanings. A keyword generally needs
a boundary between it and the next letter. For example, `sinx` stays a string
of letters, while `sin x` produces `\sin x`. Commands such as `hat`, `bb`
and `bf` accept a single attached letter or digit.

### Functions, vectors and differentials

Like `sin` and `cos`, the names `max`, `min`, `inf`, `sup`, `argmax` and
`argmin` print an operator without consuming the next group. Use an ordinary
subscript for a constraint. For instance, `argmax_[x in RR] f(x)` places
the constraint below “arg max” in a display.

The same rule applies to `limsup`, `liminf`, `log`, `ln`, `exp`, `det`,
`rank`, `tr` (trace), `ker`, `dim`, `gcd` and `lcm`. For example, write
`limsup_[n -> oo] a_n` for the limit superior of a sequence.

| Formula | LaTeX | Meaning |
| --- | --- | --- |
| `max_i` | `\max_{i}` | Maximum over i |
| `argmin_i` | `\operatorname*{arg\,min}_{i}` | Minimizing index |
| `sup A` | `\sup A` | Supremum of A |
| `A supset B` | `A\supset B` | A is a superset of B |
| `bf1` | `\mathbf{1}` | Bold digit |
| `bf [A + B]` | `\mathbf{A+B}` | Bold group |
| `A^TT` | `A^{{\scriptscriptstyle \mathsf{T}}}` | Transpose of A |
| `ii^2 = -1` | `\mathbf{i}^{2}=-1` | Imaginary unit |
| `dd over ddx` | `\frac{\mathrm{d}}{\mathrm{d}x}` | Derivative with respect to x |
| `int 0 to 1 of x^2 dddx` | `\int_{0}^{1}x^{2}\,\mathrm{d}x` | Thin space before the differential |
| `partial f` | `\partial f` | Partial derivative symbol, also written `part` |

**Upgrading from 0.2.x** — Replace standalone `sup` with `supset` wherever
you meant ⊃. The related spellings `sup=`, `sup!=`, `!sup` and `!sup=`
keep their previous meanings.

Both `dd` and `ddd` work alone. Each can take one immediately attached
letter, as in `ddx`. A space ends the command. In `dd x` the x is separate,
and `ddxy` stays a word. The existing `ddot` accent and `ddots` still work.

## Grouping and spacing

**Spaces decide how much of a formula a command consumes.** First find the
bracket pairs. At each level, short gaps split the formula into runs of adjacent
tokens. A bracketed expression stays together even if it contains spaces.
A command separated from its argument by a space can consume the whole next
run. Inside a run, a command takes the next token or bracketed group.

### Roots and fractions

In `a+b over c+d` the three runs are `a+b`, `over` and `c+d`. The fraction
takes the groups on either side. Adding spaces around both plus signs gives
seven runs. Now the two neighbors of `over` are just `b` and `c`.

| Formula | LaTeX | What gets grouped |
| --- | --- | --- |
| `sqrt x+1` | `\sqrt{x+1}` | The whole run goes under the root. |
| `sqrt x + 1` | `\sqrt{x}+1` | The root stops after x. |
| `sqrt [x + 1]` | `\sqrt{x+1}` | Square brackets keep the sum together. |
| `a+b over c+d` | `\frac{a+b}{c+d}` | Each side is a sum. |
| `a + b over c + d` | `a+\frac{b}{c}+d` | Only b and c belong to the fraction. |
| `[a + b] over [c + d]` | `\frac{a+b}{c+d}` | Explicit groups allow spaces inside both sums. |

Within a group, ordinary commands bind from left to right. A prefix command
such as `sqrt` takes a group on its right. An infix command such as `over`
uses the previous result on its left and the next group on its right.
When the next group is itself a prefix command, FastMath completes that
command first, taking its arguments from the same list. This works for
commands with two arguments, too. Brackets still set a hard boundary.

| Formula | LaTeX | How to read it |
| --- | --- | --- |
| `sqrt x over y` | `\frac{\sqrt{x}}{y}` | The numerator is a square root. |
| `sqrt [x over y]` | `\sqrt{\frac{x}{y}}` | The root covers the fraction. |
| `a over [sqrt b]` | `\frac{a}{\sqrt{b}}` | The denominator is a square root. |
| `a over sqrt b` | `\frac{a}{\sqrt{b}}` | The inner root takes b before the fraction takes its denominator. |
| `sqrt sqrt x` | `\sqrt{\sqrt{x}}` | The inner root consumes x. |
| `a over root 3 sqrt b+c` | `\frac{a}{\sqrt[3]{\sqrt{b+c}}}` | The cube root takes 3 and the completed square root. |
| `a over b over c` | `\frac{\frac{a}{b}}{c}` | The first fraction becomes the numerator. |
| `a over [b over c]` | `\frac{a}{\frac{b}{c}}` | The second fraction forms the denominator. |

In `sqrt [sqrt] x` the inner command is missing its argument because x
is outside the brackets. And `sqrt sin x` puts only the name `sin` under
the root. Write `sqrt [sin x]` to put both the name and x under it.

### Subscripts and powers

Write scripts tight to their base and use `[ ]` for a longer exponent or index.
Either order works for one subscript and one superscript. Repeating the
same kind of script starts a new pair on the result so far.

| Formula | LaTeX | What changes |
| --- | --- | --- |
| `x^2+1` | `x^{2}+1` | Inside the run, the exponent takes one token. |
| `x ^ 2+1` | `x^{2+1}` | With spaces around the operator, it takes the whole next run. |
| `x^[n + 1]` | `x^{n+1}` | The brackets specify the exponent. |
| `x_i^2` | `x_{i}^{2}` | Both scripts attach to x. |
| `x^2_i` | `x_{i}^{2}` | Reversing the order keeps both scripts on x. |
| `x^2^3` | `{x^{2}}^{3}` | Repeated powers bind from the left. |
| `hatx^2` | `\hat{x}^{2}` | The attached x uses up the accent's argument. |
| `hat x^2` | `\hat{x^{2}}` | The hat covers the whole run. |

Invisible groups add no printed delimiters. `[x+y]^2` still emits `x+y^{2}`.
Write `(x+y)^2` to show the parentheses around the sum.

### Brackets and delimiters

- `[ ]` groups an argument invisibly. `( )` and `{ }` print scalable delimiters.
  For visible square brackets write `l[x r]`. Keep the `r` separate from
  preceding letters and attach it directly to the closing bracket.
- `[[x]]` prints double brackets. To nest two invisible groups, separate the
  opening and closing brackets, as in `[ [x] ]`.
- `l`, `m` and `r` qualify a left, middle or right delimiter. For example,
  `{x m| x in RR}` puts a vertical bar inside a set. Use `abs x` or `norm x`
  for absolute values or norms. `l||x r||` prints one double bar on each side,
  just like `norm x`. For the infinity norm, type `[norm A]_oo` so that the
  subscript applies to the norm. An unqualified `||` emits a single `\Vert`.

#### Keeping the letters l and r

Only a recognized bracket directly after `l`, `m` or `r` makes it a qualifier.
In `P(r, s)` the comma leaves `r` alone, giving `P\left(r, s\right)`.

To write the function call *l(r)*, type `$l ( r )$`. The spaces after `l`
and `r` keep them separate from the parentheses. FastMath reads both as
letters and emits `l\left(r\right)`. In `$l(r)$` both letters would instead
qualify their neighboring parentheses, leaving an empty pair.

Use `§(` or `§)` for a plain LaTeX parenthesis without a sizing command.
An escaped parenthesis prints as written and does not start or end a group.
To get exactly `l(r)` in the exported TeX, type `$l §( r §)$`.

#### Choosing the size of a delimiter

Attach `big`, `Big`, `bigg` or `Bigg` to the delimiter, in increasing size
order. Each prefix affects just its own delimiter. Leave a space before a
closing size prefix if it follows a letter, as in `x big)`.

| Formula | LaTeX | Result |
| --- | --- | --- |
| `l ( r )` | `l\left(r\right)` | Both letters print. The parentheses size automatically. |
| `l §( r §)` | `l(r)` | Both letters print with ordinary parentheses. |
| `big(` | `\big(` | One fixed-size opening parenthesis. |
| `big(x big)` | `\big(x\big)` | Two fixed-size parentheses. |
| `Big[x Big]` | `\Big[x\Big]` | Two visible square brackets. |
| `bigg{x bigg}` | `\bigg\{x\bigg\}` | Two visible braces. |
| `Bigg(x§)` | `\Bigg(x)` | A large opener with an ordinary closer. |
| `big(x)` | `\left.\big(x\right)` | The unmarked closer still sizes automatically. |

In the last example, TeX needs a partner for `\right)`. FastMath inserts
an invisible `\left.` so the explicit opening size stays intact. A space
between a size and its bracket, as in `big (x)`, keeps `big` literal.
KaTeX displays double square brackets `[[…]]` at their natural size.

### Sums, products and integrals

The operators `sum`, `prod`, `coprod`, `int` and `oint` have special rules for
bounds. The lower bound starts after the operator, `to` starts the upper bound
and `of` closes the bounds. Either bound can be omitted. For nested sums the
parser matches the innermost bounds first.

| Formula | LaTeX | Meaning |
| --- | --- | --- |
| `sum i=1 to n of i^2` | `\sum_{i=1}^{n}i^{2}` | Sum of squares |
| `sum i=1 of a_i` | `\sum_{i=1}a_{i}` | Lower bound only |
| `sum a to b to c of d` | `\sum_{a}^{b to c}d` | The first `to` separates the bounds. The second stays in the upper bound. |
| `sum a + sum of c` | `\sum a+\sum c` | The second sum claims `of`. Neither sum gets a bound. |
| `prod to n of x` | `\prod^{n}x` | Upper bound only |
| `int 0 to 1 of x^2 \,dx` | `\int_{0}^{1}x^{2}\,dx` | Integral with an explicit differential |
| `lim_[x -> 0] f(x)` | `\lim_{x\to0}f\left(x\right)` | A limit uses an ordinary subscript. |

If you omit `of` after `to`, the upper bound extends to the end of the group.
For example, `sum i=1 to n i^2` puts the square in the upper bound. Without
either marker, `sum i=1` gives an ordinary sum symbol followed by `i=1`.

### Aligned display formulas and matrices

To line up equations at the equals signs, put `&` immediately before
each `=` and end every row except the last with `//`. Use a single pair
of `$$` delimiters around all the rows. A newline alone acts like a space.
The first display below becomes a LaTeX `aligned` environment. With `//`
and no `&`, FastMath centers the rows in `gathered` instead.

The next two displays use `[: … :]` for a matrix and `{: … :}` for cases.
Inside them, `&` separates cells and `//` separates rows.

```fmmd
$$
f(x) &= x^2 //
f(2) &= 4
$$

$$
[: 1 & 0 // 0 & 1 :]
$$

$$
{: x & x>=0 // -x & x<0 :}
$$
```

### Text, escapes and TeX

- `bb R` gives `\mathbb{R}`. If every token in the argument is a number,
  `bb` uses `\mathbbm` even inside invisible groups. For instance, `bb1`
  and `bb [1]` both give `\mathbbm{1}`. The HTML previews use bold digits
  as an approximation. The exported file retains double-struck digits.
- Write `text "for every x"` to pass several words to `text`. Quotes preserve
  spaces. Outside quotes, four spaces or one tab inside a formula give `\quad`.
  Eight spaces or two tabs give `\qquad`. FastMath reads the longest gap first
  and treats any remaining one to three spaces as a group separator.
- Type `--` for a horizontal bar. LaTeX rotates a vertical bar with
  `\rotatebox[origin=c]{90}{$|$}`. KaTeX draws a centered horizontal rule.
  Longer arrows such as `-->` and `<-->` still work.
- Use `§` to escape one FastMath character. For example, `$a§*b$` gives
  `a*b` while `$a*b$` gives `a\cdot b`. The standalone parser uses `$`
  as its escape. For a literal dollar in TeX, use `\$`.
- Attached backslash commands such as `\alpha` pass through. A standalone
  backslash in `A \ B` gives set difference. FastMath still interprets
  following groups, so use `\frac[a][b]` or `a over b` for a fraction.
  In `\frac{a}{b}` FastMath turns the braces into visible delimiters, leaving
  the TeX command without its intended arguments.

## Numbered equations and statements

Give a display or statement a label with `{#…}` and link to it in prose
with `{@…}`. You can refer to a result before introducing it. Both previews
update the numbers and the link text as you edit.

```fmmd
Compare {@eq:expand} with {@thm:bound}.

$$ {#eq:expand}
(a-b)^2 = a^2 - 2 a b + b^2
$$

::: Theorem {#thm:bound} A product bound
For real $a$ and $b$, we have $2 a b <= a^2 + b^2$.
:::

::: Proof
The left side of {@eq:expand} is nonnegative. Add $2 a b$ to both sides of the resulting inequality.
:::
```

The opening line reads “Compare Equation (1) with Theorem 1.” Click either
reference in the preview or focus it with **Tab** and press **Enter**.
In VS Code, put the cursor on a source reference and press **F12** for
**Go to Definition**. Try the [complete worked example](examples/references.fmmd)
to see all five block types together.

For an **indented display**, put the label alone on the first indented line.
Indent the label and each formula line with two spaces or a tab. Leave a
blank line on each side of the block and keep the label next to the formula.
Both rows below share one number.

```fmmd
See {@eq:values}.

  {#eq:values}
  f(x) &= x^2 //
  f(2) &= 4
```

| Kind | Opening line | Reference |
| --- | --- | --- |
| Equation | `$$ {#eq:expand}` | `{@eq:expand}` |
| Definition | `::: Definition {#def:positive} Positive number` | `{@def:positive}` |
| Theorem | `::: Theorem {#thm:bound} A product bound` | `{@thm:bound}` |
| Lemma | `::: Lemma {#lem:square}` | `{@lem:square}` |
| Corollary | `::: Corollary {#cor:unit}` | `{@cor:unit}` |
| Proof | `::: Proof` | Unnumbered, with an automatic □ at the end |

- **Equations** share one counter across both display styles. For a dollar
  display, put the label on the opening `$$` line, write the formula below
  and close with `$$` on its own line.
  One display gets one number, even with `&` and `//`. Use separate labeled
  displays for separate numbers. Ordinary displays remain unnumbered.
- **Statements** share a counter across headings. The label and plain-text
  title are optional. Even an unlabeled statement takes a number. The
  keywords accept any capitalization, so `::: definition`, `::: Definition`
  and `::: DEFINITION` all work. Close with `:::` on its own line. Inside
  you can use paragraphs, lists, tables, code and formulas. Keep these
  blocks at the top level and put proofs after their statements.
- **Labels** are case-sensitive. Use the prefix shown above, then a name
  starting with an ASCII letter. Later characters can be letters, digits,
  dots or hyphens. Proofs can contain references but cannot take labels.
  Each label must be unique. Ambiguous or missing references stay visible
  as typed, with a warning and no link. Write `\{@eq:expand}` for literal text.

The TeX export uses `amsmath` for numbered equations, `amsthm` for
statements and proofs, and `hyperref` for links. If a PDF shows `??`,
run LaTeX again or use a Workshop recipe that handles multiple passes.

## Install the VS Code extension

1. **[Download fastmath.vsix](https://github.com/M-FF-M/fastmath/raw/refs/heads/master/downloads/fastmath.vsix)**.
   You can also use [the copy in this repository](downloads/fastmath.vsix).
2. In VS Code 1.90 or later, open the Command Palette with **Ctrl+Shift+P**
   (**Cmd+Shift+P** on macOS). Run **Extensions: Install from VSIX…** and
   select the downloaded file.
3. Open [squares.fmmd](examples/squares.fmmd) or create a file ending in `.fmmd`.
   Choose **FastMath: Open Preview to the Side**. Edits appear without saving.

To update FastMath, install the new VSIX over the previous version and reload
VS Code if prompted. You can leave the old version installed during the update.

The extension provides syntax highlighting, diagnostics, a local KaTeX
preview and LaTeX export. Ordinary Markdown, Mermaid and LaTeX files retain
their existing editors. The preview and export work offline without TeX.
For installation details, see [VS Code's VSIX instructions](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace#_install-from-a-vsix).

VS Code uses its own bracket colors for visible delimiters and invisible
groups. Put the caret on a bracket to see its partner. Put it on `over` to
see both sides of the fraction, or on `root` to see the index and radicand.
These highlights follow the actual arguments, so `sin` has none. VS Code's
bracket matching, bracket pair colorization and occurrence highlight settings
control these features. Operators such as `over`, `sqrt`, `sum`, `in` and
`>=` share a color category. Named symbols such as `alpha` and `RR` have
their own category. The active theme determines the exact colors.

### Export and optional compilation

1. Click **Export to .tex** to write the current editor contents next to the
   source. For example, `notes.fmmd` produces `notes.tex`. Existing files
   require confirmation unless they match the last export in this session.
   Unsaved target edits are protected. Choose **Save As…** to use another path.
2. Click **Export & Compile** to export and request a build in one step.
   In a trusted workspace FastMath opens the output and asks LaTeX Workshop
   to build it. Review Workshop's log for the result. If the command is
   unavailable or the active file changes, the exported TeX remains usable.
   Workshop may save all open files before a build. If you have unsaved edits,
   FastMath asks before requesting compilation. Cancelling keeps the export.

### Troubleshooting

- **Unexpected builds** — Workshop may independently rebuild a watched file
  when it changes. Set `latex-workshop.latex.autoBuild.run` to `never` in
  VS Code for manual builds only. FastMath leaves these settings alone.
- **Formula underlined** — Check grouping, delimiters and the Problems panel.
  The preview shows unsupported formulas as source while other formulas keep
  rendering. KaTeX support differs from LaTeX. A standalone `lims` needs a preceding
  operator. Raw HTML is literal and images use their alt text.
- **Compilation fails** — Install LaTeX Workshop and a TeX distribution with
  a working recipe. The sample uses pdfLaTeX, `amsmath` and `amssymb`.
  FastMath includes the package declarations for its built-in symbols.
  Depending on the formulas it also requests `stmaryrd` or `mathalpha` with
  Dutchcal or Boondox. Horizontal bars use `graphicx` and links use `hyperref`.
  Numeric `bb` uses `bbm` for
  1 and 2. If a number needs any other digit, FastMath selects the `bboldx`
  font for `\mathbbm` throughout that document, with a warning and a bold
  fallback if the font definition is unavailable. Install the packages in
  your TeX distribution. Raw TeX commands may need extra packages. Check the
  chosen engine's support for Unicode. Review formulas from unfamiliar
  sources before compiling them. Direct TeX commands can reach the compiler.

## Browser editor

Open [index.html](index.html) directly in your browser. Keep `site/` beside it
for the editor, styles and fonts. The same files also support opening
`src/web/index.html` locally. Alternatively, run `npm run serve` and visit
[the local editor](http://127.0.0.1:8080/fastmath/). Edit the example or open
a UTF-8 `.fmmd` file. The editor runs locally in the browser. **Save .fmmd**
(Ctrl+S or Cmd+S) downloads a copy. **Export .tex** downloads a standalone
LaTeX file. Check your downloads before closing the page. A dot beside the
filename marks changes since the last source download request.

The source editor colors math tokens, headings, emphasis and code while you
type. On narrow screens the preview sits below the editor. Use Tab to move among
controls, the editor and the scrollable preview. Select the warning count
to jump to the next problem.

### GitHub Pages

Include `index.html`, `site/` and `.nojekyll` at the repository root in the
branch you publish. In **Settings → Pages**, choose **Deploy from a branch**,
select the branch and **/ (root)**, then save. The project's base URL opens
the editor directly. GitHub needs no npm build, `dist/` or `node_modules/`.
See [GitHub's publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

After changing the editor or shared code, run `npm ci` if needed and
`npm run build`. Include the refreshed root `index.html` and `site/` changes
with the source changes. The HTML template lives in `src/web/index.html`.
The build also creates a standalone copy in `dist/web/` for other hosts.

## Development

Use Node.js 22.12 or later and npm. Run `npm ci` and `npm run check` from
the repository root. This type-checks, builds and runs the tests.
The formula API is in [parser.ts](src/parser/parser.ts)
and the document API is in [document.ts](src/document/document.ts).

The build regenerates [SYMBOLS.md](SYMBOLS.md) from [symbols.ts](src/parser/symbols.ts).
Edit [the usage notes](tools/symbol-notes.cjs) for custom examples or explanations.
The parser generates the output column. The TypeScript parser runs without
VS Code or TeX. Historical command frequencies are in [the TeX analysis](tools/tex-analysis/tex-results.md).

Press F5 in VS Code after building to run the extension from source.
Run `npm run package` to refresh `downloads/fastmath.vsix` before distributing
a new version. Packaging downloads the pinned VS Code packaging tool on demand.

After building, `npm run test:host` runs a separate VS Code profile.
Append `-- --bench` for the edit benchmark or `-- --workshop` for the local
Workshop and pdfLaTeX integration check. Add `--auto` or `--missing` to the
Workshop run to exercise automatic builds or an unavailable engine.
`npm run test:preview` uses headless Edge. Set `VSCODE_EXECUTABLE`,
`WORKSHOP_PATH` or `BROWSER_EXECUTABLE` for nonstandard installations.
`npm run test:tex` compiles the examples and fixtures with pdfLaTeX. For labeled
documents it runs twice and checks the resulting label numbers against the preview.
`npm run test:host -- --vsix` installs the package in an empty test profile.
Append `--upgrade-from path/to/previous.vsix` to install an older build first.
`npm run test:site` checks the browser editor on a local project path.
See [the development plan](DEVELOPMENT_PLAN.md) for measurements and coverage,
including [parser behavior for review](DEVELOPMENT_PLAN.md#parser-behavior-for-review).

## Original syntax notes

The following design notes predate the document parser. Some proposals, especially
the special-character table, differ from the implemented syntax above. See
[symbols.ts](src/parser/symbols.ts) for the actual token definitions.

<details>
<summary>Show the original syntax proposals</summary>

### Ideas

- Spaces break any tokens (but tokens may also end without a space). Tokens are stuff like brackets,
  command such as `sum` or `int`, as well as character combinations which yield special symbols
  such as `->`, `=>` or `RR`.
- By default, brackets `()`, `{}` already compile to `\left(`, ... The grouping operator is `[]`.
  For more fine-grained control, `l(`, `r)` or `m|` (for middle bracket with correct height) can
  be used. `l[r]` must be used instead of the grouping operator to make brackets appear. Note:
  `[[` compiles to `\left\llbracket`. To open two groups, `[ [` should be used.

### Tentative special token list

#### Special characters

| Token | LaTeX | Notes |
| --- | --- | --- |
| `$` | `\` | Escape character **(?)** |
| <code>&nbsp;&nbsp;</code> | `$` | Double space, inline math |
| `\t` | `$$` | Math (`\t` precedes every line, empty lines before and after), compile to `align*` or `gather*`, depending on presence of alignment characters |
| `&` | `&` | Alignment character |
| `//`, `/*`...`*/` | `%` | Comment **(?)** |
| `§` expr | `\section{`expr`}` | Possibly with in-text-editor numbering |
| `§§` expr | `\subsection{`expr`}` |  |
| `§§§` expr | `\subsubsection{`expr`}` |  |
| `Definition` expr | `\begin{definition}[`expr`]`... | Possibly with in-text-editor numbering |
| `Theorem` expr | `\begin{theorem}[`expr`]`... | Possibly with in-text-editor numbering |
| `Proof` ... `qed` | `\begin{proof}`... |  |

#### Brackets

| Token | LaTeX | Notes |
| --- | --- | --- |
| `(` | `\left(` |  |
| `)` | `\right)` |  |
| `{` | `\left\{` |  |
| `}` | `\right\}` |  |
| `[` | `{` | grouping operator |
| `]` | `}` | grouping operator |
| `l`\[bracket\] | `\left`\[bracket\] | also for absolute value <code>l&#124;</code> or no bracket `l.` |
| `r`\[bracket\] | `\right`\[bracket\] |  |
| `m`\[bracket\] | `\midd`\[bracket\] | no standard LaTeX command, example <code>m&#124;</code> |
| `[[` | `\left\llbracket` |  |
| `]]` | `\right\rrbracket` |  |
| <code>l&#124;&#124;</code> | `\left\lVert` |  |
| <code>r&#124;&#124;</code> | `\right\rVert` |  |
| `l<` | `\left<` | `<` only is smaller than! |
| `r>` | `\right>` | `>` only is greater than! |
| <code>&#124;_</code> | `\left\lfloor` | for vertical bar and subscript, use <code>&#124; _</code> **(?)** |
| <code>_&#124;</code> | `\right\rfloor` |  |
| <code>&#124;~</code> | `\left\lceil` |  |
| <code>~&#124;</code> | `\right\rceil` |  |

Use `[]` when necessary for agument grouping!

#### Matrices and layout

| Token | LaTeX | Notes |
| --- | --- | --- |
| `[: 1 & 0 // 0 & 1 :]` | `\begin{matrix}`... | **(??)** |
| `{: x = 0 // x = 1 :}` | `\begin{cases}`... | **(??)** |
| `oset` expr1 expr2 | `\overset{`expr1`}{`expr2`}` | Also `uset` |
| `obrace` expr1 | `\overbrace{`expr1`}` | Also `ubrace`; as in LaTeX use `ubrace 1+1 _ 2` |
| `l_` | `\limits_` |  **(?)** |
| `stack` expr | `\stackrel{`expr`}` |   |

#### Relations

| Token | LaTeX | Notes |
| --- | --- | --- |
| `<=` | `\leq` |  |
| `>=` | `\geq` |  |
| `!=` | `\neq` |  |
| `==` | `\equiv` |  |
| `~=` | `\cong` |  |
| `~~` | `\approx` |  |
| `~` | `\sim` |  |
| `in` | `\in` | use `!in` for `\notin` |

#### Operators

| Token | LaTeX | Notes |
| --- | --- | --- |
| `*` | `\cdot` |  |
| `**` | `\ast` | **(?)** |
| `***` | `\star` | **(??)** |
| `<>` | `\diamond` |  |
| `dag` | `\dagger` | **(?)** |
| `ddag` | `\ddagger` | **(?)** |
| `xx` | `\times` | **(?)** |
| `@` | `\circ` | `@+` for `\oplus`, same for `-`, `x`, `/`, `*` |
| `:/` | `\div` | **(?)** |
| `\` | `\setminus` |  |
| `+-` | `\pm` |  |
| `-+` | `\mp` |  |
| `forall` | `\forall` |  |
| `exists` | `\exists` | use `!exists` for `\nexists` |
| `and` | `\land` |  |
| `or` | `\lor` |  |
| `not` | `\lnot` |  |
| `sqrt` expr | `\sqrt{`expr`}` |  |
| `root` expr1 expr2 | `\sqrt[`expr1`]{`expr2`}` |  |
| `cap` | `\cap` | `bcap` for `\bigcap`, `sqcap` for `\sqcap` |
| `cup` | `\cup` | `bcup` for `\bigcup`, `sqcup` for `\sqcup` |
| `cup+` | `\uplus` | `bcup+` for `\biguplus` (not standard: `cup.` for `\cupdot`, `bcup.` for `\bigcupdot`) |
| `abs` expr | <code>\left&#124;</code>expr<code>\right&#124;</code> |  |
| `norm` expr | `\left\lVert`expr`\right\rVert` |  |
| `floor` expr | `\left\lfloor`expr`\right\rfloor` |  |
| `ceil` expr | `\left\lceil`expr`\right\rceil` |  |

#### Arrows

| Token | LaTeX | Notes |
| --- | --- | --- |
| `\|->` | `\mapsto` | `\|-->` for `\longmapsto` |
| `->` | `\to` | `-->` for `\longrightarrow` |
| `<-` | `\gets` | `<--` for `\longleftarrow` |
| `<->` | `\leftrightarrow` | `<-->` for `\longleftrightarrow` |
| `==>` | `\implies` | `=>` for `\Rightarrow` |
| `<==` | `\impliedby` | `=<` for `\Leftarrow` **(?)** |
| `<==>` | `\iff` | `<=>` for `\Leftrightarrow` |

#### Text & accents

| Token | LaTeX | Notes |
| --- | --- | --- |
| `rm` expr | `\mathrm{`expr`}` |  |
| `text` expr | `\textrm{`expr`}` |  |
| `RR` | `\mathbb{R}` | for all capital letters |
| `bb` expr | `\mathbb{`expr`}` or `\mathbbm{`expr`}` | careful for number conversion |
| `cal` expr | `\mathcal{`expr`}` |  |
| `fr` expr | `\mathfrak{`expr`}` |  |
| `bold` expr | `\boldsymbol{`expr`}` |  |
| `hat` expr | `\hat{`expr`}` |  |
| `bar` expr | `\bar{`expr`}` |  |
| `tilde` expr | `\tilde{`expr`}` |  |
| `vec` expr | `\vec{`expr`}` |  |
| `dot` expr | `\dot{`expr`}` |  |
| `ddot` expr | `\ddot{`expr`}` |  |
| `ol` expr | `\overline{`expr`}` |  |
| `ul` expr | `\underline{`expr`}` |  |
| `ell` | `\ell` |  |
| `epsilon` | `\varepsilon` | All Greek letters, only switch `\varepsilon` and `\epsilon` as well as `\varphi` and `\phi` |

#### Fractions, sums etc.

| Token | LaTeX | Notes |
| --- | --- | --- |
| `sum` expr1 `to` expr2 `of` | `\sum_{`expr1`}^{`expr2`}` | Also for `prod`, `int`: expr1 and `to` expr2 are optional |
| `prod` expr1 `to` expr2 `of` | `\prod_{`expr1`}^{`expr2`}` |  |
| `int` expr1 `to` expr2 `of` | `\int_{`expr1`}^{`expr2`}` |  |
| expr1 `over` expr2 | `\frac{`expr1`}{`expr2`}` |  |
| expr1 `binom` expr2 | `\binom{`expr1`}{`expr2`}` |  |

#### Grouping

Everything from a whitespace character to the next whitespace character will belong to a group
(which will then possibly be subdivided again). Otherwise, groups will simply be parsed left to
right. `[]` can be used for explicit grouping.

#### TODO

Check [oeis.org](https://oeis.org/wiki/List_of_LaTeX_mathematical_symbols) and
[asciimath.org](http://asciimath.org/) for potential additions to the above lists (also consider [tug.ctan.org](http://tug.ctan.org/info/symbols/comprehensive/symbols-a4.pdf)). At this point, implementation is probably more useful. The lists above should be generated automatically (assign priorities to different expressions to deliver lists of varying length).

</details>
