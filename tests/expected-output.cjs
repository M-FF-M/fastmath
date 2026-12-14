// The JavaScript snapshots are immutable. These are the only intentional
// output changes among the fixed cases and all their typing prefixes.
// Each replacement is identical in compact and spaced output.
const changed = new Map([
  ['l||', '\\left\\lVert\\right.'],
  ['l||x', '\\left\\lVert x\\right.'],
  ['l||x ', '\\left\\lVert x\\right.'],
  ['l||x r', '\\left\\lVert x r\\right.'],
  ['l||x r|', '\\left\\lVert x\\right|'],
  ['l||x r||', '\\left\\lVert x\\right\\rVert'],
  ['x^2_', 'x_{}^{2}'],
  ['x^2_i', 'x_{i}^{2}'],
  ['l?', 'l?'],
  ['l?x', 'l?x'],
  ['l?x ', 'l?x'],
  ['l?x r', 'l?x r'],
  ['l?x r.', '\\left.l?x\\right.'],
  ['x --', 'x\\rotatebox[origin=c]{90}{$|$}'],
  ['x dd', 'x\\mathrm{d}'],
  ['x dda', 'x\\mathrm{d}a'],
  ['dd', '\\mathrm{d}'],
  ['ddo', '\\mathrm{d}o'],
  ['x sup', 'x\\sup'],
  ['x sup ', 'x\\sup'],
  ['x sup y', 'x\\sup y'],
  ['x sup!', 'x\\sup!'],
]);

module.exports = (input, original) => changed.get(input) ?? original;

// Keep exact ranges and nesting under test for the few changed typing
// prefixes too. A question mark no longer takes the letter l as a qualifier.
const letters = ['  string "l" [0,1) inline=true wSpaceSkip',
  '  string "?" [1,2) inline=true', '  string "x" [2,3) inline=true'];
const list = end => `groupList [0,${end}) inline=true`;
const grouped = ['  arg[0] ' + list(3), ...letters.map(line => '  ' + line)];
const right = '  string "r" [4,5) inline=true wSpaceSkip';
const dot = 'token "." [5,6) inline=true close wSpaceSkip';
const qualifier = '    qualifier token "r" [4,5) inline=true';
const x = '  string "x" [0,1) inline=true wSpaceSkip';
module.exports.tree = (input, stage, original) => {
  const tokens = stage === 'tokens';
  switch (input) {
    case 'l?': return [list(2), ...letters.slice(0, 2)];
    case 'l?x':
    case 'l?x ': return [list(3), ...letters];
    case 'l?x r': return [list(5), ...(tokens ? letters : ['  ' + list(3), ...grouped.slice(1)]), right];
    case 'l?x r.': return tokens ? [list(6), ...letters, '  ' + dot, qualifier] : [
      'bracketedGroup [0,6) inline=true', '  opening token "." [0,0) inline=true open',
      '    qualifier token "l" [0,0) inline=true', ...grouped, '  closing ' + dot, qualifier,
    ];
    case 'x --': return [list(4), x, '  token "--" [2,4) inline=true wSpaceSkip'];
    case 'x dd': return [list(4), x, '  token "dd" [2,4) inline=true wSpaceSkip'];
    case 'x dda': return [list(5), x, '  token "dd" [2,5) inline=true wSpaceSkip',
      '    arg[0] string "a" [4,5) inline=true'];
    case 'dd':
    case 'ddo': {
      const atom = [`token "dd" [0,${input.length}) inline=true wSpaceSkip`];
      if (input === 'ddo') atom.push('  arg[0] string "o" [2,3) inline=true');
      return tokens ? [list(input.length), ...atom.map(line => '  ' + line)] : atom;
    }
    default: return original;
  }
};
