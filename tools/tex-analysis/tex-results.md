# Analyzing common TeX patterns

From the repository root, run `node tools/tex-analysis/tex-analyzer.js`.
Check `searchFolder` in [the analyzer](tex-analyzer.js) first. It is relative
to the working directory and points outside the repository by default.

## Results

```
============================== TeX Analyzer ==============================
Analyzes commonly used math expressions in .tex files.
Searching directory: ../../Studium/...

Results:
Skipped FunktionalePUndVerifikation.
Skipped parity-learning.
Searched 181 directories and found 172 tex files.
Skipped 22 git directories, 7 vscode directories, 68 _minted directories and 7 svg-inkscape directories.
Found 13585 math expressions.

Characters: 453073, non-whitespace characters: 402393
Different characters: 97, different commands: 345

Only printing 10 most common charactes in all details; summary after that.
Character \     Frequency:  10.881 %, Frequency under non-whitespace:  12.251 %
Character space Frequency:   9.764 %
Character t     Frequency:   6.779 %, Frequency under non-whitespace:   7.633 %
Character i     Frequency:   4.769 %, Frequency under non-whitespace:   5.369 %
Character e     Frequency:   4.307 %, Frequency under non-whitespace:   4.849 %
Character r     Frequency:   4.087 %, Frequency under non-whitespace:   4.601 %
Character l     Frequency:   3.669 %, Frequency under non-whitespace:   4.132 %
Character a     Frequency:   3.474 %, Frequency under non-whitespace:   3.912 %
Character f     Frequency:   3.102 %, Frequency under non-whitespace:   3.493 %
Character {     Frequency:   3.097 %, Frequency under non-whitespace:   3.487 %
}, h, g, n, _, m, s, b, ), (
c, 1, o, =, ^, p, x, d, q, u
,, 2, 0, -, v, y, \n, \r, A, +
|, P, k, ', \t, V, 3, X, :, Q
&, T, S, R, N, E, B, K, w, [
M, G, 4, >, F, ], C, z, I, <
;, j, ., Y, O, H, 5, 6, U, #
Z, !, L, 9, 7, %, 8, D, J, "
/, @, W, ~, *, ?, ä

Only printing 100 most common commands in all details; summary after that.
Command right)                Frequency:  12.958 %
Command left(                 Frequency:  12.936 %
Command in                    Frequency:   4.688 %
Command frac                  Frequency:   3.538 %
Command cdot                  Frequency:   2.020 %
Command right|                Frequency:   1.947 %
Command right\}               Frequency:   1.940 %
Command left\{                Frequency:   1.940 %
Command sigma                 Frequency:   1.934 %
Command left|                 Frequency:   1.860 %
Command infty                 Frequency:   1.723 %
Command mathbb                Frequency:   1.514 %
Command textrm                Frequency:   1.505 %
Command leq                   Frequency:   1.414 %
Command \                     Frequency:   1.325 %
Command mathcal               Frequency:   1.287 %
Command mu                    Frequency:   1.269 %
Command \r                    Frequency:   1.134 %
Command lambda                Frequency:   1.062 %
Command sum                   Frequency:   1.014 %
Command ;                     Frequency:   0.967 %
Command left[                 Frequency:   0.938 %
Command subseteq              Frequency:   0.929 %
Command to                    Frequency:   0.922 %
Command neq                   Frequency:   0.885 %
Command int                   Frequency:   0.865 %
Command varepsilon            Frequency:   0.860 %
Command left\lVert            Frequency:   0.856 %
Command right\rVert           Frequency:   0.856 %
Command beta                  Frequency:   0.851 %
Command right]                Frequency:   0.840 %
Command geq                   Frequency:   0.827 %
Command limits                Frequency:   0.802 %
Command varphi                Frequency:   0.787 %
Command sqrt                  Frequency:   0.747 %
Command delta                 Frequency:   0.740 %
Command tau                   Frequency:   0.700 %
Command ldots                 Frequency:   0.687 %
Command implies               Frequency:   0.676 %
Command alpha                 Frequency:   0.618 %
Command cap                   Frequency:   0.611 %
Command ast                   Frequency:   0.605 %
Command Prb                   Frequency:   0.549 %
Command Ex                    Frequency:   0.538 %
Command overset               Frequency:   0.525 %
Command forall                Frequency:   0.522 %
Command mathfrak              Frequency:   0.511 %
Command nabla                 Frequency:   0.469 %
Command bbF                   Frequency:   0.469 %
Command overline              Frequency:   0.467 %
Command times                 Frequency:   0.440 %
Command setminus              Frequency:   0.438 %
Command pi                    Frequency:   0.431 %
Command bbR                   Frequency:   0.389 %
Command cup                   Frequency:   0.378 %
Command gets                  Frequency:   0.369 %
Command bar                   Frequency:   0.367 %
Command midd|                 Frequency:   0.345 %
Command omega                 Frequency:   0.331 %
Command mathbbm               Frequency:   0.302 %
Command phi                   Frequency:   0.278 %
Command iff                   Frequency:   0.276 %
Command varrho                Frequency:   0.276 %
Command supp                  Frequency:   0.271 %
Command lim                   Frequency:   0.262 %
Command bigcup                Frequency:   0.258 %
Command log                   Frequency:   0.244 %
Command land                  Frequency:   0.236 %
Command circ                  Frequency:   0.233 %
Command bigcap                Frequency:   0.224 %
Command eta                   Frequency:   0.216 %
Command color                 Frequency:   0.213 %
Command end                   Frequency:   0.213 %
Command begin                 Frequency:   0.211 %
Command calM                  Frequency:   0.209 %
Command hat                   Frequency:   0.207 %
Command Omega                 Frequency:   0.202 %
Command exists                Frequency:   0.200 %
Command varnothing            Frequency:   0.196 %
Command bbN                   Frequency:   0.191 %
Command calA                  Frequency:   0.178 %
Command qquad                 Frequency:   0.173 %
Command min                   Frequency:   0.167 %
Command subset                Frequency:   0.162 %
Command gamma                 Frequency:   0.162 %
Command rho                   Frequency:   0.160 %
Command ge                    Frequency:   0.156 %
Command left<                 Frequency:   0.153 %
Command divides               Frequency:   0.151 %
Command longrightarrow        Frequency:   0.147 %
Command right>                Frequency:   0.147 %
Command quad                  Frequency:   0.142 %
Command tilde                 Frequency:   0.142 %
Command space                 Frequency:   0.142 %
Command pm                    Frequency:   0.142 %
Command varlimsup             Frequency:   0.138 %
Command underbrace            Frequency:   0.138 %
Command iota                  Frequency:   0.136 %
Command prod                  Frequency:   0.129 %
Command right[                Frequency:   0.127 %
", conv, calF, notin, m, exp, left., sup, nu, mapsto
max, xi, Fin, bbC, bbQ, varliminf, frO, MP, lVert, rVert
}, kernel, \n, binom, cong, calO, textcolor, diver, downarrow, bbP
det, {, polyring, text, otimes, diff, vec, last, cen, not
deg, uncover, uparrow, Phi, dots, le, ell, bbZ, operatorname, cBrc
dx, calG, left], arctan, Inf, uplus, equiv, br, biguplus, calT
sim, psi, inf, vdots, energy, modulo, boldsymbol, mdprunsf, calB, aff
calC, gl, triangle, mmod, right\rceil, imag, left\lceil, specl, gen, ln
lor, sin, partial, supseteq, neg, approx, div, right., probevent, vphantom
normalisator, Var, lin, sgn, Gamma, vert, Runs, subsetneq, kappa, bigcupdot
rVal, displaystyle, blacktriangleleft, asVal, begingroup, degr, left\lfloor, aut, cupdot, call
relint, mid, check, right\rfloor, Idd, supset, cr, trianglelefteq, Psi, vDash
ord, gr, psl, rec, Cov, nsubseteq, Prbc, ggt, dist, Val
hphantom, substack, cos, frR, :, bbE, leftarrow, dim, frB, interior
Sigma, ndivides, Parity, epsilon, Pi, ivar, rrbracket, defiff, centralisator, llbracket
zeta, mathring, inn, calP, Call, clo, ni, stackrel, asrVal, calE
#, bbB, nexists, only, potring, subsection, impliedby, ddots, label, compl
Poi, enc, Bin, rank, dotsm, BIN, frD, mathrm, mod, section
cond, ref, calR, textproc, emptyset, Rightarrow, pow, frM, POI, runs
expect, eclose, liminf, scriptstyle, ight, underline, ,, nearrow, bordermatrix, rightarrow
Hyp, sVal, underset, Geo, p, Par, srVal, frL, Theta, right\rrbracket
theta, left\llbracket, n, overbrace, pmin, COV, calD, Delta, searrow, mathbf
dagger, kgv, ker, frP, mdpruns, i, &, chi, frF, argmax
gcd, supsetneq, mp, qedhere, tan, ext, pos, scriptscriptstyle, argmin, nleq
Enc, mec, notag, autotomdp, ASu
```
