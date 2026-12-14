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
]);

module.exports = (input, original) => changed.get(input) ?? original;
