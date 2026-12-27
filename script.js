// localStorageから選択された歌を読み込む、なければ1-10首をデフォルト
let selected = JSON.parse(localStorage.getItem('hyakunin-selected') || '[1,2,3,4,5,6,7,8,9,10]');
let currentQuiz = [];
let index = 0;

let correct = 0;
let wrong = 0;
let combo = 0;
let maxCombo = 0;
let highScore = 0;

// 設定
let soundEnabled = true;
let choiceCount = 3;
let autoSpeakEnabled = true;
let hintMode = 'toggle'; // 'toggle' or 'always'
let quizCount = 10; // 出題件数
let catModeEnabled = false; // 猫モード
let catCelebrationTimer = null;
let catPhraseIndex = 0;
let catDanceBag = [];
let catAudioCtx = null;
let catMusicGain = null;
let catNoiseBuffer = null;
let catBgm = null;
let catCostumesPreloaded = false;

// フィードバック表示用のタイマーID
let feedbackTimer = null;

// 現在の問題で既に不正解したかどうか
let hasWrongAnswerInCurrentQuestion = false;
let quizResults = []; // {id, correct} 出題順

// 選択パターン保存ボタンの有効化用
let initialSelected = [...selected]; // 初期選択状態を保存

// デフォルト選択パターン
const defaultPatterns = [
  {
    name: "🔰 初級編（1-20首）",
    selected: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],
    quizCount: 10,
    isDefault: true
  },
  {
    name: "📖 No.2（21-40首）",
    selected: [21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40],
    quizCount: 10,
    isDefault: true
  },
  {
    name: "📘 No.3（41-60首）",
    selected: [41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60],
    quizCount: 10,
    isDefault: true
  },
  {
    name: "📕 No.4（61-80首）",
    selected: [61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80],
    quizCount: 10,
    isDefault: true
  },
  {
    name: "📗 No.5（81-100首）",
    selected: [81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100],
    quizCount: 10,
    isDefault: true
  },
  {
    name: "⭐ むすめふさほせ（一字決まり）",
    selected: [87, 18, 57, 22, 70, 81, 77],
    quizCount: 7,
    isDefault: true
  },
  {
    name: "📚 有名な歌トップ10",
    selected: [1,2,4,7,15,17,35,77,96,100],
    quizCount: 10,
    isDefault: true
  }
];

// ローカルストレージから最高記録を読み込み
window.addEventListener('load', () => {
  highScore = parseInt(localStorage.getItem('hyakunin-high-score') || '0');
  updateHighScore();
  createSakura();
  loadSettings();
  loadSelectedSongs();  // 選択された歌を読み込む
  updateQuizCountOptions(); // 出題件数の選択肢を初期化
  initializeDefaultPatterns(); // デフォルトパターンを初期化
  
  // 設定変更時に自動保存（要素が存在する場合のみ）
  const soundCheckbox = document.getElementById('sound-enabled');
  const choiceSelect = document.getElementById('choice-count');
  const autoSpeakCheckbox = document.getElementById('auto-speak-enabled');
  const hintModeSelect = document.getElementById('hint-mode');
  const quizCountSelect = document.getElementById('quiz-count');
  const catModeCheckbox = document.getElementById('cat-mode-enabled');
  
  if (soundCheckbox) soundCheckbox.addEventListener('change', saveSettings);
  if (choiceSelect) choiceSelect.addEventListener('change', saveSettings);
  if (autoSpeakCheckbox) autoSpeakCheckbox.addEventListener('change', saveSettings);
  if (hintModeSelect) hintModeSelect.addEventListener('change', saveSettings);
  if (quizCountSelect) quizCountSelect.addEventListener('change', saveSettings);
  if (catModeCheckbox) catModeCheckbox.addEventListener('change', saveSettings);
});

// 設定を読み込み
function loadSettings() {
  soundEnabled = localStorage.getItem('sound-enabled') !== 'false';
  choiceCount = parseInt(localStorage.getItem('choice-count') || '3');
  autoSpeakEnabled = localStorage.getItem('auto-speak-enabled') !== 'false';
  hintMode = localStorage.getItem('hint-mode') || 'toggle';
  catModeEnabled = localStorage.getItem('cat-mode-enabled') !== 'false'; // デフォルトON
  
  // quizCountの読み込み（数値または"all"）
  const savedQuizCount = localStorage.getItem('quiz-count') || '10';
  if (savedQuizCount === 'all' || savedQuizCount === '9999') {
    quizCount = 9999; // "all"の場合は大きな数値
  } else {
    quizCount = parseInt(savedQuizCount) || 10;
  }
  
  const soundCheckbox = document.getElementById('sound-enabled');
  const choiceSelect = document.getElementById('choice-count');
  const autoSpeakCheckbox = document.getElementById('auto-speak-enabled');
  const hintModeSelect = document.getElementById('hint-mode');
  const quizCountSelect = document.getElementById('quiz-count');
  const catModeCheckbox = document.getElementById('cat-mode-enabled');
  
  if (soundCheckbox) soundCheckbox.checked = soundEnabled;
  if (catModeCheckbox) catModeCheckbox.checked = catModeEnabled;
  updateCatModeUI();
  if (choiceSelect) choiceSelect.value = choiceCount;
  if (autoSpeakCheckbox) autoSpeakCheckbox.checked = autoSpeakEnabled;
  if (hintModeSelect) hintModeSelect.value = hintMode;
  if (quizCountSelect) {
    // 選択可能な最大数を設定（デフォルト値も自動設定される）
    updateQuizCountOptions();
  }
}

// 設定画面を表示
function showSettings() {
  document.getElementById("title-screen").classList.add("hidden");
  document.getElementById("settings-screen").classList.remove("hidden");
  loadSettings();
}

// 設定を保存
function saveSettings() {
  soundEnabled = document.getElementById('sound-enabled').checked;
  choiceCount = parseInt(document.getElementById('choice-count').value);
  autoSpeakEnabled = document.getElementById('auto-speak-enabled').checked;
  hintMode = document.getElementById('hint-mode').value;
  const catModeCheckbox = document.getElementById('cat-mode-enabled');
  if (catModeCheckbox) catModeEnabled = catModeCheckbox.checked;
  const quizCountValue = document.getElementById('quiz-count').value;
  quizCount = quizCountValue === 'all' ? 9999 : parseInt(quizCountValue);
  
  localStorage.setItem('sound-enabled', soundEnabled);
  localStorage.setItem('choice-count', choiceCount);
  localStorage.setItem('auto-speak-enabled', autoSpeakEnabled);
  localStorage.setItem('hint-mode', hintMode);
  localStorage.setItem('quiz-count', quizCount);
  localStorage.setItem('cat-mode-enabled', catModeEnabled);
  updateCatModeUI();
  if (catModeEnabled && soundEnabled) { preloadCatCostumes(); }
  else stopCatBgm();
}


// ===== 猫モード =====
function toggleCatMode() {
  catModeEnabled = !catModeEnabled;
  localStorage.setItem('cat-mode-enabled', catModeEnabled);
  const catModeCheckbox = document.getElementById('cat-mode-enabled');
  if (catModeCheckbox) catModeCheckbox.checked = catModeEnabled;
  updateCatModeUI();
  if (catModeEnabled) {
    preloadCatCostumes();
  } else {
    stopCatBgm();
    stopCatMusic();
    const overlay = document.getElementById('cat-celebration');
    if (overlay) overlay.classList.add('hidden');
  }
}

function updateCatModeUI() {
  const toggle = document.getElementById('cat-mode-toggle');
  const label = document.getElementById('cat-mode-toggle-label');
  const corner = document.getElementById('cat-corner');
  if (toggle) {
    toggle.classList.toggle('is-on', catModeEnabled);
    toggle.setAttribute('aria-pressed', String(catModeEnabled));
  }
  if (label) label.textContent = catModeEnabled ? '猫モード：ON' : '猫モード：OFF';
  if (corner) corner.classList.toggle('hidden', !catModeEnabled);
  document.body.classList.toggle('cat-mode-on', catModeEnabled);
  ensureCatPartyDecor();
  if (catModeEnabled && typeof applyFavoriteCat === 'function') applyFavoriteCat();
}

// 10種類のダンス。音楽はWeb Audioでその場生成するので音源ファイル不要
const CAT_DANCES = [
  { id:'disco',  name:'ディスコ',   icon:'🪩', bpm:122, wave:'sawtooth', root:43, drums:'four',
    bass:[0,-1,12,-1,0,-1,12,-1,3,-1,15,-1,5,-1,7,-1],
    melody:[12,-1,15,-1,19,-1,15,-1,17,-1,15,-1,12,-1,10,-1],
    marks:['🪩','★','✦','●'], colors:['#ff2ea6','#00e5ff','#ffe600','#b388ff'] },
  { id:'samba',  name:'サンバ',     icon:'🥁', bpm:142, wave:'triangle', root:45, drums:'samba',
    bass:[0,-1,-1,0,-1,-1,7,-1,0,-1,-1,0,-1,10,-1,7,-1],
    melody:[12,-1,16,-1,19,-1,16,12,-1,14,-1,16,-1,19,-1,-1],
    marks:['🥁','🌺','★','♪'], colors:['#00c853','#ffea00','#ff5722','#00b0ff'] },
  { id:'hula',   name:'ハワイアン', icon:'🌺', bpm:92,  wave:'triangle', root:48, drums:'soft',
    bass:[0,-1,-1,-1,7,-1,-1,-1,5,-1,-1,-1,7,-1,-1,-1],
    melody:[12,-1,16,-1,19,-1,16,-1,21,-1,19,-1,16,-1,12,-1],
    marks:['🌺','🌴','✿','♪'], colors:['#ff8fab','#ffb703','#80ed99','#4cc9f0'] },
  { id:'ballet', name:'バレエ',     icon:'🩰', bpm:104, wave:'sine',     root:50, drums:'none',
    bass:[0,-1,-1,-1,7,-1,-1,-1,4,-1,-1,-1,7,-1,-1,-1],
    melody:[12,-1,16,-1,19,-1,24,-1,21,-1,19,-1,16,-1,12,-1],
    marks:['🩰','✦','♡','✿'], colors:['#ffc2d4','#ffffff','#cdb4db','#a2d2ff'] },
  { id:'hiphop', name:'ヒップホップ', icon:'🎧', bpm:94, wave:'square',   root:41, drums:'boom',
    bass:[0,-1,-1,0,-1,-1,10,-1,0,-1,-1,0,-1,3,-1,-1],
    melody:[12,-1,-1,15,-1,12,-1,-1,10,-1,-1,12,-1,-1,-1,-1],
    marks:['🎧','★','⚡','●'], colors:['#ffe600','#ff6d00','#00e676','#2979ff'] },
  { id:'rock',   name:'ロック',     icon:'🎸', bpm:152, wave:'sawtooth', root:40, drums:'rock',
    bass:[0,0,-1,0,0,-1,0,-1,3,3,-1,3,5,-1,7,-1],
    melody:[12,-1,12,-1,15,-1,12,-1,19,-1,17,-1,15,-1,12,-1],
    marks:['🎸','⚡','★','🔥'], colors:['#ff1744','#ff9100','#ffff00','#212121'] },
  { id:'matsuri',name:'お祭り',     icon:'🏮', bpm:134, wave:'square',   root:45, drums:'taiko',
    bass:[0,-1,0,-1,7,-1,0,-1,0,-1,0,-1,10,-1,7,-1],
    melody:[12,-1,14,-1,17,-1,19,-1,17,-1,14,-1,12,-1,14,-1],
    marks:['🏮','🎆','✿','★'], colors:['#ff5252','#ffd740','#69f0ae','#40c4ff'] },
  { id:'idol',   name:'アイドル',   icon:'🎤', bpm:150, wave:'square',   root:48, drums:'four',
    bass:[0,-1,7,-1,9,-1,7,-1,5,-1,7,-1,12,-1,7,-1],
    melody:[16,-1,19,-1,21,-1,19,-1,16,-1,14,-1,16,-1,19,-1],
    marks:['🎤','💖','★','✦'], colors:['#ff80bf','#ffd6ff','#caffbf','#9bf6ff'] },
  { id:'tango',  name:'タンゴ',     icon:'🌹', bpm:112, wave:'triangle', root:43, drums:'tango',
    bass:[0,-1,-1,7,-1,-1,0,-1,3,-1,-1,10,-1,-1,7,-1],
    melody:[19,-1,-1,18,-1,15,-1,-1,14,-1,-1,15,-1,12,-1,-1],
    marks:['🌹','♡','✦','●'], colors:['#d50000','#212121','#ffd740','#ff8a80'] },
  { id:'robot',  name:'ロボット',   icon:'🤖', bpm:128, wave:'square',   root:45, drums:'four',
    bass:[0,0,12,0,0,0,12,0,3,3,15,3,5,5,17,5],
    melody:[12,-1,12,15,-1,12,-1,19,12,-1,12,15,-1,22,-1,19],
    marks:['🤖','⚙','✦','●'], colors:['#00e5ff','#76ff03','#e040fb','#ffff00'] },
];

function nextCatDance() {
  if (catDanceBag.length === 0) {
    catDanceBag = CAT_DANCES.map((_, i) => i);
    for (let i = catDanceBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [catDanceBag[i], catDanceBag[j]] = [catDanceBag[j], catDanceBag[i]];
    }
  }
  return CAT_DANCES[catDanceBag.pop()];
}

function getCatAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!catAudioCtx) {
    catAudioCtx = new AudioCtx();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    catAudioCtx.addEventListener('statechange', () => {
      if (catAudioCtx.state !== 'running' && catAudioCtx.state !== 'closed') {
        const p = catAudioCtx.resume(); if (p && p.catch) p.catch(() => {});
      }
    });
  }
  if (catAudioCtx.state !== 'running') { const p = catAudioCtx.resume(); if (p && p.catch) p.catch(() => {}); }
  return catAudioCtx;
}

function stopCatMusic() {
  if (catMusicGain && catAudioCtx) {
    try {
      const t = catAudioCtx.currentTime;
      catMusicGain.gain.cancelScheduledValues(t);
      catMusicGain.gain.setTargetAtTime(0.0001, t, 0.03);
      const old = catMusicGain;
      setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 250);
    } catch (e) {}
  }
  catMusicGain = null;
}

function catTone(ctx, dest, freq, start, dur, type, vol, slideTo) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain); gain.connect(dest);
  osc.start(start); osc.stop(start + dur + 0.05);
}

function catNoise(ctx, dest, start, dur, vol, filterFreq, type) {
  if (!catNoiseBuffer) {
    catNoiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = catNoiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = catNoiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type || 'highpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter); filter.connect(gain); gain.connect(dest);
  src.start(start); src.stop(start + dur + 0.05);
}

function midiFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

// 正解コイン音。コンボが伸びるほど音程が上がる
function playCatCorrectSound(ctx, dest, comboCount, when) {
  const base = 880 * Math.pow(2, Math.min(comboCount, 12) / 12);
  catTone(ctx, dest, base, when, 0.12, 'square', 0.10);
  catTone(ctx, dest, base * 1.5, when + 0.07, 0.22, 'square', 0.10);
  catTone(ctx, dest, base * 2, when + 0.14, 0.30, 'sine', 0.08);
}

// 不正解音。しょんぼり下降＋ぼよん
function playCatWrongSound(ctx, dest, when) {
  catTone(ctx, dest, 392, when, 0.28, 'sawtooth', 0.07, 311);
  catTone(ctx, dest, 330, when + 0.24, 0.34, 'sawtooth', 0.07, 247);
  catTone(ctx, dest, 220, when + 0.52, 0.45, 'sine', 0.12, 110);
}

function playCatDanceMusic(dance, level, comboCount) {
  const ctx = getCatAudio();
  if (!ctx) return 1800;
  if (ctx.state !== 'running') {
    let done = false;
    const go = () => { if (!done) { done = true; scheduleCatDanceMusic(ctx, dance, level, comboCount); } };
    const p = ctx.resume();
    if (p && p.then) p.then(go).catch(go); else go();
    setTimeout(go, 350);
    return 2400;
  }
  return scheduleCatDanceMusic(ctx, dance, level, comboCount);
}
function scheduleCatDanceMusic(ctx, dance, level, comboCount) {
  stopCatMusic();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(ctx.destination);
  catMusicGain = master;

  const t0 = ctx.currentTime + 0.03;
  playCatCorrectSound(ctx, master, comboCount, t0);

  const stepDur = 60 / dance.bpm / 4;
  const bars = level >= 2 ? 2 : 1;
  const steps = 16 * bars;
  const musicStart = t0 + 0.18;
  for (let step = 0; step < steps; step++) {
    const t = musicStart + step * stepDur;
    const s16 = step % 16;
    // ドラム
    if (dance.drums === 'four' || dance.drums === 'rock') {
      if (s16 % 4 === 0) catTone(ctx, master, 150, t, 0.16, 'sine', 0.32, 45);
      if (s16 === 4 || s16 === 12) catNoise(ctx, master, t, 0.14, 0.16, 1800, 'bandpass');
      if (s16 % 2 === 0) catNoise(ctx, master, t, s16 % 4 === 2 ? 0.12 : 0.04, 0.07, 8000);
    } else if (dance.drums === 'samba') {
      if (s16 === 0 || s16 === 7 || s16 === 8 || s16 === 14) catTone(ctx, master, 130, t, 0.18, 'sine', 0.30, 55);
      catNoise(ctx, master, t, 0.05, s16 % 2 ? 0.10 : 0.05, 9000);
      if (s16 === 4 || s16 === 12) catNoise(ctx, master, t, 0.10, 0.13, 2500, 'bandpass');
    } else if (dance.drums === 'boom') {
      if (s16 === 0 || s16 === 7 || s16 === 10) catTone(ctx, master, 140, t, 0.20, 'sine', 0.34, 42);
      if (s16 === 4 || s16 === 12) catNoise(ctx, master, t, 0.16, 0.18, 1600, 'bandpass');
      if (s16 % 2 === 0) catNoise(ctx, master, t, 0.035, 0.06, 8500);
    } else if (dance.drums === 'taiko') {
      if (s16 % 4 === 0) catTone(ctx, master, 110, t, 0.30, 'sine', 0.38, 48);
      if (s16 === 6 || s16 === 14) catTone(ctx, master, 180, t, 0.14, 'sine', 0.20, 90);
      if (s16 % 2 === 1) catNoise(ctx, master, t, 0.04, 0.05, 6000);
    } else if (dance.drums === 'tango') {
      if (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 14) catTone(ctx, master, 120, t, 0.18, 'sine', 0.26, 50);
      if (s16 === 4 || s16 === 12) catNoise(ctx, master, t, 0.08, 0.10, 3000, 'bandpass');
    } else if (dance.drums === 'soft') {
      if (s16 % 4 === 0) catTone(ctx, master, 120, t, 0.20, 'sine', 0.16, 60);
      if (s16 % 2 === 1) catNoise(ctx, master, t, 0.06, 0.04, 9000);
    }
    // ベースとメロディ
    const bassNote = dance.bass[s16];
    if (bassNote >= 0) catTone(ctx, master, midiFreq(dance.root + bassNote), t, stepDur * 1.8, dance.wave, 0.13);
    const melNote = dance.melody[s16];
    if (melNote >= 0) {
      catTone(ctx, master, midiFreq(dance.root + 12 + melNote), t, stepDur * 2.2, dance.wave, 0.11);
      if (level >= 1) catTone(ctx, master, midiFreq(dance.root + 24 + melNote), t, stepDur * 1.6, 'sine', 0.045);
    }
  }
  // フィニッシュのキラキラ
  const end = musicStart + steps * stepDur;
  [0, 4, 7, 12].forEach((n, i) => {
    catTone(ctx, master, midiFreq(dance.root + 24 + n), end + i * 0.07, 0.35, 'sine', 0.09);
  });
  return Math.round((end - t0 + 0.55) * 1000);
}

function catConfettiBurst(confetti, marks, colors, count) {
  confetti.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'cat-confetti-piece';
    piece.textContent = marks[i % marks.length];
    piece.style.left = (Math.random() * 100) + '%';
    piece.style.color = colors[i % colors.length];
    piece.style.fontSize = (14 + Math.random() * 26) + 'px';
    piece.style.animationDelay = (Math.random() * 0.4) + 's';
    piece.style.animationDuration = (1.1 + Math.random() * 1.1) + 's';
    piece.style.setProperty('--drift', ((Math.random() - 0.5) * 220) + 'px');
    piece.style.setProperty('--spin', ((Math.random() - 0.5) * 720) + 'deg');
    confetti.appendChild(piece);
  }
}

function catPropsBurst(props, dance) {
  if (!props) return;
  props.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const el = document.createElement('span');
    el.className = 'cat-prop';
    el.textContent = i % 3 === 0 ? dance.icon : dance.marks[i % dance.marks.length];
    el.style.left = (4 + Math.random() * 92) + '%';
    el.style.top = (8 + Math.random() * 62) + '%';
    el.style.fontSize = (22 + Math.random() * 34) + 'px';
    el.style.animationDelay = (Math.random() * 0.5) + 's';
    props.appendChild(el);
  }
}

function showCatOverlay(overlay, duration) {
  if (catCelebrationTimer !== null) clearTimeout(catCelebrationTimer);
  overlay.classList.remove('hidden');
  overlay.classList.remove('is-dancing');
  void overlay.offsetWidth;
  overlay.classList.add('is-dancing');
  document.body.classList.add('cat-big-showing');
  catCelebrationTimer = setTimeout(() => {
    overlay.classList.add('hidden');
    overlay.classList.remove('is-dancing');
    document.body.classList.remove('cat-big-showing');
    document.body.classList.remove('cat-shake');
    catCelebrationTimer = null;
  }, duration);
}


function getFavoriteCat(){const n=parseInt(localStorage.getItem('cat-favorite')||'',10);return (n>=1&&n<=100&&getOwnedCatCards().includes(n))?n:null;}
function applyFavoriteCat(){const fav=getFavoriteCat();const corner=document.getElementById('cat-corner');if(fav&&corner)setCatArt(corner,'cat-cards-sheet.webp',fav);return fav;}
function toggleFavoriteCat(no){if(getFavoriteCat()===no){localStorage.removeItem('cat-favorite');}else{localStorage.setItem('cat-favorite',String(no));}applyFavoriteCat();renderCatCards();const card=CAT_CARDS[no-1];showCatCardDetail(card,true,false);}
function celebrateCat(currentCombo, message) {
  const overlay = document.getElementById('cat-celebration');
  const speech = document.getElementById('cat-speech');
  const confetti = document.getElementById('cat-confetti');
  const label = document.getElementById('cat-dance-label');
  const banner = document.getElementById('cat-combo-banner');
  const props = document.getElementById('cat-props');
  if (!overlay || !speech || !confetti) return;

  const dance = nextCatDance();
  const level = currentCombo >= 10 ? 3 : currentCombo >= 5 ? 2 : currentCombo >= 3 ? 1 : 0;
  overlay.dataset.level = String(level);
  overlay.dataset.dance = dance.id;
  overlay.dataset.mood = 'happy';
  overlay.style.setProperty('--cat-c1', dance.colors[0]);
  overlay.style.setProperty('--cat-c2', dance.colors[1]);
  overlay.style.setProperty('--cat-c3', dance.colors[2]);
  overlay.style.setProperty('--cat-beat', (120 / dance.bpm).toFixed(3) + 's');
  const danceImg = overlay.querySelector('.cat-dance-img');
  const cornerImg = document.getElementById('cat-corner');
  const ownedCards = (typeof getOwnedCatCards === 'function') ? getOwnedCatCards() : [];
  let appearedCard = null;
  if (ownedCards.length > 0) {
    const cardNo = ownedCards[Math.floor(Math.random() * ownedCards.length)];
    const card = CAT_CARDS[cardNo - 1];
    setCatArt(danceImg, 'cat-cards-sheet.webp', cardNo);
    if(!applyFavoriteCat())setCatArt(cornerImg, 'cat-cards-sheet.webp', cardNo);
    appearedCard = card;
  } else {
    setCatArt(danceImg, 'cat-' + dance.id + '.webp');
    if(!applyFavoriteCat())setCatArt(cornerImg, 'cat-' + dance.id + '.webp');
  }

  const phrases = ['やったー！', 'すごい！', 'にゃんとも正解！', 'その調子！', 'ぴょんぴょん！', '天才かも！'];
  let text = message;
  if (!text) {
    if (currentCombo >= 10) text = currentCombo + '問連続！神にゃん！';
    else if (currentCombo >= 5) text = currentCombo + '問連続！フィーバー！';
    else if (currentCombo >= 3) text = currentCombo + '問連続！いいぞー！';
    else text = phrases[catPhraseIndex++ % phrases.length];
  }
  speech.textContent = text;
  if (label) label.textContent = appearedCard ? '🃏 ' + appearedCard.name + '登場！' : dance.icon + ' ' + dance.name + 'にゃん！';
  if (banner) {
    banner.textContent = currentCombo >= 10 ? '🔥 ' + currentCombo + ' COMBO!! 🔥'
      : currentCombo >= 5 ? '⭐ ' + currentCombo + ' COMBO! ⭐'
      : currentCombo >= 2 ? currentCombo + ' COMBO!'
      : '';
    banner.className = 'cat-combo-banner' + (level >= 2 ? ' is-fever' : '');
  }

  catConfettiBurst(confetti, dance.marks.concat(['★', '🐾']), dance.colors, 30 + level * 26);
  catPropsBurst(props, dance);
  if (level >= 2) {
    document.body.classList.remove('cat-shake');
    void document.body.offsetWidth;
    document.body.classList.add('cat-shake');
  }

  let duration = 2100 + level * 500;
  if (soundEnabled) duration = Math.max(duration, playCatDanceMusic(dance, level, currentCombo) + 250);
  duckCatBgm(duration);
  showCatOverlay(overlay, duration);
}

