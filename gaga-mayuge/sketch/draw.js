const {chromium}=require('playwright');const path=require('path');
const W='#f1eee6',WS='#d9d5ca',Y='#f3d58b',YS='#dcb763',R='#7a2230',K='#17171a';
let uid=0;
// ガーガー: 原点=頭の中心。頭の横半径 100
function gaga({brow='normal',sailor=false,tilt=0,mouth='smirk'}={}){
 const id='g'+(uid++);
 const brows=brow==='none'?'':`<g fill="${R}">
  <path d="M-62 -36 Q-46 -56 -26 -54 Q-20 -48 -28 -43 Q-44 -40 -56 -30 Q-64 -29 -62 -36Z"/>
  <path d="M62 -36 Q46 -56 26 -54 Q20 -48 28 -43 Q44 -40 56 -30 Q64 -29 62 -36Z"/></g>`;
 return `<g><defs>
 <radialGradient id="${id}w" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#fbf9f3"/><stop offset=".65" stop-color="${W}"/><stop offset="1" stop-color="${WS}"/></radialGradient>
 <radialGradient id="${id}y" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#fae3a6"/><stop offset=".65" stop-color="${Y}"/><stop offset="1" stop-color="${YS}"/></radialGradient></defs>
 <g stroke="#b9b3a4" stroke-width="2.5">
 <ellipse cx="0" cy="140" rx="80" ry="72" fill="url(#${id}w)"/>
 ${sailor?`<path d="M-79 128 Q-84 212 0 212 Q84 212 79 128 Q40 92 0 92 Q-40 92 -79 128Z" fill="#2f62ad" stroke="#1f4680"/>`:''}
 <ellipse cx="-92" cy="122" rx="33" ry="46" transform="rotate(38 -92 122)" fill="${sailor?'#2f62ad':`url(#${id}w)`}" ${sailor?'stroke="#1f4680"':''}/>
 <ellipse cx="92" cy="122" rx="33" ry="46" transform="rotate(-38 92 122)" fill="${sailor?'#2f62ad':`url(#${id}w)`}" ${sailor?'stroke="#1f4680"':''}/>
 ${sailor?`<ellipse cx="-108" cy="143" rx="25" ry="24" fill="url(#${id}w)"/><ellipse cx="108" cy="143" rx="25" ry="24" fill="url(#${id}w)"/>`:''}
 </g>
 ${sailor?`<path d="M-66 96 L0 176 L66 96Z" fill="#fff" stroke="#1f4680" stroke-width="2.5"/><path d="M-52 98 L0 162 L52 98" fill="none" stroke="#2f62ad" stroke-width="4"/>
 <path d="M0 166 L-30 152 L-26 184Z M0 166 L30 152 L26 184Z" fill="#c8323c"/><circle cx="0" cy="167" r="8" fill="#a3222c"/>`:''}
 <g stroke="${YS}" stroke-width="2.5"><ellipse cx="-66" cy="196" rx="46" ry="42" fill="url(#${id}y)"/><ellipse cx="66" cy="196" rx="46" ry="42" fill="url(#${id}y)"/></g>
 <g transform="rotate(${tilt})">
 <path d="M-12 -92 Q-20 -118 -8 -138 Q-4 -122 4 -112 Q8 -124 18 -128 Q14 -108 14 -92Z" fill="${W}" stroke="#b9b3a4" stroke-width="2.5" stroke-linejoin="round"/>
 <ellipse cx="0" cy="0" rx="100" ry="98" fill="url(#${id}w)" stroke="#b9b3a4" stroke-width="2.5"/>
 <path d="M-84 34 Q-82 6 -46 6 Q-20 6 0 12 Q20 6 46 6 Q82 6 84 34 Q82 86 0 88 Q-82 86 -84 34Z" fill="url(#${id}y)" stroke="${YS}" stroke-width="2.5"/>
 ${mouth==='open'?`<path d="M-44 50 Q0 62 44 50 Q34 80 0 80 Q-34 80 -44 50Z" fill="#8c3b34"/><path d="M-20 74 Q0 62 20 74 Q10 80 0 80 Q-10 80 -20 74Z" fill="#e58b80"/>`
 :`<path d="M-62 56 Q-10 76 40 62 Q56 57 62 44" fill="none" stroke="#b98f3c" stroke-width="4" stroke-linecap="round"/>`}
 <g fill="${K}"><ellipse cx="-17" cy="-4" rx="8.5" ry="12"/><ellipse cx="17" cy="-4" rx="8.5" ry="12"/></g>
 <g fill="#fff"><circle cx="-14" cy="-9" r="3"/><circle cx="20" cy="-9" r="3"/></g>
 ${brows}</g></g>`;
}
function penta(){return `<g><ellipse cx="0" cy="6" rx="44" ry="50" fill="#33475f"/><ellipse cx="0" cy="16" rx="31" ry="37" fill="#f6f4ee"/>
 <path d="M-34 -10 Q-32 -34 -10 -26 Q0 -20 10 -26 Q32 -34 34 -10 Q30 12 0 12 Q-30 12 -34 -10Z" fill="#f6f4ee"/>
 <circle cx="-14" cy="-10" r="4.5" fill="${K}"/><circle cx="14" cy="-10" r="4.5" fill="${K}"/><path d="M-9 -2 L9 -2 L0 9Z" fill="#e8923a"/>
 <ellipse cx="-17" cy="56" rx="14" ry="7" fill="#e8923a"/><ellipse cx="17" cy="56" rx="14" ry="7" fill="#e8923a"/>
 <path d="M-44 0 Q-62 14 -52 32 Q-44 28 -40 18Z M44 0 Q62 14 52 32 Q44 28 40 18Z" fill="#33475f"/></g>`}
const worm=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-17 7 Q-10 -13 -2 2 Q6 17 15 -6" fill="none" stroke="#a9525a" stroke-width="12" stroke-linecap="round"/><path d="M-17 7 Q-10 -13 -2 2 Q6 17 15 -6" fill="none" stroke="#e5929a" stroke-width="8.5" stroke-linecap="round"/><circle cx="14" cy="-7" r="1.8" fill="${K}"/></g>`;
const cushion=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-21 -21 Q0 -15 21 -21 Q15 0 21 21 Q0 15 -21 21 Q-15 0 -21 -21Z" fill="#5f8f8a" stroke="#3f6a66" stroke-width="2"/><circle r="3" fill="#3f6a66"/></g>`;
const txt=(x,y,s,t,o='')=>`<text x="${x}" y="${y}" font-size="${s}" ${o}>${t}</text>`;
const F=`font-family="'Hiragino Maru Gothic ProN','Noto Sans CJK JP','IPAGothic',sans-serif"`;
// 設定画
const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="560" viewBox="0 0 1080 560" ${F}>
<rect width="1080" height="560" fill="#e9e3d3"/>
<g transform="translate(190 210)">${gaga({tilt:0})}</g>
<g transform="translate(540 210)">${gaga({brow:'none',mouth:'open'})}
 <g fill="none" stroke="${R}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M-30 -48 Q-60 -62 -76 -95 Q-92 -140 -128 -120 Q-160 -100 -150 -60"/><path d="M30 -48 Q60 -62 76 -95 Q92 -140 128 -120 Q160 -100 150 -60"/></g></g>
<g transform="translate(890 210)">${gaga({sailor:true})}</g>
<g text-anchor="middle" fill="#3a352b" font-weight="700">${txt(190,500,24,'ふだんのガーガー')}${txt(540,500,24,'まゆげ攻撃')}${txt(890,500,24,'昔の青いセーラー服')}</g></svg>`;
// 画面イメージ
const C=56,OX=27,OY=178,cx=c=>OX+C*c+C/2,cy=r=>OY+C*r+C/2;
const line=a=>a.map(([r,c],i)=>(i?'L':'M')+cx(c)+' '+cy(r)).join(' ');
const L=[[5,1],[5,0],[4,0],[3,0],[3,1],[3,2],[2,2],[1,2],[1,1],[0,1]],RR=[[5,4],[5,3],[4,3],[4,4],[4,5]];
let cells='';for(let r=0;r<6;r++)for(let c=0;c<6;c++)cells+=`<rect x="${OX+C*c+2}" y="${OY+C*r+2}" width="${C-4}" height="${C-4}" rx="10" fill="${(r+c)%2?'#f4ecd6':'#ece2c6'}"/>`;
const gx=195,gy=632,gs=.92;
const hair=(d)=>`<path d="${d}" fill="none" stroke="#561520" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${R}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#a04452" stroke-width="3" stroke-dasharray="9 8" stroke-linecap="round" stroke-linejoin="round"/>`;
const joinL=`M${gx-30} ${gy-46} Q${cx(1)} ${gy-60} ${cx(1)} ${gy-92} L${cx(1)} ${cy(5)}`,joinR=`M${gx+30} ${gy-46} Q${cx(4)} ${gy-60} ${cx(4)} ${gy-92} L${cx(4)} ${cy(5)}`;
const screen=`<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844" ${F}>
<rect width="390" height="844" fill="#22322f"/><path d="M0 560 Q195 545 390 560" stroke="#16221f" stroke-width="5" fill="none"/><path d="M130 562 Q120 700 132 844 M268 562 Q280 700 262 844" stroke="#16221f" stroke-width="3" fill="none"/>
<g fill="#f4ecd6">${txt(24,46,14,'きょうの1問','opacity=".75"')}${txt(24,76,24,'黒いソファの上','font-weight="700"')}${txt(366,76,17,'ミミズ あと2匹','text-anchor="end"')}</g>
<rect x="${OX-7}" y="${OY-7}" width="${C*6+14}" height="${C*6+14}" rx="18" fill="#d2c39a"/>${cells}
${[[4,1],[2,1],[3,4],[1,5],[1,3],[2,0]].map(([r,c])=>cushion(cx(c),cy(r))).join('')}
<g transform="translate(${gx} ${gy}) scale(${gs})">${gaga({brow:'none'})}</g>
${hair(joinL+' '+line(L).replace('M','L'))}${hair(joinR+' '+line(RR).replace('M','L'))}
${worm(cx(5),cy(3))}${worm(cx(4),cy(2))}
<rect x="${OX+C*2+2}" y="${OY+2}" width="${C*2-4}" height="${C-4}" rx="10" fill="#c5dbe6"/><g transform="translate(${gx} ${OY-2}) scale(.86)">${penta()}</g>
<circle cx="${cx(5)}" cy="${cy(4)}" r="25" fill="#fff" opacity=".35"/><circle cx="${cx(5)}" cy="${cy(4)}" r="14" fill="#fff" opacity=".6"/>
<g transform="translate(0 6)"><rect x="262" y="700" width="112" height="60" rx="16" fill="#fffaf0"/><path d="M270 712 L250 704 L268 728Z" fill="#fffaf0"/><g fill="#3a352b" font-weight="700" text-anchor="middle">${txt(318,725,14,'ワテにかかれば')}${txt(318,747,14,'余裕どす。')}</g></g></svg>`;
(async()=>{const b=await chromium.launch();for(const [n,s,w,h] of [['gaga-sheet',sheet,1080,560],['game-screen',screen,390,844]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});await p.setContent(`<body style="margin:0">${s}</body>`);await p.screenshot({path:path.join(__dirname,n+'.png')});}await b.close()})();
