// Loads the browser source files into Node for tests (they attach to globalThis.HL).
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(files) {
  for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), { filename: f });
  return globalThis.HL;
};