// 不正解時のしょんぼり猫
function sadCat(prevCombo) {
  const overlay = document.getElementById('cat-celebration');
  const speech = document.getElementById('cat-speech');
  const confetti = document.getElementById('cat-confetti');
  const label = document.getElementById('cat-dance-label');
  const banner = document.getElementById('cat-combo-banner');
  const props = document.getElementById('cat-props');
  if (!overlay || !speech || !confetti) return;

  const phrases = ['えーん…', 'ざんねん…', 'おしいにゃ…', 'にゃーん…', 'えーん、つぎこそ…'];
  overlay.dataset.level = '0';
  overlay.dataset.dance = 'sad';
  overlay.dataset.mood = 'sad';
  overlay.style.setProperty('--cat-c1', '#90a4ae');
  overlay.style.setProperty('--cat-c2', '#b0bec5');
  overlay.style.setProperty('--cat-c3', '#78909c');
  const sadImg = overlay.querySelector('.cat-dance-img');
  setCatArt(sadImg, 'cat-dance.webp');
  speech.textContent = phrases[Math.floor(Math.random() * phrases.length)];
  if (label) label.textContent = '💧 ざんねんにゃん…';
  if (banner) {
    banner.textContent = prevCombo >= 3 ? prevCombo + 'コンボ終了…' : '';
    banner.className = 'cat-combo-banner is-sad';
  }
  catConfettiBurst(confetti, ['💧', '☁', '・'], ['#90caf9', '#b0bec5', '#78909c'], 14);
  if (props) {
    props.innerHTML = '';
    ['💧', '💧', '💦'].forEach((t, i) => {
      const tear = document.createElement('span');
      tear.className = 'cat-tear';
      tear.textContent = t;
      tear.style.left = (38 + i * 12) + '%';
      tear.style.animationDelay = (i * 0.28) + 's';
      props.appendChild(tear);
    });
  }
  const corner = document.getElementById('cat-corner');
  if (corner) {
    corner.classList.add('is-sad');
    setTimeout(() => corner.classList.remove('is-sad'), 2000);
  }

  if (soundEnabled) {
    const ctx = getCatAudio();
    if (ctx) {
      stopCatMusic();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      catMusicGain = master;
      playCatWrongSound(ctx, master, ctx.currentTime + 0.03);
    }
  }
  duckCatBgm(2000);
  showCatOverlay(overlay, 2000);
}


// ===== 猫モードBGM（その場生成ループ） =====
function preloadCatCostumes() {
  if (catCostumesPreloaded) return;
  catCostumesPreloaded = true;
  CAT_DANCES.forEach(d => { const img = new Image(); img.src = 'cat-' + d.id + '.webp'; });
}

const CAT_BGM_CHORDS = [48, 45, 41, 43]; // C Am F G
const CAT_BGM_MELODY = [
  12,-1,16,-1,19,-1,16,-1, 21,-1,19,-1,16,-1,12,-1,
  12,-1,16,-1,19,-1,24,-1, 21,-1,19,-1,16,-1,14,-1,
  12,-1,16,-1,19,-1,16,-1, 17,-1,16,-1,14,-1,12,-1,
  14,-1,16,-1,19,-1,16,-1, 12,-1,-1,-1,-1,-1,-1,-1,
];

function unlockCatAudio() {
  const ctx = getCatAudio();
  if (!ctx) return null;
  if (ctx.state !== 'running') {
    const p = ctx.resume();
    if (p && p.then) p.then(() => { if (catBgm) catBgm.nextTime = Math.max(catBgm.nextTime, ctx.currentTime + 0.05); }).catch(() => {});
  }
  try {
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch (e) {}
  return ctx;
}

function startCatBgm() {
  if (!catModeEnabled || !soundEnabled) return;
  const ctx = unlockCatAudio();
  if (!ctx || catBgm) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.gain.exponentialRampToValueAtTime(0.95, ctx.currentTime + 0.8);
  gain.connect(ctx.destination);
  catBgm = { gain: gain, step: 0, nextTime: ctx.currentTime + 0.1, timer: null };
  const stepDur = 60 / 112 / 4;
  const schedule = () => {
    if (!catBgm) return;
    if (ctx.state !== 'running') { catBgm.nextTime = ctx.currentTime + 0.1; return; }
    if (catBgm.nextTime < ctx.currentTime) catBgm.nextTime = ctx.currentTime + 0.05;
    while (catBgm.nextTime < ctx.currentTime + 0.45) {
      const step = catBgm.step;
      const t = catBgm.nextTime;
      const bar = Math.floor(step / 16) % 4;
      const s16 = step % 16;
      const root = CAT_BGM_CHORDS[bar];
      if (s16 % 4 === 0) catTone(ctx, gain, 130, t, 0.14, 'sine', 0.16, 55);
      if (s16 === 4 || s16 === 12) catNoise(ctx, gain, t, 0.09, 0.05, 2200, 'bandpass');
      if (s16 % 2 === 1) catNoise(ctx, gain, t, 0.03, 0.025, 9000);
      if (s16 % 4 === 0) catTone(ctx, gain, midiFreq(root), t, stepDur * 3.4, 'triangle', 0.16);
      if (s16 === 8) catTone(ctx, gain, midiFreq(root + 7), t, stepDur * 3.4, 'triangle', 0.08);
      if (s16 % 4 === 2) [0, 4, 7].forEach(n => catTone(ctx, gain, midiFreq(root + 12 + n), t, stepDur * 1.7, 'triangle', 0.028));
      const mel = CAT_BGM_MELODY[step % 64];
      if (mel >= 0) catTone(ctx, gain, midiFreq(60 + mel), t, stepDur * 2.1, 'sine', 0.13);
      catBgm.step++;
      catBgm.nextTime += stepDur;
    }
  };
  schedule();
  catBgm.timer = setInterval(schedule, 180);
}

function stopCatBgm() {
  if (!catBgm) return;
  clearInterval(catBgm.timer);
  const gain = catBgm.gain;
  catBgm = null;
  if (catAudioCtx) {
    try {
      gain.gain.cancelScheduledValues(catAudioCtx.currentTime);
      gain.gain.setTargetAtTime(0.0001, catAudioCtx.currentTime, 0.12);
      setTimeout(() => { try { gain.disconnect(); } catch (e) {} }, 600);
    } catch (e) {}
  }
}

function duckCatBgm(durationMs) {
  if (!catBgm || !catAudioCtx) return;
  const t = catAudioCtx.currentTime;
  const gain = catBgm.gain.gain;
  gain.cancelScheduledValues(t);
  gain.setTargetAtTime(0.18, t, 0.08);
  gain.setTargetAtTime(0.95, t + durationMs / 1000, 0.25);
}

// ブラウザの自動再生制限対策: 最初の操作でBGM開始
['pointerdown', 'touchend', 'click'].forEach(ev => {
  document.addEventListener(ev, () => {
    if (catModeEnabled && soundEnabled) { preloadCatCostumes(); unlockCatAudio(); }
  }, { passive: true });
});


// ========================================
// ptと猫カード200種（既存100種＋猫種衣装シリーズ100種）
// ========================================
const CAT_CARD_NAMES = ["マンチカン猫", "サイベリアン猫", "スコティッシュフォールド猫", "アメリカンショートヘア猫", "ロシアンブルー猫", "ペルシャ猫", "シャム猫", "メインクーン猫", "ベンガル猫", "スフィンクス猫", "騎士猫", "王様猫", "お姫様猫", "サンタ猫", "雪だるま猫", "かぼちゃ猫", "魔女猫", "吸血鬼猫", "天使猫", "悪魔猫", "サッカー猫", "野球猫", "テニス猫", "バスケ猫", "水泳猫", "スキー猫", "スケボー猫", "サーフィン猫", "ボクシング猫", "柔道猫", "剣道猫", "弓道猫", "ゴルフ猫", "釣り猫", "登山猫", "キャンプ猫", "自転車猫", "バイク猫", "レーサー猫", "チア猫", "着物猫", "袴猫", "巫女猫", "侍猫", "町娘猫", "花魁猫", "相撲猫", "歌舞伎猫", "忍者修行猫", "くノ一猫", "フランス猫", "イタリア猫", "メキシコ猫", "インド猫", "エジプト猫", "ハワイ猫", "カウボーイ猫", "バイキング猫", "ローマ猫", "アラビアン猫", "うさぎ猫", "くま猫", "パンダ猫", "ペンギン猫", "ふくろう猫", "きつね猫", "たぬき猫", "しか猫", "ひつじ猫", "ぶた猫", "かえる猫", "亀猫", "魚猫", "たこ猫", "くらげ猫", "ちょうちょ猫", "てんとう虫猫", "はち猫", "恐竜猫", "ドラゴン猫", "いちご猫", "りんご猫", "バナナ猫", "すいか猫", "ぶどう猫", "もも猫", "レモン猫", "ケーキ猫", "ドーナツ猫", "アイス猫", "プリン猫", "おにぎり猫", "寿司猫", "ラーメン猫", "パン猫", "チョコ猫", "キャンディ猫", "マカロン猫", "たい焼き猫", "たこ焼き猫", "マンチカン・サンタ猫", "マンチカン・魔女猫", "マンチカン・サッカー猫", "マンチカン・釣り猫", "マンチカン・着物猫", "マンチカン・忍者猫", "マンチカン・うさぎ猫", "マンチカン・パンダ猫", "マンチカン・いちご猫", "マンチカン・ケーキ猫", "サイベリアン・サンタ猫", "サイベリアン・魔女猫", "サイベリアン・サッカー猫", "サイベリアン・釣り猫", "サイベリアン・着物猫", "サイベリアン・忍者猫", "サイベリアン・うさぎ猫", "サイベリアン・パンダ猫", "サイベリアン・いちご猫", "サイベリアン・ケーキ猫", "スコティッシュフォールド・サンタ猫", "スコティッシュフォールド・魔女猫", "スコティッシュフォールド・サッカー猫", "スコティッシュフォールド・釣り猫", "スコティッシュフォールド・着物猫", "スコティッシュフォールド・忍者猫", "スコティッシュフォールド・うさぎ猫", "スコティッシュフォールド・パンダ猫", "スコティッシュフォールド・いちご猫", "スコティッシュフォールド・ケーキ猫", "アメリカンショートヘア・サンタ猫", "アメリカンショートヘア・魔女猫", "アメリカンショートヘア・サッカー猫", "アメリカンショートヘア・釣り猫", "アメリカンショートヘア・着物猫", "アメリカンショートヘア・忍者猫", "アメリカンショートヘア・うさぎ猫", "アメリカンショートヘア・パンダ猫", "アメリカンショートヘア・いちご猫", "アメリカンショートヘア・ケーキ猫", "ロシアンブルー・サンタ猫", "ロシアンブルー・魔女猫", "ロシアンブルー・サッカー猫", "ロシアンブルー・釣り猫", "ロシアンブルー・着物猫", "ロシアンブルー・忍者猫", "ロシアンブルー・うさぎ猫", "ロシアンブルー・パンダ猫", "ロシアンブルー・いちご猫", "ロシアンブルー・ケーキ猫", "ペルシャ・サンタ猫", "ペルシャ・魔女猫", "ペルシャ・サッカー猫", "ペルシャ・釣り猫", "ペルシャ・着物猫", "ペルシャ・忍者猫", "ペルシャ・うさぎ猫", "ペルシャ・パンダ猫", "ペルシャ・いちご猫", "ペルシャ・ケーキ猫", "シャム・サンタ猫", "シャム・魔女猫", "シャム・サッカー猫", "シャム・釣り猫", "シャム・着物猫", "シャム・忍者猫", "シャム・うさぎ猫", "シャム・パンダ猫", "シャム・いちご猫", "シャム・ケーキ猫", "メインクーン・サンタ猫", "メインクーン・魔女猫", "メインクーン・サッカー猫", "メインクーン・釣り猫", "メインクーン・着物猫", "メインクーン・忍者猫", "メインクーン・うさぎ猫", "メインクーン・パンダ猫", "メインクーン・いちご猫", "メインクーン・ケーキ猫", "ベンガル・サンタ猫", "ベンガル・魔女猫", "ベンガル・サッカー猫", "ベンガル・釣り猫", "ベンガル・着物猫", "ベンガル・忍者猫", "ベンガル・うさぎ猫", "ベンガル・パンダ猫", "ベンガル・いちご猫", "ベンガル・ケーキ猫", "スフィンクス・サンタ猫", "スフィンクス・魔女猫", "スフィンクス・サッカー猫", "スフィンクス・釣り猫", "スフィンクス・着物猫", "スフィンクス・忍者猫", "スフィンクス・うさぎ猫", "スフィンクス・パンダ猫", "スフィンクス・いちご猫", "スフィンクス・ケーキ猫"];
const CAT_CARD_BGS = ["linear-gradient(160deg,#ffe3ec,#ffb7c5 55%,#ff8fab)", "linear-gradient(160deg,#caf0f8,#48cae4 55%,#0077b6)", "linear-gradient(160deg,#d8f3dc,#74c69d 55%,#2d6a4f)", "linear-gradient(160deg,#ffe5d9,#f4a261 55%,#bc4749)", "linear-gradient(160deg,#fff3b0,#ffd60a 45%,#e09f3e)"];
const CAT_CARD_ICONS = ["💼", "🏅", "🎎", "🌍", "🐾", "🍰"];
const CAT_CARDS = CAT_CARD_NAMES.map((name, i) => {
  const rarity = i < 40 ? 1 : i < 65 ? 2 : i < 82 ? 3 : i < 94 ? 4 : i < 100 ? 5 : i < 140 ? 2 : i < 170 ? 3 : i < 190 ? 4 : 5;
  return {
    no: i + 1, id: i + 1, name: name, rarity: rarity,
    price: [0, 50, 100, 200, 350, 600][rarity],
    bg: CAT_CARD_BGS[i % CAT_CARD_BGS.length],
    icon: CAT_CARD_ICONS[Math.floor(i / 20) % CAT_CARD_ICONS.length],
  };
});
function catCardSpriteStyle(no) {
  const idx = no > 100 ? no - 101 : no - 1;
  const col = idx % 10, row = Math.floor(idx / 10);
  const sheet = no > 100 ? 'cat-cards-sheet2.webp' : 'cat-cards-sheet.webp';
  return "background-image:url('" + sheet + "');background-position:" + (col * 100 / 9) + '% ' + (row * 100 / 9) + '%;';
}
let catCardFilter = 'all';
let catGachaSeries = 1; // 1=第一弾(No.001-100) 2=第二弾(No.101-200)
function seriesRange(){return catGachaSeries===2?[101,200]:[1,100];}
function setCatGachaSeries(n){catGachaSeries=n;document.querySelectorAll('[data-series]').forEach(b=>b.classList.toggle('is-active',Number(b.dataset.series)===n));renderCatCards();}

const CAT_GACHA_COST = 50;
function getCatPoints() {
  const raw = localStorage.getItem('cat-points');
  if (raw === null) { localStorage.setItem('cat-points', '100'); return 100; }
  return parseInt(raw, 10) || 0;
}
function getOwnedCatCards() {
  try {
    const raw = JSON.parse(localStorage.getItem('cat-cards-owned') || '[]');
    const nums = raw.filter(x => Number.isInteger(x));
    if (nums.length !== raw.length) {
      const migrated = raw.map((_, i) => i + 1);
      localStorage.setItem('cat-cards-owned', JSON.stringify(migrated));
      return migrated;
    }
    return nums.filter(n=>n>=1&&n<=200);
  } catch (e) { return []; }
}
function updateCatPointsUI() {
  const pt = getCatPoints();
  const badge = document.getElementById('pt-badge');
  const quizPt = document.getElementById('quiz-pt');
  if (quizPt) quizPt.textContent = pt;
  if (badge) badge.textContent = pt + ' pt';
  const head = document.getElementById('cat-card-pt');
  if (head) head.textContent = pt + ' pt';
  const gachaBtn = document.getElementById('cat-gacha-btn');
  if (gachaBtn) {
    const [lo,hi]=seriesRange(); const complete = getOwnedCatCards().filter(n=>n>=lo&&n<=hi).length >= 100;
    gachaBtn.disabled = complete || pt < CAT_GACHA_COST;
    gachaBtn.textContent = complete ? '🏆 第'+(catGachaSeries===2?'二':'一')+'弾コンプリート！' : '🎰 第'+(catGachaSeries===2?'二':'一')+'弾ガチャ（50pt）';
  }
  const count = document.getElementById('cat-card-count');
  if (count){const [lo,hi]=seriesRange();count.textContent='（第'+(catGachaSeries===2?'二':'一')+'弾 '+getOwnedCatCards().filter(n=>n>=lo&&n<=hi).length+' / 100 ・ 全 '+getOwnedCatCards().length+' / 200）';}
}
function getPerfectSongs(){try{const a=JSON.parse(localStorage.getItem('hyakunin-perfect')||'[]');return Array.isArray(a)?a.filter(n=>Number.isInteger(n)&&n>=1&&n<=100):[]}catch(e){return[]}}
function isPerfectSong(id){return getPerfectSongs().includes(id)}
function togglePerfectInList(id,cb){togglePerfectSong(id,cb.checked);const row=cb.closest('.list-item');if(row)row.classList.toggle('is-perfect',cb.checked)}
function togglePerfectSong(id,on){const set=new Set(getPerfectSongs());if(on)set.add(id);else set.delete(id);localStorage.setItem('hyakunin-perfect',JSON.stringify([...set].sort((a,b)=>a-b)))}
function awardCatPoints(n) {
  localStorage.setItem('cat-points', String(Math.max(0, getCatPoints() + n)));
  updateCatPointsUI();
  const toast = document.createElement('div');
  toast.className = 'pt-toast';
  toast.textContent = (n >= 0 ? '+' : '') + n + ' pt';
  if (n < 0) toast.classList.add('is-minus');
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 1400);
}
function catCardHTML(card, owned) {
  return '<div class="cat-card rarity-' + card.rarity + (owned ? ' is-owned' : ' is-unowned') + '" style="background:' + card.bg + '">' +
    '<div class="cat-card-no">No.' + String(card.no).padStart(3, '0') + '</div>' +
    '<div class="cat-card-art" style="' + catCardSpriteStyle(card.no) + '"></div>' +
    (owned&&getFavoriteCat()===card.no?'<div class="cat-card-fav">💖</div>':'')+'<div class="cat-card-name">' + (owned ? card.name : '？？？') + '</div>' +
    '<div class="cat-card-stars">' + '★'.repeat(card.rarity) + '</div></div>';
}
function renderCatCards() {
  const grid = document.getElementById('cat-card-grid');
  if (!grid) return;
  const owned = getOwnedCatCards();
  const pt = getCatPoints();
  grid.innerHTML = '';
  const [lo,hi]=seriesRange();
  CAT_CARDS.forEach(card => {
    if(card.id<lo||card.id>hi)return;
    const has = owned.includes(card.id);
    if (catCardFilter === 'owned' && !has) return;
    if (catCardFilter === 'unowned' && has) return;
    const wrap = document.createElement('div');
    wrap.className = 'cat-card-wrap';
    wrap.innerHTML = catCardHTML(card, has);
    wrap.querySelector('.cat-card').addEventListener('click', () => showCatCardDetail(card, has));
    grid.appendChild(wrap);
  });
  updateCatPointsUI();
}
function spinCatGacha() {
  const owned = getOwnedCatCards();
  const [lo,hi]=seriesRange();
  const pool = CAT_CARDS.filter(c => c.id>=lo&&c.id<=hi&&!owned.includes(c.id));
  if (pool.length === 0) { alert('第'+(catGachaSeries===2?'二':'一')+'弾はぜんぶ集めたよ！'); return; }
  const pt = getCatPoints();
  if (pt < CAT_GACHA_COST) { alert('ptが足りないよ。あと' + (CAT_GACHA_COST - pt) + 'pt。正解してためよう！'); return; }
  localStorage.setItem('cat-points', String(pt - CAT_GACHA_COST));
  const weights = [0, 50, 30, 12, 6, 2];
  let total = pool.reduce((sum, c) => sum + weights[c.rarity], 0);
  let r = Math.random() * total, card = pool[0];
  for (const c of pool) { r -= weights[c.rarity]; if (r <= 0) { card = c; break; } }
  owned.push(card.id);
  localStorage.setItem('cat-cards-owned', JSON.stringify(owned));
  renderCatCards();
  playGachaShow(card);
}

