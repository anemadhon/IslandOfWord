// Structured 4-Island / 20-Lesson Curriculum & Multi-Storybook Data for IslandOfWord (Pulau Kata)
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
  prompt?: string;
  combos: { text: string; spoken: string; label?: string }[];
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
  /** When true (Bab 1.7), cards & bubbles focus on matching uppercase <-> lowercase pairs */
  isCapitalPairs?: boolean;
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
  sentenceEn?: string;
}

export interface StoryBook {
  id: string;
  islandNumber?: number;
  coverEmoji?: string;
  title: string;
  titleEn?: string;
  subtitle: string;
  subtitleEn?: string;
  rewardSticker: string;
  pages: StoryPage[];
  quiz: {
    question: string;
    questionEn?: string;
    spoken: string;
    spokenEn?: string;
    correct: string;
    options: { id: string; emoji: string; label: string; labelEn?: string }[];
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
  domba: {
    id: 'domba',
    label: 'DOM-BA',
    word: 'domba',
    emoji: '🐑',
    soundText: 'Mbek! Domba punya bulu tebal dan lembut.',
    fact: 'Bulu domba bisa dipintal menjadi benang wol yang hangat!',
  },
  gajah: {
    id: 'gajah',
    label: 'GA-JAH',
    word: 'gajah',
    emoji: '🐘',
    soundText: 'Gajah! Punya belalai panjang dan telinga lebar.',
    fact: 'Gajah memakai belalainya untuk mengambil makanan dan menyemprot air!',
  },
  harimau: {
    id: 'harimau',
    label: 'HA-RI-MAU',
    word: 'harimau',
    emoji: '🐯',
    soundText: 'Aum! Harimau punya loreng yang gagah.',
    fact: 'Setiap harimau punya pola loreng unik seperti sidik jari manusia!',
  },
  zebra: {
    id: 'zebra',
    label: 'ZE-BRA',
    word: 'zebra',
    emoji: '🦓',
    soundText: 'Zebra! Hewan bergaris hitam dan putih.',
    fact: 'Garis hitam putih zebra membantu menyamarkan diri di padang rumput!',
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
  roti: {
    id: 'roti',
    label: 'RO-TI',
    word: 'roti',
    emoji: '🍞',
    soundText: 'Roti! Harum dan mengenyangkan.',
    fact: 'Roti terbuat dari gandum yang memberi tenaga untuk belajar dan bermain!',
  },
  yoyo: {
    id: 'yoyo',
    label: 'YO-YO',
    word: 'yoyo',
    emoji: '🪀',
    soundText: 'Yoyo! Naik turun mengikuti tali.',
    fact: 'Main yoyo melatih ketangkasan tangan dan fokus mata!',
  },
  sepeda: {
    id: 'sepeda',
    label: 'SE-PE-DA',
    word: 'sepeda',
    emoji: '🚲',
    soundText: 'Kring kring! Sepeda melaju di taman.',
    fact: 'Bersepeda membuat kaki kuat dan udara tetap bersih!',
  },
  awan: {
    id: 'awan',
    label: 'A-WAN',
    word: 'awan',
    emoji: '☁️',
    soundText: 'Awan! Melayang lembut di langit biru.',
    fact: 'Awan terbentuk dari titik-titik air halus yang berkumpul di langit!',
  },
  katak: {
    id: 'katak',
    label: 'KA-TAK',
    word: 'katak',
    emoji: '🐸',
    soundText: 'Krok krok! Katak melompat sangat jauh.',
    fact: 'Katak bisa hidup di air dan di darat dengan kaki belakang yang kuat!',
  },
  panda: {
    id: 'panda',
    label: 'PAN-DA',
    word: 'panda',
    emoji: '🐼',
    soundText: 'Panda! Gemas dan suka makan bambu.',
    fact: 'Panda berbulu hitam putih dan makanan kesukaannya adalah daun bambu!',
  },
  pelangi: {
    id: 'pelangi',
    label: 'PE-LA-NGI',
    word: 'pelangi',
    emoji: '🌈',
    soundText: 'Pelangi! Tujuh warna indah di langit.',
    fact: 'Pelangi muncul saat sinar matahari menyinari rintik air hujan!',
  },
  pantai: {
    id: 'pantai',
    label: 'PAN-TAI',
    word: 'pantai',
    emoji: '🏖️',
    soundText: 'Pantai! Pasir lembut dan ombak sejuk.',
    fact: 'Di pantai kita bisa mendengar deburan ombak dan melihat pohon kelapa!',
  },
  kucing: {
    id: 'kucing',
    label: 'KU-CING',
    word: 'kucing',
    emoji: '🐱',
    soundText: 'Meong! Kucing lembut suka bermain.',
    fact: 'Kucing punya kumis peka untuk merasakan keadaan di sekitarnya!',
  },
  bintang: {
    id: 'bintang',
    label: 'BIN-TANG',
    word: 'bintang',
    emoji: '⭐',
    soundText: 'Bintang! Berkelip terang di langit malam.',
    fact: 'Bintang sebenarnya adalah bola gas raksasa yang sangat jauh di angkasa!',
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
  /* ===================== PULAU 1 (6 BAB: 1.1 – 1.6) ===================== */
  {
    id: 'pulau-1',
    number: 1,
    title: 'Pulau 1: Bunyi & Huruf',
    shortTitle: 'Bunyi & Huruf',
    subtitle: 'Usia 3–4 Tahun • Kenal Vokal & Konsonan Bertahap',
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
        traceTargets: ['a', 'i', 'u', 'e', 'o'],
        bubbleRounds: [
          { target: 'a', spoken: 'a', choices: ['a', 'i', 'u', 'o'] },
          { target: 'i', spoken: 'i', choices: ['e', 'i', 'a', 'u'] },
          { target: 'u', spoken: 'u', choices: ['o', 'a', 'u', 'e'] },
          { target: 'e', spoken: 'e', choices: ['a', 'e', 'i', 'o'] },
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
          {
            word: 'ular',
            parts: ['u', 'lar'],
            missingIndex: 0,
            choices: ['a', 'u', 'o'],
            emoji: '🐍',
            fact: 'Ular tidak punya kaki, ia bergerak lincah dengan melata!',
            stickerId: 'apel',
          },
          {
            word: 'ember',
            parts: ['e', 'mber'],
            missingIndex: 0,
            choices: ['i', 'e', 'u'],
            emoji: '🪣',
            fact: 'Ember dipakai untuk menampung dan membawa air bersih!',
            stickerId: 'apel',
          },
          {
            word: 'obat',
            parts: ['o', 'bat'],
            missingIndex: 0,
            choices: ['e', 'a', 'o'],
            emoji: '💊',
            fact: 'Obat membantu tubuh cepat pulih saat sakit sesuai anjuran dokter!',
            stickerId: 'apel',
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
          { symbol: 'b', spoken: 'b', anchorWord: 'bola', emoji: '⚽', fact: 'Bola bulat seru dimainkan bersama teman-teman!' },
          { symbol: 'p', spoken: 'pe', anchorWord: 'pisang', emoji: '🍌', fact: 'Pisang rasanya manis dan memberi energi alami untuk bermain!' },
          { symbol: 's', spoken: 'es', anchorWord: 'sapi', emoji: '🐄', fact: 'Moo! Sapi makan rumput segar dan menghasilkan susu!' },
          { symbol: 'k', spoken: 'k', anchorWord: 'kucing', emoji: '🐱', fact: 'Kucing suka mengeong lembut dan punya kumis peka!' },
        ],
        traceTargets: ['m', 'b', 'p', 's', 'k'],
        bubbleRounds: [
          { target: 'm', spoken: 'em, seperti mama', choices: ['m', 'b', 's', 'k'] },
          { target: 'b', spoken: 'b, seperti bola', choices: ['k', 'p', 'b', 's'] },
          { target: 'p', spoken: 'pe, seperti pisang', choices: ['m', 'p', 'b', 'k'] },
          { target: 's', spoken: 'es, seperti sapi', choices: ['p', 's', 'm', 'b'] },
          { target: 'k', spoken: 'k, seperti kucing', choices: ['m', 'k', 's', 'p'] },
        ],
        matchWords: [
          {
            word: 'mama',
            parts: ['m', 'ama'],
            missingIndex: 0,
            choices: ['m', 'b', 's'],
            emoji: '👩',
            fact: 'Mama selalu menyayangi dan menemani kita belajar setiap hari!',
            stickerId: 'ikan',
          },
          {
            word: 'bola',
            parts: ['b', 'ola'],
            missingIndex: 0,
            choices: ['p', 'b', 'k'],
            emoji: '⚽',
            fact: 'Bola bulat seru dimainkan bersama teman-teman di taman!',
            stickerId: 'bola',
          },
          {
            word: 'pisang',
            parts: ['p', 'isang'],
            missingIndex: 0,
            choices: ['b', 'p', 'm'],
            emoji: '🍌',
            fact: 'Pisang rasanya manis dan memberi energi alami untuk bermain!',
            stickerId: 'ikan',
          },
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
            word: 'kucing',
            parts: ['k', 'ucing'],
            missingIndex: 0,
            choices: ['s', 'k', 'p'],
            emoji: '🐱',
            fact: 'Kucing suka mengeong lembut dan punya kumis yang peka!',
            stickerId: 'kucing',
          },
        ],
      },
      {
        id: '1.3',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Konsonan Petualang',
        shortLabel: 'l t n d',
        icon: '🐑',
        introText:
          'Ayo jelajahi bukit hijau! Di sini ada empat huruf baru: l, t, n, dan d. Huruf d kita kenalkan terpisah dari b supaya kamu makin mudah mengingatnya!',
        offlineTip:
          'Latih bedakan bunyi "b" dan "d" secara santai lewat benda nyata: bola (b) dan domba (d).',
        rewardSticker: 'domba',
        type: 'letters',
        items: [
          { symbol: 'l', spoken: 'el', anchorWord: 'lampu', emoji: '💡', fact: 'Lampu menerangi kamar kita saat malam hari!' },
          { symbol: 't', spoken: 'te', anchorWord: 'topi', emoji: '👒', fact: 'Topi melindungi kepala dari panas sinar matahari!' },
          { symbol: 'n', spoken: 'en', anchorWord: 'nanas', emoji: '🍍', fact: 'Nanas punya mahkota daun hijau dan rasanya segar!' },
          { symbol: 'd', spoken: 'de', anchorWord: 'domba', emoji: '🐑', fact: 'Mbek! Domba punya bulu tebal dan lembut seperti kapas!' },
        ],
        traceTargets: ['l', 't', 'n', 'd'],
        bubbleRounds: [
          { target: 'l', spoken: 'el, seperti lampu', choices: ['l', 't', 'n', 'd'] },
          { target: 't', spoken: 'te, seperti topi', choices: ['n', 't', 'd', 'l'] },
          { target: 'n', spoken: 'en, seperti nanas', choices: ['d', 'l', 'n', 't'] },
          { target: 'd', spoken: 'de, seperti domba', choices: ['t', 'n', 'l', 'd'] },
        ],
        matchWords: [
          {
            word: 'lampu',
            parts: ['l', 'ampu'],
            missingIndex: 0,
            choices: ['l', 't', 'd'],
            emoji: '💡',
            fact: 'Lampu menerangi kamar kita saat malam hari!',
            stickerId: 'domba',
          },
          {
            word: 'topi',
            parts: ['t', 'opi'],
            missingIndex: 0,
            choices: ['t', 'l', 'n'],
            emoji: '👒',
            fact: 'Topi membuat kita tetap teduh saat bermain di luar!',
            stickerId: 'topi',
          },
          {
            word: 'nanas',
            parts: ['n', 'anas'],
            missingIndex: 0,
            choices: ['d', 'n', 'l'],
            emoji: '🍍',
            fact: 'Nanas punya mahkota daun hijau dan rasanya manis segar!',
            stickerId: 'domba',
          },
          {
            word: 'domba',
            parts: ['d', 'omba'],
            missingIndex: 0,
            choices: ['l', 'd', 't'],
            emoji: '🐑',
            fact: 'Bulu domba bisa diolah menjadi selimut dan jaket wol yang hangat!',
            stickerId: 'domba',
          },
        ],
      },
      {
        id: '1.4',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Konsonan Ceria',
        shortLabel: 'g r c j',
        icon: '🐘',
        introText:
          'Tutu mendengar suara gajah di taman buah! Yuk kenalan dengan huruf g, r, c, dan j bersama gajah dan buah-buahan segar!',
        offlineTip:
          'Saat melihat buah di meja, sebut bunyi awalnya bersama anak: ceri (c), jeruk (j)!',
        rewardSticker: 'gajah',
        type: 'letters',
        items: [
          { symbol: 'g', spoken: 'ge', anchorWord: 'gajah', emoji: '🐘', fact: 'Gajah punya belalai panjang untuk mengambil makanan dan minum!' },
          { symbol: 'r', spoken: 'er', anchorWord: 'roda', emoji: '🛞', fact: 'Roda berbentuk lingkaran agar sepeda dan mobil mudah melaju!' },
          { symbol: 'c', spoken: 'ce', anchorWord: 'ceri', emoji: '🍒', fact: 'Buah ceri berwarna merah cerah dan manis segar!' },
          { symbol: 'j', spoken: 'je', anchorWord: 'jeruk', emoji: '🍊', fact: 'Jeruk kaya vitamin C yang menjaga tubuh tetap bugar!' },
        ],
        traceTargets: ['g', 'r', 'c', 'j'],
        bubbleRounds: [
          { target: 'g', spoken: 'ge, seperti gajah', choices: ['g', 'r', 'c', 'j'] },
          { target: 'r', spoken: 'er, seperti roda', choices: ['c', 'r', 'j', 'g'] },
          { target: 'c', spoken: 'ce, seperti ceri', choices: ['j', 'g', 'c', 'r'] },
          { target: 'j', spoken: 'je, seperti jeruk', choices: ['r', 'c', 'g', 'j'] },
        ],
        matchWords: [
          {
            word: 'gajah',
            parts: ['g', 'ajah'],
            missingIndex: 0,
            choices: ['g', 'r', 'c'],
            emoji: '🐘',
            fact: 'Gajah adalah hewan darat terbesar yang sangat penyayang pada keluarganya!',
            stickerId: 'gajah',
          },
          {
            word: 'roda',
            parts: ['r', 'oda'],
            missingIndex: 0,
            choices: ['j', 'r', 'g'],
            emoji: '🛞',
            fact: 'Roda berbentuk bulat agar sepeda dan mobil mudah melaju!',
            stickerId: 'gajah',
          },
          {
            word: 'ceri',
            parts: ['c', 'eri'],
            missingIndex: 0,
            choices: ['c', 'g', 'j'],
            emoji: '🍒',
            fact: 'Buah ceri berwarna merah cerah dan rasanya manis segar!',
            stickerId: 'apel',
          },
          {
            word: 'jeruk',
            parts: ['j', 'eruk'],
            missingIndex: 0,
            choices: ['c', 'j', 'r'],
            emoji: '🍊',
            fact: 'Air jeruk segar mengandung banyak vitamin C!',
            stickerId: 'apel',
          },
        ],
      },
      {
        id: '1.5',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Konsonan Hutan',
        shortLabel: 'h w y',
        icon: '🐯',
        introText:
          'Kita masuk ke kebun dan hutan ramah! Ayo kenali tiga huruf seru: h seperti harimau, w seperti wortel, dan y seperti yoyo!',
        offlineTip:
          'Ajak anak makan sayur warna oranye seperti wortel sambil mengeja huruf awalnya: W!',
        rewardSticker: 'harimau',
        type: 'letters',
        items: [
          { symbol: 'h', spoken: 'ha', anchorWord: 'harimau', emoji: '🐯', fact: 'Harimau punya corak loreng unik, tidak ada dua harimau yang sama!' },
          { symbol: 'w', spoken: 'w', anchorWord: 'wortel', emoji: '🥕', fact: 'Wortel kaya vitamin A yang baik untuk kesehatan mata!' },
          { symbol: 'y', spoken: 'y', anchorWord: 'yoyo', emoji: '🪀', fact: 'Yoyo naik turun mengikuti tali dan melatih ketangkasan tangan!' },
        ],
        traceTargets: ['h', 'w', 'y'],
        bubbleRounds: [
          { target: 'h', spoken: 'ha, seperti harimau', choices: ['h', 'w', 'y', 'g'] },
          { target: 'w', spoken: 'w, seperti wortel', choices: ['y', 'w', 'h', 'r'] },
          { target: 'y', spoken: 'huruf y, seperti yoyo', choices: ['h', 'g', 'y', 'w'] },
        ],
        matchWords: [
          {
            word: 'harimau',
            parts: ['h', 'arimau'],
            missingIndex: 0,
            choices: ['h', 'w', 'y'],
            emoji: '🐯',
            fact: 'Harimau adalah kucing besar yang pandai berenang di sungai!',
            stickerId: 'harimau',
          },
          {
            word: 'wortel',
            parts: ['w', 'ortel'],
            missingIndex: 0,
            choices: ['y', 'w', 'h'],
            emoji: '🥕',
            fact: 'Wortel kaya vitamin A yang baik untuk kesehatan mata kita!',
            stickerId: 'harimau',
          },
          {
            word: 'yoyo',
            parts: ['y', 'oyo'],
            missingIndex: 0,
            choices: ['w', 'y', 'h'],
            emoji: '🪀',
            fact: 'Bermain yoyo melatih koordinasi tangan dan mata!',
            stickerId: 'yoyo',
          },
        ],
      },
      {
        id: '1.6',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Huruf Spesial',
        shortLabel: 'f v q x z',
        icon: '🦓',
        introText:
          'Keren! Sekarang kita lengkapi seluruh alfabet a sampai z bersama lima huruf spesial: f, v, q, x, dan z!',
        offlineTip:
          'Ajak anak mencari huruf f, v, q, x, atau z di kemasan makanan atau buku cerita, lalu sebutkan bersama!',
        rewardSticker: 'zebra',
        type: 'letters',
        items: [
          { symbol: 'f', spoken: 'ef', anchorWord: 'foto', emoji: '📷', fact: 'Foto menyimpan kenangan indah bersama keluarga!' },
          { symbol: 'v', spoken: 've', anchorWord: 'vas', emoji: '🏺', fact: 'Vas bunga menjaga bunga segar tetap berdiri rapi di meja!' },
          { symbol: 'q', spoken: 'q', anchorWord: 'quokka', emoji: '🐨', fact: 'Quokka adalah hewan kecil ramah dari Australia yang selalu tampak tersenyum!' },
          { symbol: 'x', spoken: 'x', anchorWord: 'xilofon', emoji: '🎹', fact: 'Xilofon adalah alat musik bilah warna-warni yang berbunyi merdu saat dipukul!' },
          { symbol: 'z', spoken: 'z', anchorWord: 'zebra', emoji: '🦓', fact: 'Zebra punya garis hitam putih yang membantunya berkamuflase di padang rumput!' },
        ],
        traceTargets: ['f', 'v', 'q', 'x', 'z'],
        bubbleRounds: [
          { target: 'f', spoken: 'ef, seperti foto', choices: ['f', 'v', 'q', 'z'] },
          { target: 'v', spoken: 've, seperti vas', choices: ['z', 'v', 'f', 'x'] },
          { target: 'q', spoken: 'huruf q, seperti quokka', choices: ['q', 'x', 'f', 'v'] },
          { target: 'x', spoken: 'huruf x, seperti xilofon', choices: ['v', 'q', 'x', 'z'] },
          { target: 'z', spoken: 'huruf z, seperti zebra', choices: ['x', 'f', 'z', 'v'] },
        ],
        matchWords: [
          {
            word: 'foto',
            parts: ['f', 'oto'],
            missingIndex: 0,
            choices: ['v', 'f', 'z'],
            emoji: '📷',
            fact: 'Memotret momen liburan membuat kita bisa mengingatnya lagi nanti!',
            stickerId: 'zebra',
          },
          {
            word: 'vas',
            parts: ['v', 'as'],
            missingIndex: 0,
            choices: ['f', 'v', 'q'],
            emoji: '🏺',
            fact: 'Vas bunga menjaga bunga segar tetap berdiri rapi di meja!',
            stickerId: 'zebra',
          },
          {
            word: 'quokka',
            parts: ['q', 'uokka'],
            missingIndex: 0,
            choices: ['q', 'x', 'z'],
            emoji: '🐨',
            fact: 'Quokka suka makan daun segar dan terkenal ramah serta ceria!',
            stickerId: 'zebra',
          },
          {
            word: 'xilofon',
            parts: ['x', 'ilofon'],
            missingIndex: 0,
            choices: ['f', 'x', 'q'],
            emoji: '🎹',
            fact: 'Setiap bilah xilofon punya panjang berbeda untuk menghasilkan nada berbeda!',
            stickerId: 'zebra',
          },
          {
            word: 'zebra',
            parts: ['z', 'ebra'],
            missingIndex: 0,
            choices: ['z', 'f', 'v'],
            emoji: '🦓',
            fact: 'Zebra hidup berkelompok bersama teman-temannya di padang rumput!',
            stickerId: 'zebra',
          },
        ],
      },
      {
        id: '1.7',
        islandId: 'pulau-1',
        islandNumber: 1,
        title: 'Huruf Besar & Kecil',
        shortLabel: 'Aa Bb Dd Ee Gg Rr',
        icon: '🔠',
        introText:
          'Hore, bab puncak Pulau 1! Setiap huruf kecil punya kakak huruf besar yang dipakai di awal nama dan awal kalimat. Yuk kenali pasangannya bersama Tutu!',
        offlineTip:
          'Tulis nama panggilan anak dengan huruf besar di awal (misalnya Rara atau Budi) lalu pasangkan huruf besar dan kecilnya bersama-sama.',
        rewardSticker: 'bintang',
        type: 'letters',
        isCapitalPairs: true,
        items: [
          { symbol: 'A', spoken: 'a besar', anchorWord: 'apel', emoji: '🍎', fact: 'Huruf A besar adalah kakak dari a kecil, dipakai di awal kalimat dan nama orang!' },
          { symbol: 'B', spoken: 'b besar', anchorWord: 'bola', emoji: '⚽', fact: 'Huruf B besar punya dua perut bulat yang gagah!' },
          { symbol: 'D', spoken: 'd besar', anchorWord: 'domba', emoji: '🐑', fact: 'Huruf D besar punya satu lengkung besar menghadap ke kanan!' },
          { symbol: 'E', spoken: 'e besar', anchorWord: 'ember', emoji: '🪣', fact: 'Huruf E besar punya tiga garis mendatar seperti sisir!' },
          { symbol: 'G', spoken: 'g besar', anchorWord: 'gajah', emoji: '🐘', fact: 'Huruf G besar melengkung lebar dengan garis kecil di tengah!' },
          { symbol: 'R', spoken: 'r besar', anchorWord: 'roda', emoji: '🛞', fact: 'Huruf R besar punya kepala bulat dan kaki miring ke kanan bawah!' },
        ],
        traceTargets: ['A', 'B', 'D', 'E', 'G', 'R'],
        bubbleRounds: [
          { target: 'A', spoken: 'huruf a besar, pasangan dari huruf kecil a', choices: ['A', 'B', 'D', 'E'] },
          { target: 'B', spoken: 'huruf b besar, pasangan dari huruf kecil b', choices: ['D', 'B', 'R', 'G'] },
          { target: 'D', spoken: 'huruf d besar, pasangan dari huruf kecil d', choices: ['B', 'A', 'D', 'E'] },
          { target: 'E', spoken: 'huruf e besar, pasangan dari huruf kecil e', choices: ['G', 'E', 'A', 'R'] },
          { target: 'G', spoken: 'huruf g besar, pasangan dari huruf kecil g', choices: ['R', 'D', 'G', 'B'] },
          { target: 'R', spoken: 'huruf r besar, pasangan dari huruf kecil r', choices: ['E', 'G', 'B', 'R'] },
        ],
        matchWords: [
          {
            word: 'Apel',
            parts: ['A', 'pel'],
            missingIndex: 0,
            choices: ['A', 'E', 'D'],
            emoji: '🍎',
            fact: 'Huruf A besar selalu dipakai di awal kalimat seperti "Apel itu manis!"',
            stickerId: 'apel',
          },
          {
            word: 'Bola',
            parts: ['B', 'ola'],
            missingIndex: 0,
            choices: ['D', 'B', 'R'],
            emoji: '⚽',
            fact: 'Huruf B besar juga dipakai di awal nama seperti Budi!',
            stickerId: 'bola',
          },
          {
            word: 'Domba',
            parts: ['D', 'omba'],
            missingIndex: 0,
            choices: ['B', 'D', 'G'],
            emoji: '🐑',
            fact: 'Huruf D besar berbeda bentuk dengan d kecil — gampang dibedakan dari B!',
            stickerId: 'domba',
          },
          {
            word: 'Ember',
            parts: ['E', 'mber'],
            missingIndex: 0,
            choices: ['E', 'A', 'R'],
            emoji: '🪣',
            fact: 'Huruf E besar berbentuk tegak lurus dengan tiga palang mendatar!',
            stickerId: 'bintang',
          },
          {
            word: 'Gajah',
            parts: ['G', 'ajah'],
            missingIndex: 0,
            choices: ['G', 'B', 'D'],
            emoji: '🐘',
            fact: 'Huruf G besar dipakai di awal nama hewan pada cerita seperti Gajah!',
            stickerId: 'gajah',
          },
          {
            word: 'Roda',
            parts: ['R', 'oda'],
            missingIndex: 0,
            choices: ['R', 'E', 'G'],
            emoji: '🛞',
            fact: 'Huruf R besar juga dipakai di awal nama seperti Rara!',
            stickerId: 'bintang',
          },
        ],
      },
    ],
  },

  /* ===================== PULAU 2 (7 BAB: 2.1 – 2.7, 100% DECODABLE) ===================== */
  {
    id: 'pulau-2',
    number: 2,
    title: 'Pulau 2: Suku Kata Terbuka',
    shortTitle: 'Suku Kata',
    subtitle: 'Usia 4–5 Tahun • Rakit Suku Kata Jadi Kata Nyata (100% Decodable)',
    ageRange: '4-5',
    themeColor: '#FB923C',
    lessons: [
      {
        id: '2.1',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Suku Kata m & s',
        shortLabel: 'ma-mi-mu & sa-si-su',
        icon: '🥛',
        introText:
          'Selamat datang di Pulau 2! Yuk gabungkan huruf m dan s dengan vokal untuk merakit kata pertamamu: mama, susu, dan sama!',
        offlineTip:
          'Tulis suku kata MA, SA, SI, SU di kertas kecil lalu ajak anak menyusun MA-MA dan SU-SU sambil bertepuk tangan.',
        rewardSticker: 'susu',
        type: 'syllables',
        syllableFamily: {
          consonant: 'm / s',
          vowels: ['a', 'i', 'u'],
          prompt: 'Ketuk setiap kotak untuk menggabungkan huruf m dan s dengan vokal!',
          combos: [
            { text: 'ma', spoken: 'ma', label: 'm + a' },
            { text: 'mi', spoken: 'mi', label: 'm + i' },
            { text: 'sa', spoken: 'sa', label: 's + a' },
            { text: 'si', spoken: 'si', label: 's + i' },
            { text: 'su', spoken: 'su', label: 's + u' },
          ],
        },
        bubbleRounds: [
          { target: 'ma', spoken: 'ma', choices: ['ma', 'mi', 'sa', 'su'] },
          { target: 'mi', spoken: 'mi', choices: ['si', 'mi', 'ma', 'su'] },
          { target: 'sa', spoken: 'sa', choices: ['ma', 'si', 'sa', 'su'] },
          { target: 'si', spoken: 'si', choices: ['mi', 'si', 'sa', 'ma'] },
          { target: 'su', spoken: 'su', choices: ['sa', 'su', 'ma', 'mi'] },
        ],
        buildWords: [
          {
            word: 'mama',
            syllables: ['ma', 'ma'],
            distractors: ['sa', 'su'],
            emoji: '👩',
            fact: 'Mama selalu menyayangi dan menemani kita belajar setiap hari!',
            stickerId: 'susu',
          },
          {
            word: 'susu',
            syllables: ['su', 'su'],
            distractors: ['ma', 'si'],
            emoji: '🥛',
            fact: 'Minum susu membantu tulang dan gigi tumbuh kuat dan sehat!',
            stickerId: 'susu',
          },
          {
            word: 'sama',
            syllables: ['sa', 'ma'],
            distractors: ['mi', 'su'],
            emoji: '🤝',
            fact: 'Bermain bersama teman membuat suasana jadi rukun dan gembira!',
            stickerId: 'susu',
          },
        ],
      },
      {
        id: '2.2',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Suku Kata b, p & k',
        shortLabel: 'sa-pi, bu-ku, sa-ku',
        icon: '📘',
        introText:
          'Hebat! Sekarang kita tambah suku kata b, p, dan k untuk merakit sapi, buku, dan saku bersama Tutu!',
        offlineTip:
          'Tunjuk benda nyata di sekitar rumah lalu eja pelan dua ketukan: BU-KU, SA-PI, SA-KU!',
        rewardSticker: 'buku',
        type: 'syllables',
        syllableFamily: {
          consonant: 'b / p / k',
          vowels: ['a', 'i', 'u'],
          prompt: 'Ketuk setiap kotak untuk menggabungkan huruf b, p, dan k dengan vokal!',
          combos: [
            { text: 'ba', spoken: 'ba', label: 'b + a' },
            { text: 'bu', spoken: 'bu', label: 'b + u' },
            { text: 'pi', spoken: 'pi', label: 'p + i' },
            { text: 'ka', spoken: 'ka', label: 'k + a' },
            { text: 'ku', spoken: 'ku', label: 'k + u' },
          ],
        },
        bubbleRounds: [
          { target: 'ba', spoken: 'ba', choices: ['ba', 'bu', 'pi', 'ka'] },
          { target: 'bu', spoken: 'bu', choices: ['ku', 'bu', 'ba', 'sa'] },
          { target: 'pi', spoken: 'pi', choices: ['ba', 'pi', 'ku', 'su'] },
          { target: 'ka', spoken: 'ka', choices: ['ku', 'ka', 'ba', 'pi'] },
          { target: 'ku', spoken: 'ku', choices: ['bu', 'ku', 'ka', 'sa'] },
        ],
        buildWords: [
          {
            word: 'sapi',
            syllables: ['sa', 'pi'],
            distractors: ['bu', 'ka'],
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
          {
            word: 'saku',
            syllables: ['sa', 'ku'],
            distractors: ['ba', 'pi'],
            emoji: '🎒',
            fact: 'Saku di baju atau tas berguna untuk menyimpan benda kecil dengan rapi!',
            stickerId: 'buku',
          },
        ],
      },
      {
        id: '2.3',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Suku Kata l, t & d',
        shortLabel: 'bo-la, ku-da, to-pi',
        icon: '⚽',
        introText:
          'Wah, kita sampai di Taman Bermain! Yuk gabungkan suku kata l, t, dan d untuk merakit bola, kuda, dan topi!',
        offlineTip:
          'Sebutkan benda sambil bertepuk tangan per suku kata: BO (tepuk) - LA (tepuk)!',
        rewardSticker: 'bola',
        type: 'syllables',
        syllableFamily: {
          consonant: 'l / t / d',
          vowels: ['a', 'o'],
          prompt: 'Ketuk setiap kotak untuk mendengar suku kata dari b, l, t, dan d!',
          combos: [
            { text: 'bo', spoken: 'bo', label: 'b + o' },
            { text: 'la', spoken: 'la', label: 'l + a' },
            { text: 'da', spoken: 'da', label: 'd + a' },
            { text: 'to', spoken: 'to', label: 't + o' },
            { text: 'ta', spoken: 'ta', label: 't + a' },
          ],
        },
        bubbleRounds: [
          { target: 'bo', spoken: 'bo', choices: ['bo', 'la', 'da', 'to'] },
          { target: 'la', spoken: 'la', choices: ['ta', 'la', 'bo', 'ku'] },
          { target: 'da', spoken: 'da', choices: ['to', 'da', 'la', 'bo'] },
          { target: 'to', spoken: 'to', choices: ['bo', 'to', 'ta', 'pi'] },
          { target: 'ta', spoken: 'ta', choices: ['da', 'ta', 'la', 'to'] },
        ],
        buildWords: [
          {
            word: 'bola',
            syllables: ['bo', 'la'],
            distractors: ['ku', 'to'],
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
      {
        id: '2.4',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Suku Kata n & g',
        shortLabel: 'na-si, gi-gi, na-ga',
        icon: '🍚',
        introText:
          'Waktunya kenalan dengan suku kata n dan g! Yuk gabungkan na, ni, ga, gi, dan gu untuk membaca nasi, gigi, dan naga!',
        offlineTip:
          'Saat makan dan menyikat gigi, ajak anak mengeja pelan: NA-SI dan GI-GI!',
        rewardSticker: 'sapi',
        type: 'syllables',
        syllableFamily: {
          consonant: 'n / g',
          vowels: ['a', 'i', 'u'],
          prompt: 'Ketuk setiap kotak untuk menggabungkan huruf n dan g dengan vokal!',
          combos: [
            { text: 'na', spoken: 'na', label: 'n + a' },
            { text: 'ni', spoken: 'ni', label: 'n + i' },
            { text: 'ga', spoken: 'ga', label: 'g + a' },
            { text: 'gi', spoken: 'gi', label: 'g + i' },
            { text: 'gu', spoken: 'gu', label: 'g + u' },
          ],
        },
        bubbleRounds: [
          { target: 'na', spoken: 'na', choices: ['na', 'ni', 'ga', 'gi'] },
          { target: 'ni', spoken: 'ni', choices: ['gi', 'ni', 'na', 'gu'] },
          { target: 'ga', spoken: 'ga', choices: ['gu', 'ga', 'na', 'si'] },
          { target: 'gi', spoken: 'gi', choices: ['ni', 'gi', 'ga', 'na'] },
          { target: 'gu', spoken: 'gu', choices: ['ga', 'gu', 'gi', 'ni'] },
        ],
        buildWords: [
          {
            word: 'nasi',
            syllables: ['na', 'si'],
            distractors: ['gi', 'gu'],
            emoji: '🍚',
            fact: 'Nasi berasal dari beras yang memberi tenaga untuk belajar dan bermain!',
            stickerId: 'susu',
          },
          {
            word: 'gigi',
            syllables: ['gi', 'gi'],
            distractors: ['na', 'ga'],
            emoji: '🦷',
            fact: 'Menyikat gigi pagi dan malam menjaga senyum kita tetap sehat!',
            stickerId: 'susu',
          },
          {
            word: 'naga',
            syllables: ['na', 'ga'],
            distractors: ['gi', 'si'],
            emoji: '🐉',
            fact: 'Naga adalah tokoh dongeng seru yang sering muncul di buku cerita petualangan!',
            stickerId: 'sapi',
          },
        ],
      },
      {
        id: '2.5',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Suku Kata r, c & j',
        shortLabel: 'ro-ti, ke-ju, cu-ci',
        icon: '🍞',
        introText:
          'Harum sekali di dapur Tutu! Yuk latih suku kata r, c, dan j untuk merakit roti, keju, dan cuci tangan!',
        offlineTip:
          'Saat menyiapkan sarapan, ajak anak membaca pelan: RO-TI, KE-JU, dan CU-CI!',
        rewardSticker: 'roti',
        type: 'syllables',
        syllableFamily: {
          consonant: 'r / c / j',
          vowels: ['i', 'u', 'e', 'o'],
          prompt: 'Ketuk setiap kotak untuk mendengar suku kata ro, ti, ke, ju, cu, dan ci!',
          combos: [
            { text: 'ro', spoken: 'ro', label: 'r + o' },
            { text: 'ti', spoken: 'ti', label: 't + i' },
            { text: 'ke', spoken: 'ke', label: 'k + e' },
            { text: 'ju', spoken: 'ju', label: 'j + u' },
            { text: 'cu', spoken: 'cu', label: 'c + u' },
            { text: 'ci', spoken: 'ci', label: 'c + i' },
          ],
        },
        bubbleRounds: [
          { target: 'ro', spoken: 'ro', choices: ['ro', 'ti', 'ke', 'ju'] },
          { target: 'ti', spoken: 'ti', choices: ['ci', 'ti', 'ro', 'cu'] },
          { target: 'ke', spoken: 'ke', choices: ['ju', 'ke', 'ro', 'ci'] },
          { target: 'ju', spoken: 'ju', choices: ['cu', 'ro', 'ju', 'ke'] },
          { target: 'cu', spoken: 'cu', choices: ['ci', 'cu', 'ju', 'ti'] },
          { target: 'ci', spoken: 'ci', choices: ['ti', 'ci', 'cu', 'ke'] },
        ],
        buildWords: [
          {
            word: 'roti',
            syllables: ['ro', 'ti'],
            distractors: ['ke', 'ju'],
            emoji: '🍞',
            fact: 'Roti terbuat dari gandum yang memberi tenaga untuk belajar!',
            stickerId: 'roti',
          },
          {
            word: 'keju',
            syllables: ['ke', 'ju'],
            distractors: ['ro', 'cu'],
            emoji: '🧀',
            fact: 'Keju dibuat dari susu yang gurih dan kaya kalsium untuk tulang!',
            stickerId: 'roti',
          },
          {
            word: 'cuci',
            syllables: ['cu', 'ci'],
            distractors: ['ro', 'ti'],
            emoji: '🧼',
            fact: 'Mencuci tangan pakai sabun membuat kuman pergi dan tubuh tetap sehat!',
            stickerId: 'roti',
          },
        ],
      },
      {
        id: '2.6',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Suku Kata h & y',
        shortLabel: 'ha-ti, ka-yu, yo-yo',
        icon: '🪀',
        introText:
          'Yuk main ke kebun hijau Tutu! Kita gabungkan huruf h dan y dengan vokal untuk membaca hati, kayu, dan yoyo!',
        offlineTip:
          'Ajak anak mencari benda dari kayu di rumah lalu mengeja suku katanya: KA-YU!',
        rewardSticker: 'yoyo',
        type: 'syllables',
        syllableFamily: {
          consonant: 'h / y',
          vowels: ['a', 'u', 'o'],
          prompt: 'Ketuk setiap kotak untuk menggabungkan huruf h dan y dengan vokal!',
          combos: [
            { text: 'ha', spoken: 'ha', label: 'h + a' },
            { text: 'hu', spoken: 'hu', label: 'h + u' },
            { text: 'ya', spoken: 'ya', label: 'y + a' },
            { text: 'yo', spoken: 'yo', label: 'y + o' },
            { text: 'yu', spoken: 'yu', label: 'y + u' },
          ],
        },
        bubbleRounds: [
          { target: 'ha', spoken: 'ha', choices: ['ha', 'hu', 'ya', 'yo'] },
          { target: 'hu', spoken: 'hu', choices: ['yu', 'hu', 'ha', 'yo'] },
          { target: 'ya', spoken: 'ya', choices: ['yo', 'ya', 'ha', 'yu'] },
          { target: 'yo', spoken: 'yo', choices: ['ha', 'hu', 'yo', 'ya'] },
          { target: 'yu', spoken: 'yu', choices: ['yo', 'yu', 'hu', 'ha'] },
        ],
        buildWords: [
          {
            word: 'hati',
            syllables: ['ha', 'ti'],
            distractors: ['yu', 'yo'],
            emoji: '💛',
            fact: 'Hati yang ramah dan suka berbagi membuat semua teman senang!',
            stickerId: 'yoyo',
          },
          {
            word: 'kayu',
            syllables: ['ka', 'yu'],
            distractors: ['ha', 'hu'],
            emoji: '🪵',
            fact: 'Kayu berasal dari batang pohon yang kuat untuk membuat meja dan kursi!',
            stickerId: 'yoyo',
          },
          {
            word: 'yoyo',
            syllables: ['yo', 'yo'],
            distractors: ['ha', 'ya'],
            emoji: '🪀',
            fact: 'Main yoyo melatih koordinasi mata dan jari tangan!',
            stickerId: 'yoyo',
          },
        ],
      },
      {
        id: '2.7',
        islandId: 'pulau-2',
        islandNumber: 2,
        title: 'Kata 3 Suku Kata',
        shortLabel: 'se-pe-da, ke-la-pa, pe-ra-hu',
        icon: '🚲',
        introText:
          'Hebat, kamu sudah menguasai semua suku kata terbuka! Sekarang naik kelas ke kata tiga suku kata: sepeda, kelapa, dan perahu!',
        offlineTip:
          'Tepuk 3 ketukan saat mengeja kata panjang: SE - PE - DA!',
        rewardSticker: 'sepeda',
        type: 'syllables',
        syllableFamily: {
          consonant: '3 Suku Kata',
          vowels: ['a', 'e'],
          prompt: 'Ketuk setiap suku kata pembentuk kata tiga suku kata berikut!',
          combos: [
            { text: 'se', spoken: 'se', label: 's + e' },
            { text: 'pe', spoken: 'pe', label: 'p + e' },
            { text: 'pa', spoken: 'pa', label: 'p + a' },
            { text: 'ra', spoken: 'ra', label: 'r + a' },
            { text: 'la', spoken: 'la', label: 'l + a' },
          ],
        },
        bubbleRounds: [
          { target: 'se', spoken: 'se', choices: ['se', 'pe', 'pa', 'la'] },
          { target: 'pe', spoken: 'pe', choices: ['pe', 'la', 'ra', 'se'] },
          { target: 'pa', spoken: 'pa', choices: ['pa', 'pe', 'ra', 'la'] },
          { target: 'ra', spoken: 'ra', choices: ['se', 'ra', 'pa', 'pe'] },
          { target: 'la', spoken: 'la', choices: ['la', 'se', 'ra', 'pa'] },
        ],
        buildWords: [
          {
            word: 'sepeda',
            syllables: ['se', 'pe', 'da'],
            distractors: ['la', 'ra'],
            emoji: '🚲',
            fact: 'Bersepeda membuat kaki kuat dan ramah lingkungan!',
            stickerId: 'sepeda',
          },
          {
            word: 'kelapa',
            syllables: ['ke', 'la', 'pa'],
            distractors: ['se', 'ra'],
            emoji: '🥥',
            fact: 'Pohon kelapa tumbuh di pantai dan airnya sangat menyegarkan!',
            stickerId: 'sepeda',
          },
          {
            word: 'perahu',
            syllables: ['pe', 'ra', 'hu'],
            distractors: ['ke', 'pa'],
            emoji: '⛵',
            fact: 'Perahu mengapung di atas air untuk menyeberangi sungai dan laut!',
            stickerId: 'sepeda',
          },
        ],
      },
    ],
  },

  /* ===================== PULAU 3 (6 BAB: 3.1 – 3.6) ===================== */
  {
    id: 'pulau-3',
    number: 3,
    title: 'Pulau 3: Kata Lengkap & Bunyi Gabungan',
    shortTitle: 'Kata Lengkap',
    subtitle: 'Usia 5–6 Tahun • Suku Kata Tertutup, Digraf & Diftong',
    ageRange: '5-6',
    themeColor: '#0EA5E9',
    lessons: [
      {
        id: '3.1',
        islandId: 'pulau-3',
        islandNumber: 3,
        title: 'Akhiran Bunyi Mulus',
        shortLabel: '-n, -m, -l, -r, -s',
        icon: '☁️',
        introText:
          'Selamat datang di Pulau 3! Sekarang kita berlatih membaca suku kata dengan akhiran bunyi mulus seperti a-wan, bu-lan, dan ka-pal!',
        offlineTip:
          'Tunjuk langit sore bersama anak lalu eja pelan: A-WAN dan BU-LAN!',
        rewardSticker: 'awan',
        type: 'syllables',
        syllableFamily: {
          consonant: 'KVK',
          vowels: ['n', 'm', 'l', 'r', 's'],
          prompt: 'Ketuk setiap suku kata berakhiran bunyi mulus untuk mendengarkan cara membacanya!',
          combos: [
            { text: 'wan', spoken: 'wan', label: 'wa + n' },
            { text: 'lan', spoken: 'lan', label: 'la + n' },
            { text: 'pal', spoken: 'pal', label: 'pa + l' },
            { text: 'yam', spoken: 'yam', label: 'ya + m' },
            { text: 'nas', spoken: 'nas', label: 'na + s' },
          ],
        },
        bubbleRounds: [
          { target: 'wan', spoken: 'wan', choices: ['wan', 'lan', 'pal', 'nas'] },
          { target: 'lan', spoken: 'lan', choices: ['yam', 'lan', 'wan', 'pal'] },
          { target: 'pal', spoken: 'pal', choices: ['nas', 'wan', 'pal', 'yam'] },
          { target: 'yam', spoken: 'yam', choices: ['lan', 'yam', 'nas', 'wan'] },
          { target: 'nas', spoken: 'nas', choices: ['pal', 'nas', 'yam', 'lan'] },
        ],
        buildWords: [
          {
            word: 'awan',
            syllables: ['a', 'wan'],
            distractors: ['lan', 'pal'],
            emoji: '☁️',
            fact: 'Awan terbentuk dari titik-titik air halus yang berkumpul di langit!',
            stickerId: 'awan',
          },
          {
            word: 'bulan',
            syllables: ['bu', 'lan'],
            distractors: ['wan', 'yam'],
            emoji: '🌙',
            fact: 'Bulan bersinar di malam hari karena memantulkan cahaya matahari!',
            stickerId: 'awan',
          },
          {
            word: 'kapal',
            syllables: ['ka', 'pal'],
            distractors: ['nas', 'wan'],
            emoji: '🚢',
            fact: 'Kapal besar berlayar jauh melintasi samudra luas!',
            stickerId: 'awan',
          },
        ],
      },
      {
        id: '3.2',
        islandId: 'pulau-3',
        islandNumber: 3,
        title: 'Akhiran Bunyi Tegas',
        shortLabel: '-k, -t, -p, -h',
        icon: '🐸',
        introText:
          'Krok krok! Katak dan Bebek mengajakmu melatih akhiran bunyi tegas: k, t, p, dan h seperti pada ka-tak, be-bek, dan ru-mah!',
        offlineTip:
          'Latih akhiran huruf tegas dengan suara ceria: ka-TAK, be-BEK, ru-MAH!',
        rewardSticker: 'katak',
        type: 'syllables',
        syllableFamily: {
          consonant: 'KVK',
          vowels: ['k', 't', 'p', 'h'],
          prompt: 'Ketuk setiap suku kata berakhiran tegas untuk mendengarkan bunyinya!',
          combos: [
            { text: 'tak', spoken: 'tak', label: 'ta + k' },
            { text: 'bek', spoken: 'bek', label: 'be + k' },
            { text: 'mat', spoken: 'mat', label: 'ma + t' },
            { text: 'tap', spoken: 'tap', label: 'ta + p' },
            { text: 'mah', spoken: 'mah', label: 'ma + h' },
          ],
        },
        bubbleRounds: [
          { target: 'tak', spoken: 'tak', choices: ['tak', 'bek', 'mah', 'mat'] },
          { target: 'bek', spoken: 'bek', choices: ['tap', 'bek', 'tak', 'mah'] },
          { target: 'mat', spoken: 'mat', choices: ['bek', 'mat', 'tap', 'mah'] },
          { target: 'tap', spoken: 'tap', choices: ['tak', 'tap', 'mat', 'bek'] },
          { target: 'mah', spoken: 'mah', choices: ['mat', 'tak', 'mah', 'bek'] },
        ],
        buildWords: [
          {
            word: 'katak',
            syllables: ['ka', 'tak'],
            distractors: ['bek', 'mah'],
            emoji: '🐸',
            fact: 'Krok! Katak bisa hidup di air dan di darat serta melompat jauh!',
            stickerId: 'katak',
          },
          {
            word: 'bebek',
            syllables: ['be', 'bek'],
            distractors: ['tak', 'mat'],
            emoji: '🦆',
            fact: 'Kwek! Kaki bebek berselaput agar mudah mendayung di air!',
            stickerId: 'katak',
          },
          {
            word: 'rumah',
            syllables: ['ru', 'mah'],
            distractors: ['bek', 'tap'],
            emoji: '🏠',
            fact: 'Rumah melindungi keluarga kita dari hujan dan panas matahari!',
            stickerId: 'katak',
          },
        ],
      },
      {
        id: '3.3',
        islandId: 'pulau-3',
        islandNumber: 3,
        title: 'Suku Kata Tertutup',
        shortLabel: 'lam-pu, pin-tu, pan-da',
        icon: '🐼',
        introText:
          'Panda menunggu di balik pintu! Yuk latih suku kata tertutup di tengah kata seperti lam-pu, pin-tu, dan pan-da!',
        offlineTip:
          'Beri jeda tipis di suku kata tengah: LAM - PU, PIN - TU, PAN - DA.',
        rewardSticker: 'panda',
        type: 'syllables',
        syllableFamily: {
          consonant: 'KVK',
          vowels: ['m', 'n'],
          prompt: 'Ketuk setiap potongan suku kata tertutup untuk mendengarkan cara mengejanya!',
          combos: [
            { text: 'lam', spoken: 'lam', label: 'la + m' },
            { text: 'pin', spoken: 'pin', label: 'pi + n' },
            { text: 'pan', spoken: 'pan', label: 'pa + n' },
            { text: 'dom', spoken: 'dom', label: 'do + m' },
            { text: 'ban', spoken: 'ban', label: 'ba + n' },
          ],
        },
        bubbleRounds: [
          { target: 'lam', spoken: 'lam', choices: ['lam', 'pin', 'pan', 'dom'] },
          { target: 'pin', spoken: 'pin', choices: ['ban', 'pin', 'lam', 'pan'] },
          { target: 'pan', spoken: 'pan', choices: ['dom', 'lam', 'pan', 'pin'] },
          { target: 'dom', spoken: 'dom', choices: ['pin', 'dom', 'ban', 'lam'] },
          { target: 'ban', spoken: 'ban', choices: ['pan', 'ban', 'lam', 'dom'] },
        ],
        buildWords: [
          {
            word: 'lampu',
            syllables: ['lam', 'pu'],
            distractors: ['pin', 'da'],
            emoji: '💡',
            fact: 'Matikan lampu di siang hari supaya kita ikut hemat energi!',
            stickerId: 'panda',
          },
          {
            word: 'pintu',
            syllables: ['pin', 'tu'],
            distractors: ['lam', 'da'],
            emoji: '🚪',
            fact: 'Ketuk pintu pelan dan ucapkan salam sebelum masuk ruangan!',
            stickerId: 'panda',
          },
          {
            word: 'panda',
            syllables: ['pan', 'da'],
            distractors: ['lam', 'tu'],
            emoji: '🐼',
            fact: 'Panda berbulu hitam putih dan makanan favoritnya adalah bambu!',
            stickerId: 'panda',
          },
        ],
      },
      {
        id: '3.4',
        islandId: 'pulau-3',
        islandNumber: 3,
        title: 'Bunyi Sengau (ng & ny)',
        shortLabel: 'bu-nga, pe-nyu, nya-nyi, pe-la-ngi',
        icon: '🌈',
        introText:
          'Lihat langit ada pelangi dan penyu di pantai! Dua huruf ng dan ny bergabung menjadi bunyi baru yang seru. Yuk kenalan dengan nga, ngi, nya, nyu, dan nyi!',
        offlineTip:
          'Ucapkan bunyi "ng" dan "ny" bersama anak secara ceria: bu-NGA, pe-NYU, nya-NYI!',
        rewardSticker: 'pelangi',
        type: 'syllables',
        syllableFamily: {
          consonant: 'ng / ny',
          vowels: ['a', 'i', 'u'],
          prompt: 'Ketuk setiap kotak untuk mendengarkan bunyi sengau ng dan ny!',
          combos: [
            { text: 'nga', spoken: 'nga', label: 'ng + a' },
            { text: 'ngi', spoken: 'ngi', label: 'ng + i' },
            { text: 'nya', spoken: 'nya', label: 'ny + a' },
            { text: 'nyu', spoken: 'nyu', label: 'ny + u' },
            { text: 'nyi', spoken: 'nyi', label: 'ny + i' },
          ],
        },
        bubbleRounds: [
          { target: 'nga', spoken: 'nga', choices: ['nga', 'ngi', 'nya', 'nyu'] },
          { target: 'ngi', spoken: 'ngi', choices: ['nyi', 'ngi', 'nga', 'nya'] },
          { target: 'nya', spoken: 'nya', choices: ['nyu', 'nga', 'nya', 'ngi'] },
          { target: 'nyu', spoken: 'nyu', choices: ['ngi', 'nyu', 'nyi', 'nga'] },
          { target: 'nyi', spoken: 'nyi', choices: ['nya', 'nyi', 'nyu', 'ngi'] },
        ],
        buildWords: [
          {
            word: 'bunga',
            syllables: ['bu', 'nga'],
            distractors: ['ngi', 'nyu'],
            emoji: '🌸',
            fact: 'Bunga warna-warni mengundang kupu-kupu dan lebah!',
            stickerId: 'pelangi',
          },
          {
            word: 'penyu',
            syllables: ['pe', 'nyu'],
            distractors: ['nga', 'nyi'],
            emoji: '🐢',
            fact: 'Penyu adalah kura-kura laut sahabat Tutu yang pandai berenang jauh melintasi samudra!',
            stickerId: 'pelangi',
          },
          {
            word: 'nyanyi',
            syllables: ['nya', 'nyi'],
            distractors: ['nga', 'nyu'],
            emoji: '🎵',
            fact: 'Bernyanyi bersama teman membuat suasana belajar jadi makin riang!',
            stickerId: 'pelangi',
          },
          {
            word: 'pelangi',
            syllables: ['pe', 'la', 'ngi'],
            distractors: ['nga', 'nyu'],
            emoji: '🌈',
            fact: 'Pelangi muncul saat cahaya matahari bertemu rintik air hujan!',
            stickerId: 'pelangi',
          },
        ],
      },
      {
        id: '3.5',
        islandId: 'pulau-3',
        islandNumber: 3,
        title: 'Diftong & Ekosistem',
        shortLabel: 'pan-tai, pu-lau, tu-pai',
        icon: '🏖️',
        introText:
          'Yuk jalan-jalan ke pantai dan pulau sambil melafalkan bunyi diftong ai dan au yang mengalir halus!',
        offlineTip:
          'Ajak anak melafalkan diftong mengalir: ai (pan-tai, tu-pai) dan au (pu-lau, ker-bau).',
        rewardSticker: 'pantai',
        type: 'syllables',
        syllableFamily: {
          consonant: 'ai/au',
          vowels: ['ai', 'au'],
          prompt: 'Ketuk setiap suku kata diftong ai dan au untuk mendengarkan bunyinya yang mengalir!',
          combos: [
            { text: 'tai', spoken: 'tai', label: 't + ai' },
            { text: 'pai', spoken: 'pai', label: 'p + ai' },
            { text: 'lau', spoken: 'lau', label: 'l + au' },
            { text: 'mau', spoken: 'mau', label: 'm + au' },
            { text: 'bau', spoken: 'bau', label: 'b + au' },
          ],
        },
        bubbleRounds: [
          { target: 'tai', spoken: 'tai', choices: ['tai', 'lau', 'pai', 'mau'] },
          { target: 'pai', spoken: 'pai', choices: ['mau', 'tai', 'pai', 'lau'] },
          { target: 'lau', spoken: 'lau', choices: ['bau', 'lau', 'tai', 'pai'] },
          { target: 'mau', spoken: 'mau', choices: ['lau', 'mau', 'bau', 'tai'] },
          { target: 'bau', spoken: 'bau', choices: ['pai', 'bau', 'mau', 'lau'] },
        ],
        buildWords: [
          {
            word: 'pantai',
            syllables: ['pan', 'tai'],
            distractors: ['lau', 'mau'],
            emoji: '🏖️',
            fact: 'Pantai punya pasir lembut dan ombak laut yang sejuk!',
            stickerId: 'pantai',
          },
          {
            word: 'pulau',
            syllables: ['pu', 'lau'],
            distractors: ['tai', 'pai'],
            emoji: '🏝️',
            fact: 'Indonesia adalah negara kepulauan dengan ribuan pulau indah!',
            stickerId: 'pantai',
          },
          {
            word: 'tupai',
            syllables: ['tu', 'pai'],
            distractors: ['lau', 'bau'],
            emoji: '🐿️',
            fact: 'Tupai lincah memanjat pohon dan suka menyimpan biji-bijian!',
            stickerId: 'pantai',
          },
        ],
      },
      {
        id: '3.6',
        islandId: 'pulau-3',
        islandNumber: 3,
        title: 'Dua Bunyi Huruf e',
        shortLabel: 'e Taling (me-ja) & e Pepet (e-mas)',
        icon: '🚂',
        introText:
          'Bab puncak Pulau 3! Di Bahasa Indonesia, huruf e punya dua bunyi: e terang seperti meja dan bebek, serta e lembut seperti emas dan kelapa. Yuk dengarkan bedanya bersama Tutu!',
        offlineTip:
          'Bandingkan bunyi "e" terang (ember, meja, bebek) dan "e" lembut (emas, kelapa) — lalu dengarkan keduanya sekaligus di kata KE-RE-TA!',
        rewardSticker: 'bintang',
        type: 'syllables',
        syllableFamily: {
          consonant: 'e / é',
          vowels: ['e'],
          prompt: 'Ketuk setiap kata untuk mendengarkan perbedaan bunyi e terang dan e lembut!',
          combos: [
            { text: 'em-ber', spoken: 'ember', label: 'e terang (taling)' },
            { text: 'be-bek', spoken: 'bebek', label: 'e terang (taling)' },
            { text: 'me-ja', spoken: 'meja', label: 'e terang (taling)' },
            { text: 'e-mas', spoken: 'emas', label: 'e lembut (pepet)' },
            { text: 'ke-la-pa', spoken: 'kelapa', label: 'e lembut (pepet)' },
          ],
        },
        bubbleRounds: [
          { target: 'em-ber', spoken: 'ember', choices: ['em-ber', 'e-mas', 'me-ja', 'be-bek'] },
          { target: 'be-bek', spoken: 'bebek', choices: ['ke-la-pa', 'be-bek', 'em-ber', 'e-mas'] },
          { target: 'me-ja', spoken: 'meja', choices: ['e-mas', 'me-ja', 'be-bek', 'ke-la-pa'] },
          { target: 'e-mas', spoken: 'emas', choices: ['em-ber', 'e-mas', 'ke-la-pa', 'me-ja'] },
          { target: 'ke-la-pa', spoken: 'kelapa', choices: ['me-ja', 'be-bek', 'ke-la-pa', 'e-mas'] },
        ],
        buildWords: [
          {
            word: 'meja',
            syllables: ['me', 'ja'],
            distractors: ['ke', 're'],
            emoji: '🪑',
            fact: 'Kata meja memakai bunyi e terang seperti pada ember dan bebek!',
            stickerId: 'bintang',
          },
          {
            word: 'emas',
            syllables: ['e', 'mas'],
            distractors: ['me', 'ta'],
            emoji: '🪙',
            fact: 'Kata emas memakai bunyi e lembut yang sering muncul di Bahasa Indonesia!',
            stickerId: 'bintang',
          },
          {
            word: 'kereta',
            syllables: ['ke', 're', 'ta'],
            distractors: ['me', 'ja'],
            emoji: '🚂',
            fact: 'Unik sekali! Kata ke-re-ta punya DUA bunyi e sekaligus: ke lembut dan re terang!',
            stickerId: 'bintang',
          },
        ],
      },
    ],
  },

  /* ===================== PULAU 4 (4 BAB: 4.1 – 4.4) ===================== */
  {
    id: 'pulau-4',
    number: 4,
    title: 'Pulau 4: Kalimat, Tanda Baca & Cerita',
    shortTitle: 'Kalimat & Cerita',
    subtitle: 'Usia 6–7 Tahun • Kelancaran, Intonasi & Pemahaman',
    ageRange: '6-7',
    themeColor: '#8B5CF6',
    lessons: [
      {
        id: '4.1',
        islandId: 'pulau-4',
        islandNumber: 4,
        title: 'Kalimat Pendek',
        shortLabel: 'S-P-O (3 Kata)',
        icon: '🐱',
        introText:
          'Selamat datang di Pulau 4, pulau para pembaca hebat! Yuk rangkai tiga kata menjadi kalimat pendek yang mudah dipahami!',
        offlineTip:
          'Setelah anak membaca 1 kalimat pendek, tanya ringan: "Siapa yang ada di kalimat itu dan sedang apa?"',
        rewardSticker: 'kucing',
        type: 'syllables',
        syllableFamily: {
          consonant: 'S-P-O',
          vowels: [],
          prompt: 'Ketuk setiap kata pembentuk kalimat untuk mendengarkan cara membacanya dengan lancar!',
          combos: [
            { text: 'Ibu', spoken: 'Ibu', label: 'Siapa' },
            { text: 'beli', spoken: 'beli', label: 'Melakukan' },
            { text: 'apel.', spoken: 'apel', label: 'Apa' },
            { text: 'Kucing', spoken: 'Kucing', label: 'Siapa' },
            { text: 'minum', spoken: 'minum', label: 'Melakukan' },
          ],
        },
        bubbleRounds: [
          { target: 'Ibu', spoken: 'Ibu', choices: ['Ibu', 'beli', 'minum', 'susu.'] },
          { target: 'beli', spoken: 'beli', choices: ['apel.', 'beli', 'Kucing', 'minum'] },
          { target: 'apel.', spoken: 'apel', choices: ['Ibu', 'apel.', 'minum', 'Kucing'] },
          { target: 'Kucing', spoken: 'Kucing', choices: ['Ibu', 'susu.', 'Kucing', 'beli'] },
          { target: 'minum', spoken: 'minum', choices: ['minum', 'apel.', 'Ibu', 'beli'] },
        ],
        buildWords: [
          {
            word: 'Ibu beli apel.',
            syllables: ['Ibu', 'beli', 'apel.'],
            distractors: ['minum'],
            emoji: '🍎',
            fact: 'Kalimat pendek terdiri dari pelaku, kegiatan, dan benda yang jelas!',
            stickerId: 'apel',
          },
          {
            word: 'Kucing minum susu.',
            syllables: ['Kucing', 'minum', 'susu.'],
            distractors: ['beli'],
            emoji: '🐱',
            fact: 'Membaca satu kalimat utuh membantu kita memahami maknanya!',
            stickerId: 'kucing',
          },
        ],
      },
      {
        id: '4.2',
        islandId: 'pulau-4',
        islandNumber: 4,
        title: 'Imbuhan & Tempat',
        shortLabel: 'me-, ber-, di-',
        icon: '⭐',
        introText:
          'Sekarang kita tambahkan kata kerja berimbuhan dan kata tempat seperti bermain dan di sungai agar kalimatmu makin hidup!',
        offlineTip:
          'Minta anak membuat 1 kalimat seru tentang kegiatannya hari ini memakai kata "bermain" atau "membaca".',
        rewardSticker: 'bintang',
        type: 'syllables',
        syllableFamily: {
          consonant: 'ber/di',
          vowels: [],
          prompt: 'Ketuk setiap kata berimbuhan dan keterangan tempat berikut!',
          combos: [
            { text: 'bermain', spoken: 'bermain', label: 'ber + main' },
            { text: 'membaca', spoken: 'membaca', label: 'mem + baca' },
            { text: 'di sungai.', spoken: 'di sungai', label: 'Tempat' },
            { text: 'Tutu', spoken: 'Tutu', label: 'Siapa' },
            { text: 'Gajah', spoken: 'Gajah', label: 'Siapa' },
          ],
        },
        bubbleRounds: [
          { target: 'bermain', spoken: 'bermain', choices: ['bermain', 'membaca', 'Tutu', 'Gajah'] },
          { target: 'membaca', spoken: 'membaca', choices: ['bola.', 'membaca', 'bermain', 'di sungai.'] },
          { target: 'di sungai.', spoken: 'di sungai', choices: ['Tutu', 'di sungai.', 'bermain', 'Gajah'] },
          { target: 'Tutu', spoken: 'Tutu', choices: ['Gajah', 'Tutu', 'bermain', 'membaca'] },
          { target: 'Gajah', spoken: 'Gajah', choices: ['Tutu', 'membaca', 'Gajah', 'di sungai.'] },
        ],
        buildWords: [
          {
            word: 'Tutu bermain bola.',
            syllables: ['Tutu', 'bermain', 'bola.'],
            distractors: ['membaca'],
            emoji: '⚽',
            fact: 'Imbuhan "ber-" menceritakan kegiatan yang sedang dilakukan!',
            stickerId: 'bintang',
          },
          {
            word: 'Gajah minum di sungai.',
            syllables: ['Gajah', 'minum', 'di sungai.'],
            distractors: ['bola.'],
            emoji: '🐘',
            fact: 'Kata "di sungai" memberi tahu di mana kegiatan berlangsung!',
            stickerId: 'gajah',
          },
        ],
      },
      {
        id: '4.3',
        islandId: 'pulau-4',
        islandNumber: 4,
        title: 'Tanda Baca & Intonasi',
        shortLabel: 'Titik (.) Tanya (?) Seru (!)',
        icon: '❓',
        introText:
          'Tanda baca membuat cerita jadi seru saat dibaca keras! Yuk bedakan tanda titik, tanda tanya, dan tanda seru bersama Tutu!',
        offlineTip:
          'Main ekspresi suara bersama anak: nada naik untuk tanda tanya (?) dan ceria untuk tanda seru (!).',
        rewardSticker: 'pelangi',
        type: 'syllables',
        syllableFamily: {
          consonant: '. ? !',
          vowels: [],
          prompt: 'Ketuk setiap kata dan tanda baca untuk mendengarkan intonasi yang tepat!',
          combos: [
            { text: 'Di mana', spoken: 'Di mana', label: 'Kata Tanya' },
            { text: 'Tutu?', spoken: 'Tutu?', label: 'Tanda Tanya (?)' },
            { text: 'Wah,', spoken: 'Wah', label: 'Seruan' },
            { text: 'indah!', spoken: 'indah!', label: 'Tanda Seru (!)' },
            { text: 'pelangi', spoken: 'pelangi', label: 'Benda' },
          ],
        },
        bubbleRounds: [
          { target: 'Di mana', spoken: 'Di mana', choices: ['Di mana', 'Wah,', 'indah!', 'Tutu?'] },
          { target: 'Tutu?', spoken: 'Tutu?', choices: ['pelangi', 'Tutu?', 'Wah,', 'indah!'] },
          { target: 'Wah,', spoken: 'Wah', choices: ['Di mana', 'Wah,', 'pelangi', 'Tutu?'] },
          { target: 'indah!', spoken: 'indah!', choices: ['Di mana', 'Tutu?', 'indah!', 'pelangi'] },
          { target: 'pelangi', spoken: 'pelangi', choices: ['Wah,', 'indah!', 'pelangi', 'Di mana'] },
        ],
        buildWords: [
          {
            word: 'Di mana bola Tutu?',
            syllables: ['Di mana', 'bola', 'Tutu?'],
            distractors: ['Wah,'],
            emoji: '❓',
            fact: 'Tanda tanya (?) dibaca dengan nada sedikit naik di akhir kalimat!',
            stickerId: 'pelangi',
          },
          {
            word: 'Wah, pelangi indah!',
            syllables: ['Wah,', 'pelangi', 'indah!'],
            distractors: ['Di mana'],
            emoji: '🌈',
            fact: 'Tanda seru (!) menunjukkan rasa kagum atau semangat!',
            stickerId: 'pelangi',
          },
        ],
      },
      {
        id: '4.4',
        islandId: 'pulau-4',
        islandNumber: 4,
        title: 'Cerita & Budi Pekerti',
        shortLabel: 'Paham Alur & Berbagi',
        icon: '📖',
        introText:
          'Selamat! Kamu tiba di bab puncak Pulau 4! Yuk rangkai kalimat penuh pesan baik lalu lanjut membaca koleksi Buku Cerita Tutu!',
        offlineTip:
          'Bacalah 1 buku cerita bersama anak sebelum tidur lalu diskusikan pesan baik dari ceritanya.',
        rewardSticker: 'kue',
        type: 'syllables',
        syllableFamily: {
          consonant: '📖',
          vowels: [],
          prompt: 'Ketuk setiap kata pesan baik berikut sebelum merakit kalimat ceritanya!',
          combos: [
            { text: 'berbagi', spoken: 'berbagi', label: 'Kebaikan' },
            { text: 'kue.', spoken: 'kue', label: 'Benda' },
            { text: 'Ayo', spoken: 'Ayo', label: 'Ajakan' },
            { text: 'cuci', spoken: 'cuci', label: 'Kebersihan' },
            { text: 'tangan!', spoken: 'tangan!', label: 'Tanda Seru' },
          ],
        },
        bubbleRounds: [
          { target: 'berbagi', spoken: 'berbagi', choices: ['berbagi', 'cuci', 'Ayo', 'kue.'] },
          { target: 'kue.', spoken: 'kue', choices: ['Ayo', 'kue.', 'berbagi', 'tangan!'] },
          { target: 'Ayo', spoken: 'Ayo', choices: ['tangan!', 'Ayo', 'berbagi', 'kue.'] },
          { target: 'cuci', spoken: 'cuci', choices: ['kue.', 'cuci', 'tangan!', 'berbagi'] },
          { target: 'tangan!', spoken: 'tangan!', choices: ['cuci', 'berbagi', 'tangan!', 'Ayo'] },
        ],
        buildWords: [
          {
            word: 'Tutu berbagi kue.',
            syllables: ['Tutu', 'berbagi', 'kue.'],
            distractors: ['cuci'],
            emoji: '🧁',
            fact: 'Berbagi membuat teman senang dan persahabatan makin hangat!',
            stickerId: 'kue',
          },
          {
            word: 'Ayo cuci tangan!',
            syllables: ['Ayo', 'cuci', 'tangan!'],
            distractors: ['berbagi'],
            emoji: '🧼',
            fact: 'Mencuci tangan pakai sabun menjaga tubuh tetap bersih dan sehat!',
            stickerId: 'bintang',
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

export interface UnlockOptions {
  /** Active child age range (`3-4` -> Pulau 1, `4-5` -> Pulau 2, `5-6` -> Pulau 3, `6-7` -> Pulau 4) */
  ageRange?: '3-4' | '4-5' | '5-6' | '6-7';
  /** Explicit starting island override set by Parent Zone or Placement Test (`pulau-1`..`pulau-4`) */
  startingIslandId?: string;
}

export function getIslandNumber(islandId?: string): number {
  const found = ISLANDS.find((isl) => isl.id === islandId);
  return found ? found.number : 1;
}

export function getDefaultIslandIdForAge(ageRange?: '3-4' | '4-5' | '5-6' | '6-7'): string {
  switch (ageRange) {
    case '4-5':
      return 'pulau-2';
    case '5-6':
      return 'pulau-3';
    case '6-7':
      return 'pulau-4';
    case '3-4':
    default:
      return 'pulau-1';
  }
}

export function getEffectiveStartingIslandNumber(options?: UnlockOptions): number {
  if (options?.startingIslandId) {
    return getIslandNumber(options.startingIslandId);
  }
  if (options?.ageRange) {
    return getIslandNumber(getDefaultIslandIdForAge(options.ageRange));
  }
  return 1;
}

export function isLessonUnlocked(
  lessonId: string,
  completedLessons: Record<string, { stars: number }>,
  options?: UnlockOptions
): boolean {
  const idx = getLessonIndex(lessonId);
  if (idx < 0) return false;
  if (idx === 0) return true;

  const lesson = ALL_LESSONS[idx];
  const startIslandNum = getEffectiveStartingIslandNumber(options);

  // All islands below the child's starting island are open for optional review
  if (lesson.islandNumber < startIslandNum) {
    return true;
  }

  // First lesson of the child's starting island is immediately open
  if (lesson.islandNumber === startIslandNum) {
    const island = ISLANDS.find((isl) => isl.number === startIslandNum);
    if (island && island.lessons[0]?.id === lesson.id) {
      return true;
    }
  }

  const prev = ALL_LESSONS[idx - 1];
  return Boolean(completedLessons[prev.id]);
}

export function isIslandUnlocked(
  islandId: string,
  completedLessons: Record<string, { stars: number }>,
  options?: UnlockOptions
): boolean {
  const firstLesson = ALL_LESSONS.find((l) => l.islandId === islandId);
  if (!firstLesson) return false;
  return isLessonUnlocked(firstLesson.id, completedLessons, options);
}

export function getCurrentActiveLesson(
  completedLessons: Record<string, { stars: number }>,
  options?: UnlockOptions
): Lesson {
  const startIslandNum = getEffectiveStartingIslandNumber(options);

  // Prefer the first uncompleted unlocked lesson at or above the child's starting island
  const primary = ALL_LESSONS.find(
    (l) =>
      l.islandNumber >= startIslandNum &&
      !completedLessons[l.id] &&
      isLessonUnlocked(l.id, completedLessons, options)
  );
  if (primary) return primary;

  // Fallback to any remaining uncompleted review lesson, or the final lesson
  return (
    ALL_LESSONS.find(
      (l) => !completedLessons[l.id] && isLessonUnlocked(l.id, completedLessons, options)
    ) || ALL_LESSONS[ALL_LESSONS.length - 1]
  );
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    levelTarget: 'pulau-1',
    prompt: 'Ketuk huruf a!',
    spoken: 'Yuk coba dulu! Ketuk huruf a!',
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
    levelTarget: 'pulau-3',
    prompt: 'Mana kata pe-la-ngi?',
    spoken: 'Satu lagi ya! Mana tulisan pe la ngi?',
    target: 'pe-la-ngi',
    options: [
      { value: 'pan-tai', display: 'pan-tai' },
      { value: 'pe-la-ngi', display: 'pe-la-ngi' },
      { value: 'bu-lan', display: 'bu-lan' },
    ],
  },
];

/**
 * Offline-first mirror of `packages/curriculum/stories.json`.
 * At runtime, `/story` fetches live from `GET /api/v1/curriculum/stories` and falls back here seamlessly.
 */
export const STORY_BOOKS: StoryBook[] = [
  {
    id: 'cerita-tutu-pulau-1',
    islandNumber: 1,
    coverEmoji: '🍎',
    title: 'Teman Tutu di Pulau 1',
    titleEn: "Tutu's Friends on Island 1",
    subtitle: 'Cerita Interaktif • Pulau 1 (2 Kata Sederhana)',
    subtitleEn: 'Interactive Story • Island 1 (2 Simple Words)',
    rewardSticker: 'apel',
    pages: [
      {
        bg: 'linear-gradient(180deg, #FEF9C3 0%, #DCFCE7 100%)',
        sceneItems: [
          { emoji: '☀️', label: 'Matahari pagi tersenyum cerah di Pulau 1!', x: 18, y: 32, size: 56 },
          { emoji: '🐢', label: 'Halo! Aku Tutu! Ayo lihat buah manis di Pulau 1!', x: 46, y: 56, size: 78 },
          { emoji: '🍎', label: 'Apel merah ini renyah dan manis sekali!', x: 76, y: 54, size: 66 },
        ],
        words: [
          { text: 'Ini', syllables: 'i - ni' },
          { text: 'apel.', syllables: 'a - pel' },
        ],
        sentenceEn: 'This is an apple.',
      },
      {
        bg: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 100%)',
        sceneItems: [
          { emoji: '💧', label: 'Air laut di Pulau 1 bersih dan sejuk!', x: 22, y: 30, size: 54 },
          { emoji: '🐠', label: 'Blub blub! Ikan warna-warni berenang riang di air!', x: 54, y: 52, size: 78 },
          { emoji: '🐢', label: 'Tutu senang sekali menyapa ikan kecil!', x: 78, y: 56, size: 68 },
        ],
        words: [
          { text: 'Ini', syllables: 'i - ni' },
          { text: 'ikan.', syllables: 'i - kan' },
        ],
        sentenceEn: 'This is a fish.',
      },
      {
        bg: 'linear-gradient(180deg, #FDE68A 0%, #BBF7D0 100%)',
        sceneItems: [
          { emoji: '🐢', label: 'Ayo main bola bersama Tutu di taman!', x: 32, y: 54, size: 76 },
          { emoji: '⚽', label: 'Boing! Bola bulat memantul tinggi di rumput!', x: 60, y: 58, size: 64 },
          { emoji: '⭐', label: 'Hore! Kamu hebat sudah membaca buku Pulau 1!', x: 78, y: 26, size: 58 },
        ],
        words: [
          { text: 'Ini', syllables: 'i - ni' },
          { text: 'bola!', syllables: 'bo - la' },
        ],
        sentenceEn: 'This is a ball!',
      },
    ],
    quiz: {
      question: 'Hewan apa yang berenang di air tadi?',
      questionEn: 'Which animal was swimming in the water?',
      spoken: 'Hebat! Hewan apa yang berenang di air tadi?',
      spokenEn: 'Awesome! Which animal was swimming in the water?',
      correct: 'ikan',
      options: [
        { id: 'ikan', emoji: '🐠', label: 'Ikan', labelEn: 'Fish' },
        { id: 'apel', emoji: '🍎', label: 'Apel', labelEn: 'Apple' },
        { id: 'bola', emoji: '⚽', label: 'Bola', labelEn: 'Ball' },
      ],
    },
  },
  {
    id: 'cerita-tutu-susu',
    islandNumber: 2,
    coverEmoji: '🥛',
    title: 'Tutu Berbagi Susu & Kue',
    titleEn: 'Tutu Shares Milk & Cupcakes',
    subtitle: 'Cerita Interaktif • Pulau 2 (Suku Kata Terbuka)',
    subtitleEn: 'Interactive Story • Island 2 (Open Syllables)',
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
        sentenceEn: 'This morning Tutu brings fresh milk.',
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
        sentenceEn: 'Cow likes to play ball and eat cupcakes.',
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
        sentenceEn: 'Tutu and Cow feel so happy!',
      },
    ],
    quiz: {
      question: 'Tadi Tutu membawa minuman apa untuk Sapi?',
      questionEn: 'What drink did Tutu bring for Cow?',
      spoken: 'Hebat! Sekarang tebak ya: tadi Tutu membawa minuman apa untuk Sapi?',
      spokenEn: 'Great job! What drink did Tutu bring for Cow?',
      correct: 'susu',
      options: [
        { id: 'susu', emoji: '🥛', label: 'Susu', labelEn: 'Milk' },
        { id: 'bola', emoji: '⚽', label: 'Bola', labelEn: 'Ball' },
        { id: 'topi', emoji: '👒', label: 'Topi', labelEn: 'Hat' },
      ],
    },
  },
  {
    id: 'cerita-cuci-tangan',
    islandNumber: 3,
    coverEmoji: '🧼',
    title: 'Ayo Cuci Tangan!',
    titleEn: "Let's Wash Our Hands!",
    subtitle: 'Cerita Interaktif • Pulau 3 (Kebersihan & Kebiasaan Baik)',
    subtitleEn: 'Interactive Story • Island 3 (Clean & Healthy Habits)',
    rewardSticker: 'roti',
    pages: [
      {
        bg: 'linear-gradient(180deg, #DBEAFE 0%, #DCFCE7 100%)',
        sceneItems: [
          { emoji: '⚽', label: 'Habis main bola di taman, tangan penuh debu!', x: 24, y: 58, size: 60 },
          { emoji: '🐢', label: 'Ayo kita cuci tangan dulu sebelum makan roti!', x: 52, y: 50, size: 78 },
          { emoji: '🐼', label: 'Panda ikut antre cuci tangan pakai sabun!', x: 78, y: 54, size: 68 },
        ],
        words: [
          { text: 'Habis', syllables: 'ha - bis' },
          { text: 'main', syllables: 'ma - in' },
          { text: 'bola,', syllables: 'bo - la' },
          { text: 'tangan', syllables: 'ta - ngan' },
          { text: 'kotor.', syllables: 'ko - tor' },
        ],
        sentenceEn: 'After playing ball, our hands get dirty.',
      },
      {
        bg: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 100%)',
        sceneItems: [
          { emoji: '💧', label: 'Air mengalir jernih membilas busa sabun!', x: 28, y: 40, size: 62 },
          { emoji: '🧼', label: 'Gosok telapak tangan dan sela jari sampai bersih!', x: 52, y: 56, size: 70 },
          { emoji: '✨', label: 'Kuman pergi, tangan wangi dan bersih!', x: 76, y: 42, size: 62 },
        ],
        words: [
          { text: 'Tutu', syllables: 'tu - tu' },
          { text: 'cuci', syllables: 'cu - ci' },
          { text: 'tangan', syllables: 'ta - ngan' },
          { text: 'pakai', syllables: 'pa - kai' },
          { text: 'sabun.', syllables: 'sa - bun' },
        ],
        sentenceEn: 'Tutu washes hands with soap.',
      },
      {
        bg: 'linear-gradient(180deg, #FEF3C7 0%, #DCFCE7 100%)',
        sceneItems: [
          { emoji: '🍞', label: 'Roti keju hangat siap disantap bersama!', x: 32, y: 56, size: 64 },
          { emoji: '🐢', label: 'Tangan bersih bikin perut selalu sehat!', x: 56, y: 50, size: 76 },
          { emoji: '🐼', label: 'Nyam nyam, enak sekali!', x: 78, y: 54, size: 68 },
        ],
        words: [
          { text: 'Tangan', syllables: 'ta - ngan' },
          { text: 'bersih,', syllables: 'ber - sih' },
          { text: 'ayo', syllables: 'a - yo' },
          { text: 'makan', syllables: 'ma - kan' },
          { text: 'roti!', syllables: 'ro - ti' },
        ],
        sentenceEn: "Clean hands! Let's eat bread!",
      },
    ],
    quiz: {
      question: 'Sebelum makan roti, apa yang dipakai Tutu untuk mencuci tangan?',
      questionEn: 'Before eating bread, what did Tutu use to wash hands?',
      spoken: 'Hebat! Sebelum makan roti, apa yang dipakai Tutu untuk mencuci tangan?',
      spokenEn: 'Awesome! Before eating bread, what did Tutu use to wash hands?',
      correct: 'sabun',
      options: [
        { id: 'sabun', emoji: '🧼', label: 'Sabun', labelEn: 'Soap' },
        { id: 'sepeda', emoji: '🚲', label: 'Sepeda', labelEn: 'Bicycle' },
        { id: 'buku', emoji: '📘', label: 'Buku', labelEn: 'Book' },
      ],
    },
  },
  {
    id: 'cerita-pelangi-pantai',
    islandNumber: 3,
    coverEmoji: '🌈',
    title: 'Pelangi di Pantai Pulau Kata',
    titleEn: 'Rainbow at the Island Beach',
    subtitle: 'Cerita Interaktif • Pulau 3 (Sengau ng & Diftong)',
    subtitleEn: 'Interactive Story • Island 3 (Nasal ng & Diphthongs)',
    rewardSticker: 'pelangi',
    pages: [
      {
        bg: 'linear-gradient(180deg, #CBD5E1 0%, #BAE6FD 100%)',
        sceneItems: [
          { emoji: '☁️', label: 'Awan menurunkan hujan rintik-rintik di pantai!', x: 26, y: 24, size: 68 },
          { emoji: '🌴', label: 'Pohon kelapa bergoyang ditiup angin pantai.', x: 74, y: 48, size: 72 },
          { emoji: '🐢', label: 'Tutu berteduh sambil melihat ombak laut.', x: 48, y: 60, size: 74 },
        ],
        words: [
          { text: 'Hujan', syllables: 'hu - jan' },
          { text: 'turun', syllables: 'tu - run' },
          { text: 'di', syllables: 'di' },
          { text: 'pantai', syllables: 'pan - tai' },
          { text: 'pulau.', syllables: 'pu - lau' },
        ],
        sentenceEn: 'Rain falls on the island beach.',
      },
      {
        bg: 'linear-gradient(180deg, #BAE6FD 0%, #FEF08A 100%)',
        sceneItems: [
          { emoji: '☀️', label: 'Matahari muncul kembali dengan cerah!', x: 20, y: 22, size: 62 },
          { emoji: '🌈', label: 'Wah! Pelangi tujuh warna melengkung indah!', x: 54, y: 36, size: 88 },
          { emoji: '🐸', label: 'Krok! Katak ikut melompat kagum melihat pelangi.', x: 76, y: 64, size: 60 },
        ],
        words: [
          { text: 'Wah,', syllables: 'wah' },
          { text: 'pelangi', syllables: 'pe - la - ngi' },
          { text: 'muncul', syllables: 'mun - cul' },
          { text: 'sangat', syllables: 'sa - ngat' },
          { text: 'indah!', syllables: 'in - dah' },
        ],
        sentenceEn: 'Wow, a beautiful rainbow appears!',
      },
      {
        bg: 'linear-gradient(180deg, #E0F2FE 0%, #DCFCE7 100%)',
        sceneItems: [
          { emoji: '🌸', label: 'Bunga di tepi pantai mekar segar sesudah hujan!', x: 26, y: 62, size: 58 },
          { emoji: '🐢', label: 'Tutu bersyukur melihat alam yang indah!', x: 52, y: 54, size: 76 },
          { emoji: '🌈', label: 'Pelangi punya warna merah, jingga, kuning, hijau, biru!', x: 76, y: 32, size: 68 },
        ],
        words: [
          { text: 'Tutu', syllables: 'tu - tu' },
          { text: 'dan', syllables: 'dan' },
          { text: 'Katak', syllables: 'ka - tak' },
          { text: 'sangat', syllables: 'sa - ngat' },
          { text: 'senang!', syllables: 'se - nang' },
        ],
        sentenceEn: 'Tutu and Frog feel very happy!',
      },
    ],
    quiz: {
      question: 'Apa yang muncul indah di langit pantai setelah hujan reda?',
      questionEn: 'What appeared in the beach sky after the rain stopped?',
      spoken: 'Keren! Apa yang muncul indah di langit pantai setelah hujan reda?',
      spokenEn: 'Amazing! What appeared in the beach sky after the rain stopped?',
      correct: 'pelangi',
      options: [
        { id: 'pelangi', emoji: '🌈', label: 'Pelangi', labelEn: 'Rainbow' },
        { id: 'ember', emoji: '🪣', label: 'Ember', labelEn: 'Bucket' },
        { id: 'lampu', emoji: '💡', label: 'Lampu', labelEn: 'Lamp' },
      ],
    },
  },
  {
    id: 'cerita-kebun-tutu',
    islandNumber: 4,
    coverEmoji: '🐘',
    title: 'Petualangan ke Kebun Gajah',
    titleEn: "Adventure to Elephant's Garden",
    subtitle: 'Cerita Interaktif • Pulau 4 (Kalimat & Tanda Baca)',
    subtitleEn: 'Interactive Story • Island 4 (Sentences & Punctuation)',
    rewardSticker: 'bintang',
    pages: [
      {
        bg: 'linear-gradient(180deg, #DCFCE7 0%, #FEF9C3 100%)',
        sceneItems: [
          { emoji: '🐘', label: 'Gajah besar sedang menyiram kebun apel dengan belalainya!', x: 30, y: 50, size: 84 },
          { emoji: '🍎', label: 'Buah apel merah siap dipetik di kebun!', x: 62, y: 42, size: 58 },
          { emoji: '🐢', label: 'Halo Gajah! Boleh Tutu bantu memetik buah?', x: 76, y: 60, size: 70 },
        ],
        words: [
          { text: 'Gajah', syllables: 'ga - jah' },
          { text: 'besar', syllables: 'be - sar' },
          { text: 'menyiram', syllables: 'me - nyi - ram' },
          { text: 'kebun', syllables: 'ke - bun' },
          { text: 'apel.', syllables: 'a - pel' },
        ],
        sentenceEn: 'Big Elephant waters the apple garden.',
      },
      {
        bg: 'linear-gradient(180deg, #BAE6FD 0%, #DCFCE7 100%)',
        sceneItems: [
          { emoji: '🚲', label: 'Tutu membawa keranjang apel dengan sepeda!', x: 32, y: 58, size: 68 },
          { emoji: '🦓', label: 'Zebra bertanya: Di mana keranjang buah kita?', x: 68, y: 50, size: 76 },
        ],
        words: [
          { text: 'Di mana', syllables: 'di ma - na' },
          { text: 'keranjang', syllables: 'ke - ran - jang' },
          { text: 'apel', syllables: 'a - pel' },
          { text: 'merah', syllables: 'me - rah' },
          { text: 'itu?', syllables: 'i - tu' },
        ],
        sentenceEn: 'Where is that basket of red apples?',
      },
      {
        bg: 'linear-gradient(180deg, #FDE68A 0%, #BBF7D0 100%)',
        sceneItems: [
          { emoji: '🐘', label: 'Terima kasih Tutu dan Zebra sudah membantu!', x: 28, y: 50, size: 80 },
          { emoji: '⭐', label: 'Bekerja sama membuat pekerjaan cepat selesai!', x: 54, y: 28, size: 62 },
          { emoji: '🐢', label: 'Hore! Bekerja sama itu seru sekali!', x: 74, y: 58, size: 72 },
        ],
        words: [
          { text: 'Wah,', syllables: 'wah' },
          { text: 'bekerja', syllables: 'be - ker - ja' },
          { text: 'sama', syllables: 'sa - ma' },
          { text: 'sungguh', syllables: 'sung - guh' },
          { text: 'seru!', syllables: 'se - ru' },
        ],
        sentenceEn: 'Wow, working together is so much fun!',
      },
    ],
    quiz: {
      question: 'Siapa yang menyiram kebun apel dengan belalainya?',
      questionEn: 'Who watered the apple garden with a trunk?',
      spoken: 'Luar biasa! Siapa yang menyiram kebun apel dengan belalainya?',
      spokenEn: 'Wonderful! Who watered the apple garden with a trunk?',
      correct: 'gajah',
      options: [
        { id: 'gajah', emoji: '🐘', label: 'Gajah', labelEn: 'Elephant' },
        { id: 'ikan', emoji: '🐠', label: 'Ikan', labelEn: 'Fish' },
        { id: 'kuda', emoji: '🐴', label: 'Kuda', labelEn: 'Horse' },
      ],
    },
  },
];

export const STORY_BOOK: StoryBook = STORY_BOOKS[0];
