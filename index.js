
const State = {
  youScore:    0,
  cpuScore:    0,
  round:       0,
  currentBird: null,
  isLoading:   false,
  toastTimer:  null,
};

const T = {
  bg:        '#0a0c0a',
  surface:   '#111410',
  card:      '#161a14',
  border:    'rgba(255,255,255,0.07)',
  borderHov: 'rgba(255,255,255,0.14)',
  green:     '#4caf6e',
  greenDim:  '#2a5c3d',
  amber:     '#d4a853',
  rust:      '#c0503a',
  rustDim:   '#5c2a1e',
  muted:     '#6b7260',
  text:      '#e8e4d8',
  textDim:   '#9a9688',
  fontHead:  '"Bebas Neue", sans-serif',
  fontSerif: '"DM Serif Display", serif',
  fontMono:  '"DM Mono", monospace',
  radius:    '16px',
  radiusSm:  '8px',
  radiusPill:'100px',
};


function el(tag, styles = {}, attrs = {}) {
  const e = document.createElement(tag);
  applyStyles(e, styles);
  for (const [k, v] of Object.entries(attrs)) {
    e.setAttribute(k, v);
  }
  return e;
}

function applyStyles(element, styles) {
  for (const [k, v] of Object.entries(styles)) {
    element.style[k] = v;
  }
}

function txt(e, text) { e.textContent = text; return e; }


