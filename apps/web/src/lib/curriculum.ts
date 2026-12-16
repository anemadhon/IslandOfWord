// Structured Curriculum & Content Data for IslandOfWord (Pulau Kata)
// Official Mascot: Tutu (Anak Kura-Kura Pulau)

export interface AvatarOption {
  id: string;
  emoji: string;
  name: string;
  bg: string;
}

export interface StickerItem {
  id: string;
  label: string;
  word: string;
  emoji: string;
  soundText: string;
  fact: string;
}

export interface LetterTarget {
  symbol: string;
  spoken: string;
  anchorWord: string;
  emoji: string;
  fact: string;
}

export interface BubbleRound {
  target: string;
  spoken: string;
  choices: string[];
}

export interface MatchWordItem {
  word: string;
  parts: string[];
  missingIndex: number;
  choices: string[];
  emoji: string;
  fact: string;
  stickerId: string;
}

export interface BuildWordItem {
  word: string;
  syllables: string[];
  distractors: string[];
  emoji: string;
  fact: string;
  stickerId: string;
}

export interface SyllableFamily {
  consonant: string;
  vowels: string[];
  combos: { text: string; spoken: string }[];
}

export interface LessonBase {
  id: string;
  islandId: string;
  islandNumber: number;
  title: string;
  shortLabel: string;
  icon: string;
  introText: string;
  offlineTip: string;
  rewardSticker: string;
}

export interface LetterLesson extends LessonBase {
  type: 'letters';
  items: LetterTarget[];
  traceTargets: string[];
  bubbleRounds: BubbleRound[];
  matchWords: MatchWordItem[];
}

export interface SyllableLesson extends LessonBase {
  type: 'syllables';
  syllableFamily: SyllableFamily;
  bubbleRounds: BubbleRound[];
  buildWords: BuildWordItem[];
}

export type Lesson = LetterLesson | SyllableLesson;

export interface Island {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  ageRange: string;
  themeColor: string;
  lessons: Lesson[];
}

export interface PlacementQuestion {
  levelTarget: string;
  prompt: string;
  spoken: string;
  target: string;
  options: { value: string; display: string }[];
}

export interface StorySceneItem {
  emoji: string;
  label: string;
  x: number;
  y: number;
  size: number;
}

export interface StoryPage {
  bg: string;
  sceneItems: StorySceneItem[];
  words: { text: string; syllables: string }[];
}

export interface StoryBook {
  id: string;
  title: string;
  subtitle: string;
  rewardSticker: string;
  pages: StoryPage[];
  quiz: {
    question: string;
    spoken: string;
    correct: string;
    options: { id: string; emoji: string; label: string }[];
  };
}

export const AVATARS: AvatarOption[] = [
  { id: 'turtle', emoji: '🐢', name: 'Kura-Kura', bg: '#DCFCE7' },
  { id: 'cat', emoji: '🐱', name: 'Kucing', bg: '#FCE7F3' },
  { id: 'panda', emoji: '🐼', name: 'Panda', bg: '#E0F2FE' },
  { id: 'fox', emoji: '🦊', name: 'Rubah', bg: '#FFEDD5' },
];

export const STICKER_CATALOG: Record<string, StickerItem> = {
  apel: {
    id: 'apel',
    label: 'A-PEL',
    word: 'apel',
    emoji: '🍎',
    soundText: 'Apel! Buah renyah penuh vitamin.',
    fact: 'Apel mengandung vitamin dan serat yang baik untuk perut kita!',
  },
  ikan: {
    id: 'ikan',
    label: 'I-KAN',
    word: 'ikan',
    emoji: '🐠',
    soundText: 'Ikan! Berenang lincah di laut biru.',
    fact: 'Ikan bernapas di dalam air menggunakan insang!',
  },
  sapi: {
    id: 'sapi',
    label: 'SA-PI',
    word: 'sapi',
    emoji: '🐄',
    soundText: 'Moo! Sapi makan rumput segar.',
    fact: 'Sapi makan rumput segar dan menghasilkan susu yang bikin tulang kuat!',
  },
  susu: {
    id: 'susu',
    label: 'SU-SU',
    word: 'susu',
    emoji: '🥛',
    soundText: 'Susu! Segar dan menyehatkan.',
    fact: 'Minum susu membantu tulang dan gigi tumbuh kuat!',
  },
  buku: {
    id: 'buku',
    label: 'BU-KU',
    word: 'buku',
    emoji: '📘',
    soundText: 'Buku! Jendela dunia penuh cerita seru.',
    fact: 'Membaca buku membuat kita tahu banyak hal baru di dunia!',
  },
  bola: {
    id: 'bola',
    label: 'BO-LA',
    word: 'bola',
    emoji: '⚽',
    soundText: 'Boing! Bola memantul tinggi.',
    fact: 'Bola berbentuk bulat sehingga mudah menggelinding dan memantul!',
  },
  kuda: {
    id: 'kuda',
    label: 'KU-DA',
    word: 'kuda',
    emoji: '🐴',
    soundText: 'Hiii! Kuda berlari sangat cepat.',
    fact: 'Kuda adalah hewan yang kuat dan bisa berlari sangat cepat!',
  },
  topi: {
    id: 'topi',
    label: 'TO-PI',
    word: 'topi',
    emoji: '👒',
    soundText: 'Topi! Melindungi kepala dari panas.',
    fact: 'Memakai topi melindungi kepala dan mata kita dari terik matahari!',
  },
  kue: {
    id: 'kue',
    label: 'KU-E',
    word: 'kue',
    emoji: '🧁',
    soundText: 'Kue! Manis sekali saat dibagi bersama teman.',
    fact: 'Berbagi makanan dengan teman membuat suasana jadi makin ceria!',
  },
};