function playCatTone(freq, delay, dur, type, vol) {
  const ctx = getCatAudio(); if (!ctx) return;
  catTone(ctx, ctx.destination, freq, ctx.currentTime + (delay || 0), dur || .2, type || 'triangle', vol || .12);
}
function playGachaDrumroll() {
  if (!soundEnabled) return;
  const ctx = getCatAudio(); if (!ctx) return;
  const t0 = ctx.currentTime + .02;
  let t = 0, gap = .16;
  while (t < 1.32) {
    catNoise(ctx, ctx.destination, t0 + t, .05, .05 + .13 * (t / 1.32), 2200, 'bandpass');
    catTone(ctx, ctx.destination, 180, t0 + t, .05, 'sine', .05 + .08 * (t / 1.32), 90);
    t += gap; gap = Math.max(.035, gap * .82);
  }
  catNoise(ctx, ctx.destination, t0 + 1.38, .5, .18, 7000);
  catTone(ctx, ctx.destination, 120, t0 + 1.38, .4, 'sine', .3, 45);
}
function playGachaFanfare(rarity) {
  if (!soundEnabled) return;
  const ctx = getCatAudio(); if (!ctx) return;
  const t0 = ctx.currentTime + .02;
  const mel = [72, 76, 79, 84, 79, 84, 88, 84];
  const bass = [48, 55, 53, 55];
  mel.forEach((n, i) => catTone(ctx, ctx.destination, midiFreq(n), t0 + i * .16, .3, 'triangle', .14));
  bass.forEach((n, i) => catTone(ctx, ctx.destination, midiFreq(n), t0 + i * .32, .34, 'sine', .16));
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) catTone(ctx, ctx.destination, 140, t0 + i * .16, .14, 'sine', .22, 50);
    else catNoise(ctx, ctx.destination, t0 + i * .16, .08, .08, 2500, 'bandpass');
  }
  if (rarity >= 4) [88, 91, 96].forEach((n, i) => catTone(ctx, ctx.destination, midiFreq(n), t0 + 1.3 + i * .14, .45, 'sine', .12));
}
function playGachaShow(card) {
  const detail = document.getElementById('cat-card-detail');
  if (!detail) { showCatCardDetail(card, true, true); return; }
  const glow = ['', '#90caf9', '#b0bec5', '#ffd54f', '#ff8a65', '#ea80fc'][card.rarity];
  const rarityLabel = ['', '★', '★★', '★★★ レア！', '★★★★ スーパーレア！', '★★★★★ ウルトラレア！！'][card.rarity];
  detail.innerHTML = '<div class="gacha-stage rarity-' + card.rarity + '" style="--gacha-glow:' + glow + '">' +
    '<div class="gacha-rays"></div><div class="gacha-confetti"></div>' +
    '<div class="gacha-capsule-wrap"><div class="gacha-capsule"><div class="gacha-capsule-top"></div><div class="gacha-capsule-band"></div><div class="gacha-capsule-bottom">🐾</div></div></div>' +
    '<div class="gacha-flip hidden"><div class="gacha-flip-inner"><div class="gacha-card-back">🐱<span>？</span></div><div class="gacha-card-front">' + catCardHTML(card, true) + '</div></div></div>' +
    '<div class="gacha-rarity hidden">' + rarityLabel + '</div>' +
    
    '<div class="gacha-tap hidden">タップで閉じる</div></div>';
  detail.classList.remove('hidden');
  const stage = detail.querySelector('.gacha-stage');
  const tone = (f, t, d, type, v) => { if (soundEnabled && typeof playCatTone === 'function') playCatTone(f, t, d, type || 'triangle', v || .12); };
  // stage1: capsule rattling
  playGachaDrumroll();
  setTimeout(() => {
    stage.classList.add('is-cracking');
    tone(520, 0, .15, 'triangle', .14); tone(780, .12, .15, 'triangle', .14);
  }, 850);
  setTimeout(() => {
    stage.classList.add('is-revealed');
    const flip = stage.querySelector('.gacha-flip'); flip.classList.remove('hidden');
    stage.querySelector('.gacha-capsule-wrap').classList.add('hidden');
    // fanfare scaled by rarity
    if (!catModeEnabled) playGachaFanfare(card.rarity); // 猫モード時は長いダンスBGMのみ
    // confetti burst
    const conf = stage.querySelector('.gacha-confetti');
    const marks = ['🎉', '⭐', '🐾', '💖', '✨', '🎀'];
    for (let i = 0; i < 14 + card.rarity * 10; i++) {
      const p = document.createElement('span');
      p.textContent = marks[i % marks.length];
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDelay = (Math.random() * .5) + 's';
      p.style.fontSize = (16 + Math.random() * 22) + 'px';
      conf.appendChild(p);
    }
    setTimeout(() => {
      stage.querySelector('.gacha-rarity').classList.remove('hidden');
      stage.querySelector('.gacha-tap').classList.remove('hidden');
      if (catModeEnabled) celebrateCat(card.rarity >= 4 ? 5 : card.rarity >= 3 ? 3 : 1, '「' + card.name + '」ゲット！');
    }, 650);
  }, 1400);
}
function showCatCardDetail(card, owned, justBought) {
  const detail = document.getElementById('cat-card-detail');
  if (!detail) return;
  detail.innerHTML = '<div class="cat-card-detail-inner">' +
    (justBought ? '<div class="cat-card-got">🎉 ゲット！</div>' : '') +
    catCardHTML(card, owned) +
    (owned ? '<button class="cat-fav-btn" onclick="event.stopPropagation();toggleFavoriteCat(' + card.no + ')">' + (getFavoriteCat()===card.no ? '💖 お気に入り中（右下に固定）' : '🤍 お気に入りにして右下に固定') + '</button>' : '') + '</div>';
  detail.classList.remove('hidden');
}
function closeCatCardDetail() {
  const detail = document.getElementById('cat-card-detail');
  if (detail) detail.classList.add('hidden');
}
function openCatCards() {
  const modal = document.getElementById('cat-card-modal');
  if (modal) modal.classList.remove('hidden');
  renderCatCards();
}
function closeCatCards() {
  const modal = document.getElementById('cat-card-modal');
  if (modal) modal.classList.add('hidden');
  closeCatCardDetail();
}
function setCatCardFilter(filter) {
  catCardFilter = filter;
  document.querySelectorAll('.cat-card-filters button').forEach(b => {
    b.classList.toggle('is-active', b.dataset.filter === filter);
  });
  renderCatCards();
}
document.addEventListener('DOMContentLoaded', () => { updateCatPointsUI(); applyFavoriteCat(); });



