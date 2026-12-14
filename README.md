# [Try FastMath in the online editor](https://m-ff-m.github.io/fastmath/)

**[Install the VS Code extension](#install-the-vs-code-extension)** · [Grouping and spacing](#grouping-and-spacing) · [Symbol reference](SYMBOLS.md)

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
  both runs. At a line boundary, use dollars. For a display, indent every line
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
of letters, while `sin x` produces `\sin x`. Some commands such as
`hat` and `bb` accept a single attached letter or digit.

## Grouping and spacing

**Spaces decide how much of a formula a command consumes.** First find the
bracket pairs. At each level, spaces split the formula into runs of adjacent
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
Use square brackets to put a complete command inside another argument.

| Formula | LaTeX | How to read it |
| --- | --- | --- |
| `sqrt x over y` | `\frac{\sqrt{x}}{y}` | The numerator is a square root. |
| `sqrt [x over y]` | `\sqrt{\frac{x}{y}}` | The root covers the fraction. |
| `a over [sqrt b]` | `\frac{a}{\sqrt{b}}` | The denominator is a square root. |
| `a over b over c` | `\frac{\frac{a}{b}}{c}` | The first fraction becomes the numerator. |
| `a over [b over c]` | `\frac{a}{\frac{b}{c}}` | The second fraction forms the denominator. |

In `a over sqrt b`, the denominator receives `sqrt` alone and the parser
supplies an empty argument. Write `a over [sqrt b]` or `a over sqrt[b]`.
The same rule applies to `sqrt [sqrt x]`.

### Subscripts and powers

Write scripts tight to their base and use `[ ]` for a longer exponent or index.
To put both scripts on one base, write the subscript first.

| Formula | LaTeX | What changes |
| --- | --- | --- |
| `x^2+1` | `x^{2}+1` | Inside the run, the exponent takes one token. |
| `x ^ 2+1` | `x^{2+1}` | With spaces around the operator, it takes the whole next run. |
| `x^[n + 1]` | `x^{n+1}` | The brackets specify the exponent. |
| `x_i^2` | `x_{i}^{2}` | Both scripts attach to x. |
| `x^2_i` | `{x^{2}}_{i}` | The subscript attaches to the squared expression. |
| `x^2^3` | `{x^{2}}^{3}` | Repeated powers bind from the left. |
| `hatx^2` | `\hat{x}^{2}` | The attached x uses up the accent's argument. |
| `hat x^2` | `\hat{x^{2}}` | The hat covers the whole run. |

**For the square of a sum, write `(x+y)^2`.** The current parser drops the
grouping braces in `[x+y]^2` and emits `x+y^{2}`. Parentheses keep the sum visible.

### Brackets and delimiters

- `[ ]` groups an argument invisibly. `( )` and `{ }` print scalable delimiters.
  For visible square brackets write `l[x r]`. Keep the `r` separate from
  preceding letters and attach it directly to the closing bracket.
- `[[x]]` prints double brackets. To nest two invisible groups, separate the
  opening and closing brackets, as in `[ [x] ]`.
- `l`, `m` and `r` qualify a left, middle or right delimiter. For example,
  `{x m| x in RR}` puts a vertical bar inside a set. Use `abs x` or `norm x`
  for absolute values or norms. The current `l||x r||` spelling duplicates bars.

### Sums, products and integrals

The operators `sum`, `prod`, `coprod`, `int` and `oint` have special rules for
bounds. The lower bound starts after the operator, `to` starts the upper bound
and `of` closes the bounds. Either bound can be omitted. For nested sums the
parser matches the innermost bounds first.

| Formula | LaTeX | Meaning |
| --- | --- | --- |
| `sum i=1 to n of i^2` | `\sum_{i=1}^{n}i^{2}` | Sum of squares |
| `sum i=1 of a_i` | `\sum_{i=1}a_{i}` | Lower bound only |
| `prod to n of x` | `\prod^{n}x` | Upper bound only |
| `int 0 to 1 of x^2 \,dx` | `\int_{0}^{1}x^{2}\,dx` | Integral with an explicit differential |
| `lim_[x -> 0] f(x)` | `\lim_{x\to0}f\left(x\right)` | A limit uses an ordinary subscript. |

If you omit `of` after `to`, the upper bound extends to the end of the group.
For example, `sum i=1 to n i^2` puts the square in the upper bound. Without
either marker, `sum i=1` gives an ordinary sum symbol followed by `i=1`.

### Rows, columns and matrices

In display math, `&` marks an alignment point and `//` starts a new row.
A newline alone acts like a space. FastMath wraps aligned rows in `aligned`
and multiple unaligned rows in `gathered`. Use `[: … :]` for a matrix or
`{: … :}` for cases. Separators inside these environments belong to them.

```fmmd
$$
f(x) &= x^2 // f(2) &= 4
$$

$$
[: 1 & 0 // 0 & 1 :]
$$

$$
{: x & x>=0 // -x & x<0 :}
$$
```

### Text, escapes and TeX

- Write `text "for every x"` to pass several words to `text`. Quotes preserve
  spaces. A tab inside a formula gives `\quad` and two tabs give `\qquad`.
- Use `§` to escape one FastMath character. For example, `$a§*b$` gives
  `a*b` while `$a*b$` gives `a\cdot b`. The standalone parser uses `$`
  as its escape. For a literal dollar in TeX, use `\$`.
- Attached backslash commands such as `\alpha` pass through. A standalone
  backslash in `A \ B` gives set difference. FastMath still interprets
  following groups, so use `\frac[a][b]` or `a over b` for a fraction.
  In `\frac{a}{b}` FastMath turns the braces into visible delimiters, leaving
  the TeX command without its intended arguments.

## Install the VS Code extension

1. **[Download fastmath.vsix](https://github.com/M-FF-M/fastmath/raw/refs/heads/master/downloads/fastmath.vsix)**.
   You can also use [the copy in this repository](downloads/fastmath.vsix).
2. In VS Code 1.90 or later, open the Command Palette with **Ctrl+Shift+P**
   (**Cmd+Shift+P** on macOS). Run **Extensions: Install from VSIX…** and
   select the downloaded file.
3. Open [squares.fmmd](examples/squares.fmmd) or create a file ending in `.fmmd`.
   Choose **FastMath: Open Preview to the Side**. Edits appear without saving.

The extension provides syntax highlighting, diagnostics, a local KaTeX
preview and LaTeX export. Ordinary Markdown, Mermaid and LaTeX files retain
their existing editors. The preview and export work offline without TeX.
For installation details, see [VS Code's VSIX instructions](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace#_install-from-a-vsix).

### Export and optional compilation

1. Click **Export to .tex** to write the current editor contents next to the
   source. For example, `notes.fmmd` produces `notes.tex`. Existing files
   require confirmation unless they match the last export in this session.
   Unsaved target edits are protected. Choose **Save As…** to use another path.
2. For optional compilation, use the neighboring chevron to select
   **Export & Compile**, then click the primary button. Choosing a mode
   alone does nothing to your files. The choice lasts for the open document.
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
  rendering. KaTeX support differs from LaTeX. For example, numeric `bb1`
  uses `\mathbbm`, which requires LaTeX. A standalone `lims` needs a preceding
  operator. Raw HTML is literal and images use their alt text.
- **Compilation fails** — Install LaTeX Workshop and a TeX distribution with
  a working recipe. The sample uses pdfLaTeX, `amsmath` and `amssymb`.
  Depending on the formulas, the preamble also requests `stmaryrd`, `bbm`
  or `mathalpha` with Dutchcal or Boondox. Links use `hyperref`. Check the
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

On narrow screens the preview sits below the editor. Use Tab to move among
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
`npm run test:tex` compiles the example and symbol fixtures with pdfLaTeX.
`npm run test:host -- --vsix` installs the package in an empty test profile.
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