function injectBaseStyles() {
  const style = document.createElement('style');
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      height: 100%; width: 100%;
      background: ${T.bg};
      color: ${T.text};
      font-family: ${T.fontSerif};
      overflow: hidden;
    }
    ::selection { background: ${T.green}; color: ${T.bg}; }

    /* Grain overlay */
    body::before {
      content: '';
      position: fixed; inset: 0;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
      pointer-events: none; z-index: 9999;
    }

    @keyframes fadeUp   { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
    @keyframes fadeIn   { from { opacity:0; } to { opacity:1; } }
    @keyframes scalePop { 0%{transform:scale(0.8);opacity:0;} 70%{transform:scale(1.08);} 100%{transform:scale(1);opacity:1;} }
    @keyframes pulse    { 0%,100%{opacity:.3;} 50%{opacity:.7;} }
    @keyframes spin     { to { transform: rotate(360deg); } }
    @keyframes bumpGood { 0%,100%{transform:scale(1);color:${T.text};} 50%{transform:scale(1.6);color:${T.green};} }
    @keyframes bumpBad  { 0%,100%{transform:scale(1);color:${T.text};} 50%{transform:scale(1.6);color:${T.rust};} }
    @keyframes scanline {
      0%   { background-position: 0 0; }
      100% { background-position: 0 100%; }
    }

    input:focus { outline: none; }
    button { cursor: pointer; }

    /* Custom scrollbar (unused but hygienic) */
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: ${T.surface}; }
    ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 4px; }
  `;
  document.head.appendChild(style);
}


const screens = {};

function buildRoot() {
  const root = el('div', {
    position:   'fixed', inset: '0',
    width:      '100%', height: '100%',
  });
  document.body.appendChild(root);

  screens.splash = buildSplashScreen();
  screens.game   = buildGameScreen();
  screens.end    = buildEndScreen();

  root.appendChild(screens.splash);
  root.appendChild(screens.game);
  root.appendChild(screens.end);

  buildToast(root);

  showScreen('splash');
}

function showScreen(name) {
  for (const [key, scr] of Object.entries(screens)) {
    scr.style.display = key === name ? 'flex' : 'none';
  }
}


function buildSplashScreen() {
  const scr = el('div', {
    position:       'fixed', inset: '0',
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
    background:     T.bg,
    gap:            '0',
    animation:      'fadeIn 0.6s ease',
  });

  // — Decorative corner feathers —
  const corners = [
    { top: '-20px',  left:  '-30px',  size: '220px', rotate: '-20deg',  opacity: '0.05' },
    { bottom: '-20px', right: '-30px', size: '260px', rotate: '160deg', opacity: '0.04' },
  ];
  corners.forEach(c => {
    const f = txt(el('div', {
      position: 'absolute',
      top: c.top || 'auto', bottom: c.bottom || 'auto',
      left: c.left || 'auto', right: c.right || 'auto',
      fontSize: c.size,
      transform: `rotate(${c.rotate})`,
      opacity: c.opacity,
      userSelect: 'none',
      pointerEvents: 'none',
      lineHeight: '1',
    }), '🦅');
    scr.appendChild(f);
  });

  // — Badge —
  const badge = el('div', {
    display:       'inline-flex',
    alignItems:    'center',
    gap:           '8px',
    border:        `1px solid ${T.border}`,
    padding:       '6px 16px',
    borderRadius:  T.radiusPill,
    fontFamily:    T.fontMono,
    fontSize:      '0.7rem',
    letterSpacing: '0.12em',
    color:         T.muted,
    marginBottom:  '1.8rem',
    animation:     'fadeUp 0.5s ease 0.1s both',
  });
  badge.textContent = '🪶  ORNITHOLOGY CHALLENGE';
  scr.appendChild(badge);

  // — Title —
  const titleWrap = el('div', {
    textAlign:     'center',
    marginBottom:  '0.4rem',
    animation:     'fadeUp 0.5s ease 0.2s both',
  });

  const titleTop = txt(el('div', {
    fontFamily:    T.fontHead,
    fontSize:      'clamp(5rem, 14vw, 10rem)',
    lineHeight:    '0.9',
    color:         T.text,
    letterSpacing: '0.04em',
  }), 'AVIARY');

  const titleSub = txt(el('div', {
    fontFamily:    T.fontHead,
    fontSize:      'clamp(1.6rem, 4vw, 3rem)',
    lineHeight:    '1',
    color:         T.green,
    letterSpacing: '0.12em',
  }), 'GUESS  THE  BIRD');

  titleWrap.appendChild(titleTop);
  titleWrap.appendChild(titleSub);
  scr.appendChild(titleWrap);

  // — Tagline —
  const tag = txt(el('p', {
    fontFamily:    T.fontSerif,
    fontStyle:     'italic',
    fontSize:      '1.1rem',
    color:         T.muted,
    marginBottom:  '2.5rem',
    marginTop:     '0.8rem',
    animation:     'fadeUp 0.5s ease 0.3s both',
  }), 'A naturalist\'s game of recognition & recall');
  scr.appendChild(tag);

  // — Rules strip —
  const rules = el('div', {
    display:       'flex',
    gap:           '12px',
    marginBottom:  '2.8rem',
    flexWrap:      'wrap',
    justifyContent:'center',
    animation:     'fadeUp 0.5s ease 0.35s both',
  });

  [
    ['🏆', 'First to 5 wins'],
    ['🔀', 'New bird each round'],
    ['📝', 'Match any part of the name'],
  ].forEach(([icon, label]) => {
    const chip = el('div', {
      display:       'flex',
      alignItems:    'center',
      gap:           '8px',
      padding:       '9px 18px',
      border:        `1px solid ${T.border}`,
      borderRadius:  T.radius,
      fontFamily:    T.fontMono,
      fontSize:      '0.78rem',
      color:         T.textDim,
      background:    T.surface,
    });
    chip.textContent = icon + '  ' + label;
    rules.appendChild(chip);
  });
  scr.appendChild(rules);

  // — Start button —
  const btn = makeBtn('BEGIN EXPEDITION  →', T.green, T.bg, '0.45s');
  btn.addEventListener('click', startGame);
  scr.appendChild(btn);

  return scr;
}


const G = {}; 

function buildGameScreen() {
  const scr = el('div', {
    position:       'fixed', inset: '0',
    display:        'flex',
    flexDirection:  'column',
    background:     T.bg,
  });

  scr.appendChild(buildHeader());
  scr.appendChild(buildBoard());
  scr.appendChild(buildFooter());

  return scr;
}

// — HEADER —
function buildHeader() {
  const hdr = el('div', {
    width:          '100%',
    height:         '66px',
    minHeight:      '66px',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        '0 2rem',
    borderBottom:   `1px solid ${T.border}`,
    background:     T.surface,
    zIndex:         '10',
  });

  // Brand
  const brand = el('div', {
    fontFamily:    T.fontHead,
    fontSize:      '1.6rem',
    letterSpacing: '0.08em',
    color:         T.text,
  });
  const brandAccent = txt(el('span', { color: T.green }), '.');
  brand.textContent = 'AVIARY';
  brand.appendChild(brandAccent);
  hdr.appendChild(brand);

  // Scoreboard
  const scoreboard = el('div', {
    display:      'flex',
    alignItems:   'center',
    border:       `1px solid ${T.border}`,
    borderRadius: T.radiusPill,
    overflow:     'hidden',
    background:   T.card,
  });

  // CPU side
  const cpuSide = el('div', {
    display:     'flex',
    alignItems:  'center',
    gap:         '10px',
    padding:     '8px 20px',
    borderRight: `1px solid ${T.border}`,
  });
  const cpuIcon = txt(el('span', { fontSize: '1.2rem' }), '🤖');
  const cpuInfo = el('div');
  const cpuLbl  = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.58rem',
    letterSpacing: '0.12em',
    color:         T.muted,
    marginBottom:  '1px',
  }), 'COMPUTER');
  G.cpuScore = txt(el('div', {
    fontFamily: T.fontHead,
    fontSize:   '1.6rem',
    color:      T.text,
    lineHeight: '1',
    minWidth:   '20px',
    textAlign:  'center',
    transition: 'color 0.3s',
  }), '0');
  cpuInfo.appendChild(cpuLbl);
  cpuInfo.appendChild(G.cpuScore);
  cpuSide.appendChild(cpuIcon);
  cpuSide.appendChild(cpuInfo);

  // Divider
  const sep = txt(el('div', {
    fontFamily: T.fontSerif,
    fontStyle:  'italic',
    fontSize:   '1rem',
    color:      T.muted,
    padding:    '0 6px',
  }), 'vs');

  // YOU side
  const youSide = el('div', {
    display:    'flex',
    alignItems: 'center',
    gap:        '10px',
    padding:    '8px 20px',
  });
  const youInfo = el('div', { textAlign: 'right' });
  const youLbl  = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.58rem',
    letterSpacing: '0.12em',
    color:         T.muted,
    marginBottom:  '1px',
  }), 'YOU');
  G.youScore = txt(el('div', {
    fontFamily: T.fontHead,
    fontSize:   '1.6rem',
    color:      T.text,
    lineHeight: '1',
    minWidth:   '20px',
    textAlign:  'center',
    transition: 'color 0.3s',
  }), '0');
  youInfo.appendChild(youLbl);
  youInfo.appendChild(G.youScore);
  const youIcon = txt(el('span', { fontSize: '1.2rem' }), '🧑');
  youSide.appendChild(youInfo);
  youSide.appendChild(youIcon);

  scoreboard.appendChild(cpuSide);
  scoreboard.appendChild(sep);
  scoreboard.appendChild(youSide);
  hdr.appendChild(scoreboard);

  // Round label
  G.roundLabel = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.7rem',
    letterSpacing: '0.1em',
    color:         T.muted,
  }), 'ROUND —');
  hdr.appendChild(G.roundLabel);

  return hdr;
}

// — BOARD —
function buildBoard() {
  const board = el('div', {
    flex:           '1',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            '2rem',
    padding:        '1.5rem 2rem',
    overflow:       'hidden',
  });

  board.appendChild(buildBirdCard());
  board.appendChild(buildVsDivider());
  board.appendChild(buildAnswerCard());

  return board;
}

// — BIRD CARD —
function buildBirdCard() {
  const card = el('div', {
    width:        'min(340px, 38vw)',
    height:       'min(440px, 60vh)',
    background:   T.card,
    border:       `1px solid ${T.border}`,
    borderRadius: T.radius,
    display:      'flex',
    flexDirection:'column',
    overflow:     'hidden',
    position:     'relative',
    flexShrink:   '0',
  });

  // Label
  const lbl = txt(el('div', {
    position:      'absolute',
    top:           '12px',
    left:          '12px',
    background:    T.text,
    color:         T.bg,
    fontFamily:    T.fontMono,
    fontSize:      '0.58rem',
    letterSpacing: '0.14em',
    padding:       '4px 12px',
    borderRadius:  T.radiusPill,
    zIndex:        '5',
  }), 'SPECIES');
  card.appendChild(lbl);

  // Image area
  const imgArea = el('div', {
    flex:       '1',
    position:   'relative',
    overflow:   'hidden',
    background: T.surface,
  });

  // Skeleton loader
  G.skeleton = el('div', {
    position:       'absolute', inset: '0',
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            '10px',
  });
  const skIcon = txt(el('div', {
    fontSize:  '3rem',
    animation: 'pulse 1.5s ease-in-out infinite',
  }), '🐦');
  const skBar1 = el('div', {
    width: '100px', height: '7px',
    borderRadius: T.radiusPill,
    background: T.border,
    animation: 'pulse 1.5s ease-in-out infinite',
  });
  const skBar2 = el('div', {
    width: '65px', height: '7px',
    borderRadius: T.radiusPill,
    background: T.border,
    animation: 'pulse 1.5s ease-in-out 0.3s infinite',
  });
  G.skeleton.appendChild(skIcon);
  G.skeleton.appendChild(skBar1);
  G.skeleton.appendChild(skBar2);
  imgArea.appendChild(G.skeleton);

  // Bird image
  G.birdImg = el('img', {
    width:      '100%',
    height:     '100%',
    objectFit:  'cover',
    display:    'none',
    transition: 'opacity 0.4s ease',
  }, { alt: 'Bird' });
  G.birdImg.addEventListener('load',  onImgLoad);
  G.birdImg.addEventListener('error', onImgError);
  imgArea.appendChild(G.birdImg);

  card.appendChild(imgArea);

  // Footer
  const footer = el('div', {
    padding:        '12px 16px',
    borderTop:      `1px solid ${T.border}`,
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
  });
  G.birdTaxon = txt(el('div', {
    fontFamily: T.fontSerif,
    fontStyle:  'italic',
    fontSize:   '0.82rem',
    color:      T.muted,
    whiteSpace: 'nowrap',
    overflow:   'hidden',
    textOverflow:'ellipsis',
    maxWidth:   '70%',
  }), '—');
  G.birdIdTag = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.6rem',
    color:         T.muted,
    letterSpacing: '0.08em',
  }), '#—');
  footer.appendChild(G.birdTaxon);
  footer.appendChild(G.birdIdTag);
  card.appendChild(footer);

  return card;
}

// — VS DIVIDER —
function buildVsDivider() {
  const wrap = el('div', {
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    gap:            '10px',
    flexShrink:     '0',
  });
  const lineTop    = el('div', { width: '1px', height: '60px', background: T.border });
  const vsText     = txt(el('div', {
    fontFamily: T.fontSerif,
    fontStyle:  'italic',
    fontSize:   '1.1rem',
    color:      T.muted,
  }), 'vs');
  const lineBottom = el('div', { width: '1px', height: '60px', background: T.border });
  wrap.appendChild(lineTop);
  wrap.appendChild(vsText);
  wrap.appendChild(lineBottom);
  return wrap;
}

// — ANSWER CARD —
function buildAnswerCard() {
  const card = el('div', {
    width:          'min(340px, 38vw)',
    height:         'min(440px, 60vh)',
    background:     T.card,
    border:         `1px solid ${T.border}`,
    borderRadius:   T.radius,
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            '1rem',
    padding:        '2rem',
    position:       'relative',
    overflow:       'hidden',
    flexShrink:     '0',
  });

  // Label
  const lbl = txt(el('div', {
    position:      'absolute',
    top:           '12px',
    left:          '12px',
    background:    T.green,
    color:         T.bg,
    fontFamily:    T.fontMono,
    fontSize:      '0.58rem',
    letterSpacing: '0.14em',
    padding:       '4px 12px',
    borderRadius:  T.radiusPill,
  }), 'YOUR ANSWER');
  card.appendChild(lbl);

  // You pips (top)
  G.pipsYou = buildPipRow();
  applyStyles(G.pipsYou, {
    position: 'absolute',
    top: '48px',
  });
  card.appendChild(G.pipsYou);

  // ── Centre content wrapper ──
  const centre = el('div', {
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            '0.6rem',
    width:          '100%',
  });

  // Waiting state label
  G.waitingLabel = txt(el('div', {
    fontFamily: T.fontSerif,
    fontStyle:  'italic',
    fontSize:   '1rem',
    color:      T.muted,
    textAlign:  'center',
  }), 'Awaiting your guess…');
  centre.appendChild(G.waitingLabel);

  // ── Result block (hidden until guess submitted) ──
  G.resultBlock = el('div', {
    display:        'none',
    flexDirection:  'column',
    alignItems:     'center',
    gap:            '0.75rem',
    width:          '100%',
  });

  // Result badge (✓ Correct / ✗ Wrong)
  G.resultBadge = el('div', {
    display:       'flex',
    alignItems:    'center',
    gap:           '8px',
    padding:       '6px 16px',
    borderRadius:  T.radiusPill,
    fontFamily:    T.fontMono,
    fontSize:      '0.68rem',
    fontWeight:    '500',
    letterSpacing: '0.1em',
  });
  G.resultIcon = txt(el('span', { fontSize: '0.9rem' }), '');
  G.resultTxt  = txt(el('span'), '');
  G.resultBadge.appendChild(G.resultIcon);
  G.resultBadge.appendChild(G.resultTxt);
  G.resultBlock.appendChild(G.resultBadge);

  // User's guess — what they typed
  const guessRow = el('div', {
    display:   'flex',
    flexDirection: 'column',
    alignItems:'center',
    gap:       '2px',
    width:     '100%',
  });
  const guessLbl = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.55rem',
    letterSpacing: '0.14em',
    color:         T.muted,
    textTransform: 'uppercase',
  }), 'Your Guess');
  G.answerText = txt(el('div', {
    fontFamily:  T.fontHead,
    fontSize:    'clamp(1.6rem, 3vw, 2.2rem)',
    letterSpacing: '0.04em',
    color:       T.text,
    textAlign:   'center',
    wordBreak:   'break-word',
    lineHeight:  '1.1',
  }), '');
  guessRow.appendChild(guessLbl);
  guessRow.appendChild(G.answerText);
  G.resultBlock.appendChild(guessRow);

  // Divider
  const revealDivider = el('div', {
    width: '40px', height: '1px',
    background: T.border,
    margin: '0.1rem 0',
  });
  G.resultBlock.appendChild(revealDivider);

  // Actual bird name reveal — the prominent part
  const nameLabelRow = el('div', {
    display:   'flex',
    flexDirection: 'column',
    alignItems:'center',
    gap:       '4px',
    width:     '100%',
    padding:   '10px 12px',
    borderRadius: T.radius,
    background: T.surface,
    border:    `1px solid ${T.border}`,
  });
  const nameLbl = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.55rem',
    letterSpacing: '0.14em',
    color:         T.muted,
    textTransform: 'uppercase',
  }), 'It was');
  G.birdReveal = txt(el('div', {
    fontFamily:  T.fontSerif,
    fontStyle:   'italic',
    fontSize:    'clamp(1.3rem, 2.6vw, 1.8rem)',
    color:       T.text,
    textAlign:   'center',
    wordBreak:   'break-word',
    lineHeight:  '1.2',
  }), '');
  nameLabelRow.appendChild(nameLbl);
  nameLabelRow.appendChild(G.birdReveal);
  G.resultBlock.appendChild(nameLabelRow);

  centre.appendChild(G.resultBlock);
  card.appendChild(centre);

  // CPU pips (bottom)
  G.pipsCpu = buildPipRow();
  applyStyles(G.pipsCpu, {
    position: 'absolute',
    bottom: '48px',
  });
  card.appendChild(G.pipsCpu);

  // Pip labels
  const pipLabels = el('div', {
    position:      'absolute',
    bottom:        '16px',
    display:       'flex',
    gap:           '6px',
    alignItems:    'center',
    fontFamily:    T.fontMono,
    fontSize:      '0.55rem',
    letterSpacing: '0.1em',
    color:         T.muted,
  });
  txt(pipLabels, 'YOU  ·  COMPUTER');
  card.appendChild(pipLabels);

  return card;
}

function buildPipRow() {
  const row = el('div', {
    display: 'flex',
    gap:     '5px',
  });
  for (let i = 0; i < 5; i++) {
    const pip = el('div', {
      width:        '26px',
      height:       '5px',
      borderRadius: T.radiusPill,
      background:   T.border,
      transition:   'background 0.4s ease',
    });
    row.appendChild(pip);
  }
  return row;
}

// — FOOTER —
function buildFooter() {
  const ftr = el('div', {
    width:          '100%',
    height:         '66px',
    minHeight:      '66px',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            '12px',
    borderTop:      `1px solid ${T.border}`,
    background:     T.surface,
  });

  // Loading indicator
  G.loadingEl = el('div', {
    display:    'none',
    alignItems: 'center',
    gap:        '10px',
    fontFamily: T.fontMono,
    fontSize:   '0.7rem',
    color:      T.muted,
    letterSpacing: '0.06em',
  });
  const spinner = el('div', {
    width:        '14px',
    height:       '14px',
    border:       `2px solid ${T.border}`,
    borderTop:    `2px solid ${T.green}`,
    borderRadius: '50%',
    animation:    'spin 0.8s linear infinite',
  });
  G.loadingEl.appendChild(spinner);
  G.loadingEl.appendChild(txt(el('span'), 'Fetching bird…'));
  ftr.appendChild(G.loadingEl);

  // Skip btn
  G.skipBtn = makeSecondaryBtn('Skip Bird');
  G.skipBtn.addEventListener('click', skipBird);
  ftr.appendChild(G.skipBtn);

  // Guess btn
  G.guessBtn = makeBtn('Make a Guess  →', T.green, T.bg, '0');
  G.guessBtn.addEventListener('click', openGuessModal);
  ftr.appendChild(G.guessBtn);

  return ftr;
}


let guessModal = null;

function buildGuessModal() {
  // Backdrop
  const backdrop = el('div', {
    position:       'fixed', inset: '0',
    background:     'rgba(10,12,10,0.85)',
    backdropFilter: 'blur(6px)',
    zIndex:         '100',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    animation:      'fadeIn 0.25s ease',
  });

  backdrop.addEventListener('click', e => {
    if (e.target === backdrop) closeGuessModal();
  });

  // Card
  const card = el('div', {
    background:     T.card,
    border:         `1px solid ${T.borderHov}`,
    borderRadius:   '20px',
    padding:        '2.5rem 3rem',
    width:          'min(480px, 90vw)',
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    gap:            '1.4rem',
    animation:      'fadeUp 0.3s ease',
    position:       'relative',
  });

  // Close x
  const closeX = txt(el('button', {
    position:   'absolute',
    top:        '16px',
    right:      '16px',
    background: 'none',
    border:     'none',
    color:      T.muted,
    fontSize:   '1.2rem',
    lineHeight: '1',
    padding:    '4px',
    transition: 'color 0.2s',
  }), '✕');
  closeX.addEventListener('click', closeGuessModal);
  closeX.addEventListener('mouseenter', () => closeX.style.color = T.text);
  closeX.addEventListener('mouseleave', () => closeX.style.color = T.muted);
  card.appendChild(closeX);

  const heading = txt(el('h2', {
    fontFamily:  T.fontHead,
    fontSize:    '2.2rem',
    letterSpacing:'0.06em',
    color:       T.text,
    textAlign:   'center',
  }), 'NAME THIS BIRD');
  card.appendChild(heading);

  const sub = txt(el('p', {
    fontFamily: T.fontSerif,
    fontStyle:  'italic',
    color:      T.muted,
    fontSize:   '1rem',
    marginTop:  '-0.5rem',
    textAlign:  'center',
  }), 'Type any part of the bird\'s common name');
  card.appendChild(sub);

  // Input
  G.guessInput = el('input', {
    width:        '100%',
    padding:      '14px 20px',
    background:   T.surface,
    border:       `1.5px solid ${T.border}`,
    borderRadius: T.radius,
    fontFamily:   T.fontSerif,
    fontSize:     '1.3rem',
    color:        T.text,
    textAlign:    'center',
    transition:   'border-color 0.2s, box-shadow 0.2s',
  }, {
    type:        'text',
    placeholder: 'e.g. robin, eagle, warbler…',
    autocomplete:'off',
    spellcheck:  'false',
  });

  G.guessInput.addEventListener('focus', () => {
    G.guessInput.style.borderColor = T.green;
    G.guessInput.style.boxShadow   = `0 0 0 3px ${T.greenDim}`;
  });
  G.guessInput.addEventListener('blur', () => {
    G.guessInput.style.borderColor = T.border;
    G.guessInput.style.boxShadow   = 'none';
  });
  G.guessInput.addEventListener('keydown', e => {
    if (e.key === 'Enter')  submitGuess();
    if (e.key === 'Escape') closeGuessModal();
  });
  card.appendChild(G.guessInput);

  const hint = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.65rem',
    color:         T.muted,
    letterSpacing: '0.1em',
    marginTop:     '-0.5rem',
  }), 'PRESS ENTER OR CLICK SUBMIT');
  card.appendChild(hint);

  const submitBtn = makeBtn('Submit Guess', T.green, T.bg, '0');
  submitBtn.style.width        = '100%';
  submitBtn.style.borderRadius = T.radius;
  submitBtn.style.padding      = '14px';
  submitBtn.addEventListener('click', submitGuess);
  card.appendChild(submitBtn);

  backdrop.appendChild(card);
  return backdrop;
}

function openGuessModal() {
  if (!State.currentBird || State.isLoading) return;
  guessModal = buildGuessModal();
  document.body.appendChild(guessModal);
  setTimeout(() => G.guessInput && G.guessInput.focus(), 80);
}

function closeGuessModal() {
  if (guessModal) {
    guessModal.remove();
    guessModal = null;
  }
}


function buildEndScreen() {
  const scr = el('div', {
    position:       'fixed', inset: '0',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    background:     'rgba(10,12,10,0.96)',
    backdropFilter: 'blur(10px)',
  });

  const card = el('div', {
    background:   T.card,
    border:       `1px solid ${T.border}`,
    borderRadius: '24px',
    padding:      '3rem 3.5rem',
    width:        'min(460px, 90vw)',
    display:      'flex',
    flexDirection:'column',
    alignItems:   'center',
    gap:          '1.4rem',
    textAlign:    'center',
  });

  G.endTrophy = txt(el('div', { fontSize: '4rem', lineHeight: '1' }), '🏆');
  card.appendChild(G.endTrophy);

  const resultLbl = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.62rem',
    letterSpacing: '0.16em',
    color:         T.muted,
    marginTop:     '-0.4rem',
  }), 'GAME OVER');
  card.appendChild(resultLbl);

  G.endTitle = txt(el('div', {
    fontFamily:  T.fontHead,
    fontSize:    'clamp(2rem, 6vw, 3.2rem)',
    letterSpacing:'0.04em',
    color:       T.text,
    lineHeight:  '1',
  }), '');
  card.appendChild(G.endTitle);

  // Score display
  const scoreBox = el('div', {
    display:       'flex',
    alignItems:    'center',
    gap:           '1.5rem',
    padding:       '1rem 2rem',
    border:        `1px solid ${T.border}`,
    borderRadius:  T.radius,
    background:    T.surface,
  });

  const youBlock = el('div');
  const youLbl2  = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.6rem',
    letterSpacing: '0.1em',
    color:         T.muted,
    marginBottom:  '4px',
  }), 'YOU');
  G.endYouNum = txt(el('div', {
    fontFamily: T.fontHead,
    fontSize:   '3rem',
    color:      T.text,
    lineHeight: '1',
  }), '0');
  youBlock.appendChild(youLbl2);
  youBlock.appendChild(G.endYouNum);

  const dash = txt(el('div', {
    fontFamily: T.fontSerif,
    fontStyle:  'italic',
    fontSize:   '1.5rem',
    color:      T.muted,
  }), '—');

  const cpuBlock = el('div');
  const cpuLbl2  = txt(el('div', {
    fontFamily:    T.fontMono,
    fontSize:      '0.6rem',
    letterSpacing: '0.1em',
    color:         T.muted,
    marginBottom:  '4px',
  }), 'COMPUTER');
  G.endCpuNum = txt(el('div', {
    fontFamily: T.fontHead,
    fontSize:   '3rem',
    color:      T.text,
    lineHeight: '1',
  }), '0');
  cpuBlock.appendChild(cpuLbl2);
  cpuBlock.appendChild(G.endCpuNum);

  scoreBox.appendChild(youBlock);
  scoreBox.appendChild(dash);
  scoreBox.appendChild(cpuBlock);
  card.appendChild(scoreBox);

  const divLine = el('div', {
    width: '50px', height: '1px', background: T.border,
  });
  card.appendChild(divLine);

  // Actions
  const actions = el('div', {
    display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center',
  });
  const homeBtn  = makeSecondaryBtn('← Main Menu');
  homeBtn.addEventListener('click', goHome);
  const againBtn = makeBtn('Play Again', T.green, T.bg, '0');
  againBtn.addEventListener('click', playAgain);
  actions.appendChild(homeBtn);
  actions.appendChild(againBtn);
  card.appendChild(actions);

  scr.appendChild(card);
  return scr;
}


let toastEl;
function buildToast(root) {
  toastEl = el('div', {
    position:      'fixed',
    bottom:        '90px',
    left:          '50%',
    transform:     'translateX(-50%) translateY(16px)',
    background:    T.surface,
    color:         T.text,
    fontFamily:    T.fontMono,
    fontSize:      '0.72rem',
    letterSpacing: '0.04em',
    padding:       '10px 22px',
    borderRadius:  T.radiusPill,
    border:        `1px solid ${T.border}`,
    opacity:       '0',
    transition:    'opacity 0.25s, transform 0.25s',
    pointerEvents: 'none',
    zIndex:        '9000',
    whiteSpace:    'nowrap',
  });
  root.appendChild(toastEl);
}

function showToast(msg, type = '') {
  toastEl.textContent = msg;
  if (type === 'correct') {
    toastEl.style.background = T.greenDim;
    toastEl.style.color      = T.green;
    toastEl.style.border     = `1px solid ${T.green}`;
  } else if (type === 'wrong') {
    toastEl.style.background = T.rustDim;
    toastEl.style.color      = T.rust;
    toastEl.style.border     = `1px solid ${T.rust}`;
  } else {
    toastEl.style.background = T.surface;
    toastEl.style.color      = T.text;
    toastEl.style.border     = `1px solid ${T.border}`;
  }
  toastEl.style.opacity   = '1';
  toastEl.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(State.toastTimer);
  State.toastTimer = setTimeout(() => {
    toastEl.style.opacity   = '0';
    toastEl.style.transform = 'translateX(-50%) translateY(16px)';
  }, 2500);
}


function makeBtn(label, bg, color, animDelay = '0') {
  const b = txt(el('button', {
    fontFamily:    T.fontMono,
    fontSize:      '0.75rem',
    fontWeight:    '500',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color:         color,
    background:    bg,
    border:        'none',
    padding:       '13px 28px',
    borderRadius:  T.radiusPill,
    transition:    'transform 0.18s, box-shadow 0.18s, opacity 0.18s',
    boxShadow:     `0 4px 18px rgba(0,0,0,0.3)`,
    animation:     animDelay !== '0' ? `fadeUp 0.5s ease ${animDelay} both` : 'none',
  }), label);
  b.addEventListener('mouseenter', () => {
    b.style.transform  = 'translateY(-2px)';
    b.style.boxShadow  = `0 8px 28px rgba(0,0,0,0.35)`;
    b.style.opacity    = '0.88';
  });
  b.addEventListener('mouseleave', () => {
    b.style.transform  = '';
    b.style.boxShadow  = `0 4px 18px rgba(0,0,0,0.3)`;
    b.style.opacity    = '1';
  });
  b.addEventListener('mousedown', () => b.style.transform = 'translateY(0)');
  return b;
}

function makeSecondaryBtn(label) {
  const b = txt(el('button', {
    fontFamily:    T.fontMono,
    fontSize:      '0.72rem',
    fontWeight:    '500',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color:         T.textDim,
    background:    'transparent',
    border:        `1px solid ${T.border}`,
    padding:       '12px 22px',
    borderRadius:  T.radiusPill,
    transition:    'border-color 0.2s, color 0.2s, transform 0.18s',
  }), label);
  b.addEventListener('mouseenter', () => {
    b.style.borderColor = T.green;
    b.style.color       = T.green;
    b.style.transform   = 'translateY(-1px)';
  });
  b.addEventListener('mouseleave', () => {
    b.style.borderColor = T.border;
    b.style.color       = T.textDim;
    b.style.transform   = '';
  });
  return b;
}


function startGame() {
  showScreen('game');
  resetState();
  loadBird();
}

function playAgain() {
  showScreen('game');
  resetState();
  loadBird();
}

function goHome() {
  State.currentBird = null;
  State.isLoading   = false;
  showScreen('splash');
}

function resetState() {
  State.youScore    = 0;
  State.cpuScore    = 0;
  State.round       = 0;
  State.currentBird = null;
  State.isLoading   = false;
  updateScores();
  updatePips();
  clearAnswerCard();
}

function updateScores() {
  G.cpuScore.textContent = State.cpuScore;
  G.youScore.textContent = State.youScore;
}

function bumpScore(el, type) {
  el.style.animation = 'none';
  void el.offsetWidth; // reflow
  el.style.animation = `${type === 'good' ? 'bumpGood' : 'bumpBad'} 0.45s ease`;
  setTimeout(() => el.style.animation = '', 500);
}

function updatePips() {
  const youPips = G.pipsYou.children;
  const cpuPips = G.pipsCpu.children;
  for (let i = 0; i < 5; i++) {
    youPips[i].style.background = i < State.youScore ? T.green : T.border;
    cpuPips[i].style.background = i < State.cpuScore ? T.rust  : T.border;
  }
}

function clearAnswerCard() {
  G.waitingLabel.style.display = 'block';
  G.resultBlock.style.display  = 'none';
  G.answerText.textContent     = '';
  G.birdReveal.textContent     = '';
}

function revealBirdName(name) {
  G.birdReveal.textContent = name;
}

// — BIRD LOADING —
async function loadBird() {
  if (State.isLoading) return;
  State.isLoading = true;
  setLoadingUI(true);
  clearAnswerCard();

  G.birdImg.style.display = 'none';
  G.skeleton.style.display = 'flex';
  G.birdTaxon.textContent  = '—';
  G.birdIdTag.textContent  = '#—';

  let loaded = false;
  let attempts = 0;

  while (!loaded && attempts < 10) {
    const id = Math.floor(Math.random() * 1300) + 1;
    try {
      const res  = await fetch(`https://app.birdweather.com/api/v1/species/${id}`);
      if (!res.ok) { attempts++; continue; }
      const data = await res.json();
      const bird = data?.species;
      if (!bird?.commonName || !bird?.imageUrl) { attempts++; continue; }

      State.currentBird = bird;
      State.round++;
      G.roundLabel.textContent = `ROUND ${State.round}`;
      G.birdIdTag.textContent  = `#${id}`;
      G.birdTaxon.textContent  = bird.scientificName || '';
      G.birdImg.src            = bird.imageUrl;
      loaded = true;
    } catch (e) {
      attempts++;
    }
  }

  if (!loaded) {
    showToast('Could not load a bird — retrying…');
    State.isLoading = false;
    setLoadingUI(false);
    setTimeout(loadBird, 1200);
    return;
  }

  State.isLoading = false;
  setLoadingUI(false);
}

