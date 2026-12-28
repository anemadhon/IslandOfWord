export interface Point {
  x: number;
  y: number;
}

export type StrokeSegment =
  | { kind: 'line'; to: Point }
  | { kind: 'quad'; cp: Point; to: Point }
  | { kind: 'cubic'; cp1: Point; cp2: Point; to: Point };

export interface LetterStrokeDef {
  /** Short Indonesian step instruction shown to parent/child */
  hint: string;
  /** Starting coordinate in the 320x260 canvas space */
  start: Point;
  /** Ordered geometric segments forming this stroke (empty for dot strokes) */
  segments: StrokeSegment[];
  /** True for dot strokes such as the dot on `i` or `j` */
  isDot?: boolean;
}

export interface LetterGuide {
  letter: string;
  strokes: LetterStrokeDef[];
}

export interface SampledStroke {
  hint: string;
  isDot: boolean;
  points: Point[];
}

export const TRACER_WIDTH = 320;
export const TRACER_HEIGHT = 260;

// Preschool ruled handwriting guide lines (320 x 260 canvas)
export const GUIDE_LINES = {
  top: 44,      // ascender / uppercase top
  mid: 106,     // x-height top
  base: 200,    // baseline
  desc: 242,    // descender bottom
};

const L = (x: number, y: number): StrokeSegment => ({ kind: 'line', to: { x, y } });
const Q = (cx: number, cy: number, x: number, y: number): StrokeSegment => ({
  kind: 'quad',
  cp: { x: cx, y: cy },
  to: { x, y },
});
const C = (
  c1x: number,
  c1y: number,
  c2x: number,
  c2y: number,
  x: number,
  y: number
): StrokeSegment => ({
  kind: 'cubic',
  cp1: { x: c1x, y: c1y },
  cp2: { x: c2x, y: c2y },
  to: { x, y },
});

/**
 * Curated Indonesian PAUD/TK handwriting stroke guides in 320x260 coordinates.
 * Every letter uses explicit sequential strokes so multi-part letters (e.g. `a`, `b`, `d`, `i`, `t`, `m`, `A`)
 * require each stroke to be traced in order and never auto-complete prematurely on stroke 1.
 */
