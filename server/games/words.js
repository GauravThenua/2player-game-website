// Word Puzzle engines: Word Duel (head-to-head Wordle) & Word Scramble (anagram speed race)

const WORD_DUEL_WORDS = [
  'APPLE','BRAVE','CHAIR','DANCE','EARTH','FLAME','GRAPE','HOUSE','INDEX','JUICE',
  'KNIFE','LIGHT','MAGIC','NIGHT','OCEAN','PIANO','QUEEN','RIVER','STORM','TRAIN',
  'UNITY','VALUE','WATER','YOUTH','ZEBRA','ABOUT','BEACH','CLOUD','DREAM','ENTRY',
  'FRESH','GHOST','HEART','IMAGE','JOINT','KOALA','LEMON','MUSIC','NOBLE','ORBIT',
  'PLANT','QUICK','RADIO','SHARP','TIGER','ULTRA','VOICE','WHEEL','ALERT','BREAD',
  'CRISP','DRIVE','EAGLE','FAITH','GLOBE','HONEY','IDEAL','JELLY','KARMA','LAUGH',
  'METAL','NORTH','OLIVE','POWER','QUEST','ROUND','SMILE','TABLE','UPPER','VIVID',
  'WORLD','ACTOR','BRICK','CLEAN','DRAFT','EVENT','FIELD','GREEN','HAPPY','INPUT',
  'JUDGE','KINGS','LAYER','MOUSE','NOVEL','OFFER','PAINT','QUIET','REACH','SOLAR',
  'TOWER','UNDER','VIDEO','WATCH','BONUS','CROWN','DEPTH','EQUAL','FOCUS','GUIDE',
  'HOTEL','ISSUE','JOLLY','KNOWN','LUCKY','MAJOR','NURSE','OTHER','PRIZE','READY',
  'SCORE','TRACK','URBAN','VALID','WHITE','ALARM','BLEND','COAST','DOZEN','EXTRA',
  'FRAME','GIANT','HUMAN','INNER','LAYER','MODEL','NOISE','OUTER','PHASE','RANGE',
  'SOLID','THINK','VOICE','WINGS','YACHT','BLOCK','CHASE','DELTA','FLASH','GRIND',
  'SPEED','TURBO','DRIFT','TRACK','RALLY','WHEEL','BRAKE','CRASH','NITRO','MOTOR',
  'SPARK','STEEL','STONE','SUGAR','SWING','TASTE','TEACH','THICK','THREE','THROW',
  'TOUCH','TRADE','TREAT','TREND','TRUCK','TRUTH','TWICE','VOICE','WHEAT','WRITE',
];

// Deduplicate
const DUEL_LIST = [...new Set(WORD_DUEL_WORDS)];

const SCRAMBLE_BANK = [
  { word: 'PLANET', clue: 'Orbits the sun' },
  { word: 'BRIDGE', clue: 'Crosses over a river' },
  { word: 'ROCKET', clue: 'Launches into space' },
  { word: 'GUITAR', clue: 'Six-stringed instrument' },
  { word: 'CASTLE', clue: 'Royal stone fortress' },
  { word: 'FOREST', clue: 'Full of tall trees' },
  { word: 'CAMERA', clue: 'Captures photographs' },
  { word: 'ORANGE', clue: 'Citrus fruit & color' },
  { word: 'JUNGLE', clue: 'Dense tropical woods' },
  { word: 'GARDEN', clue: 'Flowers & plants grow here' },
  { word: 'WINDOW', clue: 'Glass opening in a wall' },
  { word: 'MARKET', clue: 'Place to buy fresh goods' },
  { word: 'HELMET', clue: 'Protects a rider\'s head' },
  { word: 'ENGINE', clue: 'Powers a car or bike' },
  { word: 'CIRCUIT', clue: 'A racing track loop' },
  { word: 'PUZZLE', clue: 'Brain teaser to solve' },
  { word: 'TROPHY', clue: 'Award for a champion' },
  { word: 'ISLAND', clue: 'Land surrounded by water' },
  { word: 'GALAXY', clue: 'Billions of stars together' },
  { word: 'DIAMOND', clue: 'Hardest sparkling gem' },
  { word: 'THUNDER', clue: 'Loud storm sound' },
  { word: 'LANTERN', clue: 'Portable glowing light' },
  { word: 'ANCHOR', clue: 'Holds a ship in place' },
  { word: 'COMPASS', clue: 'Always points north' },
  { word: 'VOLCANO', clue: 'Erupts hot lava' },
  { word: 'PYRAMID', clue: 'Ancient Egyptian monument' },
  { word: 'DOLPHIN', clue: 'Intelligent ocean mammal' },
  { word: 'LIBRARY', clue: 'Building full of books' },
  { word: 'CRYSTAL', clue: 'Clear mineral prism' },
  { word: 'TRAFFIC', clue: 'Cars moving on the road' },
  { word: 'HIGHWAY', clue: 'Fast multi-lane road' },
  { word: 'VICTORY', clue: 'Winning the match' },
  { word: 'MYSTERY', clue: 'Secret waiting to be solved' },
  { word: 'HARBOR', clue: 'Safe port for boats' },
  { word: 'SILVER', clue: 'Shiny precious metal' },
  { word: 'MIRROR', clue: 'Shows your reflection' },
  { word: 'WINTER', clue: 'Coldest season' },
  { word: 'SUMMER', clue: 'Warmest sunny season' },
  { word: 'BICYCLE', clue: 'Two-wheeled pedal ride' },
  { word: 'AIRPORT', clue: 'Planes take off here' },
  { word: 'JOURNAL', clue: 'Personal daily notebook' },
  { word: 'CAPTAIN', clue: 'Leader of a ship or team' },
  { word: 'SUNRISE', clue: 'Dawn over the horizon' },
  { word: 'WEATHER', clue: 'Rain, sun, wind or snow' },
];

