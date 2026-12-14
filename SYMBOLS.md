# FastMath symbol reference

All 311 spellings from [symbols.ts](src/parser/symbols.ts), grouped by category.
The input column shows formula bodies. Add dollar signs for inline math in a
document. See [grouping and spacing](README.md#grouping-and-spacing) for the rules.

The first column shows what to type in a `.fmmd` file.
Each `⇥` represents one tab and each `␠` one space. The output shows
the complete LaTeX fragment for the example, before display wrappers or
preview adjustments. The words `to` and `of` mark bounds in context.

[Special characters](#special-characters) · [Brackets](#brackets) · [Matrices and layout](#matrices-and-layout) · [Relations](#relations) · [Operators](#operators) · [Arrows](#arrows) · [Text and accents](#text-and-accents) · [Fractions, sums, etc.](#fractions-sums-etc) · [Functions](#functions) · [Symbols](#symbols)

## Special characters

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `"` | Quote | `text "if x is positive"` | `\textrm{if x is positive}` | Quotes preserve spaces and suppress keyword matching. Use `text` for upright text. |
| `§` | Escape | `a§*b` | `a*b` | Escape the next character. The standalone parser uses the legacy escape character `$`. |

## Brackets

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `(` | Open delimiter | `( x )` | `\left(x\right)` |  |
| `)` | Close delimiter | `( x )` | `\left(x\right)` |  |
| `.` | Delimiter | `l.x r\|` | `\left.x\right\|` | An invisible delimiter when qualified. A plain dot stays a dot. |
| `<` | Delimiter | `a < b` | `a<b` | Plain comparison. For angle brackets, use `l<x r>`. |
| `>` | Delimiter | `a > b` | `a>b` | Plain comparison unless qualified. |
| `[` | Open group | `sqrt [x + 1]` | `\sqrt{x+1}` | Group an argument without printing brackets. |
| `[[` | Open delimiter | `[[x]]` | `\left\llbracket x\right\rrbracket` | Double brackets print. Insert spaces for two nested groups. |
| `]` | Close group | `[x_i]^2` | `{x_{i}}^{2}` | Here the script applies to the whole subscripted base. For a sum use `(x+y)^2`. |
| `]]` | Close delimiter | `[[x]]` | `\left\llbracket x\right\rrbracket` | Close two ordinary groups with `] ]`. |
| `_\|` | Close delimiter | `\|_ x _\|` | `\left\lfloor x\right\rfloor` |  |
| `l` | Qualifier | `l[x r]` | `\left[x\right]` | Attach to the opening delimiter. A space after `l` makes it a letter. |
| `m` | Qualifier | `l(x m\| y r)` | `\left(x\midd\|y\right)` | The exporter defines `\midd` as `\middle`. |
| `r` | Qualifier | `l[x r]` | `\left[x\right]` | Attach to the closing delimiter. In `P(r, s)` the comma leaves r as a variable. |
| `{` | Open delimiter | `{ x }` | `\left\{x\right\}` |  |
| `\|` | Delimiter | `l\|x r\|` | `\left\|x\right\|` | Use `abs x` for a single argument. |
| `\|_` | Open delimiter | `\|_ x _\|` | `\left\lfloor x\right\rfloor` |  |
| `\|\|` | Delimiter | `l\|\|x r\|\|` | `\left\lVert x\right\rVert` | One double bar on each side, like `norm x`. Unqualified `\|\|` emits `\Vert`. |
| `\|~` | Open delimiter | `\|~ x ~\|` | `\left\lceil x\right\rceil` |  |
| `}` | Close delimiter | `{ x }` | `\left\{x\right\}` |  |
| `~\|` | Close delimiter | `\|~ x ~\|` | `\left\lceil x\right\rceil` |  |
| `big` | Qualifier | `big(x big)` | `\big(x\big)` | Size only the adjacent delimiter. A space after `big` leaves the word literal. |
| `Big` | Qualifier | `Big[x Big]` | `\Big[x\Big]` | The size makes each square bracket visible. |
| `bigg` | Qualifier | `bigg{x bigg}` | `\bigg\{x\bigg\}` | Use the same prefix at both ends for a fixed-size pair. |
| `Bigg` | Qualifier | `Bigg(x Bigg)` | `\Bigg(x\Bigg)` | Largest size. An unsized parenthesis on the other side stays automatic. |

## Matrices and layout

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `⇥` | Layout | `x⇥y` | `x\quad y` | One tab inside a formula adds horizontal space. |
| `⇥⇥` | Layout | `x⇥⇥y` | `x\qquad y` | Two consecutive tabs give a wider gap. |
| `&` | Layout | `[: a & b :]` | `\begin{matrix}a&b\end{matrix}` | Separate columns. In a display outside a matrix or cases, this requests alignment. |
| `//` | Layout | `[: a // b :]` | `\begin{matrix}a\\b\end{matrix}` | Separate rows. A newline alone does not start a new row. |
| `:]` | Close delimiter | `[: x :]` | `\begin{matrix}x\end{matrix}` |  |
| `:}` | Close delimiter | `{: x :}` | `\begin{cases}x\end{cases}` |  |
| `[:` | Open delimiter | `[: a & b // c & d :]` | `\begin{matrix}a&b\\c&d\end{matrix}` | A matrix without outer brackets. Enclose it in parentheses if needed. |
| `^` | Infix | `x^[n + 1]` | `x^{n+1}` | Use brackets for an exponent with multiple terms. |
| `_` | Infix | `x^2_i` | `x_{i}^{2}` | Both `x_i^2` and `x^2_i` attach both scripts to x. |
| `lims` | Optional bounds | `\sum lims i=1 to n of x_i` | `\sum\limits_{i=1}^{n}x_{i}` | Requires a preceding math operator. |
| `obrace` | Prefix, 1 argument | `obrace x` | `\overbrace{x}` |  |
| `oset` | Prefix, 2 arguments | `oset ! =` | `\overset{!}{=}` | Place the first argument above the second. |
| `stack` | Prefix, 1 argument | `stack [i=1 // j=2]` | `\substack{i=1\\j=2}` | Multiple lines inside a limit. |
| `stackrel` | Prefix, 2 arguments | `stackrel x y` | `\stackrel{x}{y}` |  |
| `ubrace` | Prefix, 1 argument | `ubrace x` | `\underbrace{x}` |  |
| `uset` | Prefix, 2 arguments | `uset n x` | `\underset{n}{x}` | Place the first argument below the second. |
| `{:` | Open delimiter | `{: x & x>=0 // -x & x<0 :}` | `\begin{cases}x&x\geq0\\-x&x<0\end{cases}` | Each row contains a value and a condition. |
| `␠␠␠␠` | Layout | `x␠␠␠␠y` | `x\quad y` | Four spaces inside math give the same gap as one tab. |
| `␠␠␠␠␠␠␠␠` | Layout | `x␠␠␠␠␠␠␠␠y` | `x\qquad y` | Eight spaces inside math give the same gap as two tabs. |

## Relations

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `!=` | Relation | `x != y` | `x\neq y` |  |
| `!==` | Relation | `x !== y` | `x\not\equiv y` |  |
| `!in` | Relation | `x !in y` | `x\notin y` |  |
| `!sub` | Relation | `x !sub y` | `x\not\subset y` |  |
| `!sub=` | Relation | `x !sub= y` | `x\nsubseteq y` |  |
| `!sup` | Relation | `x !sup y` | `x\not\supset y` |  |
| `!sup=` | Relation | `x !sup= y` | `x\nsupseteq y` |  |
| `!~` | Relation | `x !~ y` | `x\nsim y` |  |
| `!~=` | Relation | `x !~= y` | `x\ncong y` |  |
| `!~~` | Relation | `x !~~ y` | `x\not\approx y` |  |
| `-<` | Relation | `x -< y` | `x\prec y` |  |
| `-<=` | Relation | `x -<= y` | `x\preceq y` |  |
| `<<` | Relation | `x << y` | `x\ll y` |  |
| `<<<` | Relation | `x <<< y` | `x\lll y` |  |
| `<=` | Relation | `x <= y` | `x\leq y` |  |
| `=` | Relation | `x = y` | `x=y` |  |
| `==` | Relation | `x == y` | `x\equiv y` |  |
| `>-` | Relation | `x >- y` | `x\succ y` |  |
| `>-=` | Relation | `x >-= y` | `x\succeq y` |  |
| `>=` | Relation | `x >= y` | `x\geq y` |  |
| `>>` | Relation | `x >> y` | `x\gg y` |  |
| `>>>` | Relation | `x >>> y` | `x\ggg y` |  |
| `in` | Relation | `x in y` | `x\in y` |  |
| `prop` | Relation | `x prop y` | `x\propto y` |  |
| `sub` | Relation | `x sub y` | `x\subset y` |  |
| `sub!=` | Relation | `x sub!= y` | `x\subsetneq y` |  |
| `sub=` | Relation | `x sub= y` | `x\subseteq y` |  |
| `sup!=` | Relation | `x sup!= y` | `x\supsetneq y` |  |
| `sup=` | Relation | `x sup= y` | `x\supseteq y` |  |
| `\|-` | Relation | `x \|- y` | `x\vdash y` |  |
| `\|=` | Relation | `x \|= y` | `x\models y` |  |
| `~` | Relation | `x ~ y` | `x\sim y` |  |
| `~=` | Relation | `x ~= y` | `x\cong y` |  |
| `~~` | Relation | `x ~~ y` | `x\approx y` |  |
| `supset` | Relation | `A supset B` | `A\supset B` | Formerly `sup`. The related spellings `sup=`, `sup!=`, `!sup` and `!sup=` are unchanged. |

## Operators

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `!exists` | Operator | `x !exists y` | `x\nexists y` |  |
| `*` | Operator | `x * y` | `x\cdot y` |  |
| `**` | Operator | `x ** y` | `x\ast y` |  |
| `***` | Operator | `x *** y` | `x\star y` |  |
| `+` | Operator | `x + y` | `x+y` |  |
| `+-` | Operator | `x +- y` | `x\pm y` |  |
| `-` | Operator | `x - y` | `x-y` |  |
| `-+` | Operator | `x -+ y` | `x\mp y` |  |
| `:/` | Operator | `x :/ y` | `x\div y` |  |
| `<>` | Operator | `x <> y` | `x\diamond y` |  |
| `><\|` | Operator | `x ><\| y` | `x\rtimes y` |  |
| `@` | Operator | `x @ y` | `x\circ y` |  |
| `@*` | Operator | `x @* y` | `x\odot y` |  |
| `@+` | Operator | `x @+ y` | `x\oplus y` |  |
| `@-` | Operator | `x @- y` | `x\ominus y` |  |
| `@/` | Operator | `x @/ y` | `x\oslash y` |  |
| `\` | Operator | `A \ B` | `A\setminus B` | Leave space after the backslash. An attached word begins a TeX command. |
| `abs` | Prefix, 1 argument | `abs x` | `\left\|x\right\|` |  |
| `and` | Operator | `x and y` | `x\land y` |  |
| `band` | Operator | `x band y` | `x\bigwedge y` |  |
| `bcap` | Operator | `x bcap y` | `x\bigcap y` |  |
| `bcup` | Operator | `x bcup y` | `x\bigcup y` |  |
| `bcup+` | Operator | `x bcup+ y` | `x\biguplus y` |  |
| `bcup.` | Operator | `bcup. A` | `\bigcupdot A` | Large dotted union. |
| `bor` | Operator | `x bor y` | `x\bigvee y` |  |
| `cap` | Operator | `x cap y` | `x\cap y` |  |
| `ceil` | Prefix, 1 argument | `ceil x` | `\left\lceil x\right\rceil` |  |
| `cup` | Operator | `x cup y` | `x\cup y` |  |
| `cup+` | Operator | `x cup+ y` | `x\uplus y` |  |
| `cup.` | Operator | `A cup. B` | `A\cupdot B` | FastMath defines this dotted union in the export preamble. |
| `dag` | Operator | `x dag y` | `x\dagger y` |  |
| `ddag` | Operator | `x ddag y` | `x\ddagger y` |  |
| `exists` | Operator | `x exists y` | `x\exists y` |  |
| `floor` | Prefix, 1 argument | `floor x` | `\left\lfloor x\right\rfloor` |  |
| `forall` | Operator | `x forall y` | `x\forall y` |  |
| `norm` | Prefix, 1 argument | `norm [u + v]` | `\left\lVert u+v\right\rVert` | Scalable double bars around one argument. |
| `not` | Operator | `x not y` | `x\lnot y` |  |
| `or` | Operator | `x or y` | `x\lor y` |  |
| `root` | Prefix, 2 arguments | `root 3 [x + 1]` | `\sqrt[3]{x+1}` | Index first, radicand second. |
| `sqcap` | Operator | `x sqcap y` | `x\sqcap y` |  |
| `sqcup` | Operator | `x sqcup y` | `x\sqcup y` |  |
| `sqrt` | Prefix, 1 argument | `sqrt x+1` | `\sqrt{x+1}` | A space before the plus sign ends the argument. In `sqrt sqrt x` the inner root takes x first. |
| `xx` | Operator | `x xx y` | `x\times y` |  |
| `\|><` | Operator | `x \|>< y` | `x\ltimes y` |  |
| `\|><\|` | Operator | `x \|><\| y` | `x\bowtie y` |  |

## Arrows

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `'-` | Arrow | `x '- y` | `x\leftharpoonup y` |  |
| `'->` | Arrow | `x '-> y` | `x\hookrightarrow y` |  |
| `,-` | Arrow | `x ,- y` | `x\leftharpoondown y` |  |
| `-'` | Arrow | `x -' y` | `x\rightharpoonup y` |  |
| `-,` | Arrow | `x -, y` | `x\rightharpoondown y` |  |
| `-->` | Arrow | `x --> y` | `x\longrightarrow y` |  |
| `->` | Arrow | `x -> y` | `x\to y` |  |
| `->>` | Arrow | `x ->> y` | `x\twoheadrightarrow y` |  |
| `<-` | Arrow | `x <- y` | `x\gets y` |  |
| `<-'` | Arrow | `x <-' y` | `x\hookleftarrow y` |  |
| `<--` | Arrow | `x <-- y` | `x\longleftarrow y` |  |
| `<-->` | Arrow | `x <--> y` | `x\longleftrightarrow y` |  |
| `<-<` | Arrow | `x <-< y` | `x\leftarrowtail y` |  |
| `<->` | Arrow | `x <-> y` | `x\leftrightarrow y` |  |
| `<<-` | Arrow | `x <<- y` | `x\twoheadleftarrow y` |  |
| `<==` | Arrow | `x <== y` | `x\impliedby y` |  |
| `<==>` | Arrow | `x <==> y` | `x\iff y` |  |
| `<=>` | Arrow | `x <=> y` | `x\Leftrightarrow y` |  |
| `=<` | Arrow | `x =< y` | `x\Leftarrow y` |  |
| `==>` | Arrow | `x ==> y` | `x\implies y` |  |
| `=>` | Arrow | `x => y` | `x\Rightarrow y` |  |
| `>->` | Arrow | `x >-> y` | `x\rightarrowtail y` |  |
| `darr` | Arrow | `x darr y` | `x\downarrow y` |  |
| `downto` | Arrow | `x downto y` | `x\searrow y` |  |
| `nwarr` | Arrow | `x nwarr y` | `x\nwarrow y` |  |
| `swarr` | Arrow | `x swarr y` | `x\swarrow y` |  |
| `uarr` | Arrow | `x uarr y` | `x\uparrow y` |  |
| `upto` | Arrow | `x upto y` | `x\nearrow y` |  |
| `\|-->` | Arrow | `x \|--> y` | `x\longmapsto y` |  |
| `\|->` | Arrow | `x \|-> y` | `x\mapsto y` |  |

## Text and accents

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `'` | Text | `f'` | `f'` |  |
| `Alpha` | Text | `Alpha` | `\Alpha` |  |
| `Beta` | Text | `Beta` | `\Beta` |  |
| `CC` | Text | `CC` | `\mathbb{C}` |  |
| `Chi` | Text | `Chi` | `\Chi` |  |
| `Delta` | Text | `Delta` | `\Delta` |  |
| `EE` | Text | `EE` | `\mathbb{E}` |  |
| `Epsilon` | Text | `Epsilon` | `\Epsilon` |  |
| `Eta` | Text | `Eta` | `\Eta` |  |
| `FF` | Text | `FF` | `\mathbb{F}` |  |
| `Gamma` | Text | `Gamma` | `\Gamma` |  |
| `HH` | Text | `HH` | `\mathbb{H}` |  |
| `Iota` | Text | `Iota` | `\Iota` |  |
| `Kappa` | Text | `Kappa` | `\Kappa` |  |
| `Lambda` | Text | `Lambda` | `\Lambda` |  |
| `Mu` | Text | `Mu` | `\Mu` |  |
| `NN` | Text | `NN` | `\mathbb{N}` |  |
| `Nu` | Text | `Nu` | `\Nu` |  |
| `Omega` | Text | `Omega` | `\Omega` |  |
| `Omicron` | Text | `Omicron` | `\Omicron` |  |
| `PP` | Text | `PP` | `\mathbb{P}` |  |
| `Phi` | Text | `Phi` | `\Phi` |  |
| `Pi` | Text | `Pi` | `\Pi` |  |
| `Psi` | Text | `Psi` | `\Psi` |  |
| `QQ` | Text | `QQ` | `\mathbb{Q}` |  |
| `RR` | Text | `RR` | `\mathbb{R}` |  |
| `Rho` | Text | `Rho` | `\Rho` |  |
| `Sigma` | Text | `Sigma` | `\Sigma` |  |
| `Tau` | Text | `Tau` | `\Tau` |  |
| `Theta` | Text | `Theta` | `\Theta` |  |
| `Upsilon` | Text | `Upsilon` | `\Upsilon` |  |
| `Xi` | Text | `Xi` | `\Xi` |  |
| `ZZ` | Text | `ZZ` | `\mathbb{Z}` |  |
| `Zeta` | Text | `Zeta` | `\Zeta` |  |
| `alpha` | Text | `alpha` | `\alpha` |  |
| `bar` | Prefix, 1 argument | `bar x` | `\bar{x}` | Also `barx`. |
| `bb` | Prefix, 1 argument | `bb [1]` | `\mathbbm{1}` | Also `bbx`. Digit-only groups use `\mathbbm`, with bold digits in the preview. Letters such as `bbR` use `\mathbb`. |
| `beta` | Text | `beta` | `\beta` |  |
| `bold` | Prefix, 1 argument | `bold x` | `\boldsymbol{x}` | Also `boldx`. |
| `cal` | Prefix, 1 argument | `cal x` | `\mathcal{x}` | Also `calx`. |
| `chi` | Text | `chi` | `\chi` |  |
| `ddot` | Prefix, 1 argument | `ddot x` | `\ddot{x}` | Also `ddotx`. |
| `delta` | Text | `delta` | `\delta` |  |
| `dot` | Prefix, 1 argument | `dot x` | `\dot{x}` | Also `dotx`. |
| `epsilon` | Text | `epsilon` | `\varepsilon` | This spelling selects the variant form in TeX. |
| `eta` | Text | `eta` | `\eta` |  |
| `fr` | Prefix, 1 argument | `fr x` | `\mathfrak{x}` | Also `frx`. |
| `gamma` | Text | `gamma` | `\gamma` |  |
| `hat` | Prefix, 1 argument | `hat x` | `\hat{x}` | Also `hatx`. |
| `iota` | Text | `iota` | `\iota` |  |
| `kappa` | Text | `kappa` | `\kappa` |  |
| `lambda` | Text | `lambda` | `\lambda` |  |
| `mu` | Text | `mu` | `\mu` |  |
| `nu` | Text | `nu` | `\nu` |  |
| `ol` | Prefix, 1 argument | `ol x` | `\overline{x}` | Also `olx`. |
| `omega` | Text | `omega` | `\omega` |  |
| `omicron` | Text | `omicron` | `\omicron` |  |
| `phi` | Text | `phi` | `\varphi` | This spelling selects the variant form in TeX. |
| `pi` | Text | `pi` | `\pi` |  |
| `psi` | Text | `psi` | `\psi` |  |
| `rho` | Text | `rho` | `\rho` |  |
| `rm` | Prefix, 1 argument | `rm x` | `\mathrm{x}` |  |
| `script` | Prefix, 1 argument | `script x` | `\mathscr{x}` | Also `scriptx`. |
| `sigma` | Text | `sigma` | `\sigma` |  |
| `tau` | Text | `tau` | `\tau` |  |
| `text` | Prefix, 1 argument | `text "if x > 0"` | `\textrm{if x > 0}` | Use quotes to pass several words as one argument. |
| `theta` | Text | `theta` | `\theta` |  |
| `tilde` | Prefix, 1 argument | `tilde x` | `\tilde{x}` | Also `tildex`. |
| `ul` | Prefix, 1 argument | `ul x` | `\underline{x}` | Also `ulx`. |
| `upsilon` | Text | `upsilon` | `\upsilon` |  |
| `varepsilon` | Text | `varepsilon` | `\epsilon` | The two epsilon names are exchanged. |
| `varkappa` | Text | `varkappa` | `\varkappa` |  |
| `varphi` | Text | `varphi` | `\phi` | The two phi names are exchanged. |
| `varpi` | Text | `varpi` | `\varpi` |  |
| `varrho` | Text | `varrho` | `\varrho` |  |
| `varsigma` | Text | `varsigma` | `\varsigma` |  |
| `vartheta` | Text | `vartheta` | `\vartheta` |  |
| `vec` | Prefix, 1 argument | `vec x` | `\vec{x}` | Also `vecx`. |
| `xi` | Text | `xi` | `\xi` |  |
| `zeta` | Text | `zeta` | `\zeta` |  |
| `bf` | Prefix, 1 argument | `bf1` | `\mathbf{1}` | Also `bfx`. Upright bold letters and digits. Use `bf [A + B]` for a group. |
| `TT` | Text | `A^TT` | `A^{{\scriptscriptstyle \mathsf{T}}}` | Small sans-serif T for a transpose. |
| `ii` | Text | `ii^2 = -1` | `\mathbf{i}^{2}=-1` | Bold i for the imaginary unit. |
| `dd` | Optional attached letter | `dd over ddx` | `\frac{\mathrm{d}}{\mathrm{d}x}` | Also `ddx`. Upright differential. A space ends the command. |
| `ddd` | Optional attached letter | `int 0 to 1 of f(x) dddx` | `\int_{0}^{1}f\left(x\right)\,\mathrm{d}x` | Also `dddx`. The differential includes a leading thin space. |

## Fractions, sums, etc.

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `binom` | Infix | `n binom k` | `\binom{n}{k}` | Choose k elements from n. |
| `coprod` | Optional bounds | `coprod i=1 to n of x` | `\coprod_{i=1}^{n}x` |  |
| `int` | Optional bounds | `int 0 to 1 of x^2 \,dx` | `\int_{0}^{1}x^{2}\,dx` | Write the differential explicitly. |
| `oint` | Optional bounds | `oint C of f(z) \,dz` | `\oint_{C}f\left(z\right)\,dz` | A lower limit alone needs `of`. |
| `over` | Infix | `a+b over c+d` | `\frac{a+b}{c+d}` | Each side takes one group. In `a over sqrt b` the whole root forms the denominator. |
| `prod` | Optional bounds | `prod k=1 to n of k` | `\prod_{k=1}^{n}k` | The product starts after `of`. |
| `sc` | Prefix, 2 arguments | `sc u v` | `\left<u,v\right>` | An inner product with two arguments. |
| `sum` | Optional bounds | `sum i=1 to n of i^2` | `\sum_{i=1}^{n}i^{2}` | The first `to` starts the upper bound. Further occurrences stay in the bound until `of`. |

## Functions

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `arccos` | Function | `arccos(x)` | `\arccos\left(x\right)` |  |
| `arccot` | Function | `arccot(x)` | `\operatorname{arccot}\left(x\right)` |  |
| `arccsc` | Function | `arccsc(x)` | `\operatorname{arccsc}\left(x\right)` |  |
| `arcosh` | Function | `arcosh(x)` | `\operatorname{arcosh}\left(x\right)` |  |
| `arcsec` | Function | `arcsec(x)` | `\operatorname{arcsec}\left(x\right)` |  |
| `arcsin` | Function | `arcsin(x)` | `\arcsin\left(x\right)` |  |
| `arctan` | Function | `arctan(x)` | `\arctan\left(x\right)` |  |
| `arsinh` | Function | `arsinh(x)` | `\operatorname{arsinh}\left(x\right)` |  |
| `artanh` | Function | `artanh(x)` | `\operatorname{artanh}\left(x\right)` |  |
| `cos` | Function | `cos(x)` | `\cos\left(x\right)` |  |
| `cosh` | Function | `cosh(x)` | `\cosh\left(x\right)` |  |
| `cot` | Function | `cot(x)` | `\cot\left(x\right)` |  |
| `csc` | Function | `csc(x)` | `\csc\left(x\right)` |  |
| `lim` | Function | `lim_[x -> 0] f(x)` | `\lim_{x\to0}f\left(x\right)` | Use a subscript on `lim`. Only bound operators consume `to` and `of`. |
| `sec` | Function | `sec(x)` | `\sec\left(x\right)` |  |
| `sin` | Function | `sin x` | `\sin x` | Prints the function name only. Write `sqrt [sin x]` to put both the name and x under a root. |
| `sinh` | Function | `sinh(x)` | `\sinh\left(x\right)` |  |
| `sup` | Function | `sup A` | `\sup A` | Supremum. Use `supset` for the superset relation. |
| `tan` | Function | `tan(x)` | `\tan\left(x\right)` |  |
| `tanh` | Function | `tanh(x)` | `\tanh\left(x\right)` |  |
| `max` | Function | `max(x)` | `\max\left(x\right)` |  |
| `min` | Function | `min(x)` | `\min\left(x\right)` |  |
| `argmax` | Function | `argmax_[x in RR] f(x)` | `\operatorname*{arg\,max}_{x\in\mathbb{R}}f\left(x\right)` | An ordinary subscript supplies the constraint. |
| `argmin` | Function | `argmin_x f(x)` | `\operatorname*{arg\,min}_{x}f\left(x\right)` | Subscripts appear beneath the operator in display math. |
| `inf` | Function | `inf A` | `\inf A` | Infimum. |
| `limsup` | Function | `limsup(x)` | `\limsup\left(x\right)` |  |
| `liminf` | Function | `liminf(x)` | `\liminf\left(x\right)` |  |
| `log` | Function | `log(x)` | `\log\left(x\right)` |  |
| `ln` | Function | `ln(x)` | `\ln\left(x\right)` |  |
| `exp` | Function | `exp(x)` | `\exp\left(x\right)` |  |
| `det` | Function | `det(x)` | `\det\left(x\right)` |  |
| `rank` | Function | `rank(x)` | `\operatorname{rank}\left(x\right)` |  |
| `tr` | Function | `tr(x)` | `\operatorname{tr}\left(x\right)` |  |
| `ker` | Function | `ker(x)` | `\ker\left(x\right)` |  |
| `dim` | Function | `dim(x)` | `\dim\left(x\right)` |  |
| `gcd` | Function | `gcd(x)` | `\gcd\left(x\right)` |  |
| `lcm` | Function | `lcm(x)` | `\operatorname{lcm}\left(x\right)` |  |

## Symbols

| Symbol | Type | Input | LaTeX output | Notes |
| --- | --- | --- | --- | --- |
| `#` | Symbol | `#` | `\#` |  |
| `%` | Symbol | `%` | `\%` |  |
| `...` | Symbol | `...` | `\ldots` |  |
| `/_` | Symbol | `/_` | `\angle` |  |
| `/_\` | Symbol | `/_\ ABC` | `\triangle ABC` | Leave space before the vertices. A final backslash next to the closing dollar escapes it. |
| `:'` | Symbol | `:'` | `\because` |  |
| `:.` | Symbol | `:.` | `\therefore` |  |
| `O/` | Symbol | `O/` | `\varnothing` |  |
| `_\|_` | Symbol | `_\|_` | `\perp` |  |
| `aleph` | Symbol | `aleph` | `\aleph` |  |
| `cdots` | Symbol | `cdots` | `\cdots` |  |
| `ddots` | Symbol | `ddots` | `\ddots` |  |
| `ell` | Symbol | `ell` | `\ell` |  |
| `eth` | Symbol | `eth` | `\eth` |  |
| `frown` | Symbol | `frown` | `\frown` |  |
| `imath` | Symbol | `imath` | `\imath` |  |
| `jmath` | Symbol | `jmath` | `\jmath` |  |
| `nabla` | Symbol | `nabla` | `\nabla` |  |
| `oo` | Symbol | `oo` | `\infty` |  |
| `part` | Symbol | `part` | `\partial` |  |
| `smile` | Symbol | `smile` | `\smile` |  |
| `square` | Symbol | `square` | `\square` |  |
| `vdots` | Symbol | `vdots` | `\vdots` |  |
| `wp` | Symbol | `wp` | `\wp` |  |
| `partial` | Symbol | `partial f` | `\partial f` | Another spelling of `part`. |
| `--` | Symbol | `--` | `\rotatebox[origin=c]{90}{$\|$}` | Horizontal bar. Export uses `graphicx` and the preview uses a centered rule. |

Generated by `npm run build`. Edit [usage notes](tools/symbol-notes.cjs) to customize examples.