function setCatArt(el, src, cardNo) {
  if (!el) return;
  el.style.backgroundImage = "url('" + src + "')";
  if (cardNo) {
    el.classList.add('is-card-sprite');
    el.style.backgroundSize = '1000% 1000%';
    const idx = cardNo > 100 ? cardNo - 101 : cardNo - 1;
    if (cardNo > 100) el.style.backgroundImage = "url('cat-cards-sheet2.webp')";
    el.style.backgroundPosition = (idx % 10) * 100 / 9 + '% ' + Math.floor(idx / 10) * 100 / 9 + '%';
  } else {
    el.classList.remove('is-card-sprite');
    el.style.backgroundSize = 'contain';
    el.style.backgroundPosition = 'center bottom';
  }
  el.style.backgroundRepeat = 'no-repeat';
}

// 猫モードの浮遊デコレーション
function ensureCatPartyDecor() {
  if (document.getElementById('cat-party-decor')) return;
  const decor = document.createElement('div');
  decor.id = 'cat-party-decor';
  decor.setAttribute('aria-hidden', 'true');
  const icons = ['🐾','⭐','🎵','💖','🌸','🎈','✨','🐟','🎀','🍓','🌈','🎉'];
  icons.forEach((icon, i) => {
    const span = document.createElement('span');
    span.textContent = icon;
    span.style.left = (3 + (i * 8.3) % 92) + '%';
    span.style.top = (4 + (i * 13.7) % 84) + '%';
    span.style.fontSize = (1.3 + (i % 4) * 0.45) + 'rem';
    span.style.animationDuration = (2.6 + (i % 5) * 0.55) + 's';
    span.style.animationDelay = (-i * 0.37) + 's';
    decor.appendChild(span);
  });
  document.body.appendChild(decor);
}

// 出題件数の選択肢を更新
function updateQuizCountOptions() {
  const quizCountSelect = document.getElementById('quiz-count');
  if (!quizCountSelect) return;
  
  // 0首選択の場合は100首として扱う
  const selectedCount = selected.length === 0 ? 100 : selected.length;
  const options = [5, 10, 20, 30, 50, 100];
  
  // 現在の選択肢をクリア
  quizCountSelect.innerHTML = '';
  
  // 選択可能な件数のオプションを追加（選択数まで）
  options.forEach(count => {
    if (count <= selectedCount) {
      const option = document.createElement('option');
      option.value = count;
      option.textContent = `${count}問`;
      quizCountSelect.appendChild(option);
    }
  });
  
  // 「全て」オプションを追加（選択数が100未満の場合）
  if (selectedCount < 100) {
    const allOption = document.createElement('option');
    allOption.value = 'all';
    allOption.textContent = `全て（${selectedCount}問）`;
    quizCountSelect.appendChild(allOption);
  }
  
  // デフォルト値を設定：10以下の最大数
  const defaultValue = Math.min(selectedCount, 10);
  
  // デフォルト値が選択肢に存在するか確認
  const availableOptions = Array.from(quizCountSelect.options).map(opt => opt.value);
  if (availableOptions.includes(String(defaultValue))) {
    quizCountSelect.value = defaultValue;
    quizCount = defaultValue;
  } else if (availableOptions.length > 0) {
    // 存在しない場合は最後のオプションを選択
    const lastOption = quizCountSelect.options[quizCountSelect.options.length - 1];
    quizCountSelect.value = lastOption.value;
    quizCount = lastOption.value === 'all' ? 9999 : parseInt(lastOption.value);
  }
}

// 最高記録を更新
function updateHighScore() {
  document.getElementById('high-score-display').textContent = highScore;
}

// 桜の花びらを生成
function createSakura() {
  const container = document.getElementById('sakura-container');
  const sakuraCount = 20;
  
  for (let i = 0; i < sakuraCount; i++) {
    const sakura = document.createElement('div');
    sakura.className = 'sakura';
    sakura.style.left = Math.random() * 100 + '%';
    sakura.style.animationDuration = (Math.random() * 10 + 10) + 's';
    sakura.style.animationDelay = Math.random() * 5 + 's';
    sakura.style.opacity = Math.random() * 0.5 + 0.3;
    container.appendChild(sakura);
  }
}

function startGame() {
  saveSettings(); // 設定を保存
  
  // クイズ状態を完全にリセット（強制終了後の不具合対策）
  index = 0;
  correct = 0;
  wrong = 0;
  combo = 0;
  maxCombo = 0;
  currentQuiz = [];
  quizResults = [];
  hasWrongAnswerInCurrentQuestion = false;
  
  // チェックされた歌だけ抽出（0首の場合は全100首を対象）
  if (selected.length > 0) {
    currentQuiz = hyaku.filter(x => selected.includes(x.id));
  } else {
    // 0首選択の場合は全100首から出題
    currentQuiz = [...hyaku];
  }

  shuffle(currentQuiz);
  
  // 出題件数で制限（9999は"all"を意味する）
  let actualQuizCount;
  if (quizCount >= 9999) {
    actualQuizCount = currentQuiz.length; // 全て出題
  } else {
    actualQuizCount = Math.min(quizCount, currentQuiz.length);
  }
  
  currentQuiz = currentQuiz.slice(0, actualQuizCount);
  
  // 万が一問題が0の場合は、強制的に全100首から出題
  if (currentQuiz.length === 0) {
    currentQuiz = [...hyaku];
    shuffle(currentQuiz);
    
    // 出題件数を決定（設定値または最大10問）
    if (quizCount >= 9999) {
      actualQuizCount = currentQuiz.length;
    } else {
      actualQuizCount = Math.min(quizCount, 10); // 最大10問
    }
    currentQuiz = currentQuiz.slice(0, actualQuizCount);
  }
  
  document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
  document.getElementById("quiz-screen").classList.remove("hidden");

  showQuiz();
  updateStats();
}

function showQuiz() {
  if (index >= currentQuiz.length) {
    showResult();
    return;
  }

  const q = currentQuiz[index];
  
  // 新しい問題なので不正解フラグをリセット
  hasWrongAnswerInCurrentQuestion = false;
  
  // カード番号を表示
  document.getElementById("card-number").textContent = `第${q.id}首`;
  const pc=document.getElementById("perfect-challenge"); if(pc) pc.classList.toggle("hidden", !isPerfectSong(q.id));
  
  // 漢字とルビを表示
  const kamiElement = document.getElementById("kami");
  kamiElement.innerHTML = createRubyText(q.kanji, q.yomi);

  // 選択肢を生成
  const choices = [q.shimo];
  while (choices.length < choiceCount) {
    const rand = hyaku[Math.floor(Math.random() * hyaku.length)].shimo;
    if (!choices.includes(rand)) choices.push(rand);
  }
  shuffle(choices);

  const container = document.getElementById("choices");
  container.innerHTML = "";

  choices.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.textContent = c;
    btn.onclick = () => answer(c === q.shimo, btn, q.shimo);
    btn.style.animationDelay = (i * 0.1) + 's';
    container.appendChild(btn);
  });
  
  // 前回の正解表示をクリア
  const existingAnswer = document.getElementById('correct-answer-display');
  if (existingAnswer) {
    existingAnswer.remove();
  }
  
  updateStats();
  
  // ヒントモードに応じて表示を制御
  const hintContainer = document.getElementById('hint-container');
  const hintBtn = document.getElementById('hint-btn');
  const hintText = document.getElementById('hint-text');
  
  if (hintText) hintText.textContent = q.meaning || '現代語訳が登録されていません';
  
  if (hintMode === 'always') {
    // 常に表示モード
    if (hintContainer) hintContainer.classList.remove('hidden');
    document.body.classList.add('hint-open');
    if (hintBtn) hintBtn.style.display = 'none'; // ボタンを非表示
  } else {
    // 表示・非表示を選択モード
    if (hintContainer) hintContainer.classList.add('hidden');
    document.body.classList.remove('hint-open');
    if (hintBtn) {
      hintBtn.style.display = 'block';
      hintBtn.textContent = '💡 ヒントを表示';
    }
  }
  
  // 自動読み上げがONの場合は自動的に読み上げ
  if (autoSpeakEnabled) {
    setTimeout(() => {
      speakKami();
    }, 300); // 少し遅延してから読み上げ
  }
}

// 漢字とひらがなからルビ付きHTMLを生成
function createRubyText(kanji, yomi) {
  // yomiから句点を除去
  const cleanYomi = yomi.replace(/、/g, ' ');
  
  const kanjiWords = kanji.split(/\s+/);
  const yomiWords = cleanYomi.split(/\s+/);
  
  let result = '';
  for (let i = 0; i < kanjiWords.length; i++) {
    const k = kanjiWords[i];
    const y = yomiWords[i] || '';
    
    if (k === y || /^[ぁ-ん]+$/.test(k)) {
      // ひらがなのみの場合はそのまま
      result += k;
    } else {
      // 漢字が含まれる場合はrubyタグで
      result += `<ruby>${k}<rt>${y}</rt></ruby>`;
    }
    
    if (i < kanjiWords.length - 1) {
      result += ' ';
    }
  }
  
  return result;
}

function answer(isCorrect, selectedButton, correctAnswer) {
  const q = currentQuiz[index];
  
  if (isCorrect) {
    // 選択肢ボタンを無効化
    const choiceButtons = document.querySelectorAll('#choices button');
    choiceButtons.forEach(btn => btn.disabled = true);
    
    // 一度も不正解していない場合のみ正解数をカウント
    if (!hasWrongAnswerInCurrentQuestion) {
      correct++;
      quizResults.push({id:q.id, correct:true});
      awardCatPoints(isPerfectSong(q.id) ? 30 : 10);
      combo++;
      if (combo > maxCombo) maxCombo = combo;
    } else {
      // 不正解後の正解なのでコンボはリセット済み（維持）
      combo = 0;
    }
    
    // 選択したボタンを正解色に
    selectedButton.classList.add('selected-correct');
    
    showFeedback('⭕', 'correct');
    if (catModeEnabled) celebrateCat(combo);
    else if (soundEnabled) playSound('correct');
    
    // コンボが3以上の時は炎エフェクト
    if (combo >= 3) {
      document.querySelector('.combo-box').classList.add('active');
    } else {
      document.querySelector('.combo-box').classList.remove('active');
    }
    
    // 正解時も下の句を読み上げ
    if (autoSpeakEnabled) {
      setTimeout(() => {
        speakShimo(q.shimo, q.id);
      }, 400);
    }
    
    // 正解時も次へボタンを表示
    showNextButton(true);
  } else {
    // 不正解時は選択したボタンのみをグレーアウト（再選択可能）
    // 不正解カウントは1問につき1回のみ
    if (!hasWrongAnswerInCurrentQuestion) {
      wrong++;
      quizResults.push({id:q.id, correct:false});
      if (isPerfectSong(q.id)) awardCatPoints(-10);
      hasWrongAnswerInCurrentQuestion = true;
    }
    const prevCombo = combo;
    combo = 0;
    
    // 選択したボタンをグレーアウトして無効化
    selectedButton.classList.add('selected-wrong');
    selectedButton.disabled = true;
    
    if (catModeEnabled) sadCat(prevCombo);
    else if (soundEnabled) playSound('wrong');
    
    document.querySelector('.combo-box').classList.remove('active');
    
    // 不正解時は正解を表示せず、再選択を促す
    // 下の句の読み上げもしない
  }

  updateStats();
}

// 次へボタンのみを表示（正解時）
function showNextButton(isCorrect) {
  const container = document.getElementById('question-container');
  
  // 既存の表示があれば削除
  const existing = document.getElementById('correct-answer-display');
  if (existing) {
    existing.remove();
  }
  
  // 最終問題かどうかを判定
  const isLastQuestion = (index + 1) >= currentQuiz.length;
  const buttonText = isLastQuestion ? '結果を見る ▶' : '次の問題へ ▶';
  
  const buttonDiv = document.createElement('div');
  buttonDiv.id = 'correct-answer-display';
  buttonDiv.className = 'next-button-container';
  buttonDiv.innerHTML = `
    <button class="next-question-btn ${isCorrect ? 'correct-style' : ''}" onclick="goToNextQuestion()">${buttonText}</button>
  `;
  
  // カードコンテナの後に挿入
  const cardContainer = container.querySelector('.card-container');
  cardContainer.insertAdjacentElement('afterend', buttonDiv);
}

// 正解の下の句と次へボタンを表示（不正解時）
function showCorrectAnswerWithButton(correctShimo) {
  const container = document.getElementById('question-container');
  
  // 既存の正解表示があれば削除
  const existing = document.getElementById('correct-answer-display');
  if (existing) {
    existing.remove();
  }
  
  // 最終問題かどうかを判定
  const isLastQuestion = (index + 1) >= currentQuiz.length;
  const buttonText = isLastQuestion ? '結果を見る ▶' : '次の問題へ ▶';
  
  const answerDiv = document.createElement('div');
  answerDiv.id = 'correct-answer-display';
  answerDiv.className = 'correct-answer-display';
  answerDiv.innerHTML = `
    <div class="correct-label">正解</div>
    <div class="correct-shimo">${correctShimo}</div>
    <button class="next-question-btn" onclick="goToNextQuestion()">${buttonText}</button>
  `;
  
  // カードコンテナの後に挿入
  const cardContainer = container.querySelector('.card-container');
  cardContainer.insertAdjacentElement('afterend', answerDiv);
}

// 次の問題へ進む
function goToNextQuestion() {
  hideCorrectAnswer();
  index++;
  showQuiz();
}

// 正解表示を非表示
function hideCorrectAnswer() {
  const answerDiv = document.getElementById('correct-answer-display');
  if (answerDiv) {
    answerDiv.remove();
  }
}