function scoreWordGuess(guess, target) {
  // Returns array of 5: 'correct' | 'present' | 'absent'
  const res = Array(5).fill('absent');
  const rem = target.split('');
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      res[i] = 'correct';
      rem[i] = null;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === 'correct') continue;
    const idx = rem.indexOf(guess[i]);
    if (idx !== -1) {
      res[i] = 'present';
      rem[idx] = null;
    }
  }
  return res;
}

// ==================== WORD DUEL (5-Letter Wordle Race) ====================
export function createWordDuel() {
  const secret = DUEL_LIST[Math.floor(Math.random() * DUEL_LIST.length)];
  return {
    type: 'wordduel',
    status: 'playing',
    maxGuesses: 6,
    secret,
    guesses: [[], []], // each entry: { word, marks }
    solvedAt: [null, null],
    exhausted: [false, false],
    winner: null,
    errorMsg: ['', ''],
    forSlot(slot) {
      const opp = slot === 0 ? 1 : 0;
      return {
        type: 'wordduel',
        status: this.status,
        maxGuesses: this.maxGuesses,
        myGuesses: this.guesses[slot],
        oppProgress: this.guesses[opp].map((g) => g.marks), // Colors ONLY — letters hidden!
        mySolved: this.solvedAt[slot] !== null,
        oppSolved: this.solvedAt[opp] !== null,
        myExhausted: this.exhausted[slot],
        oppExhausted: this.exhausted[opp],
        revealWord: this.status === 'finished' ? this.secret : null,
        winner: this.winner,
      };
    },
  };
}

export function actionWordDuel(state, slot, payload) {
  if (state.status !== 'playing') return false;
  if (state.solvedAt[slot] !== null || state.exhausted[slot]) return false;

  const raw = String(payload?.word || '').trim().toUpperCase();
  if (!/^[A-Z]{5}$/.test(raw)) return false;

  const marks = scoreWordGuess(raw, state.secret);
  state.guesses[slot].push({ word: raw, marks });

  const solved = raw === state.secret;
  if (solved) {
    state.solvedAt[slot] = Date.now();
    state.status = 'finished';
    state.winner = slot;
    return true;
  }

  if (state.guesses[slot].length >= state.maxGuesses) {
    state.exhausted[slot] = true;
    if (state.exhausted[0] && state.exhausted[1]) {
      state.status = 'finished';
      state.winner = 'draw';
    }
  }
  return true;
}

// ==================== WORD SCRAMBLE (Speed Anagram Race) ====================
function scrambleWord(word) {
  const arr = word.split('');
  for (let attempt = 0; attempt < 15; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.join('') !== word) return arr.join('');
  }
  return arr.reverse().join('');
}

