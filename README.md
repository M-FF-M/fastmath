# Potential project: writing a faster math editor

A little bit like [AsciiMath](http://asciimath.org/), but more powerful. The project currently only
is in its initial stage: evaluating LaTeX math usage and developing a powerful, but much simpler
LaTeX-like math syntax for faster typing.

## Ideas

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
| `|->` | `\mapsto` | `|-->` for `\longmapsto` |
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