export const ISLANDS: Island[] = [
  {
    id: 'pulau-1',
    number: 1,
    title: 'Pulau 1: Bunyi & Huruf',
    shortTitle: 'Bunyi & Huruf',
    subtitle: 'Usia 3–4 Tahun • Kenal Vokal & Konsonan',
    ageRange: '3-4',
    themeColor: '#22C55E',
    lessons: [
      {
        id: '1.1',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Vokal Ajaib',
        shortLabel: 'a i u e o',
        icon: '🍎',
        introText:
          'Halo penjelajah cilik! Aku Tutu. Pulau kita masih sepi nih. Yuk kenalan dengan lima huruf vokal ajaib supaya buah dan hewan di sini bangun lagi!',
        offlineTip:
          'Ajak anak menunjuk benda di rumah yang diawali bunyi A, I, U, E, atau O (misalnya: apel, ibu, uang, ember, obat).',
        rewardSticker: 'apel',
        type: 'letters',
        items: [
          { symbol: 'a', spoken: 'a', anchorWord: 'apel', emoji: '🍎', fact: 'Apel berwarna merah atau hijau, rasanya manis dan renyah!' },
          { symbol: 'i', spoken: 'i', anchorWord: 'ikan', emoji: '🐠', fact: 'Ikan berenang di air dan bernapas dengan insang!' },
          { symbol: 'u', spoken: 'u', anchorWord: 'ular', emoji: '🐍', fact: 'Ular tidak punya kaki, ia bergerak dengan melata!' },
          { symbol: 'e', spoken: 'e', anchorWord: 'ember', emoji: '🪣', fact: 'Ember dipakai untuk menampung air bersih!' },
          { symbol: 'o', spoken: 'o', anchorWord: 'obat', emoji: '💊', fact: 'Obat membantu tubuh cepat pulih saat sakit, diminum sesuai anjuran dokter ya!' },
        ],
        traceTargets: ['a', 'i', 'o'],
        bubbleRounds: [
          { target: 'a', spoken: 'a', choices: ['a', 'i', 'u', 'o'] },
          { target: 'i', spoken: 'i', choices: ['e', 'i', 'a', 'u'] },
          { target: 'u', spoken: 'u', choices: ['o', 'a', 'u', 'e'] },
          { target: 'o', spoken: 'o', choices: ['i', 'o', 'e', 'a'] },
        ],
        matchWords: [
          {
            word: 'apel',
            parts: ['a', 'pel'],
            missingIndex: 0,
            choices: ['a', 'i', 'u'],
            emoji: '🍎',
            fact: 'Apel kaya vitamin dan serat yang baik untuk tubuh kita!',
            stickerId: 'apel',
          },
          {
            word: 'ikan',
            parts: ['i', 'kan'],
            missingIndex: 0,
            choices: ['o', 'i', 'e'],
            emoji: '🐠',
            fact: 'Ikan bisa berenang cepat menggunakan sirip dan ekornya!',
            stickerId: 'ikan',
          },
        ],
      },
      {
        id: '1.2',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Konsonan Ramah',
        shortLabel: 'm b p s k',
        icon: '🐄',
        introText:
          'Hebat! Sekarang Tutu ajak kamu kenalan dengan lima huruf konsonan ramah: m, b, p, s, dan k. Huruf-huruf ini bisa membangunkan teman hewan kita!',
        offlineTip:
          'Saat sarapan, main tebak bunyi awal bersama anak: "Susu mulai dari huruf apa ya? Sss... S!"',
        rewardSticker: 'ikan',
        type: 'letters',
        items: [
          { symbol: 'm', spoken: 'em', anchorWord: 'mama', emoji: '👩', fact: 'Mama selalu menyayangi dan menemani kita belajar!' },
          { symbol: 'b', spoken: 'be', anchorWord: 'bola', emoji: '⚽', fact: 'Bola bulat seru dimainkan bersama teman-teman!' },
          { symbol: 'p', spoken: 'pe', anchorWord: 'pisang', emoji: '🍌', fact: 'Pisang rasanya manis dan memberi energi alami untuk bermain!' },
          { symbol: 's', spoken: 'es', anchorWord: 'sapi', emoji: '🐄', fact: 'Moo! Sapi makan rumput segar dan menghasilkan susu!' },
          { symbol: 'k', spoken: 'ka', anchorWord: 'kucing', emoji: '🐱', fact: 'Kucing suka mengeong lembut dan punya kumis peka!' },
        ],
        traceTargets: ['m', 's', 'b'],
        bubbleRounds: [
          { target: 'm', spoken: 'em, seperti mama', choices: ['m', 'b', 's', 'k'] },
          { target: 's', spoken: 'es, seperti sapi', choices: ['p', 's', 'm', 'b'] },
          { target: 'b', spoken: 'be, seperti bola', choices: ['k', 'p', 'b', 's'] },
          { target: 'k', spoken: 'ka, seperti kucing', choices: ['m', 'k', 's', 'p'] },
        ],
        matchWords: [
          {
            word: 'sapi',
            parts: ['s', 'api'],
            missingIndex: 0,
            choices: ['s', 'm', 'k'],
            emoji: '🐄',
            fact: 'Moo! Sapi suka makan rumput hijau yang segar!',
            stickerId: 'sapi',
          },
          {
            word: 'buku',
            parts: ['b', 'uku'],
            missingIndex: 0,
            choices: ['p', 'b', 's'],
            emoji: '📘',
            fact: 'Membaca buku membuat imajinasi kita makin luas!',
            stickerId: 'buku',
          },
        ],
      },
    ],
  },
  {
    id: 'pulau-2',
    number: 2,
    title: 'Pulau 2: Suku Kata Terbuka',
    shortTitle: 'Suku Kata',
    subtitle: 'Usia 4–5 Tahun • Rakit Suku Kata Jadi Kata Nyata',
    ageRange: '4-5',
    themeColor: '#FB923C',
    lessons: [
      {
        id: '2.1',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Peternakan Susu',
        shortLabel: 'sa-si-su & bu-ku',
        icon: '🥛',
        introText:
          'Botol susu di peternakan Tutu sedang kosong! Yuk gabungkan suku kata untuk memunculkan susu, sapi, dan buku cerita!',
        offlineTip:
          'Tulis suku kata SA, PI, SU, BU, KU di kertas kecil lalu ajak anak menyusunnya di meja makan sambil melafalkannya.',
        rewardSticker: 'sapi',
        type: 'syllables',
        syllableFamily: {
          consonant: 's',
          vowels: ['a', 'i', 'u', 'e', 'o'],
          combos: [
            { text: 'sa', spoken: 'sa' },
            { text: 'si', spoken: 'si' },
            { text: 'su', spoken: 'su' },
            { text: 'se', spoken: 'se' },
            { text: 'so', spoken: 'so' },
          ],
        },
        bubbleRounds: [
          { target: 'su', spoken: 'su', choices: ['sa', 'su', 'ba', 'ma'] },
          { target: 'sa', spoken: 'sa', choices: ['pi', 'ku', 'sa', 'su'] },
          { target: 'bu', spoken: 'bu', choices: ['bu', 'sa', 'pi', 'ko'] },
          { target: 'pi', spoken: 'pi', choices: ['ma', 'su', 'pi', 'ku'] },
        ],
        buildWords: [
          {
            word: 'susu',
            syllables: ['su', 'su'],
            distractors: ['ma', 'ba'],
            emoji: '🥛',
            fact: 'Minum susu membantu tulang dan gigi tumbuh kuat dan sehat!',
            stickerId: 'susu',
          },
          {
            word: 'sapi',
            syllables: ['sa', 'pi'],
            distractors: ['bu', 'ko'],
            emoji: '🐄',
            fact: 'Moo! Sapi makan rumput hijau di padang rumput luas!',
            stickerId: 'sapi',
          },
          {
            word: 'buku',
            syllables: ['bu', 'ku'],
            distractors: ['sa', 'pi'],
            emoji: '📘',
            fact: 'Buku membuka jendela dunia penuh cerita petualangan seru!',
            stickerId: 'buku',
          },
        ],
      },
      {
        id: '2.2',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Taman Bola & Kuda',
        shortLabel: 'bo-la, ku-da, to-pi',
        icon: '⚽',
        introText:
          'Wah, kita sampai di Taman Bermain bersama Tutu! Yuk gabungkan suku kata untuk merakit bola, kuda, dan topi!',
        offlineTip:
          'Sebutkan benda sambil bertepuk tangan per suku kata: BO (tepuk) - LA (tepuk)!',
        rewardSticker: 'bola',
        type: 'syllables',
        syllableFamily: {
          consonant: 'b',
          vowels: ['a', 'i', 'u', 'e', 'o'],
          combos: [
            { text: 'ba', spoken: 'ba' },
            { text: 'bi', spoken: 'bi' },
            { text: 'bu', spoken: 'bu' },
            { text: 'be', spoken: 'be' },
            { text: 'bo', spoken: 'bo' },
          ],
        },
        bubbleRounds: [
          { target: 'bo', spoken: 'bo', choices: ['bo', 'la', 'ku', 'da'] },
          { target: 'la', spoken: 'la', choices: ['to', 'la', 'pi', 'ba'] },
          { target: 'ku', spoken: 'ku', choices: ['da', 'bo', 'ku', 'to'] },
          { target: 'to', spoken: 'to', choices: ['to', 'la', 'da', 'bi'] },
        ],
        buildWords: [
          {
            word: 'bola',
            syllables: ['bo', 'la'],
            distractors: ['ku', 'pi'],
            emoji: '⚽',
            fact: 'Bola berbentuk bulat sehingga mudah menggelinding dan memantul!',
            stickerId: 'bola',
          },
          {
            word: 'kuda',
            syllables: ['ku', 'da'],
            distractors: ['bo', 'to'],
            emoji: '🐴',
            fact: 'Hiii! Kuda punya kaki kuat dan bisa berlari sangat kencang!',
            stickerId: 'kuda',
          },
          {
            word: 'topi',
            syllables: ['to', 'pi'],
            distractors: ['la', 'da'],
            emoji: '👒',
            fact: 'Topi melindungi kepala dan wajah dari panas sinar matahari!',
            stickerId: 'topi',
          },
        ],
      },
    ],
  },
];