function onImgLoad() {
  G.birdImg.style.display  = 'block';
  G.skeleton.style.display = 'none';
}

function onImgError() {
  State.currentBird = null;
  G.skeleton.style.display = 'flex';
  setTimeout(loadBird, 600);
}

function setLoadingUI(on) {
  G.loadingEl.style.display  = on ? 'flex' : 'none';
  G.skipBtn.disabled         = on;
  G.guessBtn.disabled        = on;
  G.skipBtn.style.opacity    = on ? '0.4' : '1';
  G.guessBtn.style.opacity   = on ? '0.4' : '1';
}

// — SKIP —
function skipBird() {
  if (!State.currentBird || State.isLoading) return;
  const name = State.currentBird.commonName;

  State.cpuScore++;
  updateScores();
  bumpScore(G.cpuScore, 'bad');
  updatePips();

  // Show result block
  G.waitingLabel.style.display = 'none';
  G.resultBlock.style.display  = 'flex';
  G.resultBlock.style.animation = 'fadeUp 0.3s ease';

  G.answerText.textContent = 'Skipped';
  G.answerText.style.color = T.muted;
  applyStyles(G.resultBadge, { background: T.rustDim, color: T.rust });
  G.resultIcon.textContent = '↷';
  G.resultTxt.textContent  = 'Skipped';
  G.birdReveal.style.color = T.amber;
  revealBirdName(name);

  showToast(`It was: ${name}`, 'wrong');
  State.currentBird = null;

  if (!checkEnd()) setTimeout(loadBird, 1800);
}

