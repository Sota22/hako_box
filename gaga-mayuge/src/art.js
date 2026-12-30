// 絵（すべて SVG の文字列）
const C = { white: '#f1eee6', edge: '#b9b3a4', yellow: '#f3d58b', yedge: '#dcb763', brow: '#7a2230', ink: '#17171a', blue: '#2f62ad', bedge: '#1f4680' };
const DEFS = `<defs>
<radialGradient id="fur" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#fbf9f3"/><stop offset=".65" stop-color="#f1eee6"/><stop offset="1" stop-color="#d9d5ca"/></radialGradient>
<radialGradient id="felt" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#fae3a6"/><stop offset=".65" stop-color="#f3d58b"/><stop offset="1" stop-color="#dcb763"/></radialGradient></defs>`;

// ガーガー。原点は頭の中心、頭の半径は約100
function gagaArt({ brow = true, sailor = false, happy = false } = {}) {
  const arm = x => `<ellipse cx="${92 * x}" cy="122" rx="33" ry="46" transform="rotate(${-38 * x} ${92 * x} 122)" fill="${sailor ? C.blue : 'url(#fur)'}" stroke="${sailor ? C.bedge : C.edge}"/>` +
    (sailor ? `<ellipse cx="${108 * x}" cy="143" rx="25" ry="24" fill="url(#fur)" stroke="${C.edge}"/>` : '');
  return `<g stroke-width="2.5">
  <ellipse cy="140" rx="80" ry="72" fill="url(#fur)" stroke="${C.edge}"/>
  ${sailor ? `<path d="M-79 128Q-84 212 0 212Q84 212 79 128Q40 92 0 92Q-40 92-79 128Z" fill="${C.blue}" stroke="${C.bedge}"/>` : ''}${arm(-1)}${arm(1)}
  ${sailor ? `<path d="M-66 96L0 176L66 96Z" fill="#fff" stroke="${C.bedge}"/><path d="M-52 98L0 162L52 98" fill="none" stroke="${C.blue}" stroke-width="4"/><path d="M0 166L-30 152L-26 184ZM0 166L30 152L26 184Z" fill="#c8323c"/><circle cy="167" r="8" fill="#a3222c"/>` : ''}
  <g fill="url(#felt)" stroke="${C.yedge}"><ellipse cx="-66" cy="196" rx="46" ry="42"/><ellipse cx="66" cy="196" rx="46" ry="42"/></g>
  <path d="M-12-92Q-20-118-8-138Q-4-122 4-112Q8-124 18-128Q14-108 14-92Z" fill="${C.white}" stroke="${C.edge}" stroke-linejoin="round"/>
  <ellipse rx="100" ry="98" fill="url(#fur)" stroke="${C.edge}"/>
  <path d="M-84 34Q-82 6-46 6Q-20 6 0 12Q20 6 46 6Q82 6 84 34Q82 86 0 88Q-82 86-84 34Z" fill="url(#felt)" stroke="${C.yedge}"/>
  ${happy ? '<path d="M-44 48Q0 60 44 48Q34 80 0 80Q-34 80-44 48Z" fill="#8c3b34"/><path d="M-20 74Q0 62 20 74Q10 80 0 80Q-10 80-20 74Z" fill="#e58b80"/>' : '<path d="M-62 56Q-10 76 40 62Q56 57 62 44" fill="none" stroke="#b98f3c" stroke-width="4" stroke-linecap="round"/>'}
  <g fill="${C.ink}"><ellipse cx="-17" cy="-4" rx="8.5" ry="12"/><ellipse cx="17" cy="-4" rx="8.5" ry="12"/></g><g fill="#fff"><circle cx="-14" cy="-9" r="3"/><circle cx="20" cy="-9" r="3"/></g>
  ${brow ? `<g fill="${C.brow}"><path d="M-62-36Q-46-56-26-54Q-20-48-28-43Q-44-40-56-30Q-64-29-62-36Z"/><path d="M62-36Q46-56 26-54Q20-48 28-43Q44-40 56-30Q64-29 62-36Z"/></g>` : ''}</g>`;
}
// ペン太。lost のときは眉毛でくすぐられて笑い泣き
function pentaArt(lost, up = false) {
  const wing = up ? 'M-38-6Q-66-22-72-50Q-54-46-32-24ZM38-6Q66-22 72-50Q54-46 32-24Z' : 'M-44 0Q-62 14-52 32Q-44 28-40 18ZM44 0Q62 14 52 32Q44 28 40 18Z';
  return `<ellipse cy="6" rx="44" ry="50" fill="#33475f"/><ellipse cy="16" rx="31" ry="37" fill="#f6f4ee"/><path d="M-34-10Q-32-34-10-26Q0-20 10-26Q32-34 34-10Q30 12 0 12Q-30 12-34-10Z" fill="#f6f4ee"/>
  ${lost ? `<g fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M-20-14L-10-9L-20-4M20-14L10-9L20-4"/></g><g fill="#5fb4dc"><path d="M-27-4q-8 10-2 14q7 0 2-14zM27-4q8 10 2 14q-7 0-2-14z"/></g><path d="M-9 0L9 0L0 -8Z" fill="#e8923a"/><path d="M-9 2L9 2L0 14Z" fill="#cf7526"/>`
    : `<g fill="${C.ink}"><circle cx="-14" cy="-10" r="4.5"/><circle cx="14" cy="-10" r="4.5"/></g><path d="M-9-2L9-2L0 9Z" fill="#e8923a"/>`}
  <g fill="#e8923a"><ellipse cx="-17" cy="56" rx="14" ry="7"/><ellipse cx="17" cy="56" rx="14" ry="7"/></g><path d="${wing}" fill="#33475f"/>`;
}
// クリアした瞬間の大写し。両側から伸びた眉毛が、ペン太の脇をくすぐる
function tickleArt() {
  const brow = x => {
    const d = `M${230 * x} 96C${190 * x} 130 ${168 * x} 20 ${128 * x} 44S${104 * x} 74 ${70 * x} 40`;
    const hair = [[0, 0], [9, -15], [9, 15]].map(([a, b]) => `M${70 * x} 40L${(58 + a) * x} ${40 + b}`).join('');
    return `<g class="tickle t${x > 0 ? 2 : 1}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}${hair}" stroke="#4d111b" stroke-width="27"/><path d="${d}" stroke="${C.brow}" stroke-width="22"/><path d="${hair}" stroke="${C.brow}" stroke-width="12"/><path d="${d}" stroke="#b5606d" stroke-width="3" stroke-dasharray="${x > 0 ? '1 10' : '9 9'}"/></g>`;
  };
  const word = (x, y, r, t, s) => `<text x="${x}" y="${y}" transform="rotate(${r} ${x} ${y})" font-size="${s}" text-anchor="middle">${t}</text>`;
  return `<g class="laugh"><g transform="scale(1.7)">${pentaArt(true, true)}</g></g>${brow(-1)}${brow(1)}
  <g class="words" font-weight="900" fill="#fff8ea" stroke="#4d111b" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${word(-124, -36, -12, 'こちょ', 30)}${word(-118, 0, -6, 'こちょ', 24)}${word(124, -36, 12, 'こちょ', 30)}${word(118, 0, 6, 'こちょ', 24)}</g>
  <g font-weight="900" fill="#33475f">${word(0, -112, 0, 'ひゃははは！', 32)}</g>`;
}
const wormArt = '<g fill="none" stroke-linecap="round"><path d="M-17 7Q-10-13-2 2Q6 17 15-6" stroke="#fff5ea" stroke-width="15"/><path d="M-17 7Q-10-13-2 2Q6 17 15-6" stroke="#a9525a" stroke-width="12"/><path d="M-17 7Q-10-13-2 2Q6 17 15-6" stroke="#e5929a" stroke-width="8.5"/></g><circle cx="14" cy="-7" r="1.9" fill="#17171a"/>';

// 舞台。bg は 400×800 の背景、block は障害物（±22 の大きさ）
const STAGES = [
  { name: '黒いソファ', color: '#22322f',
    bg: '<rect width="400" height="800" fill="#22322f"/><path d="M-10 0H410V470Q200 440-10 470Z" fill="#2b3f3b"/><g fill="none" stroke="#182421" stroke-width="5"><path d="M-10 470Q200 440 410 470"/><path d="M120 0Q132 230 116 458M282 0Q270 230 286 458M128 462Q112 640 126 800M274 462Q290 640 276 800" stroke-width="3"/></g><g fill="none" stroke="#5d7f78" stroke-width="7" stroke-linecap="round" opacity=".35"><path d="M20 60Q34 150 24 240M368 40Q354 120 372 210M20 540Q60 530 90 540M320 530Q350 526 384 536"/></g>',
    block: '<path d="M-21-21Q0-15 21-21Q15 0 21 21Q0 15-21 21Q-15 0-21-21Z" fill="#5f8f8a" stroke="#3f6a66" stroke-width="2"/><circle r="3" fill="#3f6a66"/>' },
  { name: '台所', color: '#a9492f',
    bg: '<rect width="400" height="800" fill="#c4603f"/><path d="M0 0H400V480H0Z" fill="#b9543a"/><g stroke="#cf7556" stroke-width="3">' + [80, 160, 240, 320, 400].map(y => `<path d="M0 ${y}H400"/>`).join('') + [40, 120, 200, 280, 360].map(x => `<path d="M${x} 0V480"/>`).join('') + '</g><path d="M0 470H400V500H0Z" fill="#f0c98a"/><path d="M0 500H400V800H0Z" fill="#8f3c28"/><path d="M200 500V800" stroke="#722c1c" stroke-width="4"/>',
    block: '<path d="M-26-4H26" stroke="#2f4858" stroke-width="7" stroke-linecap="round"/><path d="M-19-9H19V12Q19 20 11 20H-11Q-19 20-19 12Z" fill="#4c7189"/><path d="M-21-9Q0-23 21-9Z" fill="#7ea2b8"/><circle cy="-18" r="4" fill="#2f4858"/>' },
  { name: '庭', color: '#3f6f3a',
    bg: '<rect width="400" height="800" fill="#8ccbe0"/><circle cx="330" cy="70" r="42" fill="#ffe9a3"/><path d="M0 170Q110 90 230 160T400 140V800H0Z" fill="#83b364"/><path d="M0 330Q130 270 260 330T400 320V800H0Z" fill="#5f9750"/><path d="M0 520Q190 460 400 520V800H0Z" fill="#437a3e"/><g fill="#fff"><circle cx="26" cy="560" r="6"/><circle cx="372" cy="580" r="6"/><circle cx="44" cy="650" r="5"/><circle cx="352" cy="680" r="5"/></g>',
    block: '<g fill="#e4684e"><circle cx="-8" cy="-13" r="8"/><circle cx="8" cy="-13" r="8"/><circle cy="-21" r="8"/><circle cy="-6" r="8"/></g><circle cy="-13" r="5" fill="#ffe08a"/><path d="M-18-1H18L13 21H-13Z" fill="#b5683c"/><path d="M-20-3H20V5H-20Z" fill="#c97d4d"/>' },
  { name: 'ペン太の氷の家', color: '#2d6a92',
    bg: '<rect width="400" height="800" fill="#2f78a5"/><path d="M0 0H400V500H0Z" fill="#5aa7cd"/><path d="M-20 500V240Q-20 20 200 20Q420 20 420 240V500Z" fill="#8cc9e4"/><g fill="none" stroke="#b9e2f2" stroke-width="4"><path d="M-10 160Q200 60 410 160M-20 300Q200 210 420 300M-20 430Q200 350 420 430M130 28L100 110M270 28L300 110M200 90V235M60 140L30 262M340 140L370 262"/></g><path d="M0 480Q100 455 200 480T400 478V800H0Z" fill="#e9f5fa"/><path d="M0 600Q200 560 400 610V800H0Z" fill="#cfe6f1"/>',
    block: '<path d="M-20-12L-10-21H21V11L11 21H-20Z" fill="#7cc4e6"/><path d="M-20-12H11V21H-20Z" fill="#a9ddf2"/><path d="M11-12L21-21M-12-4L-4-4M-13 3V12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' },
];