function pickNextScramble(used) {
  const pool = SCRAMBLE_BANK.filter((item) => !used.includes(item.word));
  const list = pool.length > 0 ? pool : SCRAMBLE_BANK;
  const pick = list[Math.floor(Math.random() * list.length)];
  return { word: pick.word, clue: pick.clue, scrambled: scrambleWord(pick.word) };
}

export function createWordScramble() {
  const first = pickNextScramble([]);
  return {
    type: 'wordscramble',
    status: 'playing',
    phase: 'active', // active | reveal
    round: 1,
    target: 5,
    scores: [0, 0],
    used: [first.word],
    current: first,
    hintShown: false,
    roundStartedAt: Date.now(),
    nextRoundAt: 0,
    lastResult: null,
    winner: null,
    forSlot() {
      return {
        type: 'wordscramble',
        status: this.status,
        phase: this.phase,
        round: this.round,
        target: this.target,
        scores: this.scores,
        scrambled: this.current.scrambled,
        clue: this.current.clue,
        length: this.current.word.length,
        hint: this.hintShown ? this.current.word[0] : null,
        revealWord: this.phase === 'reveal' || this.status === 'finished' ? this.current.word : null,
        lastResult: this.lastResult,
        elapsedSec: Math.max(0, Math.floor((Date.now() - this.roundStartedAt) / 1000)),
        winner: this.winner,
      };
    },
  };
}

export function actionWordScramble(state, slot, payload) {
  if (state.status !== 'playing' || state.phase !== 'active') return false;

  if (payload?.action === 'hint') {
    if (!state.hintShown) {
      state.hintShown = true;
      return true;
    }
    return false;
  }

  const guess = String(payload?.word || '').trim().toUpperCase();
  if (!guess) return false;

  if (guess === state.current.word) {
    state.scores[slot] += 1;
    state.lastResult = { round: state.round, winner: slot, word: state.current.word };
    state.phase = 'reveal';
    state.nextRoundAt = Date.now() + 2000;

    if (state.scores[slot] >= state.target) {
      state.status = 'finished';
      state.winner = slot;
    }
    return true;
  }
  return false;
}

export function tickWordScramble(state, _dt, now) {
  if (state.status === 'playing' && state.phase === 'reveal' && now >= state.nextRoundAt) {
    const next = pickNextScramble(state.used);
    state.used.push(next.word);
    state.current = next;
    state.round += 1;
    state.phase = 'active';
    state.hintShown = false;
    state.roundStartedAt = now;
    return true;
  }
  // Auto-hint after 12 seconds so players never stall
  if (state.status === 'playing' && state.phase === 'active' && !state.hintShown && now - state.roundStartedAt > 12000) {
    state.hintShown = true;
    return true;
  }
  return false;
}

// ==================== GUESS THE WORD (Custom Secret Word A–Z Duel) ====================
const GTW_RANDOM_WORDS = [
  { word: 'ELEPHANT', clue: 'Largest land animal' },
  { word: 'MOUNTAIN', clue: 'Very tall rocky peak' },
  { word: 'FOOTBALL', clue: 'World\'s most popular sport' },
  { word: 'RAINBOW', clue: 'Colors after the rain' },
  { word: 'CHOCOLATE', clue: 'Sweet cocoa treat' },
  { word: 'TREASURE', clue: 'Hidden pirate gold' },
  { word: 'ASTRONAUT', clue: 'Travels into space' },
  { word: 'BUTTERFLY', clue: 'Colorful winged insect' },
  { word: 'ADVENTURE', clue: 'Exciting journey' },
  { word: 'CHAMPION', clue: 'Winner of a tournament' },
  { word: 'SUNSHINE', clue: 'Warm bright daylight' },
  { word: 'KEYBOARD', clue: 'Used for typing' },
  { word: 'WATERFALL', clue: 'River plunging down' },
  { word: 'DIAMOND', clue: 'Sparkling precious stone' },
  { word: 'BICYCLE', clue: 'Two-wheeled ride' },
  { word: 'DOLPHIN', clue: 'Smart ocean jumper' },
];
const GTW_MAX_WRONG = 8;

