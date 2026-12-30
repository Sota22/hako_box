// はじめのお話と、全問クリアした後のお話。1場面 = 絵（±190 の正方形）とセリフ
const STORY = (() => {
  const g = (x, y, s, art, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
  const sky = c => `<rect x="-190" y="-190" width="380" height="380" fill="${c}"/>`;
  const ground = c => `<path d="M-190 110Q0 80 190 110V190H-190Z" fill="${c}"/>`;
  const heart = (x, y, s) => g(x, y, s, '<path d="M0 12C-26-6-16-26 0-13C16-26 26-6 0 12Z" fill="#e4684e"/>');
  const pile = (x, y, n) => Array.from({ length: n }, (_, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : 2, c = i - [0, 5, 9][row]; return g(x + (c - [2, 1.5, 1][row]) * 32, y - row * 19, 1, wormArt, (i * 37) % 30 - 15); }).join('');
  const stars = [[-150, -150], [-90, -165], [-160, -70], [-60, -110], [60, -160], [150, -40], [165, -120], [95, -100]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 + 2}" fill="#ffe9a3"/>`).join('');
  const long = x => { const d = `M${24 * x} -48Q${60 * x} -60 ${76 * x} -100T${140 * x} -150T${215 * x} -190`; return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#4d111b" stroke-width="22"/><path d="${d}" stroke="${C.brow}" stroke-width="17"/><path d="${d}" stroke="#b5606d" stroke-width="3" stroke-dasharray="${x > 0 ? '1 10' : '9 9'}"/></g>`; };
  const opening = [
    { art: () => sky('#26365f') + stars + '<path d="M-190 100Q0 20 190 100V190H-190Z" fill="#e3b95c"/><g fill="#c99b3f"><ellipse cx="-130" cy="130" rx="26" ry="9"/><ellipse cx="140" cy="150" rx="30" ry="10"/></g>' + g(0, -20, .72, gagaArt()) + g(0, -112, 1, '<path d="M-30 14L-34-16L-15-2L0-24L15-2L34-16L30 14Z" fill="#ffd35c" stroke="#c99b3f" stroke-width="3" stroke-linejoin="round"/>'),
      text: 'ワテはガーガー。\nダッキー星の王子どす。多分。' },
    { art: () => sky('#f3b8a4') + ground('#e09a80') + heart(-140, -110, 1.6) + heart(135, -130, 2.2) + heart(150, -40, 1.2) + heart(-150, -20, 1.1) + g(0, -50, .74, gagaArt({ happy: true })) + pile(0, 152, 11),
      text: '大好きなママに、\nとっておきのミミズを贈るどす。' },
    { art: () => sky('#8cc9e4') + ground('#e9f5fa') + '<g stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M-180-60H-120M-185-10H-130M-175 40H-125"/></g>' + g(30, 0, 1.9, pentaArt(false, true), 10) + pile(35, -118, 9) + g(-120, 130, 1, wormArt, 20) + g(-165, 150, .9, wormArt, -20),
      text: 'ところが、ペン太がミミズを\nあちこちに隠してしまったどす！' },
    { art: () => sky('#22322f') + '<path d="M-190 90Q0 60 190 90V190H-190Z" fill="#182421"/>' + g(0, 0, .86, gagaArt({ brow: false }) + long(-1) + long(1)),
      text: 'でも、ワテには眉毛があるどす。\n伸ばして、全部とり返すどす！' },
  ];
  const ending = [
    { art: () => sky('#8cc9e4') + ground('#e9f5fa') + g(0, 70, 1.8, pentaArt(true), 82) + '<g font-weight="900" fill="#33475f" text-anchor="middle"><text x="-70" y="-70" font-size="30" transform="rotate(-8 -70 -70)">ひゃは…</text><text x="75" y="-30" font-size="24" transform="rotate(8 75 -30)">はは…</text></g>',
      text: 'ペン太は、笑いすぎて\n動けなくなったどす。' },
    { art: () => sky('#ffe0a8') + ground('#d9a765') + g(-75, -30, .68, gagaArt({ sailor: true })) + g(112, 62, 1.15, pentaArt(false)) + g(42, 60, 1.5, wormArt),
      text: 'しゃあないどすなあ。\n1匹だけ、分けたげるどす。' },
    { art: () => sky('#f3b8a4') + ground('#e09a80') + heart(-145, -120, 1.8) + heart(145, -125, 2.2) + g(0, -55, .74, gagaArt({ sailor: true, happy: true })) + pile(0, 155, 11),
      text: '残りはぜんぶ、ママのもんどす。\n…食べはらへんのどすか？' },
  ];
  return { opening, ending };
})();