function showFeedback(text, type) {
  const feedback = document.getElementById('feedback');
  
  // 前回のタイマーをクリア
  if (feedbackTimer !== null) {
    clearTimeout(feedbackTimer);
    feedbackTimer = null;
  }
  
  // 一旦hiddenクラスを追加してリセット
  feedback.classList.add('hidden');
  
  // 次のフレームで表示を開始（アニメーションをリセット）
  requestAnimationFrame(() => {
    feedback.textContent = text;
    feedback.className = `feedback ${type}`;
    
    // アニメーションをリセットするために一旦削除して再追加
    feedback.style.animation = 'none';
    feedback.offsetHeight; // リフロー強制
    feedback.style.animation = '';
    
    // hiddenクラスを削除して表示
    feedback.classList.remove('hidden');
    
    // 新しいタイマーを設定
    feedbackTimer = setTimeout(() => {
      feedback.classList.add('hidden');
      feedbackTimer = null;
    }, 1200); // アニメーション時間と同じ
  });
}

function playSound(type) {
  try {
    const ctx = getCatAudio();
    if (!ctx) return;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    if (type === 'correct') playCatCorrectSound(ctx, master, combo, ctx.currentTime + 0.02);
    else playCatWrongSound(ctx, master, ctx.currentTime + 0.02);
  } catch (e) {}
}

function updateStats() {
  const total = correct + wrong;
  const rate = total === 0 ? 0 : Math.round((correct / total) * 100);

  document.getElementById("correct-count").textContent = rate + "%";
  document.getElementById("combo-count").textContent = combo;
  document.getElementById("progress-count").textContent = `${Math.min(quizResults.length, currentQuiz.length)}/${currentQuiz.length}`;
}

function showList() {
  document.getElementById("title-screen").classList.add("hidden");
  document.getElementById("list-screen").classList.remove("hidden");

  const container = document.getElementById("list-container");
  container.innerHTML = "";

  // 20首ごとにカテゴリ分け
  const categories = [
    { name: "No.1 (1-10首)", range: [1, 10] },
    { name: "No.2 (11-20首)", range: [11, 20] },
    { name: "No.3 (21-30首)", range: [21, 30] },
    { name: "No.4 (31-40首)", range: [31, 40] },
    { name: "No.5 (41-50首)", range: [41, 50] },
    { name: "No.6 (51-60首)", range: [51, 60] },
    { name: "No.7 (61-70首)", range: [61, 70] },
    { name: "No.8 (71-80首)", range: [71, 80] },
    { name: "No.9 (81-90首)", range: [81, 90] },
    { name: "No.10 (91-100首)", range: [91, 100] }
  ];

  categories.forEach((category, catIndex) => {
    // カテゴリヘッダー
    const categoryDiv = document.createElement("div");
    categoryDiv.className = "category-header";
    categoryDiv.innerHTML = `
      <div class="category-title">
        <span class="category-name">${category.name}</span>
        <button class="category-select-btn" onclick="selectCategory(${category.range[0]}, ${category.range[1]})">
          このカテゴリを選択
        </button>
        <button class="category-deselect-btn" onclick="deselectCategory(${category.range[0]}, ${category.range[1]})">
          解除
        </button>
      </div>
    `;
    container.appendChild(categoryDiv);

    // カテゴリ内の歌
    const categoryContent = document.createElement("div");
    categoryContent.className = "category-content";
    
    const wakaInCategory = hyaku.filter(x => x.id >= category.range[0] && x.id <= category.range[1]);
    
    wakaInCategory.forEach(x => {
      const div = document.createElement("div");
      div.className = "list-item" + (isPerfectSong(x.id) ? " is-perfect" : "");
      const isChecked = selected.includes(x.id);
      div.innerHTML = `
        <label class="list-label">
          <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleSelect(${x.id}, this.checked)">
          <span class="list-number">${x.id}.</span>
          <span class="list-text">${x.kanji}</span>
        </label>
        <label class="perfect-check"><input type="checkbox" ${isPerfectSong(x.id) ? 'checked' : ''} onchange="togglePerfectInList(${x.id}, this)">完璧</label>
        <button class="detail-btn" onclick="showWakaDetail(${x.id})">詳細</button>
      `;
      categoryContent.appendChild(div);
    });
    
    container.appendChild(categoryContent);
  });
  
  updateSelectedCount();
  loadSavedPatterns(); // 保存済みパターンをプルダウンに表示
  updateSaveButtonState(); // 保存ボタンの状態を更新
}

// カテゴリ全体を選択
function selectCategory(start, end) {
  for (let i = start; i <= end; i++) {
    if (!selected.includes(i)) {
      selected.push(i);
    }
  }
  saveSelectedSongs();  // 選択を保存
  showList(); // 再描画
}

// カテゴリ全体を解除
function deselectCategory(start, end) {
  selected = selected.filter(id => id < start || id > end);
  saveSelectedSongs();  // 選択を保存
  showList(); // 再描画
}

function toggleSelect(id, checked) {
  if (checked) {
    if (!selected.includes(id)) {
      selected.push(id);
    }
  } else {
    selected = selected.filter(x => x !== id);
  }
  saveSelectedSongs();  // 選択を保存
  updateSelectedCount();
  updateQuizCountOptions(); // 出題件数の選択肢を更新
  updateSaveButtonState(); // 保存ボタンの状態を更新
}

// 選択された歌を保存
function saveSelectedSongs() {
  localStorage.setItem('hyakunin-selected', JSON.stringify(selected));
}

// 選択された歌を読み込み
function loadSelectedSongs() {
  const savedSelected = localStorage.getItem('hyakunin-selected');
  if (savedSelected) {
    selected = JSON.parse(savedSelected);
  }
}

function selectAll() {
  selected = hyaku.map(x => x.id);
  saveSelectedSongs();  // 選択を保存
  showList();
  updateQuizCountOptions(); // 出題件数の選択肢を更新
}

function deselectAll() {
  selected = [];
  saveSelectedSongs();  // 選択を保存
  showList();
  updateQuizCountOptions(); // 出題件数の選択肢を更新
}

function updateSelectedCount() {
  const countElement = document.getElementById('selected-count');
  countElement.textContent = selected.length;
}

// ヒント表示切り替え
function toggleHint() {
  const hintContainer = document.getElementById('hint-container');
  const hintBtn = document.getElementById('hint-btn');
  
  if (hintContainer.classList.contains('hidden')) {
    hintContainer.classList.remove('hidden');
    document.body.classList.add('hint-open');
    hintBtn.textContent = '💡 ヒントを非表示';
  } else {
    hintContainer.classList.add('hidden');
    document.body.classList.remove('hint-open');
    hintBtn.textContent = '💡 ヒントを表示';
  }
}

// 歌の詳細をダイアログで表示
function showWakaDetail(id) {
  const waka = hyaku.find(x => x.id === id);
  if (!waka) return;
  
  // モーダルを作成
  const modal = document.createElement('div');
  modal.className = 'waka-detail-modal';
  modal.onclick = (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  };
  
  const content = document.createElement('div');
  content.className = 'waka-detail-content';
  content.innerHTML = `
    <div class="waka-detail-header">
      <h3>📜 第${waka.id}首</h3>
      <button class="modal-close-btn" onclick="this.closest('.waka-detail-modal').remove()">×</button>
    </div>
    <div class="waka-detail-body">
      <div class="waka-detail-section">
        <div class="waka-detail-label">上の句</div>
        <div class="waka-detail-text">${waka.kanji}</div>
      </div>
      <div class="waka-detail-section">
        <div class="waka-detail-label">下の句</div>
        <div class="waka-detail-text">${waka.shimo}</div>
      </div>
      <div class="waka-detail-section">
        <div class="waka-detail-label">現代語訳</div>
        <div class="waka-detail-text">${waka.meaning || '現代語訳が登録されていません'}</div>
      </div>
    </div>
    <div class="waka-detail-footer">
      <button class="modal-ok-btn" onclick="this.closest('.waka-detail-modal').remove()">閉じる</button>
    </div>
  `;
  
  modal.appendChild(content);
  document.body.appendChild(modal);
}


function stopCatCelebration(){const o=document.getElementById('cat-celebration');if(o){o.classList.add('hidden');o.classList.remove('is-dancing');document.body.classList.remove('cat-big-showing');}if(typeof stopCatMusic==='function')stopCatMusic();if(voiceAudio)voiceAudio.pause();if('speechSynthesis' in window)speechSynthesis.cancel();}
function backToTitle() {
  stopCatCelebration();
  // クイズ状態を完全にリセット（次回のstartGameで正常動作するように）
  index = 0;
  correct = 0;
  wrong = 0;
  combo = 0;
  maxCombo = 0;
  currentQuiz = [];
  
  document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
  document.getElementById("title-screen").classList.remove("hidden");
}

function quitGame() {
  if (confirm('挑戦を中断しますか？')) {
    stopCatCelebration();
    showResult(true);
  }
}

function renderResultReview(){
  const list=document.getElementById('result-review-list');
  if(!list)return;
  list.innerHTML='';
  quizResults.forEach(r=>{
    const q=hyaku.find(x=>x.id===r.id);
    if(!q)return;
    const row=document.createElement('label');
    row.className='result-review-row'+(r.correct?' is-correct':' is-wrong')+(isPerfectSong(r.id)?' is-perfect':'');
    const mark=document.createElement('span');mark.className='result-review-mark';mark.textContent=r.correct?'⭕':'❌';
    const text=document.createElement('span');text.className='result-review-text';
    text.textContent='第'+q.id+'首 '+q.kanji+' ／ '+q.shimo;
    const checkWrap=document.createElement('span');checkWrap.className='result-review-check';
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=isPerfectSong(q.id);
    cb.addEventListener('change',()=>{togglePerfectSong(q.id,cb.checked);row.classList.toggle('is-perfect',cb.checked)});
    checkWrap.appendChild(cb);checkWrap.appendChild(document.createTextNode('完璧'));
    row.appendChild(mark);row.appendChild(text);row.appendChild(checkWrap);
    list.appendChild(row);
  });
  if(!quizResults.length)list.textContent='出題された問題はありません';
}
function showResult(fromQuit) {
  document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
  document.getElementById("result-screen").classList.remove("hidden");

  const total = correct + wrong;
  const rate = total === 0 ? 0 : Math.round((correct / total) * 100);
  
  // 最高記録を更新
  if (maxCombo > highScore) {
    highScore = maxCombo;
    localStorage.setItem('hyakunin-high-score', highScore);
    updateHighScore();
  }

  // ランクを判定
  let rank = '';
  let rankClass = '';
  
  document.getElementById('result-rank').textContent = ''; // ランク表示を空に
  document.getElementById('result-correct').textContent = correct;
  document.getElementById('result-wrong').textContent = wrong;
  document.getElementById('result-rate').textContent = rate + '%';
  document.getElementById('result-combo').textContent = maxCombo;
  document.getElementById('result-message').textContent = ''; // メッセージを空に
  
  // 最高記録を更新した場合
  if (maxCombo > 0 && maxCombo === highScore) {
    document.getElementById('result-message').textContent = '🎉 最高記録を更新しました！';
  }

  renderResultReview();
  stopCatCelebration();
}


// もぐの声（録音済み音声。上の句/下の句を1ファイルに連結しオフセットで区切る）
const VOICE_OFFSETS = {"kami": [0.0, 4.184, 8.28, 12.16, 16.474, 20.353, 23.668, 26.982, 30.905, 34.262, 37.576, 41.673, 44.9, 48.606, 51.876, 55.669, 59.2, 62.471, 66.568, 70.491, 73.935, 77.163, 80.39, 83.704, 86.931, 90.767, 94.212, 97.482, 101.579, 104.937, 108.207, 111.652, 114.923, 119.019, 122.29, 125.604, 128.962, 132.319, 135.503, 138.904, 142.392, 145.706, 148.89, 152.161, 155.475, 158.833, 162.103, 165.417, 169.558, 172.915, 176.143, 180.109, 183.293, 186.52, 189.617, 193.626, 196.723, 200.907, 204.091, 207.361, 211.632, 214.903, 218.173, 221.4, 225.367, 228.681, 232.039, 236.005, 240.058, 243.329, 247.426, 250.783, 254.793, 258.542, 261.856, 265.257, 269.093, 273.147, 276.156, 279.427, 282.567, 286.708, 290.109, 294.118, 297.476, 301.442, 304.887, 309.245, 312.646, 316.743, 320.1, 323.936, 327.468, 330.912, 334.313, 337.671, 340.855, 344.082, 347.396, 350.71], "shimo": [0.0, 2.879, 5.541, 8.464, 11.474, 14.353, 17.102, 19.982, 22.992, 25.741, 28.49, 31.456, 34.335, 37.041, 39.746, 42.626, 45.374, 48.08, 50.959, 53.839, 56.718, 59.597, 62.651, 65.617, 68.496, 71.202, 73.994, 76.743, 79.623, 82.415, 85.077, 87.869, 90.531, 93.454, 96.116, 98.735, 101.527, 104.276, 107.416, 109.948, 112.914, 115.489, 118.456, 121.248, 123.997, 126.703, 129.582, 132.505, 135.08, 138.481, 141.404, 144.109, 146.945, 149.738, 152.443, 155.236, 158.028, 160.951, 163.7, 166.579, 169.632, 172.729, 175.522, 178.314, 181.019, 183.899, 186.691, 189.527, 192.276, 194.895, 197.687, 200.653, 203.446, 206.412, 209.118, 211.867, 214.572, 217.843, 220.809, 223.819, 226.785, 229.708, 232.5, 235.423, 238.39, 241.269, 244.322, 247.028, 249.82, 252.743, 255.666, 258.371, 261.251, 264.043, 266.966, 269.976, 272.768, 275.691, 278.614, 281.841]};
let voiceAudio = null, voiceStopTimer = null, voiceToken = 0;
const voiceEls = {};
function playVoiceSegment(kind, id) {
  const offsets = VOICE_OFFSETS[kind];
  if (!offsets || !id || id < 1 || id > 100) return false;
  try {
    const token = ++voiceToken;
    if (voiceStopTimer) { clearInterval(voiceStopTimer); voiceStopTimer = null; }
    Object.values(voiceEls).forEach(a => a.pause());
    if (!voiceEls[kind]) {
      voiceEls[kind] = new Audio(kind === 'kami' ? 'voice-kami.mp3' : 'voice-shimo.mp3');
      voiceEls[kind].preload = 'auto';
    }
    voiceAudio = voiceEls[kind];
    const start = offsets[id - 1];
    const end = id < 100 ? offsets[id] : Infinity;
    const begin = () => {
      if (token !== voiceToken) return;
      try { voiceAudio.currentTime = start; } catch (e) {}
      const p = voiceAudio.play();
      if (p) p.catch(() => { if (token === voiceToken) setTimeout(begin, 250); });
      voiceStopTimer = setInterval(() => {
        if (token !== voiceToken) { clearInterval(voiceStopTimer); return; }
        if (voiceAudio.currentTime >= end - 0.03) { voiceAudio.pause(); clearInterval(voiceStopTimer); voiceStopTimer = null; }
      }, 60);
    };
    if (voiceAudio.readyState >= 1) begin();
    else { voiceAudio.addEventListener('loadedmetadata', begin, { once: true }); voiceAudio.load(); }
    return true;
  } catch (e) { return false; }
}