const LETTER_GUIDES: Record<string, LetterStrokeDef[]> = {
  // Bab 1.1: a, i, o
  a: [
    {
      hint: 'Tarik garis lurus dari atas ke bawah',
      start: { x: 198, y: 106 },
      segments: [L(198, 200)],
    },
    {
      hint: 'Buat perut bulat di sebelah kiri',
      start: { x: 198, y: 124 },
      segments: [
        C(186, 102, 120, 102, 118, 153),
        C(116, 204, 186, 204, 198, 182),
      ],
    },
  ],
  i: [
    {
      hint: 'Tarik garis lurus dari atas ke bawah',
      start: { x: 160, y: 108 },
      segments: [L(160, 200)],
    },
    {
      hint: 'Ketuk titik di atas huruf i',
      start: { x: 160, y: 72 },
      segments: [],
      isDot: true,
    },
  ],
  o: [
    {
      hint: 'Buat lingkaran penuh huruf o',
      start: { x: 160, y: 106 },
      segments: [
        C(106, 106, 106, 200, 160, 200),
        C(214, 200, 214, 106, 160, 106),
      ],
    },
  ],

  // Bab 1.2: m, s, b
  m: [
    {
      hint: 'Tarik garis lurus pertama ke bawah',
      start: { x: 86, y: 106 },
      segments: [L(86, 200)],
    },
    {
      hint: 'Buat lengkung bukit pertama ke bawah',
      start: { x: 86, y: 132 },
      segments: [
        C(94, 102, 152, 102, 160, 134),
        L(160, 200),
      ],
    },
    {
      hint: 'Buat lengkung bukit kedua ke bawah',
      start: { x: 160, y: 132 },
      segments: [
        C(168, 102, 226, 102, 234, 134),
        L(234, 200),
      ],
    },
  ],
  s: [
    {
      hint: 'Ikuti lengkung huruf s dari atas ke bawah',
      start: { x: 196, y: 120 },
      segments: [
        C(186, 100, 126, 100, 124, 128),
        C(122, 152, 198, 150, 198, 176),
        C(198, 204, 132, 204, 122, 184),
      ],
    },
  ],
  b: [
    {
      hint: 'Tarik garis tinggi dari atas ke bawah',
      start: { x: 124, y: 44 },
      segments: [L(124, 200)],
    },
    {
      hint: 'Buat perut bulat di sebelah kanan',
      start: { x: 124, y: 124 },
      segments: [
        C(136, 102, 202, 102, 204, 153),
        C(206, 204, 136, 204, 124, 182),
      ],
    },
  ],

  // Bab 1.3: l, t, d
  l: [
    {
      hint: 'Tarik garis lurus tinggi dari atas ke bawah',
      start: { x: 160, y: 44 },
      segments: [L(160, 200)],
    },
  ],
  t: [
    {
      hint: 'Tarik garis dari atas ke bawah lalu melengkung',
      start: { x: 152, y: 54 },
      segments: [
        L(152, 182),
        Q(152, 202, 182, 198),
      ],
    },
    {
      hint: 'Tarik garis mendatar di tengah',
      start: { x: 122, y: 108 },
      segments: [L(194, 108)],
    },
  ],
  d: [
    {
      hint: 'Tarik garis tinggi di kanan dari atas ke bawah',
      start: { x: 196, y: 44 },
      segments: [L(196, 200)],
    },
    {
      hint: 'Buat perut bulat di sebelah kiri',
      start: { x: 196, y: 124 },
      segments: [
        C(184, 102, 118, 102, 116, 153),
        C(114, 204, 184, 204, 196, 182),
      ],
    },
  ],

  // Bab 1.4: g, r, c
  g: [
    {
      hint: 'Buat kepala bulat huruf g',
      start: { x: 196, y: 122 },
      segments: [
        C(184, 102, 118, 102, 118, 149),
        C(118, 196, 184, 196, 196, 174),
      ],
    },
    {
      hint: 'Tarik ekor ke bawah lalu melengkung ke kiri',
      start: { x: 196, y: 106 },
      segments: [
        L(196, 206),
        C(196, 244, 134, 246, 122, 224),
      ],
    },
  ],
  r: [
    {
      hint: 'Tarik garis lurus ke bawah',
      start: { x: 132, y: 106 },
      segments: [L(132, 200)],
    },
    {
      hint: 'Buat lengkung kecil ke kanan atas',
      start: { x: 132, y: 134 },
      segments: [Q(146, 102, 196, 112)],
    },
  ],
  c: [
    {
      hint: 'Buat lengkung terbuka huruf c',
      start: { x: 196, y: 120 },
      segments: [
        C(180, 100, 116, 104, 116, 153),
        C(116, 202, 180, 206, 196, 186),
      ],
    },
  ],

  // Bab 1.5: h, w, y
  h: [
    {
      hint: 'Tarik garis tinggi dari atas ke bawah',
      start: { x: 122, y: 44 },
      segments: [L(122, 200)],
    },
    {
      hint: 'Buat lengkung bukit ke kanan lalu turun',
      start: { x: 122, y: 134 },
      segments: [
        C(132, 102, 196, 102, 200, 136),
        L(200, 200),
      ],
    },
  ],
  w: [
    {
      hint: 'Tarik garis zig-zag huruf w',
      start: { x: 84, y: 106 },
      segments: [
        L(118, 200),
        L(160, 126),
        L(202, 200),
        L(236, 106),
      ],
    },
  ],
  y: [
    {
      hint: 'Tarik garis miring ke kanan bawah',
      start: { x: 118, y: 106 },
      segments: [L(160, 194)],
    },
    {
      hint: 'Tarik garis miring panjang ke kiri bawah',
      start: { x: 204, y: 106 },
      segments: [L(130, 240)],
    },
  ],

  // Bab 1.6: f, z, A
  f: [
    {
      hint: 'Buat lengkung tongkat lalu tarik lurus ke bawah',
      start: { x: 194, y: 56 },
      segments: [
        C(184, 38, 148, 42, 148, 74),
        L(148, 200),
      ],
    },
    {
      hint: 'Tarik garis mendatar di tengah',
      start: { x: 116, y: 112 },
      segments: [L(188, 112)],
    },
  ],
  z: [
    {
      hint: 'Tarik ke kanan, miring ke kiri bawah, lalu ke kanan',
      start: { x: 116, y: 108 },
      segments: [
        L(204, 108),
        L(116, 198),
        L(204, 198),
      ],
    },
  ],
  // Complete Uppercase A–Z guides (spanning GUIDE_LINES.top=44 to GUIDE_LINES.base=200)
  A: [
    {
      hint: 'Tarik garis miring dari puncak ke kiri bawah',
      start: { x: 160, y: 46 },
      segments: [L(98, 200)],
    },
    {
      hint: 'Tarik garis miring dari puncak ke kanan bawah',
      start: { x: 160, y: 46 },
      segments: [L(222, 200)],
    },
    {
      hint: 'Tarik garis mendatar di tengah',
      start: { x: 118, y: 150 },
      segments: [L(202, 150)],
    },
  ],
  B: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 112, y: 44 },
      segments: [L(112, 200)],
    },
    {
      hint: 'Buat lengkung perut atas ke kanan',
      start: { x: 112, y: 44 },
      segments: [
        L(164, 44),
        C(212, 44, 212, 120, 164, 120),
        L(112, 120),
      ],
    },
    {
      hint: 'Buat lengkung perut bawah ke kanan',
      start: { x: 112, y: 120 },
      segments: [
        L(170, 120),
        C(222, 120, 222, 200, 170, 200),
        L(112, 200),
      ],
    },
  ],
  C: [
    {
      hint: 'Buat lengkung besar huruf C dari kanan atas ke kanan bawah',
      start: { x: 210, y: 70 },
      segments: [
        C(186, 38, 106, 44, 106, 122),
        C(106, 200, 186, 206, 210, 174),
      ],
    },
  ],
  D: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 112, y: 44 },
      segments: [L(112, 200)],
    },
    {
      hint: 'Buat lengkung besar ke kanan dari atas ke bawah',
      start: { x: 112, y: 44 },
      segments: [
        L(152, 44),
        C(224, 44, 224, 200, 152, 200),
        L(112, 200),
      ],
    },
  ],
  E: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 116, y: 44 },
      segments: [L(116, 200)],
    },
    {
      hint: 'Tarik garis mendatar atas ke kanan',
      start: { x: 116, y: 44 },
      segments: [L(206, 44)],
    },
    {
      hint: 'Tarik garis mendatar tengah ke kanan',
      start: { x: 116, y: 120 },
      segments: [L(194, 120)],
    },
    {
      hint: 'Tarik garis mendatar bawah ke kanan',
      start: { x: 116, y: 200 },
      segments: [L(206, 200)],
    },
  ],
  F: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 118, y: 44 },
      segments: [L(118, 200)],
    },
    {
      hint: 'Tarik garis mendatar atas ke kanan',
      start: { x: 118, y: 44 },
      segments: [L(208, 44)],
    },
    {
      hint: 'Tarik garis mendatar tengah ke kanan',
      start: { x: 118, y: 120 },
      segments: [L(194, 120)],
    },
  ],
  G: [
    {
      hint: 'Buat lengkung besar huruf G lalu naik sedikit',
      start: { x: 210, y: 72 },
      segments: [
        C(186, 38, 104, 44, 104, 122),
        C(104, 202, 188, 208, 212, 168),
        L(212, 126),
      ],
    },
    {
      hint: 'Tarik garis mendatar ke dalam di tengah',
      start: { x: 164, y: 126 },
      segments: [L(212, 126)],
    },
  ],
  H: [
    {
      hint: 'Tarik garis tegak kiri dari atas ke bawah',
      start: { x: 112, y: 44 },
      segments: [L(112, 200)],
    },
    {
      hint: 'Tarik garis tegak kanan dari atas ke bawah',
      start: { x: 208, y: 44 },
      segments: [L(208, 200)],
    },
    {
      hint: 'Tarik garis mendatar penghubung di tengah',
      start: { x: 112, y: 122 },
      segments: [L(208, 122)],
    },
  ],
  I: [
    {
      hint: 'Tarik garis tegak di tengah dari atas ke bawah',
      start: { x: 160, y: 44 },
      segments: [L(160, 200)],
    },
    {
      hint: 'Tarik garis mendatar di atas',
      start: { x: 122, y: 44 },
      segments: [L(198, 44)],
    },
    {
      hint: 'Tarik garis mendatar di bawah',
      start: { x: 122, y: 200 },
      segments: [L(198, 200)],
    },
  ],
  J: [
    {
      hint: 'Tarik garis ke bawah lalu melengkung ke kiri',
      start: { x: 184, y: 44 },
      segments: [
        L(184, 158),
        C(184, 204, 118, 206, 112, 166),
      ],
    },
    {
      hint: 'Tarik garis mendatar di atas',
      start: { x: 136, y: 44 },
      segments: [L(210, 44)],
    },
  ],
  K: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 114, y: 44 },
      segments: [L(114, 200)],
    },
    {
      hint: 'Tarik garis miring dari kanan atas ke tengah',
      start: { x: 208, y: 46 },
      segments: [L(118, 126)],
    },
    {
      hint: 'Tarik garis miring dari tengah ke kanan bawah',
      start: { x: 126, y: 118 },
      segments: [L(210, 200)],
    },
  ],
  L: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 118, y: 44 },
      segments: [L(118, 200)],
    },
    {
      hint: 'Tarik garis mendatar bawah ke kanan',
      start: { x: 118, y: 200 },
      segments: [L(206, 200)],
    },
  ],
  M: [
    {
      hint: 'Tarik garis tegak kiri dari atas ke bawah',
      start: { x: 94, y: 44 },
      segments: [L(94, 200)],
    },
    {
      hint: 'Tarik huruf V di tengah dari kiri atas ke kanan atas',
      start: { x: 94, y: 44 },
      segments: [
        L(160, 148),
        L(226, 44),
      ],
    },
    {
      hint: 'Tarik garis tegak kanan dari atas ke bawah',
      start: { x: 226, y: 44 },
      segments: [L(226, 200)],
    },
  ],
  N: [
    {
      hint: 'Tarik garis tegak kiri dari atas ke bawah',
      start: { x: 110, y: 44 },
      segments: [L(110, 200)],
    },
    {
      hint: 'Tarik garis miring dari kiri atas ke kanan bawah',
      start: { x: 110, y: 44 },
      segments: [L(210, 200)],
    },
    {
      hint: 'Tarik garis tegak kanan dari atas ke bawah',
      start: { x: 210, y: 44 },
      segments: [L(210, 200)],
    },
  ],
  O: [
    {
      hint: 'Buat lingkaran penuh huruf O besar',
      start: { x: 160, y: 44 },
      segments: [
        C(94, 44, 94, 200, 160, 200),
        C(226, 200, 226, 44, 160, 44),
      ],
    },
  ],
  P: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 116, y: 44 },
      segments: [L(116, 200)],
    },
    {
      hint: 'Buat lengkung kepala di kanan atas',
      start: { x: 116, y: 44 },
      segments: [
        L(168, 44),
        C(218, 44, 218, 128, 168, 128),
        L(116, 128),
      ],
    },
  ],
  Q: [
    {
      hint: 'Buat lingkaran penuh huruf Q',
      start: { x: 160, y: 44 },
      segments: [
        C(96, 44, 96, 198, 160, 198),
        C(224, 198, 224, 44, 160, 44),
      ],
    },
    {
      hint: 'Tarik garis ekor kecil di kanan bawah',
      start: { x: 176, y: 164 },
      segments: [L(222, 206)],
    },
  ],
  R: [
    {
      hint: 'Tarik garis tegak dari atas ke bawah',
      start: { x: 114, y: 44 },
      segments: [L(114, 200)],
    },
    {
      hint: 'Buat lengkung kepala di kanan atas',
      start: { x: 114, y: 44 },
      segments: [
        L(166, 44),
        C(214, 44, 214, 124, 166, 124),
        L(114, 124),
      ],
    },
    {
      hint: 'Tarik garis kaki miring ke kanan bawah',
      start: { x: 158, y: 124 },
      segments: [L(214, 200)],
    },
  ],
  S: [
    {
      hint: 'Ikuti lengkung besar huruf S dari atas ke bawah',
      start: { x: 204, y: 68 },
      segments: [
        C(190, 36, 114, 38, 114, 82),
        C(114, 122, 208, 118, 208, 162),
        C(208, 204, 124, 208, 108, 174),
      ],
    },
  ],
  T: [
    {
      hint: 'Tarik garis tegak di tengah dari atas ke bawah',
      start: { x: 160, y: 44 },
      segments: [L(160, 200)],
    },
    {
      hint: 'Tarik garis mendatar di atas dari kiri ke kanan',
      start: { x: 102, y: 44 },
      segments: [L(218, 44)],
    },
  ],
  U: [
    {
      hint: 'Tarik turun, melengkung di bawah, lalu naik ke kanan',
      start: { x: 110, y: 44 },
      segments: [
        L(110, 150),
        C(110, 206, 210, 206, 210, 150),
        L(210, 44),
      ],
    },
  ],
  V: [
    {
      hint: 'Tarik miring ke bawah tengah lalu naik ke kanan atas',
      start: { x: 102, y: 44 },
      segments: [
        L(160, 200),
        L(218, 44),
      ],
    },
  ],
  W: [
    {
      hint: 'Tarik garis zig-zag huruf W besar',
      start: { x: 76, y: 44 },
      segments: [
        L(114, 200),
        L(160, 96),
        L(206, 200),
        L(244, 44),
      ],
    },
  ],
  X: [
    {
      hint: 'Tarik garis miring dari kiri atas ke kanan bawah',
      start: { x: 108, y: 44 },
      segments: [L(212, 200)],
    },
    {
      hint: 'Tarik garis miring dari kanan atas ke kiri bawah',
      start: { x: 212, y: 44 },
      segments: [L(108, 200)],
    },
  ],
  Y: [
    {
      hint: 'Tarik garis miring kiri atas ke tengah',
      start: { x: 106, y: 44 },
      segments: [L(160, 122)],
    },
    {
      hint: 'Tarik garis miring kanan atas ke tengah',
      start: { x: 214, y: 44 },
      segments: [L(160, 122)],
    },
    {
      hint: 'Tarik garis lurus dari tengah ke bawah',
      start: { x: 160, y: 122 },
      segments: [L(160, 200)],
    },
  ],
  Z: [
    {
      hint: 'Tarik ke kanan, miring ke kiri bawah, lalu ke kanan',
      start: { x: 106, y: 44 },
      segments: [
        L(214, 44),
        L(106, 200),
        L(214, 200),
      ],
    },
  ],

  // Additional lowercase letters (complete a–z coverage for future lessons)
  e: [
    {
      hint: 'Tarik ke kanan lalu melingkar ke kiri dan bawah',
      start: { x: 120, y: 152 },
      segments: [
        L(202, 152),
        C(204, 104, 120, 100, 118, 152),
        C(116, 202, 182, 206, 198, 186),
      ],
    },
  ],
  j: [
    {
      hint: 'Tarik garis ke bawah lalu melengkung ke kiri',
      start: { x: 170, y: 108 },
      segments: [
        L(170, 212),
        Q(170, 242, 134, 234),
      ],
    },
    {
      hint: 'Ketuk titik di atas huruf j',
      start: { x: 170, y: 72 },
      segments: [],
      isDot: true,
    },
  ],
  k: [
    {
      hint: 'Tarik garis tinggi dari atas ke bawah',
      start: { x: 122, y: 44 },
      segments: [L(122, 200)],
    },
    {
      hint: 'Tarik garis miring ke tengah lalu ke kanan bawah',
      start: { x: 196, y: 108 },
      segments: [
        L(126, 154),
        L(200, 200),
      ],
    },
  ],
  n: [
    {
      hint: 'Tarik garis lurus ke bawah',
      start: { x: 122, y: 106 },
      segments: [L(122, 200)],
    },
    {
      hint: 'Buat lengkung bukit ke kanan lalu turun',
      start: { x: 122, y: 134 },
      segments: [
        C(132, 102, 196, 102, 200, 136),
        L(200, 200),
      ],
    },
  ],
  p: [
    {
      hint: 'Tarik garis panjang ke bawah',
      start: { x: 124, y: 106 },
      segments: [L(124, 240)],
    },
    {
      hint: 'Buat kepala bulat di sebelah kanan',
      start: { x: 124, y: 124 },
      segments: [
        C(136, 102, 202, 102, 204, 152),
        C(206, 202, 136, 202, 124, 180),
      ],
    },
  ],
  q: [
    {
      hint: 'Tarik garis panjang di kanan ke bawah',
      start: { x: 196, y: 106 },
      segments: [L(196, 240)],
    },
    {
      hint: 'Buat kepala bulat di sebelah kiri',
      start: { x: 196, y: 124 },
      segments: [
        C(184, 102, 118, 102, 116, 152),
        C(114, 202, 184, 202, 196, 180),
      ],
    },
  ],
  u: [
    {
      hint: 'Tarik turun, melengkung ke kanan, lalu naik',
      start: { x: 120, y: 106 },
      segments: [
        L(120, 170),
        C(120, 204, 194, 204, 198, 170),
        L(198, 106),
      ],
    },
    {
      hint: 'Tarik garis lurus kanan ke bawah',
      start: { x: 198, y: 106 },
      segments: [L(198, 200)],
    },
  ],
  v: [
    {
      hint: 'Tarik miring ke bawah tengah lalu naik ke kanan',
      start: { x: 116, y: 106 },
      segments: [
        L(160, 200),
        L(204, 106),
      ],
    },
  ],
  x: [
    {
      hint: 'Tarik garis miring ke kanan bawah',
      start: { x: 118, y: 106 },
      segments: [L(202, 200)],
    },
    {
      hint: 'Tarik garis miring ke kiri bawah',
      start: { x: 202, y: 106 },
      segments: [L(118, 200)],
    },
  ],
};

