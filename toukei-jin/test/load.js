// src の関数と問題データを Node から使う
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = path.join(__dirname, '..', 'src');
const files = () => ['bank.js', 'areas.js', 'q/terms.js', ...fs.readdirSync(path.join(src, 'q')).filter(f => f.endsWith('.js') && f !== 'terms.js').sort().map(f => 'q/' + f), 'core.js'].filter(f => fs.existsSync(path.join(src, f)));
const names = ['BANK', 'AREAS', 'REGIONS', 'bank', 'make', 'variants', 'F', 'tx', 'mx', 'numOk', 'tolOf', 'Core'];
module.exports = (only) => {
  const code = files().filter(f => !only || !f.startsWith('q/') || f === 'q/terms.js' || only.includes(path.basename(f, '.js'))).map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n;\n');
  return vm.runInNewContext(`(()=>{${code}\n;return {${names.map(n => `${n}: typeof ${n}==='undefined'?undefined:${n}`)}}})()`, { console, Math, Date });
};
module.exports.files = files;