// — SUBMIT GUESS —
function submitGuess() {
  if (!G.guessInput) return;
  const raw   = G.guessInput.value.trim();
  if (!raw) { showToast('Please type a guess first'); return; }
  if (!State.currentBird) { closeGuessModal(); return; }

  const guess    = raw.toLowerCase();
  const fullName = State.currentBird.commonName;
  const parts    = fullName.toLowerCase().split(/[\s\-]+/);
  const correct  = parts.some(p => p === guess) || fullName.toLowerCase() === guess;

  const birdNameForDisplay = fullName;
  closeGuessModal();

  // Show result block, hide waiting label
  G.waitingLabel.style.display = 'none';
  G.resultBlock.style.display  = 'flex';
  G.resultBlock.style.animation = 'none';
  void G.resultBlock.offsetWidth;
  G.resultBlock.style.animation = 'fadeUp 0.3s ease';

  // User's typed guess
  const display = raw.charAt(0).toUpperCase() + raw.slice(1);
  G.answerText.textContent = display;

  // Result badge
  if (correct) {
    applyStyles(G.resultBadge, { background: T.greenDim, color: T.green });
    G.resultIcon.textContent = '✓';
    G.resultTxt.textContent  = 'Correct!';
    G.birdReveal.style.color = T.green;
    State.youScore++;
    updateScores();
    bumpScore(G.youScore, 'good');
    showToast(`Correct! Well spotted 🎉`, 'correct');
  } else {
    applyStyles(G.resultBadge, { background: T.rustDim, color: T.rust });
    G.resultIcon.textContent = '✗';
    G.resultTxt.textContent  = 'Wrong!';
    G.birdReveal.style.color = T.amber;
    State.cpuScore++;
    updateScores();
    bumpScore(G.cpuScore, 'bad');
    showToast(`It was: ${birdNameForDisplay}`, 'wrong');
  }

  // Always show the actual bird name prominently
  revealBirdName(birdNameForDisplay);

  updatePips();
  State.currentBird = null;

  if (!checkEnd()) setTimeout(loadBird, 2400);
}

// — CHECK END —
function checkEnd() {
  if (State.youScore >= 5 || State.cpuScore >= 5) {
    setTimeout(showEndScreen, 900);
    return true;
  }
  return false;
}

function showEndScreen() {
  G.endYouNum.textContent = State.youScore;
  G.endCpuNum.textContent = State.cpuScore;

  if (State.youScore > State.cpuScore) {
    G.endTitle.textContent = 'YOU WIN!';
    G.endTitle.style.color = T.green;
    G.endTrophy.textContent = '🏆';
  } else if (State.cpuScore > State.youScore) {
    G.endTitle.textContent = 'COMPUTER WINS';
    G.endTitle.style.color = T.rust;
    G.endTrophy.textContent = '🤖';
  } else {
    G.endTitle.textContent = "IT'S A TIE!";
    G.endTitle.style.color = T.amber;
    G.endTrophy.textContent = '🤝';
  }

  // Animate card in
  const card = screens.end.firstChild;
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = 'fadeUp 0.5s ease';

  showScreen('end');
}

injectBaseStyles();
buildRoot();