function sampleSegmentDense(from: Point, seg: StrokeSegment, steps = 40): Point[] {
  const pts: Point[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (seg.kind === 'line') {
      pts.push({
        x: from.x + (seg.to.x - from.x) * t,
        y: from.y + (seg.to.y - from.y) * t,
      });
    } else if (seg.kind === 'quad') {
      const mt = 1 - t;
      pts.push({
        x: mt * mt * from.x + 2 * mt * t * seg.cp.x + t * t * seg.to.x,
        y: mt * mt * from.y + 2 * mt * t * seg.cp.y + t * t * seg.to.y,
      });
    } else {
      const mt = 1 - t;
      pts.push({
        x:
          mt * mt * mt * from.x +
          3 * mt * mt * t * seg.cp1.x +
          3 * mt * t * t * seg.cp2.x +
          t * t * t * seg.to.x,
        y:
          mt * mt * mt * from.y +
          3 * mt * mt * t * seg.cp1.y +
          3 * mt * t * t * seg.cp2.y +
          t * t * t * seg.to.y,
      });
    }
  }
  return pts;
}

function resamplePolyline(raw: Point[], spacing = 6): Point[] {
  if (raw.length <= 1) return raw;
  const result: Point[] = [raw[0]];
  let carry = 0;

  for (let i = 1; i < raw.length; i++) {
    let prev = raw[i - 1];
    const curr = raw[i];
    let segLen = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    while (carry + segLen >= spacing && segLen > 0.0001) {
      const need = spacing - carry;
      const ratio = need / segLen;
      const nextPt = {
        x: prev.x + (curr.x - prev.x) * ratio,
        y: prev.y + (curr.y - prev.y) * ratio,
      };
      result.push(nextPt);
      prev = nextPt;
      segLen = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      carry = 0;
    }
    carry += segLen;
  }

  const last = raw[raw.length - 1];
  const tail = result[result.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > 2) {
    result.push(last);
  }
  return result;
}

export function getSampledLetterStrokes(letter: string): SampledStroke[] {
  const defs = LETTER_GUIDES[letter] || LETTER_GUIDES[letter.toLowerCase()];
  if (!defs) {
    // Graceful single-stroke fallback if an unmapped symbol is ever passed
    return [
      {
        hint: `Ikuti garis huruf ${letter}`,
        isDot: false,
        points: resamplePolyline(
          [
            { x: 160, y: 60 },
            { x: 160, y: 200 },
          ],
          6
        ),
      },
    ];
  }

  return defs.map((def) => {
    if (def.isDot || def.segments.length === 0) {
      return {
        hint: def.hint,
        isDot: true,
        points: [def.start],
      };
    }

    const dense: Point[] = [def.start];
    let cursor = def.start;
    for (const seg of def.segments) {
      dense.push(...sampleSegmentDense(cursor, seg, 40));
      cursor = seg.to;
    }
    return {
      hint: def.hint,
      isDot: false,
      points: resamplePolyline(dense, 6),
    };
  });
}