export function createGuessTheWord() {
  return {
    type: 'guesstheword',
    status: 'playing',
    phase: 'setup', // setup | guessing
    turn: 0,
    maxWrong: GTW_MAX_WRONG,
    secrets: [null, null], // each: { word, clue }
    ready: [false, false],
    guessed: [[], []], // guessed[slot] = array of uppercase letters slot guessed for OPPONENT's word
    wrongCount: [0, 0], // wrongCount[slot] = how many wrong guesses slot made
    lastGuess: null,
    winner: null,
    forSlot(slot) {
      const opp = slot === 0 ? 1 : 0;
      const oppSecret = this.secrets[opp];
      const mySecret = this.secrets[slot];
      const myGuessedSet = new Set(this.guessed[slot]);
      const oppGuessedSet = new Set(this.guessed[opp]);

      // Masked view of OPPONENT's word (only correctly guessed letters revealed in exact positions!)
      const targetSlots = oppSecret && this.phase === 'guessing' || (oppSecret && this.status === 'finished')
        ? oppSecret.word.split('').map((ch) => (myGuessedSet.has(ch) || this.status === 'finished' ? ch : null))
        : [];

      // Live view of MY OWN word showing which letters the opponent has already uncovered
      const mySlots = mySecret
        ? mySecret.word.split('').map((ch) => ({ ch, found: oppGuessedSet.has(ch) }))
        : [];

      return {
        type: 'guesstheword',
        status: this.status,
        phase: this.phase,
        turn: this.turn,
        maxWrong: this.maxWrong,
        iReady: this.ready[slot],
        oppReady: this.ready[opp],
        myWord: mySecret ? mySecret.word : null,
        myClue: mySecret ? mySecret.clue : '',
        mySlots,
        targetLength: oppSecret ? oppSecret.word.length : 0,
        targetClue: oppSecret ? oppSecret.clue : '',
        targetSlots,
        targetWordFull: this.status === 'finished' && oppSecret ? oppSecret.word : null,
        myGuessed: this.guessed[slot].map((ch) => ({
          ch,
          hit: Boolean(oppSecret && oppSecret.word.includes(ch)),
        })),
        oppWrongLetters: oppSecret
          ? this.guessed[opp].filter((ch) => mySecret && !mySecret.word.includes(ch))
          : [],
        wrongCount: this.wrongCount,
        lastGuess: this.lastGuess,
        winner: this.winner,
      };
    },
  };
}

export function actionGuessTheWord(state, slot, payload) {
  if (state.status !== 'playing') return false;

  if (state.phase === 'setup') {
    if (payload?.action === 'setWord') {
      let word = String(payload.word || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
      const clue = String(payload.clue || '').replace(/[<>]/g, '').trim().slice(0, 48);
      if (word.length < 3 || word.length > 12) return false;
      state.secrets[slot] = { word, clue };
      state.ready[slot] = true;
      if (state.ready[0] && state.ready[1]) {
        state.phase = 'guessing';
        state.turn = 0;
      }
      return true;
    }
    if (payload?.action === 'randomWord') {
      const pick = GTW_RANDOM_WORDS[Math.floor(Math.random() * GTW_RANDOM_WORDS.length)];
      state.secrets[slot] = { word: pick.word, clue: pick.clue };
      state.ready[slot] = true;
      if (state.ready[0] && state.ready[1]) {
        state.phase = 'guessing';
        state.turn = 0;
      }
      return true;
    }
    if (payload?.action === 'editWord') {
      state.ready[slot] = false;
      return true;
    }
    return false;
  }

  if (state.phase === 'guessing' && payload?.action === 'guessLetter') {
    if (state.turn !== slot) return false;
    const ch = String(payload.letter || '').trim().toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return false;
    if (state.guessed[slot].includes(ch)) return false;

    const opp = slot === 0 ? 1 : 0;
    const oppWord = state.secrets[opp].word;
    state.guessed[slot].push(ch);

    const count = oppWord.split('').filter((c) => c === ch).length;
    const hit = count > 0;
    state.lastGuess = { by: slot, letter: ch, hit, count, seq: Date.now() };

    if (hit) {
      // Check if every letter in opponent's word is now uncovered
      const gSet = new Set(state.guessed[slot]);
      const solved = oppWord.split('').every((c) => gSet.has(c));
      if (solved) {
        state.status = 'finished';
        state.winner = slot;
        return true;
      }
      // Bonus turn for correct letter!
      return true;
    } else {
      state.wrongCount[slot] += 1;
      if (state.wrongCount[slot] >= state.maxWrong) {
        state.status = 'finished';
        state.winner = opp;
        return true;
      }
      // Pass turn to opponent on wrong letter
      state.turn = opp;
      return true;
    }
  }

  return false;
}