function speakKami() {
  const q = currentQuiz[index];
  if (q && playVoiceSegment('kami', q.id)) {
    const btn = document.querySelector('.speak-btn');
    if (btn) { btn.style.transform = 'scale(0.95)'; setTimeout(() => { btn.style.transform = 'scale(1)'; }, 200); }
    return;
  }
  
  // 句点で区切られたyomiを使用（句点は自然な間になる）
  let kamiText = q.yomi;
  
  // 「はな」「はし」「はま」など、名詞の「は」をカタカナに変換して誤読を防ぐ
  kamiText = kamiText
    .replace(/はな/g, 'ハナ')
    .replace(/はし/g, 'ハシ')
    .replace(/はる/g, 'ハル')
    .replace(/はや/g, 'ハヤ')
    .replace(/はて/g, 'ハテ')
    .replace(/はら/g, 'ハラ')
    .replace(/はじ/g, 'ハジ')
    .replace(/はま/g, 'ハマ')
    .replace(/はか/g, 'ハカ')
    .replace(/はこ/g, 'ハコ');
  
  // Web Speech APIで日本語の自然な読み上げ
  const uttr = new SpeechSynthesisUtterance(kamiText);
  uttr.lang = "ja-JP";
  uttr.rate = 0.7; // ゆっくり詠む
  uttr.pitch = 1.2; // 少し高めの声
  uttr.volume = 1.0; // 音量最大
  
  // 利用可能な日本語音声を探す
  const voices = speechSynthesis.getVoices();
  const japaneseVoice = voices.find(voice => 
    voice.lang === 'ja-JP' && (
      voice.name.includes('Google') || 
      voice.name.includes('Kyoko') || 
      voice.name.includes('Otoya') ||
      voice.name.includes('Female')
    )
  ) || voices.find(voice => voice.lang === 'ja-JP');
  
  if (japaneseVoice) {
    uttr.voice = japaneseVoice;
  }
  
  // 読み上げ開始時のイベント
  uttr.onstart = () => {
    const btn = document.querySelector('.speak-btn');
    if (btn) {
      btn.style.background = 'linear-gradient(135deg, #1e3a8a 0%, #4169e1 100%)';
    }
  };
  
  // 読み上げ終了時のイベント
  uttr.onend = () => {
    const btn = document.querySelector('.speak-btn');
    if (btn) {
      btn.style.background = 'linear-gradient(135deg, #4169e1 0%, #1e3a8a 100%)';
    }
  };
  
  speechSynthesis.cancel(); // 前の読み上げをキャンセル
  speechSynthesis.speak(uttr);
  
  if (soundEnabled) {
    const btn = document.querySelector('.speak-btn');
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
      btn.style.transform = 'scale(1)';
    }, 200);
  }
}

// 下の句を読み上げる
function speakShimo(shimoText, id) {
  if (id && playVoiceSegment('shimo', id)) return;
  // 歴史的仮名遣いを現代仮名遣いに変換
  let readableText = shimoText
    // 「てふ」「でふ」等
    .replace(/てふ/g, 'ちょう')
    .replace(/てう/g, 'ちょう')
    .replace(/でふ/g, 'じょう')
    .replace(/でう/g, 'じょう')
    // 「ゐ」「ゑ」
    .replace(/ゐ/g, 'い')
    .replace(/ゑ/g, 'え')
    // 特定の単語の変換（より具体的なパターンから順に）
    .replace(/かよひじ/g, 'かよいじ')
    // 「じや」を含む特定パターンを保護（「かけじや」など）
    .replace(/かけじや/g, 'かけじ や')
    .replace(/じや/g, 'じ や')
    .replace(/ぞや/g, 'ぞ や')
    // 「はな」「はし」「はる」など、変換してはいけない「は」を保護
    .replace(/はな/g, '__HANA__')
    .replace(/はし/g, '__HASHI__')
    .replace(/はる/g, '__HARU__')
    .replace(/はや/g, '__HAYA__')
    .replace(/はて/g, '__HATE__')
    .replace(/はら/g, '__HARA__')
    .replace(/はじ/g, '__HAJI__')
    .replace(/はま/g, '__HAMA__')
    .replace(/はか/g, '__HAKA__')
    .replace(/はこ/g, '__HAKO__')
    // 「こひ」→「こい」
    .replace(/こひ/g, 'こい')
    // 「かひ」→「かい」
    .replace(/かひ/g, 'かい')
    // 「あひ」「あふ」「あは」系
    .replace(/あひ/g, 'あい')
    .replace(/あふ/g, 'あう')
    .replace(/あは/g, 'あわ')
    // 「おもひ」「おもふ」「おもへ」系
    .replace(/おもひ/g, 'おもい')
    .replace(/おもふ/g, 'おもう')
    .replace(/おもへ/g, 'おもえ')
    .replace(/おもは/g, 'おもわ')
    // 「いひ」「いふ」系
    .replace(/いひ/g, 'いい')
    .replace(/いふ/g, 'いう')
    // 保護した「は」をカタカナに復元（誤読を防ぐ）
    .replace(/__HANA__/g, 'ハナ')
    .replace(/__HASHI__/g, 'ハシ')
    .replace(/__HARU__/g, 'ハル')
    .replace(/__HAYA__/g, 'ハヤ')
    .replace(/__HATE__/g, 'ハテ')
    .replace(/__HARA__/g, 'ハラ')
    .replace(/__HAJI__/g, 'ハジ')
    .replace(/__HAMA__/g, 'ハマ')
    .replace(/__HAKA__/g, 'ハカ')
    .replace(/__HAKO__/g, 'ハコ')
    // 「ひ」が助詞の場合（より一般的なルール）
    .replace(/([^ぁ-ん])ひ /g, '$1い ')
    .replace(/([^ぁ-ん])ひ([^ぁ-ん])/g, '$1い$2')
    // その他の歴史的仮名遣い
    .replace(/くわ/g, 'か')
    .replace(/ぐわ/g, 'が')
    .replace(/ゐる/g, 'いる')
    .replace(/ゑる/g, 'える');
  
  // Web Speech APIで日本語の自然な読み上げ
  const uttr = new SpeechSynthesisUtterance(readableText);
  uttr.lang = "ja-JP";
  uttr.rate = 0.7; // ゆっくり詠む
  uttr.pitch = 1.2; // 少し高めの声
  uttr.volume = 1.0; // 音量最大
  
  // 利用可能な日本語音声を探す
  const voices = speechSynthesis.getVoices();
  const japaneseVoice = voices.find(voice => 
    voice.lang === 'ja-JP' && (
      voice.name.includes('Google') || 
      voice.name.includes('Kyoko') || 
      voice.name.includes('Otoya') ||
      voice.name.includes('Female')
    )
  ) || voices.find(voice => voice.lang === 'ja-JP');
  
  if (japaneseVoice) {
    uttr.voice = japaneseVoice;
  }
  
  speechSynthesis.cancel(); // 前の読み上げをキャンセル
  speechSynthesis.speak(uttr);
}

// 音声の読み込みを確実にするため
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    speechSynthesis.getVoices();
  };
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// localStorageを初期化する関数
function resetAllData() {
  if (confirm('本当にすべてのデータを初期化しますか？\n\n・最高記録\n・設定内容\n・選択した歌\n・保存した選択パターン\n\nすべてがリセットされます。')) {
    if (confirm('最終確認：本当に初期化しますか？\nこの操作は取り消せません。')) {
      // localStorageをすべてクリア
      localStorage.clear();
      
      // デフォルトパターンを復元
      localStorage.setItem('hyakunin-patterns', JSON.stringify(defaultPatterns));
      
      // グローバル変数をデフォルトに戻す
      selected = [1,2,3,4,5,6,7,8,9,10];
      highScore = 0;
      soundEnabled = true;
      choiceCount = 3;
      autoSpeakEnabled = true;
      hintMode = 'toggle';
      quizCount = 10;
      catModeEnabled = true; // デフォルトON
      
      // クイズ状態もリセット
      index = 0;
      correct = 0;
      wrong = 0;
      combo = 0;
      maxCombo = 0;
      currentQuiz = [];
      
      // UIを更新
      updateHighScore();
      loadSettings();
      loadSelectedSongs();
      
      alert('すべてのデータを初期化しました。');
      
      // タイトル画面に戻る
      backToTitle();
    }
  }
}

// ========================================
// 選択パターンの保存・読み込み機能
// ========================================

// 保存済みパターンをプルダウンに表示
// デフォルトパターンを初期化
function initializeDefaultPatterns() {
  const patterns = safePatterns();
  
  // デフォルトパターンが既に存在するかチェック
  const hasDefaultPatterns = patterns.some(p => p.isDefault);
  
  if (!hasDefaultPatterns) {
    // デフォルトパターンを先頭に追加
    const newPatterns = [...defaultPatterns, ...patterns];
    localStorage.setItem('hyakunin-patterns', JSON.stringify(newPatterns));
  }
}

// 保存済みパターンをプルダウンに表示
function loadSavedPatterns() {
  const select = document.getElementById('pattern-select');
  if (!select) return;
  
  // 既存のオプションをクリア（最初のデフォルトオプション以外）
  select.innerHTML = '<option value="">保存済みパターンを選択</option>';
  
  // localStorageから保存済みパターンを取得
  const patterns = safePatterns();
  
  // プルダウンに追加
  patterns.forEach((pattern, index) => {
    const option = document.createElement('option');
    option.value = index;
    // デフォルトパターンには名前をそのまま、ユーザーパターンには首数を追加
    if (pattern.isDefault) {
      option.textContent = pattern.name;
    } else {
      option.textContent = `${pattern.name} (${pattern.selected.length}首)`;
    }
    select.appendChild(option);
  });
}

// 選択パターンを保存
function savePattern() {
  // 既存のパターンを取得
  const patterns = safePatterns();
  
  // デフォルト名を生成（選択1、選択2...）
  let defaultName = '';
  let counter = 1;
  while (true) {
    defaultName = `選択${counter}`;
    // 同名が存在しない場合はこの名前を使用
    if (!patterns.find(p => p.name === defaultName)) {
      break;
    }
    counter++;
  }
  
  // 保存名を入力
  const name = prompt('選択パターンの名前を入力してください：', defaultName);
  
  if (name === null) {
    return; // キャンセル
  }
  
  if (name.trim() === '') {
    alert('名前を入力してください。');
    return;
  }
  
  // 現在の選択状態を保存
  const pattern = {
    name: name.trim(),
    selected: [...selected],
    quizCount: quizCount,
    timestamp: new Date().toISOString()
  };
  
  // 同名のパターンがあるか確認
  const existingIndex = patterns.findIndex(p => p.name === pattern.name);
  
  if (existingIndex >= 0) {
    // 上書き確認
    if (confirm(`「${pattern.name}」は既に存在します。上書きしますか？`)) {
      patterns[existingIndex] = pattern;
    } else {
      return;
    }
  } else {
    // 新規追加
    patterns.push(pattern);
  }
  
  // localStorageに保存
  localStorage.setItem('hyakunin-patterns', JSON.stringify(patterns));
  
  // 保存成功したら初期選択状態を更新
  initialSelected = [...selected];
  updateSaveButtonState();
  
  alert(`「${pattern.name}」を保存しました。`);
  
  // プルダウンを更新
  loadSavedPatterns();
}