export const ALL_LESSONS: Lesson[] = ISLANDS.flatMap((isl) => isl.lessons);

export function getLessonById(lessonId: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === lessonId);
}

export function getLessonIndex(lessonId: string): number {
  return ALL_LESSONS.findIndex((l) => l.id === lessonId);
}

export function getPrerequisiteLesson(lessonId: string): Lesson | undefined {
  const idx = getLessonIndex(lessonId);
  if (idx <= 0) return undefined;
  return ALL_LESSONS[idx - 1];
}

export function getNextLesson(lessonId: string): Lesson | undefined {
  const idx = getLessonIndex(lessonId);
  if (idx < 0 || idx + 1 >= ALL_LESSONS.length) return undefined;
  return ALL_LESSONS[idx + 1];
}

export function isLessonUnlocked(
  lessonId: string,
  completedLessons: Record<string, { stars: number }>
): boolean {
  const idx = getLessonIndex(lessonId);
  if (idx <= 0) return idx === 0;
  const prev = ALL_LESSONS[idx - 1];
  return Boolean(completedLessons[prev.id]);
}

export function isIslandUnlocked(
  islandId: string,
  completedLessons: Record<string, { stars: number }>
): boolean {
  const firstLesson = ALL_LESSONS.find((l) => l.islandId === islandId);
  if (!firstLesson) return false;
  return isLessonUnlocked(firstLesson.id, completedLessons);
}

