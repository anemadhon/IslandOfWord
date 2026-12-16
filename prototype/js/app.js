import {
  AVATARS,
  ISLANDS,
  PLACEMENT_QUESTIONS,
  STICKER_CATALOG,
  STORY_BOOK,
} from './curriculum.js';
import { sound } from './audio.js';
import { LetterTracer } from './tracing.js';

const STORAGE_KEY = 'pulau_kata_mvp_v1';

// Placeholder SVG Mascot ("Kiko" — will be refined in next mascot design phase)
function mascotSVG(size = 86, sleepy = false) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Maskot Kiko">
      <circle cx="60" cy="64" r="46" fill="#FF9F43" />
      <ellipse cx="60" cy="76" rx="30" ry="26" fill="#FFF3D6" />
      <path d="M24 38 L36 16 L48 34 Z" fill="#E67E22" />
      <path d="M96 38 L84 16 L72 34 Z" fill="#E67E22" />
      <circle cx="43" cy="54" r="15" fill="#FFFFFF" />
      <circle cx="77" cy="54" r="15" fill="#FFFFFF" />
      ${
        sleepy
          ? `<path d="M35 55 Q43 62 51 55" stroke="#2B3A4A" stroke-width="4" stroke-linecap="round"/>
             <path d="M69 55 Q77 62 85 55" stroke="#2B3A4A" stroke-width="4" stroke-linecap="round"/>`
          : `<circle cx="45" cy="54" r="7" fill="#2B3A4A" />
             <circle cx="75" cy="54" r="7" fill="#2B3A4A" />
             <circle cx="47" cy="51" r="2.5" fill="#FFFFFF" />
             <circle cx="77" cy="51" r="2.5" fill="#FFFFFF" />`
      }
      <path d="M53 64 L67 64 L60 74 Z" fill="#FFD166" stroke="#E09F3E" stroke-width="2" stroke-linejoin="round" />
      <ellipse cx="22" cy="72" rx="10" ry="18" transform="rotate(-18 22 72)" fill="#E67E22" />
      <ellipse cx="98" cy="72" rx="10" ry="18" transform="rotate(18 98 72)" fill="#E67E22" />
    </svg>
  `;
}

function defaultState() {
  return {
    onboarded: false,
    profile: {
      name: '',
      avatarId: 'owl',
      ageRange: '4-5',
    },
    activeIslandId: 'pulau-1',
    completedLessons: {}, // { '1.1': { stars: 3 } }
    mastery: {
      good: [],
      practice: [],
    },
    unlockedStickers: ['apel'],
    placedStickers: [
      { id: 'apel', x: 24, y: 66 },
    ],
    screenTimeLimit: 15,
    lastOfflineTip: ISLANDS[0].lessons[0].offlineTip,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    return defaultState();
  }
}

class PulauKataApp {
  constructor() {
    this.root = document.getElementById('app');
    this.state = loadState();
    this.screen = this.state.onboarded ? 'home' : 'onboarding';
    this.onboardingStep = 'welcome'; // welcome | setup | placement
    this.placementIdx = 0;
    this.placementScore = 0;

    // Active lesson runtime state
    this.activeLesson = null;
    this.lessonPhase = 'intro'; // intro | learn | trace | bubble | build | discovery | celebration
    this.visitedLearn = new Set();
    this.traceIdx = 0;
    this.tracerInstance = null;
    this.bubbleIdx = 0;
    this.bubbleWrongCount = 0;
    this.buildIdx = 0;
    this.buildSlots = [];
    this.buildWrongCount = 0;
    this.mistakesInSession = 0;
    this.currentDiscovery = null;
    this.giftOpened = false;

    // Storybook runtime
    this.storyMode = 'auto'; // auto | self
    this.storyPage = 0;
    this.storyQuizDone = false;
    this.storyAutoTimer = null;

    // Parent gate runtime
    this.parentGateTarget = 'parent';
    this.gateMath = { a: 4, b: 3 };

    this.render();
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage errors
    }
  }

  cleanupRuntime() {
    if (this.tracerInstance) {
      this.tracerInstance.destroy();
      this.tracerInstance = null;
    }
    if (this.storyAutoTimer) {
      clearTimeout(this.storyAutoTimer);
      this.storyAutoTimer = null;
    }
    sound.stopSpeech();
  }

  go(screen) {
    this.cleanupRuntime();
    this.screen = screen;
    this.render();
  }

  showToast(msg) {
    const layer = document.getElementById('toast-layer');
    layer.innerHTML = `<div class="toast-pill">${msg}</div>`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      layer.innerHTML = '';
    }, 2200);
  }

  burstConfetti(count = 36) {
    const layer = document.getElementById('confetti-layer');
    const colors = ['#FF6B6B', '#FFD166', '#52B788', '#4EA8DE', '#9B7EDE', '#FF8C42'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.left = `${Math.random() * 100}%`;
      el.style.top = `${-10 - Math.random() * 20}px`;
      el.style.background = colors[i % colors.length];
      el.style.animationDelay = `${Math.random() * 0.35}s`;
      el.style.transform = `rotate(${Math.random() * 360}deg)`;
      layer.appendChild(el);
      setTimeout(() => el.remove(), 2000);
    }
  }

  recordMastery(symbol, wasCorrect) {
    const { good, practice } = this.state.mastery;
    if (wasCorrect) {
      if (!good.includes(symbol)) good.push(symbol);
      const pIdx = practice.indexOf(symbol);
      if (pIdx >= 0) practice.splice(pIdx, 1);
    } else {
      if (!practice.includes(symbol)) practice.push(symbol);
    }
    this.save();
  }

  unlockSticker(stickerId) {
    if (stickerId && STICKER_CATALOG[stickerId] && !this.state.unlockedStickers.includes(stickerId)) {
      this.state.unlockedStickers.push(stickerId);
      this.save();
    }
  }

  getAvatar() {
    return AVATARS.find((a) => a.id === this.state.profile.avatarId) || AVATARS[0];
  }

  render() {
    this.root.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'stage';
    this.root.appendChild(stage);

    switch (this.screen) {
      case 'onboarding':
        this.renderOnboarding(stage);
        break;
      case 'home':
        this.renderHome(stage);
        break;
      case 'lesson':
        this.renderLesson(stage);
        break;
      case 'pulauku':
        this.renderPulauku(stage);
        break;
      case 'story':
        this.renderStory(stage);
        break;
      case 'parent-gate':
        this.renderParentGate(stage);
        break;
      case 'parent':
        this.renderParentZone(stage);
        break;
      case 'night':
        this.renderNightExit(stage);
        break;
      default:
        this.renderHome(stage);
    }
  }

  /* ======================== 1. ONBOARDING ======================== */
  renderOnboarding(stage) {
    if (this.onboardingStep === 'welcome') {
      stage.innerHTML = `
        <div class="onboarding-body">
          <div class="mascot-wrap">
            ${mascotSVG(126)}
            <span class="mascot-badge">Maskot Sementara (Kiko)</span>
          </div>
          <h1 class="hero-title">Selamat Datang di Pulau Kata!</h1>
          <p class="hero-sub">
            Petualangan belajar membaca untuk anak usia <strong>3–7 tahun</strong>.
            Panduan suara ramah anak, metode fonik + suku kata, dan bebas iklan.
          </p>
          <div style="display:flex; gap:14px; flex-wrap:wrap; justify-content:center; margin-top:6px;">
            <button id="btn-start-setup" class="btn btn-lg">Mulai Petualangan ▶</button>
          </div>
        </div>
      `;
      stage.querySelector('#btn-start-setup').onclick = () => {
        sound.playTap();
        sound.speak('Halo! Yuk buat profil penjelajah cilik dulu bersama ayah atau bunda.');
        this.onboardingStep = 'setup';
        this.render();
      };
      return;
    }

    if (this.onboardingStep === 'setup') {
      const p = this.state.profile;
      const ages = [
        { id: '3-4', label: '3–4 Thn', rec: 'Pulau 1' },
        { id: '4-5', label: '4–5 Thn', rec: 'Pulau 2' },
        { id: '5-6', label: '5–6 Thn', rec: 'Pulau 2+' },
        { id: '6-7', label: '6–7 Thn', rec: 'Cerita' },
      ];
      stage.innerHTML = `
        <div class="onboarding-body">
          <h2 class="hero-title" style="font-size:1.85rem;">Buat Profil Anak</h2>
          <div class="setup-card">
            <div>
              <label class="field-label" for="child-name">Nama Panggilan Anak (opsional)</label>
              <input id="child-name" class="text-input" type="text" placeholder="Contoh: Rara atau Budi" value="${p.name}" maxlength="18" />
            </div>

            <div>
              <span class="field-label">Pilih Avatar Favorit</span>
              <div class="avatar-grid">
                ${AVATARS.map(
                  (a) => `
                  <button class="choice-tile ${p.avatarId === a.id ? 'selected' : ''}" data-avatar="${a.id}">
                    <span style="font-size:2rem;">${a.emoji}</span>
                    <span style="font-size:0.85rem;">${a.name}</span>
                  </button>`
                ).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">Rentang Usia Anak</span>
              <div class="age-grid">
                ${ages
                  .map(
                    (ag) => `
                  <button class="choice-tile ${p.ageRange === ag.id ? 'selected' : ''}" data-age="${ag.id}">
                    <span style="font-size:1.05rem;">${ag.label}</span>
                    <span style="font-size:0.78rem; color:var(--ink-soft);">${ag.rec}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div style="display:flex; gap:12px; flex-wrap:wrap; justify-content:space-between; margin-top:4px;">
              <button id="btn-placement" class="btn btn-blue">🎯 Tebak Cepat 1 Menit</button>
              <button id="btn-direct-map" class="btn btn-green">Langsung ke Pulau ▶</button>
            </div>
          </div>
        </div>
      `;

      const nameInput = stage.querySelector('#child-name');
      nameInput.oninput = (e) => {
        this.state.profile.name = e.target.value.trim();
      };

      stage.querySelectorAll('[data-avatar]').forEach((btn) => {
        btn.onclick = () => {
          sound.playTap();
          this.state.profile.avatarId = btn.dataset.avatar;
          this.render();
        };
      });

      stage.querySelectorAll('[data-age]').forEach((btn) => {
        btn.onclick = () => {
          sound.playTap();
          this.state.profile.ageRange = btn.dataset.age;
          this.render();
        };
      });

      stage.querySelector('#btn-direct-map').onclick = () => {
        sound.playSuccess();
        if (!this.state.profile.name) this.state.profile.name = 'Penjelajah';
        this.state.activeIslandId = this.state.profile.ageRange === '3-4' ? 'pulau-1' : 'pulau-2';
        this.state.onboarded = true;
        this.save();
        sound.speak(`Halo ${this.state.profile.name}! Selamat datang di Pulau Kata! Sentuh pulau yang bersinar untuk mulai bermain!`);
        this.go('home');
      };

      stage.querySelector('#btn-placement').onclick = () => {
        sound.playTap();
        if (!this.state.profile.name) this.state.profile.name = 'Penjelajah';
        this.placementIdx = 0;
        this.placementScore = 0;
        this.onboardingStep = 'placement';
        this.render();
      };
      return;
    }

    if (this.onboardingStep === 'placement') {
      const q = PLACEMENT_QUESTIONS[this.placementIdx];
      stage.innerHTML = `
        <div class="onboarding-body">
          <div style="display:flex; align-items:center; gap:14px;">
            ${mascotSVG(84)}
            <div class="speech-bubble">${q.prompt}</div>
            <button id="btn-replay-place" class="icon-btn" title="Ulang suara">🔊</button>
          </div>
          <div style="font-weight:800; color:var(--ink-soft);">Tebak Cepat ${this.placementIdx + 1} dari ${PLACEMENT_QUESTIONS.length}</div>
          <div class="tiles-tray" style="gap:20px; margin-top:8px;">
            ${q.options
              .map(
                (opt) => `
              <button class="syllable-tile" style="min-width:140px; height:96px; font-size:2.2rem;" data-val="${opt.value}">
                ${opt.display}
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;

      sound.speak(q.spoken);
      stage.querySelector('#btn-replay-place').onclick = () => sound.speak(q.spoken);

      stage.querySelectorAll('[data-val]').forEach((btn) => {
        btn.onclick = () => {
          const isCorrect = btn.dataset.val === q.target;
          if (isCorrect) {
            this.placementScore++;
            sound.playSuccess();
          } else {
            sound.playTap();
          }

          if (this.placementIdx + 1 < PLACEMENT_QUESTIONS.length) {
            this.placementIdx++;
            this.render();
          } else {
            // Place child smoothly
            this.state.activeIslandId = this.placementScore >= 2 ? 'pulau-2' : 'pulau-1';
            this.state.onboarded = true;
            this.save();
            const islandName = this.state.activeIslandId === 'pulau-2' ? 'Pulau 2: Suku Kata' : 'Pulau 1: Bunyi dan Huruf';
            this.showToast(`Rekomendasi awal: ${islandName}`);
            sound.playFanfare();
            sound.speak(`Keren sekali! Kita mulai petualangan dari ${islandName} ya!`);
            this.go('home');
          }
        };
      });
    }
  }

  /* ======================== 2. HOME / PETA PULAU ======================== */
  renderHome(stage) {
    const island = ISLANDS.find((i) => i.id === this.state.activeIslandId) || ISLANDS[0];
    const avatar = this.getAvatar();

    // Find first incomplete lesson in this island to highlight
    const activeLessonId =
      island.lessons.find((l) => !this.state.completedLessons[l.id])?.id || island.lessons[island.lessons.length - 1].id;

    stage.innerHTML = `
      <div class="home-stage" style="background:${island.skyGradient};">
        <div class="top-bar">
          <div class="top-bar-group">
            <button id="btn-edit-profile" class="profile-pill" title="Ganti Profil">
              <span class="profile-avatar" style="background:${avatar.bg};">${avatar.emoji}</span>
              <span>${this.state.profile.name || 'Penjelajah'}</span>
            </button>
            <button id="btn-sound-toggle" class="icon-btn" title="Suara Narator">
              ${sound.voiceEnabled ? '🔊' : '🔇'}
            </button>
          </div>
          <div class="top-bar-group">
            <button id="btn-parent-zone" class="parent-btn">🔒 Orang Tua</button>
          </div>
        </div>

        <div class="island-tabs">
          ${ISLANDS.map(
            (isl) => `
            <button class="island-tab ${isl.id === island.id ? 'active' : ''}" data-island="${isl.id}">
              🏝️ Pulau ${isl.number}: ${isl.number === 1 ? 'Bunyi & Huruf' : 'Suku Kata'}
            </button>`
          ).join('')}
        </div>

        <div class="map-canvas">
          <div class="island-banner">${island.title} • ${island.subtitle}</div>
          <div class="island-path">
            ${island.lessons
              .map((lesson, idx) => {
                const done = this.state.completedLessons[lesson.id];
                const isActive = lesson.id === activeLessonId;
                const stars = done ? '⭐'.repeat(done.stars) + '☆'.repeat(3 - done.stars) : '☆☆☆';
                return `
                  ${idx > 0 ? '<div class="path-connector"></div>' : ''}
                  <button class="lesson-node ${isActive ? 'active-node' : ''}" data-lesson="${lesson.id}">
                    ${isActive ? `<div class="node-kiko mascot-wrap">${mascotSVG(66)}</div>` : ''}
                    <div class="node-icon">${lesson.icon}</div>
                    <div class="node-title">Bab ${lesson.id}: ${lesson.title}</div>
                    <div class="node-sub">${lesson.shortLabel}</div>
                    <div class="node-stars">${stars}</div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="home-bottom-bar">
          <button id="btn-pulauku" class="dock-btn dock-pulauku">
            🏝️ Pulauku <span style="background:rgba(255,255,255,0.25); padding:2px 10px; border-radius:99px; font-size:0.9rem;">${this.state.unlockedStickers.length} Stiker</span>
          </button>
          <button id="btn-story" class="dock-btn dock-cerita">
            📖 Buku Cerita
          </button>
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-island]').forEach((btn) => {
      btn.onclick = () => {
        sound.playTap();
        this.state.activeIslandId = btn.dataset.island;
        this.save();
        this.render();
      };
    });

    stage.querySelectorAll('[data-lesson]').forEach((btn) => {
      btn.onclick = () => {
        sound.playPop();
        const lesson = island.lessons.find((l) => l.id === btn.dataset.lesson);
        this.startLesson(lesson);
      };
    });

    stage.querySelector('#btn-sound-toggle').onclick = () => {
      sound.voiceEnabled = !sound.voiceEnabled;
      sound.sfxEnabled = sound.voiceEnabled;
      if (!sound.voiceEnabled) sound.stopSpeech();
      else sound.playTap();
      this.render();
    };

    stage.querySelector('#btn-edit-profile').onclick = () => {
      sound.playTap();
      this.onboardingStep = 'setup';
      this.go('onboarding');
    };

    stage.querySelector('#btn-pulauku').onclick = () => {
      sound.playTap();
      sound.speak('Selamat datang di Pulaumu! Ketuk stiker untuk menempelkannya, atau sentuh stiker di pulau untuk mendengar suaranya!');
      this.go('pulauku');
    };

    stage.querySelector('#btn-story').onclick = () => {
      sound.playTap();
      this.storyPage = 0;
      this.storyQuizDone = false;
      this.go('story');
    };

    stage.querySelector('#btn-parent-zone').onclick = () => {
      sound.playTap();
      this.parentGateTarget = 'parent';
      const a = 2 + Math.floor(Math.random() * 5);
      const b = 2 + Math.floor(Math.random() * 5);
      this.gateMath = { a, b };
      this.go('parent-gate');
    };
  }

  /* ======================== 3. CORE LEARNING LOOP ======================== */
  startLesson(lesson) {
    this.activeLesson = lesson;
    this.lessonPhase = 'intro';
    this.visitedLearn = new Set();
    this.traceIdx = 0;
    this.bubbleIdx = 0;
    this.bubbleWrongCount = 0;
    this.buildIdx = 0;
    this.buildSlots = [];
    this.buildWrongCount = 0;
    this.mistakesInSession = 0;
    this.currentDiscovery = null;
    this.giftOpened = false;
    this.go('lesson');
  }

  getPhaseSteps() {
    if (this.activeLesson.type === 'letters') {
      return ['intro', 'learn', 'trace', 'bubble', 'build', 'celebration'];
    }
    return ['intro', 'learn', 'bubble', 'build', 'celebration'];
  }

  renderLesson(stage) {
    const lesson = this.activeLesson;
    const steps = this.getPhaseSteps();
    const currentIdx = steps.indexOf(this.lessonPhase === 'discovery' ? 'build' : this.lessonPhase);

    stage.innerHTML = `
      <div class="lesson-stage">
        <div class="top-bar">
          <button id="btn-hold-back" class="hold-back-btn" title="Tahan 1,5 detik untuk kembali ke peta">
            <div class="hold-fill" id="hold-fill"></div>
            <span>← Tahan Keluar</span>
          </button>

          <div class="progress-dots" aria-label="Progres sesi">
            ${steps
              .map(
                (_, idx) => `
              <div class="progress-dot ${idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : ''}"></div>`
              )
              .join('')}
          </div>

          <button id="btn-lesson-replay" class="icon-btn" title="Dengar suara lagi">🔊</button>
        </div>

        <div id="lesson-body" class="lesson-content"></div>
      </div>
    `;

    // Wire hold-1.5s back button (Ergonomics rule from user-flow.md)
    const holdBtn = stage.querySelector('#btn-hold-back');
    const holdFill = stage.querySelector('#hold-fill');
    let holdStart = null;
    let holdTimer = null;

    const cancelHold = () => {
      holdStart = null;
      clearInterval(holdTimer);
      holdFill.style.width = '0%';
    };

    holdBtn.addEventListener('pointerdown', () => {
      holdStart = Date.now();
      clearInterval(holdTimer);
      holdTimer = setInterval(() => {
        const pct = Math.min(100, ((Date.now() - holdStart) / 1400) * 100);
        holdFill.style.width = `${pct}%`;
        if (pct >= 100) {
          cancelHold();
          sound.playTap();
          this.go('home');
        }
      }, 30);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => holdBtn.addEventListener(ev, cancelHold));
    holdBtn.onclick = () => {
      this.showToast('Tahan tombol 1,5 detik untuk kembali ke peta');
    };

    const body = stage.querySelector('#lesson-body');
    const replayBtn = stage.querySelector('#btn-lesson-replay');

    if (this.lessonPhase === 'intro') this.renderLessonIntro(body, replayBtn);
    else if (this.lessonPhase === 'learn') this.renderLessonLearn(body, replayBtn);
    else if (this.lessonPhase === 'trace') this.renderLessonTrace(body, replayBtn);
    else if (this.lessonPhase === 'bubble') this.renderLessonBubble(body, replayBtn);
    else if (this.lessonPhase === 'build') this.renderLessonBuild(body, replayBtn);
    else if (this.lessonPhase === 'discovery') this.renderLessonDiscovery(body, replayBtn);
    else if (this.lessonPhase === 'celebration') this.renderLessonCelebration(body, replayBtn);
  }

  renderLessonIntro(body, replayBtn) {
    const lesson = this.activeLesson;
    body.innerHTML = `
      <div class="mascot-wrap pop-in">${mascotSVG(126)}</div>
      <h2 class="hero-title" style="font-size:1.9rem;">Bab ${lesson.id}: ${lesson.title}</h2>
      <div class="speech-bubble" style="text-align:center;">${lesson.introText}</div>
      <button id="btn-go-learn" class="btn btn-green btn-lg" style="margin-top:6px;">Ayo Main! ▶</button>
    `;
    sound.speak(lesson.introText);
    replayBtn.onclick = () => sound.speak(lesson.introText);

    body.querySelector('#btn-go-learn').onclick = () => {
      sound.playPop();
      this.lessonPhase = 'learn';
      this.render();
    };
  }

  renderLessonLearn(body, replayBtn) {
    const lesson = this.activeLesson;

    if (lesson.type === 'letters') {
      const prompt = 'Sentuh setiap huruf untuk mendengar bunyi dan benda temannya!';
      const allVisited = this.visitedLearn.size >= lesson.items.length;

      body.innerHTML = `
        <div class="speech-bubble" style="text-align:center;">${prompt}</div>
        <div class="sound-cards-grid">
          ${lesson.items
            .map(
              (item) => `
            <button class="sound-card ${this.visitedLearn.has(item.symbol) ? 'visited' : ''}" data-sym="${item.symbol}">
              <div class="big-char">${item.symbol}</div>
              <div class="anchor-emoji">${item.emoji}</div>
              <div class="anchor-word">${item.anchorWord}</div>
            </button>`
            )
            .join('')}
        </div>
        <button id="btn-next-trace" class="btn btn-lg ${allVisited ? 'btn-green' : 'btn-yellow'}" style="margin-top:6px;">
          ${allVisited ? 'Lanjut Jejak Huruf! ✏️' : `Sentuh Huruf (${this.visitedLearn.size}/${lesson.items.length}) • Lanjut ▶`}
        </button>
      `;

      if (this.visitedLearn.size === 0) sound.speak(prompt);
      replayBtn.onclick = () => sound.speak(prompt);

      body.querySelectorAll('[data-sym]').forEach((card) => {
        card.onclick = () => {
          const item = lesson.items.find((i) => i.symbol === card.dataset.sym);
          this.visitedLearn.add(item.symbol);
          sound.playPop();
          card.classList.add('visited', 'bounce-hit');
          sound.speak(`${item.spoken}! ${item.anchorWord}!`);
          setTimeout(() => this.render(), 450);
        };
      });

      body.querySelector('#btn-next-trace').onclick = () => {
        sound.playTap();
        this.traceIdx = 0;
        this.lessonPhase = 'trace';
        this.render();
      };
      return;
    }

    // Pulau 2: Animated Syllable Combiner
    const fam = lesson.syllableFamily;
    const prompt = `Sentuh setiap kotak untuk menggabungkan huruf "${fam.consonant}" dengan vokal!`;
    const allVisited = this.visitedLearn.size >= fam.combos.length;

    body.innerHTML = `
      <div class="speech-bubble" style="text-align:center;">${prompt}</div>
      <div class="combiner-stage">
        <div class="consonant-pillar">${fam.consonant}</div>
        <div style="font-size:2.4rem; font-weight:900; color:var(--primary);">+</div>
        <div class="combo-row">
          ${fam.combos
            .map(
              (c) => `
            <button class="combo-tile ${this.visitedLearn.has(c.text) ? 'visited' : ''}" data-combo="${c.text}">
              <span style="font-size:0.85rem; color:var(--ink-soft); font-weight:800;">${fam.consonant} + ${c.text[1]}</span>
              <span class="combo-text">${c.text}</span>
            </button>`
            )
            .join('')}
        </div>
      </div>
      <button id="btn-next-bubble" class="btn btn-lg ${allVisited ? 'btn-green' : 'btn-yellow'}" style="margin-top:8px;">
        ${allVisited ? 'Main Tangkap Gelembung! 🫧' : `Coba Semua Bunyi (${this.visitedLearn.size}/${fam.combos.length}) • Lanjut ▶`}
      </button>
    `;

    if (this.visitedLearn.size === 0) sound.speak(prompt);
    replayBtn.onclick = () => sound.speak(prompt);

    body.querySelectorAll('[data-combo]').forEach((tile) => {
      tile.onclick = () => {
        const combo = fam.combos.find((c) => c.text === tile.dataset.combo);
        this.visitedLearn.add(combo.text);
        sound.playPop();
        sound.speak(combo.spoken);
        tile.classList.add('visited', 'bounce-hit');
        setTimeout(() => this.render(), 380);
      };
    });

    body.querySelector('#btn-next-bubble').onclick = () => {
      sound.playTap();
      this.bubbleIdx = 0;
      this.bubbleWrongCount = 0;
      this.lessonPhase = 'bubble';
      this.render();
    };
  }

  renderLessonTrace(body, replayBtn) {
    const lesson = this.activeLesson;
    const letter = lesson.traceTargets[this.traceIdx];
    const item = lesson.items.find((i) => i.symbol === letter) || { spoken: letter, anchorWord: '' };
    const prompt = `Ayo ikuti garis huruf "${letter}" dengan jarimu!`;

    body.innerHTML = `
      <div class="speech-bubble" style="text-align:center;">
        ✏️ Jejak Ajaib (${this.traceIdx + 1}/${lesson.traceTargets.length}): Ikuti bentuk huruf <strong>"${letter}"</strong>!
      </div>
      <div class="tracing-layout">
        <div class="trace-canvas-box">
          <canvas id="trace-canvas" class="trace-canvas" width="300" height="260"></canvas>
          <div class="trace-meter"><div id="trace-fill" class="trace-meter-fill"></div></div>
        </div>
        <div style="display:flex; flex-direction:column; gap:12px; align-items:center;">
          <div style="font-size:3.6rem;">${item.emoji || '✨'}</div>
          <div style="font-weight:800; font-size:1.15rem; color:var(--ink-soft);">${item.anchorWord || ''}</div>
          <button id="btn-reset-trace" class="btn btn-soft btn-sm">🔄 Ulangi Garis</button>
          <button id="btn-skip-trace" class="btn btn-blue btn-sm">Lanjut ▶</button>
        </div>
      </div>
    `;

    sound.speak(prompt);
    replayBtn.onclick = () => sound.speak(prompt);

    const canvas = body.querySelector('#trace-canvas');
    const meterFill = body.querySelector('#trace-fill');

    const advanceTrace = () => {
      if (this.tracerInstance) {
        this.tracerInstance.destroy();
        this.tracerInstance = null;
      }
      if (this.traceIdx + 1 < lesson.traceTargets.length) {
        this.traceIdx++;
        this.render();
      } else {
        this.bubbleIdx = 0;
        this.bubbleWrongCount = 0;
        this.lessonPhase = 'bubble';
        this.render();
      }
    };

    this.tracerInstance = new LetterTracer(
      canvas,
      letter,
      (pct) => {
        meterFill.style.width = `${pct}%`;
      },
      () => {
        sound.playSuccess();
        this.recordMastery(letter, true);
        this.burstConfetti(18);
        sound.speak(`Wah hebat! Kamu berhasil menulis huruf ${item.spoken}!`, {
          onEnd: () => setTimeout(advanceTrace, 450),
        });
      }
    );

    body.querySelector('#btn-reset-trace').onclick = () => {
      sound.playTap();
      this.tracerInstance.reset();
    };
    body.querySelector('#btn-skip-trace').onclick = () => {
      sound.playTap();
      advanceTrace();
    };
  }

  renderLessonBubble(body, replayBtn) {
    const lesson = this.activeLesson;
    const round = lesson.bubbleRounds[this.bubbleIdx];
    const prompt = `Cari dan pecahkan gelembung "${round.target.toUpperCase()}"!`;
    const voicePrompt = `Cari gelembung ${round.spoken}!`;

    body.innerHTML = `
      <div style="display:flex; align-items:center; gap:14px;">
        ${mascotSVG(74)}
        <div class="speech-bubble">${prompt}</div>
      </div>
      <div style="font-weight:800; color:var(--ink-soft);">Tangkap Gelembung ${this.bubbleIdx + 1} / ${lesson.bubbleRounds.length}</div>
      <div class="bubble-arena">
        ${round.choices
          .map(
            (ch) => `
          <button class="bubble-btn ${this.bubbleWrongCount >= 2 && ch === round.target ? 'hint-glow' : ''}" data-bubble="${ch}">
            ${ch}
          </button>`
          )
          .join('')}
      </div>
    `;

    sound.speak(voicePrompt);
    replayBtn.onclick = () => sound.speak(voicePrompt);

    body.querySelectorAll('[data-bubble]').forEach((btn) => {
      btn.onclick = () => {
        const val = btn.dataset.bubble;
        if (val === round.target) {
          sound.playPop();
          sound.playSuccess();
          this.recordMastery(round.target, this.bubbleWrongCount === 0);
          btn.style.transform = 'scale(1.35)';
          btn.style.opacity = '0';
          this.burstConfetti(14);
          sound.speak(`Hebat! Itu ${round.target}!`);
          setTimeout(() => {
            if (this.bubbleIdx + 1 < lesson.bubbleRounds.length) {
              this.bubbleIdx++;
              this.bubbleWrongCount = 0;
              this.render();
            } else {
              this.buildIdx = 0;
              this.initBuildSlots();
              this.lessonPhase = 'build';
              this.render();
            }
          }, 750);
        } else {
          this.bubbleWrongCount++;
          this.mistakesInSession++;
          this.recordMastery(round.target, false);
          sound.playGentleOops();
          btn.classList.add('wiggle');
          sound.speak(`Itu ${val}. Yuk coba cari yang bunyinya ${round.spoken}!`);
          setTimeout(() => {
            btn.classList.remove('wiggle');
            if (this.bubbleWrongCount >= 2) this.render(); // Activates Smart Hint glow!
          }, 420);
        }
      };
    });
  }

  initBuildSlots() {
    const lesson = this.activeLesson;
    this.buildWrongCount = 0;
    if (lesson.type === 'letters') {
      const item = lesson.matchWords[this.buildIdx];
      this.buildSlots = item.parts.map((p, i) => (i === item.missingIndex ? null : p));
    } else {
      const item = lesson.buildWords[this.buildIdx];
      this.buildSlots = item.syllables.map(() => null);
    }
  }

  renderLessonBuild(body, replayBtn) {
    const lesson = this.activeLesson;
    const isLetterMode = lesson.type === 'letters';
    const list = isLetterMode ? lesson.matchWords : lesson.buildWords;
    const item = list[this.buildIdx];
    const expectedParts = isLetterMode ? item.parts : item.syllables;
    const nextSlotIdx = this.buildSlots.findIndex((s) => s === null);
    const expectedToken = expectedParts[nextSlotIdx];

    // Build candidate tile choices
    const rawChoices = isLetterMode
      ? item.choices
      : [...new Set([...item.syllables, ...item.distractors])];

    const prompt = isLetterMode
      ? `Lengkapi huruf awal untuk kata "${item.word.toUpperCase()}"! (Ketuk atau seret balok)`
      : `Rakit suku kata untuk membuat "${item.word.toUpperCase()}"! (Ketuk atau seret balok)`;
    const spokenPrompt = isLetterMode
      ? `Huruf apa di awal kata ${item.word}?`
      : `Yuk kita rakit kata ${item.word}! ${item.syllables.join(' ... ')}!`;

    body.innerHTML = `
      <div class="speech-bubble" style="text-align:center;">${prompt}</div>
      <div class="builder-visual">
        <div class="word-silhouette">${item.emoji}</div>
        <div class="slots-row">
          ${this.buildSlots
            .map((val, idx) => {
              const filled = val !== null;
              const active = idx === nextSlotIdx;
              return `
                ${idx > 0 ? '<span style="font-size:1.8rem; font-weight:900; color:#9FB0C2;">+</span>' : ''}
                <div class="word-slot ${filled ? 'filled' : ''} ${active ? 'active-slot' : ''}" data-slot="${idx}">
                  ${filled ? val : '?'}
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="tiles-tray">
          ${rawChoices
            .map(
              (choice) => `
            <button
              class="syllable-tile ${this.buildWrongCount >= 2 && choice === expectedToken ? 'hint-glow' : ''}"
              draggable="true"
              data-tile="${choice}"
            >
              ${choice}
            </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    if (this.buildSlots.every((s, i) => (isLetterMode ? i !== item.missingIndex || s === null : s === null)) && this.buildWrongCount === 0) {
      sound.speak(spokenPrompt);
    }
    replayBtn.onclick = () => sound.speak(spokenPrompt);

    const handlePlace = (token, tileEl) => {
      if (nextSlotIdx === -1) return;
      if (token === expectedToken) {
        sound.playPop();
        this.buildSlots[nextSlotIdx] = token;
        this.buildWrongCount = 0;
        this.recordMastery(token, true);

        // Check if word complete
        if (this.buildSlots.every((s) => s !== null)) {
          sound.playSuccess();
          this.unlockSticker(item.stickerId);
          this.currentDiscovery = {
            emoji: item.emoji,
            displayWord: expectedParts.join(' - ').toUpperCase(),
            word: item.word,
            fact: item.fact,
            isLast: this.buildIdx + 1 >= list.length,
          };
          this.lessonPhase = 'discovery';
          this.render();
        } else {
          sound.speak(token);
          this.render();
        }
      } else {
        this.buildWrongCount++;
        this.mistakesInSession++;
        this.recordMastery(expectedToken, false);
        sound.playGentleOops();
        if (tileEl) tileEl.classList.add('wiggle');
        sound.speak(`Itu ${token}. Coba dengar lagi: ${expectedToken}!`);
        setTimeout(() => {
          if (tileEl) tileEl.classList.remove('wiggle');
          if (this.buildWrongCount >= 2) this.render();
        }, 420);
      }
    };

    // Support BOTH Tap AND Drag-and-Drop!
    let draggedToken = null;
    body.querySelectorAll('[data-tile]').forEach((tile) => {
      tile.onclick = () => handlePlace(tile.dataset.tile, tile);
      tile.addEventListener('dragstart', () => {
        draggedToken = tile.dataset.tile;
      });
    });

    body.querySelectorAll('[data-slot]').forEach((slot) => {
      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        slot.classList.add('drag-over');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        if (draggedToken) handlePlace(draggedToken, null);
      });
    });
  }

  renderLessonDiscovery(body, replayBtn) {
    const d = this.currentDiscovery;
    const spoken = `Yeay! ${d.word}! ${d.fact}`;

    body.innerHTML = `
      <div class="discovery-card pop-in">
        <span class="discovery-tag">✨ Sekalian Belajar!</span>
        <div class="discovery-emoji">${d.emoji}</div>
        <div class="discovery-word">${d.displayWord}</div>
        <p class="discovery-fact">${d.fact}</p>
        <button id="btn-next-word" class="btn btn-green btn-lg" style="margin-top:8px;">
          ${d.isLast ? 'Buka Hadiah! 🎁' : 'Kata Berikutnya ▶'}
        </button>
      </div>
    `;

    this.burstConfetti(22);
    sound.speak(spoken);
    replayBtn.onclick = () => sound.speak(spoken);

    body.querySelector('#btn-next-word').onclick = () => {
      sound.playTap();
      if (d.isLast) {
        // Save lesson completion (always at least 1 star!)
        const stars = this.mistakesInSession <= 1 ? 3 : this.mistakesInSession <= 4 ? 2 : 1;
        const prev = this.state.completedLessons[this.activeLesson.id]?.stars || 0;
        this.state.completedLessons[this.activeLesson.id] = { stars: Math.max(prev, stars) };
        this.state.lastOfflineTip = this.activeLesson.offlineTip;
        this.unlockSticker(this.activeLesson.rewardSticker);
        this.save();
        this.giftOpened = false;
        this.lessonPhase = 'celebration';
        this.render();
      } else {
        this.buildIdx++;
        this.initBuildSlots();
        this.lessonPhase = 'build';
        this.render();
      }
    };
  }

  renderLessonCelebration(body, replayBtn) {
    const lesson = this.activeLesson;
    const stars = this.state.completedLessons[lesson.id]?.stars || 3;
    const reward = STICKER_CATALOG[lesson.rewardSticker] || STICKER_CATALOG.apel;

    if (!this.giftOpened) {
      body.innerHTML = `
        <div class="pop-in" style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:14px;">
          <div style="font-size:2.4rem; letter-spacing:8px;">${'⭐'.repeat(stars)}</div>
          <h2 class="hero-title">Hebat Sekali, ${this.state.profile.name || 'Penjelajah'}!</h2>
          <div class="speech-bubble">Kamu menyelesaikan Bab ${lesson.id}! Ketuk kotak hadiah untuk membuka stiker barumu!</div>
          <button id="btn-open-gift" class="gift-box" aria-label="Buka Kotak Hadiah">🎁</button>
        </div>
      `;
      sound.playFanfare();
      this.burstConfetti(42);
      const line = `Hebat sekali! Kamu mendapat ${stars} bintang! Ketuk kotak hadiah untuk melihat stiker barumu!`;
      sound.speak(line);
      replayBtn.onclick = () => sound.speak(line);

      body.querySelector('#btn-open-gift').onclick = () => {
        sound.playPop();
        sound.playFanfare();
        this.burstConfetti(45);
        this.giftOpened = true;
        this.render();
      };
      return;
    }

    body.innerHTML = `
      <div class="discovery-card pop-in">
        <span class="discovery-tag">🎉 Stiker Baru Terbuka!</span>
        <div class="discovery-emoji">${reward.emoji}</div>
        <div class="discovery-word">${reward.label}</div>
        <p class="discovery-fact">${reward.soundText}</p>
        <div style="display:flex; gap:12px; flex-wrap:wrap; justify-content:center; margin-top:8px;">
          <button id="btn-to-pulauku" class="btn btn-green">🏝️ Tempel di Pulauku</button>
          <button id="btn-to-map" class="btn btn-blue">🗺️ Kembali ke Peta</button>
        </div>
      </div>
    `;
    sound.speak(`Hore! Kamu mendapat stiker ${reward.word}!`);
    replayBtn.onclick = () => sound.speak(`Stiker ${reward.word}! ${reward.soundText}`);

    body.querySelector('#btn-to-pulauku').onclick = () => {
      sound.playTap();
      this.go('pulauku');
    };
    body.querySelector('#btn-to-map').onclick = () => {
      sound.playTap();
      this.go('home');
    };
  }

  /* ======================== 4. PULAUKU (STICKER SANDBOX) ======================== */
  renderPulauku(stage) {
    const allKeys = Object.keys(STICKER_CATALOG);

    stage.innerHTML = `
      <div class="lesson-stage" style="background:linear-gradient(180deg, #E3F6FF 0%, #FFFBF2 100%);">
        <div class="top-bar">
          <button id="btn-back-home" class="btn btn-soft btn-sm">← Kembali ke Peta</button>
          <h2 class="font-display" style="font-size:1.5rem;">🏝️ Pulauku</h2>
          <button id="btn-clear-stickers" class="btn btn-soft btn-sm">🧹 Rapikan</button>
        </div>

        <div id="sandbox-canvas" class="sandbox-canvas">
          <div class="sandbox-deco" style="left:10%; top:12%; font-size:3.2rem;">☀️</div>
          <div class="sandbox-deco" style="left:32%; top:16%; font-size:2.6rem;">☁️</div>
          <div class="sandbox-deco" style="left:75%; top:14%; font-size:2.9rem;">☁️</div>
          <div class="sandbox-deco" style="left:82%; top:46%; font-size:4.2rem;">🌴</div>
          <div class="sandbox-deco" style="left:8%; top:50%; font-size:3.6rem;">🌳</div>

          ${this.state.placedStickers
            .map((ps, idx) => {
              const info = STICKER_CATALOG[ps.id];
              if (!info) return '';
              return `
                <div class="placed-sticker" data-placed="${idx}" style="left:${ps.x}%; top:${ps.y}%;">
                  <span class="st-emoji">${info.emoji}</span>
                  <span class="st-label">${info.label}</span>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="sticker-tray">
          ${allKeys
            .map((key) => {
              const s = STICKER_CATALOG[key];
              const unlocked = this.state.unlockedStickers.includes(key);
              return `
                <button class="tray-sticker ${unlocked ? '' : 'locked'}" data-tray="${key}" ${unlocked ? '' : 'disabled'}>
                  <span style="font-size:1.7rem;">${unlocked ? s.emoji : '🔒'}</span>
                  <span>${unlocked ? s.label : 'Terkunci'}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    stage.querySelector('#btn-back-home').onclick = () => {
      sound.playTap();
      this.go('home');
    };

    stage.querySelector('#btn-clear-stickers').onclick = () => {
      sound.playTap();
      this.state.placedStickers = [];
      this.save();
      this.render();
    };

    // Tap tray sticker to place onto island
    stage.querySelectorAll('[data-tray]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.tray;
        const info = STICKER_CATALOG[id];
        const x = 18 + Math.round(Math.random() * 64);
        const y = 52 + Math.round(Math.random() * 34);
        this.state.placedStickers.push({ id, x, y });
        this.save();
        sound.playPop();
        sound.speak(`${info.word}! ${info.soundText}`);
        this.render();
      };
    });

    // Tap placed sticker to hear vocabulary & animate (disguised vocab review!)
    stage.querySelectorAll('[data-placed]').forEach((el) => {
      el.onclick = () => {
        const item = this.state.placedStickers[Number(el.dataset.placed)];
        const info = STICKER_CATALOG[item.id];
        sound.playPop();
        el.classList.add('bounce-hit');
        sound.speak(`${info.word}! ${info.soundText}`);
        this.showToast(`${info.emoji} ${info.label} — ${info.soundText}`);
        setTimeout(() => el.classList.remove('bounce-hit'), 400);
      };
    });
  }

  /* ======================== 5. BUKU CERITA INTERAKTIF ======================== */
  renderStory(stage) {
    const book = STORY_BOOK;
    const isQuiz = this.storyPage >= book.pages.length;

    stage.innerHTML = `
      <div class="lesson-stage" style="background:#FFF8EE;">
        <div class="top-bar">
          <button id="btn-story-back" class="btn btn-soft btn-sm">← Peta</button>
          <div style="text-align:center;">
            <strong class="font-display" style="font-size:1.25rem;">📖 ${book.title}</strong>
          </div>
          <div style="display:flex; gap:8px;">
            <button id="mode-auto" class="btn btn-sm ${this.storyMode === 'auto' ? 'btn-purple' : 'btn-soft'}">🔊 Bacakan</button>
            <button id="mode-self" class="btn btn-sm ${this.storyMode === 'self' ? 'btn-purple' : 'btn-soft'}">📖 Baca Sendiri</button>
          </div>
        </div>
        <div id="story-body" style="flex:1; display:flex; flex-direction:column;"></div>
      </div>
    `;

    stage.querySelector('#btn-story-back').onclick = () => {
      sound.playTap();
      this.go('home');
    };
    stage.querySelector('#mode-auto').onclick = () => {
      sound.playTap();
      this.storyMode = 'auto';
      this.render();
    };
    stage.querySelector('#mode-self').onclick = () => {
      sound.playTap();
      this.storyMode = 'self';
      this.render();
    };

    const body = stage.querySelector('#story-body');

    if (isQuiz) {
      const q = book.quiz;
      body.innerHTML = `
        <div class="lesson-content">
          <div class="mascot-wrap">${mascotSVG(96)}</div>
          <div class="speech-bubble" style="text-align:center;">${q.question}</div>
          <div class="tiles-tray" style="gap:18px; margin-top:6px;">
            ${q.options
              .map(
                (opt) => `
              <button class="sound-card" data-quiz="${opt.id}" style="width:155px;">
                <div style="font-size:3.5rem;">${opt.emoji}</div>
                <div class="anchor-word" style="font-size:1.15rem; margin-top:6px;">${opt.label}</div>
              </button>`
              )
              .join('')}
          </div>
          ${
            this.storyQuizDone
              ? `<button id="btn-finish-story" class="btn btn-green btn-lg pop-in" style="margin-top:8px;">Ambil Stiker Kue & Kembali 🧁</button>`
              : ''
          }
        </div>
      `;

      if (!this.storyQuizDone) sound.speak(q.spoken);

      body.querySelectorAll('[data-quiz]').forEach((btn) => {
        btn.onclick = () => {
          if (btn.dataset.quiz === q.correct) {
            sound.playSuccess();
            this.burstConfetti(34);
            this.unlockSticker(book.rewardSticker);
            this.storyQuizDone = true;
            sound.speak('Benar sekali! Kiko membawa susu! Kamu mendapat stiker kue untuk Pulaumu!');
            this.render();
          } else {
            sound.playGentleOops();
            btn.classList.add('wiggle');
            sound.speak('Hampir benar! Coba ingat lagi, apa yang bisa diminum ya?');
            setTimeout(() => btn.classList.remove('wiggle'), 350);
          }
        };
      });

      const finBtn = body.querySelector('#btn-finish-story');
      if (finBtn) {
        finBtn.onclick = () => {
          sound.playTap();
          this.go('pulauku');
        };
      }
      return;
    }

    const page = book.pages[this.storyPage];
    body.innerHTML = `
      <div class="story-scene" style="background:${page.bg};">
        <div style="position:absolute; top:12px; right:16px; background:rgba(255,255,255,0.85); padding:4px 12px; border-radius:99px; font-weight:800; font-size:0.85rem;">
          Halaman ${this.storyPage + 1} / ${book.pages.length} • Sentuh gambarnya!
        </div>
        ${page.sceneItems
          .map(
            (it, idx) => `
          <button class="scene-item" data-scene="${idx}" style="left:${it.x}%; top:${it.y}%; font-size:${it.size}px;">
            ${it.emoji}
          </button>`
          )
          .join('')}
      </div>

      <div class="story-text-box">
        <button id="btn-prev-page" class="icon-btn" ${this.storyPage === 0 ? 'disabled style="opacity:0.35;"' : ''}>◀</button>
        <div class="story-words">
          ${page.words
            .map(
              (w, idx) => `
            <button class="story-word-btn" data-word-idx="${idx}" title="Ketuk untuk dengar suku kata">
              ${w.text}
            </button>`
            )
            .join('')}
        </div>
        <button id="btn-next-page" class="icon-btn" style="background:var(--green); color:#fff;">▶</button>
      </div>
    `;

    // Interactive illustrations
    body.querySelectorAll('[data-scene]').forEach((btn) => {
      btn.onclick = () => {
        const it = page.sceneItems[Number(btn.dataset.scene)];
        sound.playPop();
        btn.classList.add('bounce-hit');
        this.showToast(`${it.emoji} ${it.label}`);
        sound.speak(it.label);
        setTimeout(() => btn.classList.remove('bounce-hit'), 400);
      };
    });

    // Tap word -> read syllable breakdown (great for self-reading mode!)
    const wordBtns = Array.from(body.querySelectorAll('[data-word-idx]'));
    wordBtns.forEach((btn, idx) => {
      btn.onclick = () => {
        const w = page.words[idx];
        wordBtns.forEach((b) => b.classList.remove('highlighted'));
        btn.classList.add('highlighted');
        sound.playTap();
        this.showToast(`Pemenggalan: ${w.syllables}`);
        sound.speak(`${w.syllables.replace(/-/g, ', ')} ... ${w.text}`);
      };
    });

    // Auto-read highlight sequence
    if (this.storyMode === 'auto') {
      const readNext = (idx) => {
        if (this.screen !== 'story' || idx >= page.words.length) return;
        wordBtns.forEach((b) => b.classList.remove('highlighted'));
        wordBtns[idx].classList.add('highlighted');
        sound.speak(page.words[idx].text, {
          rate: 0.88,
          onEnd: () => {
            this.storyAutoTimer = setTimeout(() => readNext(idx + 1), 160);
          },
        });
      };
      this.storyAutoTimer = setTimeout(() => readNext(0), 260);
    }

    body.querySelector('#btn-prev-page').onclick = () => {
      if (this.storyPage > 0) {
        sound.playTap();
        this.storyPage--;
        this.render();
      }
    };

    body.querySelector('#btn-next-page').onclick = () => {
      sound.playTap();
      this.storyPage++;
      this.render();
    };
  }

  /* ======================== 6. PARENTAL GATE & PARENT ZONE ======================== */
  renderParentGate(stage) {
    const { a, b } = this.gateMath;
    const answer = a + b;
    const choices = [answer, answer + 2, Math.max(1, answer - 1)].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="onboarding-body">
        <div class="setup-card" style="max-width:480px; text-align:center; align-items:center;">
          <div style="font-size:2.4rem;">🔒</div>
          <h2 class="font-display" style="font-size:1.6rem;">Area Khusus Orang Tua</h2>
          <p style="margin:0; color:var(--ink-soft);">Jawab pertanyaan berikut untuk masuk:</p>
          <div class="font-display" style="font-size:2.2rem; color:var(--ink);">${a} + ${b} = ?</div>
          <div style="display:flex; gap:12px; justify-content:center;">
            ${choices
              .map(
                (c) => `
              <button class="btn btn-blue" data-ans="${c}" style="min-width:74px;">${c}</button>`
              )
              .join('')}
          </div>
          <button id="btn-cancel-gate" class="btn btn-soft btn-sm" style="margin-top:6px;">Batal</button>
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-ans]').forEach((btn) => {
      btn.onclick = () => {
        if (Number(btn.dataset.ans) === answer) {
          sound.playTap();
          this.go(this.parentGateTarget);
        } else {
          sound.playGentleOops();
          this.showToast('Jawaban belum tepat, silakan coba lagi.');
        }
      };
    });

    stage.querySelector('#btn-cancel-gate').onclick = () => {
      sound.playTap();
      this.go('home');
    };
  }

  renderParentZone(stage) {
    const completedCount = Object.keys(this.state.completedLessons).length;
    const totalLessons = ISLANDS.reduce((acc, i) => acc + i.lessons.length, 0);
    const good = this.state.mastery.good;
    const practice = this.state.mastery.practice;

    stage.innerHTML = `
      <div class="lesson-stage" style="background:#F5F8FB;">
        <div class="top-bar" style="background:#fff; border-bottom:2px solid #E7EEF5;">
          <button id="btn-exit-parent" class="btn btn-soft btn-sm">← Kembali ke Anak</button>
          <h2 class="font-display" style="font-size:1.4rem;">👨‍👩‍👧 Parent Zone</h2>
          <button id="btn-reset-demo" class="btn btn-soft btn-sm" style="color:var(--coral-dark);">Reset Data</button>
        </div>

        <div class="parent-stage">
          <div class="parent-grid">
            <div class="parent-card">
              <h3 class="font-display">📊 Ringkasan Progres (${this.state.profile.name || 'Anak'})</h3>
              <div style="font-weight:800; color:var(--green-dark); font-size:1.1rem;">
                ${completedCount} / ${totalLessons} Bab MVP Selesai • ${this.state.unlockedStickers.length} Stiker Terbuka
              </div>
              <div>
                <span class="field-label">Sudah Lancar:</span>
                <div class="tag-list">
                  ${
                    good.length
                      ? good.map((g) => `<span class="tag-pill tag-good">${g}</span>`).join('')
                      : '<span style="color:var(--ink-soft); font-size:0.9rem;">Belum ada data — mulai 1 sesi dulu ya!</span>'
                  }
                </div>
              </div>
              <div>
                <span class="field-label">Perlu Latihan Lagi:</span>
                <div class="tag-list">
                  ${
                    practice.length
                      ? practice.map((p) => `<span class="tag-pill tag-practice">${p}</span>`).join('')
                      : '<span style="color:var(--ink-soft); font-size:0.9rem;">Bagus! Belum ada pola yang sering salah.</span>'
                  }
                </div>
              </div>
            </div>

            <div class="parent-card">
              <h3 class="font-display">🏡 Tips Aktivitas Offline di Rumah</h3>
              <p style="margin:0; line-height:1.55; color:var(--ink); font-weight:600;">
                ${this.state.lastOfflineTip}
              </p>
              <span style="font-size:0.85rem; color:var(--ink-soft);">Tips otomatis menyesuaikan bab terakhir yang dimainkan anak.</span>
            </div>

            <div class="parent-card">
              <h3 class="font-display">⏱️ Batas Waktu Layar (Screen-Time)</h3>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${[10, 15, 20, 30]
                  .map(
                    (min) => `
                  <button class="btn btn-sm ${this.state.screenTimeLimit === min ? 'btn-blue' : 'btn-soft'}" data-limit="${min}">
                    ${min} mnt
                  </button>`
                  )
                  .join('')}
              </div>
              <p style="margin:4px 0 0; font-size:0.88rem; color:var(--ink-soft);">
                Saat waktu habis, Kiko akan mengajak tidur dengan lembut agar anak berhenti tanpa tantrum.
              </p>
              <button id="btn-demo-night" class="btn btn-purple btn-sm" style="align-self:flex-start; margin-top:4px;">
                🌙 Pratinjau Mode Tidur Kiko
              </button>
            </div>

            <div class="parent-card">
              <h3 class="font-display">🧭 Pilih Pulau Awal Manual</h3>
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                ${ISLANDS.map(
                  (isl) => `
                  <button class="btn btn-sm ${this.state.activeIslandId === isl.id ? 'btn-green' : 'btn-soft'}" data-jump="${isl.id}">
                    Pulau ${isl.number}
                  </button>`
                ).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    stage.querySelector('#btn-exit-parent').onclick = () => {
      sound.playTap();
      this.go('home');
    };

    stage.querySelectorAll('[data-limit]').forEach((btn) => {
      btn.onclick = () => {
        sound.playTap();
        this.state.screenTimeLimit = Number(btn.dataset.limit);
        this.save();
        this.showToast(`Batas harian diatur ke ${this.state.screenTimeLimit} menit`);
        this.render();
      };
    });

    stage.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.onclick = () => {
        sound.playTap();
        this.state.activeIslandId = btn.dataset.jump;
        this.save();
        this.go('home');
      };
    });

    stage.querySelector('#btn-demo-night').onclick = () => {
      sound.playLullaby();
      this.go('night');
    };

    stage.querySelector('#btn-reset-demo').onclick = () => {
      localStorage.removeItem(STORAGE_KEY);
      this.state = defaultState();
      this.onboardingStep = 'welcome';
      this.showToast('Data prototipe direset!');
      this.go('onboarding');
    };
  }

  /* ======================== 7. GENTLE SCREEN-TIME NIGHT EXIT ======================== */
  renderNightExit(stage) {
    stage.innerHTML = `
      <div class="night-stage">
        <div style="font-size:2.4rem; letter-spacing:14px;">✨ 🌙 ✨</div>
        <div class="mascot-wrap">${mascotSVG(130, true)}</div>
        <h2 class="hero-title" style="color:#FFF8E6;">Huaam... Kiko Sudah Ngantuk</h2>
        <p style="max-width:500px; font-size:1.12rem; line-height:1.55; color:#D8E8F8; margin:0;">
          Terima kasih sudah bermain dan belajar hebat hari ini, <strong>${this.state.profile.name || 'Penjelajah'}</strong>!
          Yuk istirahat dulu, besok kita lanjutkan petualangan di Pulau Kata lagi ya!
        </p>
        <button id="btn-wake-parent" class="parent-btn" style="margin-top:16px; background:rgba(255,255,255,0.14); color:#fff; border-color:rgba(255,255,255,0.3);">
          🔒 Buka Kunci (Orang Tua)
        </button>
      </div>
    `;
    sound.speak('Huaam... Kiko sudah ngantuk nih. Hebat sekali belajarnya hari ini! Kita main lagi besok ya!');

    stage.querySelector('#btn-wake-parent').onclick = () => {
      sound.playTap();
      this.parentGateTarget = 'home';
      this.gateMath = { a: 3, b: 5 };
      this.go('parent-gate');
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PulauKataApp();
});
