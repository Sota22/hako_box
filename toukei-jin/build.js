// src/ をまとめて1つの HTML を作る。dist/ は Artifact 用、docs/toukei-jin/ は GitHub Pages 用（中身は同じ）
const fs = require('fs'), path = require('path'), { files } = require('./test/load');
const r = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const js = [...files(), 'map.js', 'store.js', 'app.js'].map(r).join('\n;\n').replace(/<\/script/gi, '<\\/script');
const html = r('template.html').replace('/*STYLE*/', () => r('style.css')).replace('/*JS*/', () => js);
for (const d of ['dist', '../docs/toukei-jin']) { const p = path.join(__dirname, d); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, d === 'dist' ? 'toukei-jin.html' : 'index.html'), html); }
console.log('built', html.length, 'bytes');