export function getCurrentActiveLesson(
  completedLessons: Record<string, { stars: number }>
): Lesson {
  return (
    ALL_LESSONS.find((l) => !completedLessons[l.id] && isLessonUnlocked(l.id, completedLessons)) ||
    ALL_LESSONS[ALL_LESSONS.length - 1]
  );
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    levelTarget: 'pulau-1',
    prompt: 'Sentuh huruf a!',
    spoken: 'Yuk coba dulu! Sentuh huruf a!',
    target: 'a',
    options: [
      { value: 'a', display: 'a' },
      { value: 'i', display: 'i' },
      { value: 'o', display: 'o' },
    ],
  },
  {
    levelTarget: 'pulau-2',
    prompt: 'Mana kata bo-la?',
    spoken: 'Hebat! Sekarang, mana tulisan bo la?',
    target: 'bo-la',
    options: [
      { value: 'sa-pi', display: 'sa-pi' },
      { value: 'bo-la', display: 'bo-la' },
      { value: 'ku-da', display: 'ku-da' },
    ],
  },
  {
    levelTarget: 'pulau-2-adv',
    prompt: 'Mana kata su-su?',
    spoken: 'Satu lagi ya! Mana tulisan su su?',
    target: 'su-su',
    options: [
      { value: 'su-su', display: 'su-su' },
      { value: 'bu-ku', display: 'bu-ku' },
      { value: 'to-pi', display: 'to-pi' },
    ],
  },
];

