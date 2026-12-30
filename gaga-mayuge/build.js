// src/ をまとめて1ファイルの HTML（../docs/gaga-mayuge/index.html）を作る
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const art = r('art.js'), defs = art.match(/const DEFS = `([\s\S]*?)`;/)[1];
const html = r('template.html').replace('/*STYLE*/', () => r('style.css')).replace('<!--DEFS-->', () => defs)
  .replace('/*SCRIPT*/', () => [r('engine.js'), r('puzzles.js'), art, r('story.js'), r('app.js')].join('\n'));
const out = path.join(__dirname, '../docs/gaga-mayuge');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('built', html.length, 'bytes');
