// Realistic illustrated SVG thumbnails for all 16 games

export function getGameArt(gameId) {
  switch (gameId) {
    case 'football':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#2f8544"/>
        <rect x="0" y="0" width="54" height="180" fill="#28753b"/>
        <rect x="108" y="0" width="54" height="180" fill="#28753b"/>
        <rect x="216" y="0" width="54" height="180" fill="#28753b"/>
        <rect x="16" y="16" width="288" height="148" fill="none" stroke="#fff" stroke-width="3"/>
        <line x1="160" y1="16" x2="160" y2="164" stroke="#fff" stroke-width="3"/>
        <circle cx="160" cy="90" r="32" fill="none" stroke="#fff" stroke-width="3"/>
        <circle cx="96" cy="90" r="18" fill="#2563eb" stroke="#fff" stroke-width="3"/>
        <text x="96" y="96" text-anchor="middle" fill="#fff" font-size="14" font-weight="800" font-family="sans-serif">1</text>
        <circle cx="224" cy="90" r="18" fill="#dc2626" stroke="#fff" stroke-width="3"/>
        <text x="224" y="96" text-anchor="middle" fill="#fff" font-size="14" font-weight="800" font-family="sans-serif">2</text>
        <circle cx="160" cy="90" r="11" fill="#fff" stroke="#111" stroke-width="2"/>
        <circle cx="160" cy="90" r="4" fill="#111"/>
      </svg>`;

    case 'shooting':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#475569"/>
        <rect x="132" y="54" width="56" height="72" fill="#94a3b8" stroke="#1e293b" stroke-width="3"/>
        <rect x="44" y="28" width="56" height="32" fill="#92400e" stroke="#451a03" stroke-width="3"/>
        <rect x="220" y="120" width="56" height="32" fill="#92400e" stroke="#451a03" stroke-width="3"/>
        <circle cx="62" cy="126" r="16" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
        <line x1="74" y1="120" x2="128" y2="96" stroke="#fde047" stroke-width="4" stroke-dasharray="10 8"/>
        <circle cx="256" cy="52" r="16" fill="#dc2626" stroke="#0f172a" stroke-width="2"/>
        <circle cx="212" cy="70" r="14" fill="none" stroke="#ef4444" stroke-width="2.5"/>
        <line x1="212" y1="50" x2="212" y2="90" stroke="#ef4444" stroke-width="2"/>
        <line x1="192" y1="70" x2="232" y2="70" stroke="#ef4444" stroke-width="2"/>
      </svg>`;

    case 'cycling':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="sky-cy" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0284c7"/><stop offset="1" stop-color="#bae6fd"/></linearGradient></defs>
        <rect width="320" height="120" fill="url(#sky-cy)"/>
        <polygon points="0,120 65,58 130,115 205,46 270,110 320,76 320,120" fill="#64748b"/>
        <path d="M0,122 Q90,94 170,122 T320,114 L320,180 L0,180 Z" fill="#4d7c0f"/>
        <path d="M0,142 Q90,114 170,142 T320,134 L320,180 L0,180 Z" fill="#334155"/>
        <g transform="translate(115,134)">
          <circle cx="-22" cy="0" r="16" fill="none" stroke="#18181b" stroke-width="4"/>
          <circle cx="22" cy="0" r="16" fill="none" stroke="#18181b" stroke-width="4"/>
          <polyline points="-22,0 0,0 14,-20 -10,-20 -22,0" fill="none" stroke="#2563eb" stroke-width="4"/>
          <circle cx="10" cy="-38" r="9" fill="#facc15"/>
        </g>
        <g transform="translate(215,140)">
          <circle cx="-22" cy="0" r="16" fill="none" stroke="#18181b" stroke-width="4"/>
          <circle cx="22" cy="0" r="16" fill="none" stroke="#18181b" stroke-width="4"/>
          <polyline points="-22,0 0,0 14,-20 -10,-20 -22,0" fill="none" stroke="#dc2626" stroke-width="4"/>
          <circle cx="10" cy="-38" r="9" fill="#f8fafc"/>
        </g>
      </svg>`;

    case 'carracing':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#2f6e38"/>
        <path d="M0,120 Q80,95 160,115 T320,90 L320,180 L0,180 Z" fill="#285f30"/>
        <path d="M-10,145 C65,140 90,70 165,68 C220,66 240,128 335,102" fill="none" stroke="#c2a073" stroke-width="64" stroke-linecap="round"/>
        <path d="M-10,145 C65,140 90,70 165,68 C220,66 240,128 335,102" fill="none" stroke="#dc2626" stroke-width="46" stroke-dasharray="14 14"/>
        <path d="M-10,145 C65,140 90,70 165,68 C220,66 240,128 335,102" fill="none" stroke="#f8fafc" stroke-width="46" stroke-dasharray="14 14" stroke-dashoffset="14"/>
        <path d="M-10,145 C65,140 90,70 165,68 C220,66 240,128 335,102" fill="none" stroke="#31363f" stroke-width="38"/>
        <path d="M-10,145 C65,140 90,70 165,68 C220,66 240,128 335,102" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-dasharray="12 12"/>
        <g fill="#1b4d23"><circle cx="48" cy="40" r="18"/><circle cx="72" cy="30" r="15"/><circle cx="272" cy="34" r="19"/><circle cx="242" cy="148" r="18"/><circle cx="274" cy="154" r="15"/></g>
        <g transform="translate(132,74) rotate(-18)">
          <rect x="-18" y="-8" width="36" height="16" rx="5" fill="#dc2626"/>
          <rect x="4" y="-6" width="9" height="12" rx="2" fill="#1e293b"/>
          <rect x="-20" y="-9" width="5" height="18" rx="1" fill="#111"/>
        </g>
        <g transform="translate(202,88) rotate(26)">
          <rect x="-18" y="-8" width="36" height="16" rx="5" fill="#2563eb"/>
          <rect x="4" y="-6" width="9" height="12" rx="2" fill="#1e293b"/>
          <rect x="-20" y="-9" width="5" height="18" rx="1" fill="#111"/>
        </g>
      </svg>`;

    case 'bikeracing':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sky-br" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1e3a8a"/><stop offset="0.52" stop-color="#c2410c"/><stop offset="1" stop-color="#fb923c"/></linearGradient>
        </defs>
        <rect width="320" height="90" fill="url(#sky-br)"/>
        <circle cx="160" cy="76" r="24" fill="#fde68a" opacity="0.9"/>
        <polygon points="0,84 48,54 92,82 140,56 190,82 245,50 320,84" fill="#3b2636"/>
        <rect y="82" width="320" height="98" fill="#374151"/>
        <polygon points="122,82 198,82 320,180 0,180" fill="#2d3138"/>
        <line x1="160" y1="82" x2="160" y2="180" stroke="#facc15" stroke-width="4" stroke-dasharray="10 10"/>
        <line x1="122" y1="82" x2="10" y2="180" stroke="#f8fafc" stroke-width="3"/>
        <line x1="198" y1="82" x2="310" y2="180" stroke="#f8fafc" stroke-width="3"/>
        <g transform="translate(152,136)">
          <ellipse cx="0" cy="30" rx="16" ry="7" fill="rgba(0,0,0,0.45)"/>
          <rect x="-7" y="4" width="14" height="28" rx="6" fill="#18181b"/>
          <path d="M-16,8 L-10,-12 L10,-12 L16,8 Z" fill="#2563eb"/>
          <rect x="-8" y="-12" width="16" height="5" fill="#ef4444"/>
          <circle cx="0" cy="-22" r="10" fill="#f8fafc"/>
          <rect x="-6" y="-25" width="12" height="5" rx="2" fill="#0f172a"/>
        </g>
        <g transform="translate(215,104) scale(0.55)">
          <rect x="-24" y="-18" width="48" height="32" rx="7" fill="#dc2626"/>
          <rect x="-18" y="-13" width="36" height="12" rx="3" fill="#1e293b"/>
        </g>
      </svg>`;

    case 'guesstheword':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#172554"/>
        <g transform="translate(28,58)" font-family="sans-serif" font-weight="800" font-size="22" text-anchor="middle">
          <rect x="0" y="0" width="38" height="44" rx="7" fill="#16a34a"/><text x="19" y="30" fill="#fff">W</text>
          <rect x="44" y="0" width="38" height="44" rx="7" fill="#1e293b" stroke="#60a5fa" stroke-width="2"/><text x="63" y="30" fill="#60a5fa">_</text>
          <rect x="88" y="0" width="38" height="44" rx="7" fill="#16a34a"/><text x="107" y="30" fill="#fff">R</text>
          <rect x="132" y="0" width="38" height="44" rx="7" fill="#16a34a"/><text x="151" y="30" fill="#fff">D</text>
          <rect x="176" y="0" width="38" height="44" rx="7" fill="#1e293b" stroke="#60a5fa" stroke-width="2"/><text x="195" y="30" fill="#60a5fa">_</text>
          <rect x="220" y="0" width="38" height="44" rx="7" fill="#16a34a"/><text x="239" y="30" fill="#fff">S</text>
        </g>
        <text x="160" y="138" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="2">GUESS A–Z LETTERS</text>
      </svg>`;

    case 'wordduel':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#181c22"/>
        <g transform="translate(55,34)" font-family="sans-serif" font-weight="800" font-size="22" text-anchor="middle" fill="#fff">
          <rect x="0" y="0" width="38" height="38" rx="5" fill="#3a3a3c"/><text x="19" y="27">S</text>
          <rect x="44" y="0" width="38" height="38" rx="5" fill="#b59f3b"/><text x="63" y="27">P</text>
          <rect x="88" y="0" width="38" height="38" rx="5" fill="#3a3a3c"/><text x="107" y="27">A</text>
          <rect x="132" y="0" width="38" height="38" rx="5" fill="#538d4e"/><text x="151" y="27">R</text>
          <rect x="176" y="0" width="38" height="38" rx="5" fill="#3a3a3c"/><text x="195" y="27">K</text>
          <rect x="0" y="46" width="38" height="38" rx="5" fill="#538d4e"/><text x="19" y="73">P</text>
          <rect x="44" y="46" width="38" height="38" rx="5" fill="#538d4e"/><text x="63" y="73">L</text>
          <rect x="88" y="46" width="38" height="38" rx="5" fill="#538d4e"/><text x="107" y="73">A</text>
          <rect x="132" y="46" width="38" height="38" rx="5" fill="#538d4e"/><text x="151" y="73">Y</text>
          <rect x="176" y="46" width="38" height="38" rx="5" fill="#538d4e"/><text x="195" y="73">S</text>
        </g>
        <text x="160" y="152" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="2">HEAD-TO-HEAD</text>
      </svg>`;

    case 'wordscramble':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#2c3e50"/>
        <g font-family="sans-serif" font-weight="800" font-size="24" text-anchor="middle">
          <g transform="translate(46,72) rotate(-8)"><rect width="40" height="44" rx="6" fill="#eedcb9" stroke="#a3824d" stroke-width="2"/><text x="20" y="30" fill="#2b1d0e">R</text></g>
          <g transform="translate(94,58) rotate(5)"><rect width="40" height="44" rx="6" fill="#eedcb9" stroke="#a3824d" stroke-width="2"/><text x="20" y="30" fill="#2b1d0e">W</text></g>
          <g transform="translate(142,74) rotate(-4)"><rect width="40" height="44" rx="6" fill="#eedcb9" stroke="#a3824d" stroke-width="2"/><text x="20" y="30" fill="#2b1d0e">D</text></g>
          <g transform="translate(190,60) rotate(7)"><rect width="40" height="44" rx="6" fill="#eedcb9" stroke="#a3824d" stroke-width="2"/><text x="20" y="30" fill="#2b1d0e">O</text></g>
          <g transform="translate(238,76) rotate(-6)"><rect width="40" height="44" rx="6" fill="#eedcb9" stroke="#a3824d" stroke-width="2"/><text x="20" y="30" fill="#2b1d0e">S</text></g>
        </g>
        <text x="160" y="150" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="2">UNSCRAMBLE FAST</text>
      </svg>`;

    case 'ludo':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#5c3d24"/>
        <rect x="90" y="18" width="140" height="144" rx="8" fill="#fdf8ec"/>
        <rect x="95" y="23" width="48" height="48" rx="4" fill="#1e88e5"/>
        <rect x="177" y="23" width="48" height="48" rx="4" fill="#43a047"/>
        <rect x="95" y="109" width="48" height="48" rx="4" fill="#fdd835"/>
        <rect x="177" y="109" width="48" height="48" rx="4" fill="#e53935"/>
        <polygon points="143,71 177,71 160,90" fill="#43a047"/>
        <polygon points="177,71 177,109 160,90" fill="#e53935"/>
        <polygon points="143,109 177,109 160,90" fill="#fdd835"/>
        <polygon points="143,71 143,109 160,90" fill="#1e88e5"/>
        <circle cx="111" cy="39" r="7" fill="#fff"/><circle cx="127" cy="55" r="7" fill="#fff"/>
        <circle cx="193" cy="125" r="7" fill="#fff"/><circle cx="209" cy="141" r="7" fill="#fff"/>
        <g transform="translate(248,68) rotate(12)">
          <rect width="46" height="46" rx="10" fill="#fff" stroke="#d1d5db" stroke-width="2"/>
          <circle cx="13" cy="13" r="4" fill="#111"/><circle cx="33" cy="13" r="4" fill="#111"/>
          <circle cx="23" cy="23" r="4" fill="#111"/>
          <circle cx="13" cy="33" r="4" fill="#111"/><circle cx="33" cy="33" r="4" fill="#111"/>
        </g>
      </svg>`;

    case 'chess':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#3a2718"/>
        <g transform="translate(86,18)">
          ${[0,1,2,3].map(r => [0,1,2,3].map(c => `<rect x="${c*37}" y="${r*36}" width="37" height="36" fill="${(r+c)%2===0?'#f0d9b5':'#b58863'}"/>`).join('')).join('')}
        </g>
        <text x="122" y="102" font-size="60" text-anchor="middle" fill="#fffdf7" style="filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))">♔</text>
        <text x="198" y="110" font-size="56" text-anchor="middle" fill="#1c1917">♛</text>
      </svg>`;

    case 'checkers':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#3a2718"/>
        <g transform="translate(86,18)">
          ${[0,1,2,3].map(r => [0,1,2,3].map(c => `<rect x="${c*37}" y="${r*36}" width="37" height="36" fill="${(r+c)%2===0?'#eedcb9':'#8f6239'}"/>`).join('')).join('')}
        </g>
        <circle cx="141" cy="72" r="16" fill="#dc2626" stroke="#fecaca" stroke-width="3"/>
        <circle cx="215" cy="108" r="16" fill="#18181b" stroke="#a1a1aa" stroke-width="3"/>
        <circle cx="178" cy="144" r="16" fill="#dc2626" stroke="#facc15" stroke-width="3"/>
      </svg>`;

    case 'connect4':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#1e293b"/>
        <rect x="74" y="22" width="172" height="136" rx="14" fill="#2563eb"/>
        ${[0,1,2,3,4].map(c => [0,1,2,3].map(r => {
          const fills = {'2,3':'#ef4444','1,2':'#ef4444','3,3':'#facc15','0,3':'#facc15','2,2':'#ef4444','3,2':'#facc15','1,3':'#ef4444','4,3':'#facc15','3,1':'#ef4444','2,1':'#facc15'};
          return `<circle cx="${98 + c*31}" cy="${46 + r*30}" r="11" fill="${fills[`${c},${r}`] || '#14171c'}"/>`;
        }).join('')).join('')}
      </svg>`;

    case 'tictactoe':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#5c3d24"/>
        <rect x="86" y="16" width="148" height="148" rx="12" fill="#f8f3e8"/>
        <g stroke="#7c5432" stroke-width="4"><line x1="135" y1="26" x2="135" y2="154"/><line x1="185" y1="26" x2="185" y2="154"/><line x1="96" y1="65" x2="224" y2="65"/><line x1="96" y1="115" x2="224" y2="115"/></g>
        <g stroke="#2563eb" stroke-width="6" stroke-linecap="round"><line x1="102" y1="32" x2="124" y2="54"/><line x1="124" y1="32" x2="102" y2="54"/><line x1="149" y1="79" x2="171" y2="101"/><line x1="171" y1="79" x2="149" y2="101"/><line x1="196" y1="126" x2="218" y2="148"/><line x1="218" y1="126" x2="196" y2="148"/></g>
        <circle cx="207" cy="43" r="12" fill="none" stroke="#dc2626" stroke-width="6"/>
        <circle cx="113" cy="137" r="12" fill="none" stroke="#dc2626" stroke-width="6"/>
      </svg>`;

    case 'battleship':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#0369a1"/>
        <g stroke="#7dd3fc" opacity="0.22" stroke-width="1">${Array.from({length:9},(_,i)=>`<line x1="${i*40}" y1="0" x2="${i*40}" y2="180"/>`).join('')}${Array.from({length:6},(_,i)=>`<line x1="0" y1="${i*36}" x2="320" y2="${i*36}"/>`).join('')}</g>
        <rect x="64" y="72" width="160" height="34" rx="17" fill="#64748b" stroke="#e2e8f0" stroke-width="2"/>
        <circle cx="118" cy="89" r="9" fill="#f97316"/>
        <circle cx="166" cy="89" r="9" fill="#ef4444"/>
        <circle cx="262" cy="54" r="8" fill="#fff"/>
      </svg>`;

    case 'airhockey':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#3a2718"/>
        <rect x="24" y="20" width="272" height="140" rx="18" fill="#e0f2fe" stroke="#94a3b8" stroke-width="5"/>
        <line x1="160" y1="20" x2="160" y2="160" stroke="#dc2626" stroke-width="3"/>
        <circle cx="160" cy="90" r="24" fill="none" stroke="#2563eb" stroke-width="3"/>
        <circle cx="84" cy="90" r="18" fill="#2563eb" stroke="#fff" stroke-width="3"/>
        <circle cx="236" cy="90" r="18" fill="#dc2626" stroke="#fff" stroke-width="3"/>
        <circle cx="144" cy="68" r="11" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
      </svg>`;

    case 'pong':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#166534"/>
        <rect x="18" y="18" width="284" height="144" rx="8" fill="#15803d" stroke="#fff" stroke-width="3"/>
        <line x1="160" y1="18" x2="160" y2="162" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/>
        <rect x="34" y="48" width="12" height="64" rx="5" fill="#2563eb"/>
        <rect x="274" y="72" width="12" height="64" rx="5" fill="#dc2626"/>
        <circle cx="182" cy="84" r="9" fill="#fff"/>
      </svg>`;

    case 'tron':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#0f172a"/>
        <polyline points="20,130 96,130 96,52 178,52 178,94" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
        <polyline points="300,50 226,50 226,126 126,126" fill="none" stroke="#f43f5e" stroke-width="7" stroke-linecap="round"/>
      </svg>`;

    case 'rps':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#334155"/>
        <circle cx="76" cy="90" r="34" fill="#2563eb"/>
        <circle cx="160" cy="90" r="34" fill="#d97706"/>
        <circle cx="244" cy="90" r="34" fill="#dc2626"/>
        <text x="76" y="102" font-size="34" text-anchor="middle">✊</text>
        <text x="160" y="102" font-size="34" text-anchor="middle">✋</text>
        <text x="244" y="102" font-size="34" text-anchor="middle">✌️</text>
      </svg>`;

    case 'memory':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#1e293b"/>
        <g transform="translate(56,28)">
          <rect x="0" y="0" width="56" height="68" rx="8" fill="#f8fafc"/><text x="28" y="44" font-size="28" text-anchor="middle">🚀</text>
          <rect x="74" y="0" width="56" height="68" rx="8" fill="#2563eb"/><text x="102" y="44" font-size="24" text-anchor="middle" fill="#fff">?</text>
          <rect x="148" y="0" width="56" height="68" rx="8" fill="#f8fafc"/><text x="176" y="44" font-size="28" text-anchor="middle">🚀</text>
          <rect x="37" y="76" width="56" height="50" rx="8" fill="#f8fafc"/><text x="65" y="110" font-size="24" text-anchor="middle">💎</text>
          <rect x="111" y="76" width="56" height="50" rx="8" fill="#2563eb"/><text x="139" y="109" font-size="22" text-anchor="middle" fill="#fff">?</text>
        </g>
      </svg>`;

    case 'reaction':
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="180" fill="#181c22"/>
        <rect x="82" y="20" width="156" height="140" rx="22" fill="#262c36" stroke="#475569" stroke-width="4"/>
        <circle cx="122" cy="90" r="28" fill="#dc2626"/>
        <circle cx="198" cy="90" r="28" fill="#16a34a"/>
        <text x="198" y="96" font-size="16" font-weight="900" font-family="sans-serif" text-anchor="middle" fill="#fff">GO!</text>
      </svg>`;

    default:
      return `<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="180" fill="#222730"/></svg>`;
  }
}