export const STORY_BOOK: StoryBook = {
  id: 'cerita-tutu-susu',
  title: 'Tutu Berbagi Susu & Kue',
  subtitle: 'Cerita Interaktif • Pulau 2',
  rewardSticker: 'kue',
  pages: [
    {
      bg: 'linear-gradient(180deg, #FEF08A 0%, #DCFCE7 100%)',
      sceneItems: [
        { emoji: '☀️', label: 'Matahari pagi bersinar hangat di Pulau Kata!', x: 18, y: 20, size: 58 },
        { emoji: '🐢', label: 'Halo! Aku Tutu, yuk baca cerita bersama!', x: 48, y: 50, size: 78 },
        { emoji: '🥛', label: 'Susu segar hangat dari peternakan!', x: 76, y: 56, size: 58 },
      ],
      words: [
        { text: 'Pagi', syllables: 'pa - gi' },
        { text: 'ini', syllables: 'i - ni' },
        { text: 'Tutu', syllables: 'tu - tu' },
        { text: 'bawa', syllables: 'ba - wa' },
        { text: 'susu.', syllables: 'su - su' },
      ],
    },
    {
      bg: 'linear-gradient(180deg, #BAE6FD 0%, #BBF7D0 100%)',
      sceneItems: [
        { emoji: '🐄', label: 'Moo! Sapi menyapa Tutu dengan ceria di taman.', x: 24, y: 50, size: 78 },
        { emoji: '⚽', label: 'Boing! Bola memantul di atas rumput hijau.', x: 54, y: 62, size: 58 },
        { emoji: '🧁', label: 'Kue manis buatan Tutu untuk dibagi bersama!', x: 78, y: 48, size: 62 },
      ],
      words: [
        { text: 'Sapi', syllables: 'sa - pi' },
        { text: 'suka', syllables: 'su - ka' },
        { text: 'main', syllables: 'ma - in' },
        { text: 'bola', syllables: 'bo - la' },
        { text: 'dan', syllables: 'dan' },
        { text: 'kue.', syllables: 'ku - e' },
      ],
    },
    {
      bg: 'linear-gradient(180deg, #FBCFE8 0%, #DCFCE7 100%)',
      sceneItems: [
        { emoji: '🐢', label: 'Tutu senang sekali bisa berbagi!', x: 34, y: 52, size: 76 },
        { emoji: '🧁', label: 'Nyam nyam, terima kasih Tutu!', x: 52, y: 60, size: 54 },
        { emoji: '🐄', label: 'Moo! Berbagi dengan teman bikin hati gembira!', x: 70, y: 50, size: 76 },
      ],
      words: [
        { text: 'Tutu', syllables: 'tu - tu' },
        { text: 'dan', syllables: 'dan' },
        { text: 'Sapi', syllables: 'sa - pi' },
        { text: 'hati', syllables: 'ha - ti' },
        { text: 'ceria!', syllables: 'ce - ri - a' },
      ],
    },
  ],
  quiz: {
    question: 'Tadi Tutu membawa minuman apa untuk Sapi?',
    spoken: 'Hebat! Sekarang tebak ya: tadi Tutu membawa minuman apa untuk Sapi?',
    correct: 'susu',
    options: [
      { id: 'susu', emoji: '🥛', label: 'Susu' },
      { id: 'bola', emoji: '⚽', label: 'Bola' },
      { id: 'topi', emoji: '👒', label: 'Topi' },
    ],
  },
};