// 選択パターンを読み込み
function loadPattern() {
  const select = document.getElementById('pattern-select');
  const selectedIndex = select.value;
  
  if (selectedIndex === '') {
    alert('読み込むパターンを選択してください。');
    return;
  }
  
  // パターンを取得
  const patterns = safePatterns();
  const pattern = patterns[parseInt(selectedIndex)];
  
  if (!pattern) {
    alert('パターンが見つかりません。');
    return;
  }
  
  // 選択状態を復元
  selected = [...pattern.selected];
  initialSelected = [...pattern.selected]; // 初期選択状態も更新
  
  console.log('パターン読み込み:', pattern.name);
  console.log('選択された歌:', selected);
  
  // 出題件数も復元
  if (pattern.quizCount !== undefined) {
    quizCount = pattern.quizCount;
  }
  
  // localStorageに保存
  saveSelectedSongs();
  saveSettings();
  
  // 一覧を再描画（この時点でselectedの状態が反映される）
  showList();
  
  console.log('showList実行後のチェックボックス数:', document.querySelectorAll('.list-item input[type="checkbox"]:checked').length);
  
  // 出題件数の選択肢を更新
  updateQuizCountOptions();
  
  alert(`「${pattern.name}」を読み込みました。`);
}

// 選択パターンを削除
// 選択パターンの名前を変更
function renamePattern() {
  const select = document.getElementById('pattern-select');
  const selectedIndex = select.value;
  
  if (selectedIndex === '') {
    alert('名前を変更するパターンを選択してください。');
    return;
  }
  
  // パターンを取得
  const patterns = safePatterns();
  const pattern = patterns[parseInt(selectedIndex)];
  
  if (!pattern) {
    alert('パターンが見つかりません。');
    return;
  }
  
  // デフォルトパターンは編集不可
  if (pattern.isDefault) {
    alert('このパターンの名前は変更できません。');
    return;
  }
  
  // 新しい名前を入力
  const newName = prompt('新しい名前を入力してください：', pattern.name);
  
  if (newName === null) {
    return; // キャンセル
  }
  
  if (newName.trim() === '') {
    alert('名前を入力してください。');
    return;
  }
  
  // 同名のパターンがあるか確認（自分自身以外）
  const duplicateIndex = patterns.findIndex((p, index) => 
    p.name === newName.trim() && index !== parseInt(selectedIndex)
  );
  
  if (duplicateIndex >= 0) {
    alert(`「${newName.trim()}」は既に存在します。別の名前を入力してください。`);
    return;
  }
  
  // 名前を変更
  const oldName = pattern.name;
  pattern.name = newName.trim();
  patterns[parseInt(selectedIndex)] = pattern;
  
  // localStorageに保存
  localStorage.setItem('hyakunin-patterns', JSON.stringify(patterns));
  
  alert(`「${oldName}」を「${pattern.name}」に変更しました。`);
  
  // プルダウンを更新
  loadSavedPatterns();
  
  // 変更したパターンを選択状態に保つ
  select.value = selectedIndex;
}

// 選択パターンを削除
function deletePattern() {
  const select = document.getElementById('pattern-select');
  const selectedIndex = select.value;
  
  if (selectedIndex === '') {
    alert('削除するパターンを選択してください。');
    return;
  }
  
  // パターンを取得
  const patterns = safePatterns();
  const pattern = patterns[parseInt(selectedIndex)];
  
  if (!pattern) {
    alert('パターンが見つかりません。');
    return;
  }
  
  // デフォルトパターンは削除不可
  if (pattern.isDefault) {
    alert('このパターンは削除できません。');
    return;
  }
  
  // 削除確認
  if (!confirm(`「${pattern.name}」を削除しますか？`)) {
    return;
  }
  
  // パターンを削除
  patterns.splice(parseInt(selectedIndex), 1);
  
  // localStorageに保存
  localStorage.setItem('hyakunin-patterns', JSON.stringify(patterns));
  
  alert(`「${pattern.name}」を削除しました。`);
  
  // プルダウンを更新
  loadSavedPatterns();
}

// ========================================
// パターン共有コード
// 形式: HYAKU1-<base64url>（中身は 出題件数1byte + 100首ビットマスク13byte + 名前UTF-8）
// ========================================


// インジェクション対策: 外部由来の名前・コードを無害化
function sanitizePatternName(name){
  return String(name||'').replace(/[<>"'`\\\u0000-\u001f\u007f]/g,'').trim().slice(0,40)||'共有パターン';
}
function validSongIds(ids){
  if(!Array.isArray(ids))return[];
  return [...new Set(ids.map(Number).filter(id=>Number.isInteger(id)&&id>=1&&id<=100))];
}
function safePatterns(){
  try{const p=JSON.parse(localStorage.getItem('hyakunin-patterns')||'[]');
    if(!Array.isArray(p))return[];
    return p.filter(x=>x&&typeof x==='object').map(x=>({...x,name:sanitizePatternName(x.name),selected:validSongIds(x.selected),quizCount:x.quizCount>=9999?9999:Math.min(Math.max(parseInt(x.quizCount)||10,1),100)}));
  }catch(e){return[];}
}

function encodePatternCode(pattern) {
  const nameBytes = new TextEncoder().encode(sanitizePatternName(pattern.name));
  const bytes = new Uint8Array(1 + 13 + nameBytes.length);
  bytes[0] = pattern.quizCount >= 9999 ? 255 : Math.min(pattern.quizCount || 10, 254);
  (pattern.selected || []).forEach(id => {
    if (id >= 1 && id <= 100) bytes[1 + ((id - 1) >> 3)] |= 1 << ((id - 1) & 7);
  });
  bytes.set(nameBytes, 14);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return 'HYAKU1-' + b64;
}

function decodePatternCode(code) {
  const cleaned = String(code || '').slice(0, 2000).trim().replace(/\s+/g, '');
  const match = cleaned.match(/HYAKU1-([A-Za-z0-9\-_]+)/i);
  if (!match) throw new Error('コードの形式が違います');
  let b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  if (bin.length < 14 || bin.length > 200) throw new Error('コードの長さが不正です');
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  const selectedIds = [];
  for (let id = 1; id <= 100; id++) {
    if (bytes[1 + ((id - 1) >> 3)] & (1 << ((id - 1) & 7))) selectedIds.push(id);
  }
  if (selectedIds.length === 0) throw new Error('歌が1首も入っていません');
  const name = sanitizePatternName(new TextDecoder().decode(bytes.slice(14)));
  return {
    name: name,
    selected: selectedIds,
    quizCount: bytes[0] === 255 ? 9999 : Math.min(Math.max(bytes[0] || 10, 1), 100),
    timestamp: new Date().toISOString()
  };
}

async function sharePatternCode() {
  const select = document.getElementById('pattern-select');
  const patterns = safePatterns();
  let pattern = select && select.value !== '' ? patterns[parseInt(select.value)] : null;
  if (!pattern) {
    if (selected.length === 0) {
      alert('共有する歌が選択されていません。保存済みパターンを選ぶか、歌を選択してください。');
      return;
    }
    const name = prompt('共有するパターンの名前を入力してください：', '共有パターン');
    if (name === null) return;
    pattern = { name: name.trim() || '共有パターン', selected: [...selected], quizCount: quizCount };
  }
  const code = encodePatternCode(pattern);
  const text = '百人一首クイズのパターン「' + pattern.name + '」（' + pattern.selected.length + '首）\n' +
    '歌の一覧画面で「コードを読み込む」から貼り付けてね\n' + code;
  try {
    await navigator.clipboard.writeText(text);
    alert('「' + pattern.name + '」の共有コードをコピーしました。\nLINEやメールに貼って送れます。');
  } catch (e) {
    prompt('このコードをコピーして送ってください：', code);
  }
}

function importPatternCode() {
  const code = prompt('共有コードを貼り付けてください：');
  if (code === null || code.trim() === '') return;
  let pattern;
  try {
    pattern = decodePatternCode(code);
  } catch (e) {
    alert('コードを読み取れませんでした。コード全体がコピーできているか確認してください。');
    return;
  }
  const patterns = safePatterns();
  const existingIndex = patterns.findIndex(p => p.name === pattern.name && !p.isDefault);
  let index;
  if (existingIndex >= 0) {
    if (!confirm('「' + pattern.name + '」は既にあります。上書きしますか？\n（キャンセルすると読み込みだけ行います）')) {
      index = -1;
    } else {
      patterns[existingIndex] = pattern;
      index = existingIndex;
    }
  } else {
    patterns.push(pattern);
    index = patterns.length - 1;
  }
  if (index >= 0) localStorage.setItem('hyakunin-patterns', JSON.stringify(patterns));

  selected = [...pattern.selected];
  initialSelected = [...pattern.selected];
  if (pattern.quizCount !== undefined) quizCount = pattern.quizCount;
  saveSelectedSongs();
  saveSettings();
  showList();
  updateQuizCountOptions();
  loadSavedPatterns();
  const select = document.getElementById('pattern-select');
  if (select && index >= 0) select.value = String(index);
  alert('「' + pattern.name + '」（' + pattern.selected.length + '首）を読み込みました。');
}

// ========================================
// 選択パターン保存ボタンの有効化制御
// ========================================

// 選択が初期状態から変更されたかチェック
function hasSelectionChanged() {
  // 長さが違う場合は変更あり
  if (selected.length !== initialSelected.length) {
    return true;
  }
  
  // ソートして比較
  const sortedSelected = [...selected].sort((a, b) => a - b);
  const sortedInitial = [...initialSelected].sort((a, b) => a - b);
  
  for (let i = 0; i < sortedSelected.length; i++) {
    if (sortedSelected[i] !== sortedInitial[i]) {
      return true;
    }
  }
  
  return false;
}

// 保存ボタンの有効/無効を更新
function updateSaveButtonState() {
  const saveButton = document.querySelector('.btn-save-pattern');
  if (!saveButton) return;
  
  const hasChanged = hasSelectionChanged();
  saveButton.disabled = !hasChanged;
  
  // 無効時のスタイル
  if (!hasChanged) {
    saveButton.style.opacity = '0.5';
    saveButton.style.cursor = 'not-allowed';
  } else {
    saveButton.style.opacity = '1';
    saveButton.style.cursor = 'pointer';
  }
}

function checkLoginBonus(){if(!catModeEnabled)return;
  try{
    const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const now=new Date(), today=fmt(now);
    const last=localStorage.getItem('cat-login-last');
    if(last===today) return;
    const yest=fmt(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1));
    let streak=parseInt(localStorage.getItem('cat-login-streak')||'0',10);
    streak=(last===yest&&streak>0)?streak+1:1;
    localStorage.setItem('cat-login-last',today);
    localStorage.setItem('cat-login-streak',String(streak));
    const bonus=streak*10;
    localStorage.setItem('cat-points',String(Math.max(0,getCatPoints()+bonus)));updateCatPointsUI();
    const ov=document.createElement('div');
    ov.className='login-bonus-overlay';
    const start=Math.floor((streak-1)/10)*10+1;
    let cells='';
    for(let i=0;i<10;i++){const d=start+i;cells+='<div class="login-cell'+(d<=streak?' is-stamped':'')+(d===streak?' is-today':'')+'"><span class="login-cell-day">'+d+'日目</span><span class="login-cell-pt">'+(d*10)+'pt</span>'+(d<=streak?'<span class="login-stamp">🐾</span>':'')+'</div>'}
    ov.innerHTML='<div class="login-bonus-card"><div class="login-bonus-cat"></div><div class="login-bonus-title">🎁 連続ログインボーナス 🎀</div><div class="login-bonus-days">'+streak+'日目</div><div class="login-bonus-pt">+'+bonus+' pt</div><div class="login-grid">'+cells+'</div><button class="login-bonus-btn">受け取る</button></div>';
    ov.querySelector('button').onclick=()=>ov.remove();
    ov.onclick=e=>{if(e.target===ov)ov.remove()};
    document.body.appendChild(ov);
  }catch(e){}
}
const IS_FIRST_LAUNCH=(()=>{try{return localStorage.getItem('cat-points')===null&&!localStorage.getItem('cat-welcome-shown')}catch(e){return false}})();
function checkWelcomeBonus(){if(!catModeEnabled)return;
  try{
    if(localStorage.getItem('cat-welcome-shown')){checkLoginBonus();return}
    const isFirst=IS_FIRST_LAUNCH;
    localStorage.setItem('cat-welcome-shown','1');
    if(!isFirst){checkLoginBonus();return}
    getCatPoints();updateCatPointsUI();
    const ov=document.createElement('div');
    ov.className='login-bonus-overlay';
    ov.innerHTML='<div class="login-bonus-card"><div class="login-bonus-cat"></div><div class="login-bonus-title">🎉 はじめまして！</div><div class="login-bonus-days">初回プレゼント</div><div class="login-bonus-pt">100 pt</div><p class="welcome-note">ガチャを2回まわせるよ！<br>クイズに正解してもptがもらえるにゃ🐾</p><button class="login-bonus-btn">受け取る</button></div>';
    const close=()=>{ov.remove();checkLoginBonus()};
    ov.querySelector('button').onclick=close;
    ov.onclick=e=>{if(e.target===ov)close()};
    document.body.appendChild(ov);
  }catch(e){checkLoginBonus()}
}
document.addEventListener('DOMContentLoaded',()=>setTimeout(checkWelcomeBonus,400));
