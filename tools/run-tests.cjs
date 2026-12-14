// Resolve the test files explicitly. Node versions differ on directory and
// wildcard arguments, and wider discovery can pick up disposable host profiles.
const fs = require('node:fs');
const path = require('node:path');
const directory = path.resolve(__dirname, '../tests');
for (const name of fs.readdirSync(directory).sort()) {
  if (name.endsWith('.test.cjs')) require(path.join(directory, name));
}
