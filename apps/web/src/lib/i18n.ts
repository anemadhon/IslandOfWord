import type { AudioMode } from './storage';

export interface BilingualText {
  id: string;
  en: string;
}

export interface WordBilingualEntry {
  wordId: string;
  wordEn: string;
  soundTextEn: string;
  factEn: string;
}

/**
 * Formats UI text according to the active language mode (Studio standard — mirrors AroundTheWorld):
 * - "id": Indonesian only
 * - "en": English only
 * - "bilingual": both joined with separator (default " • ")
 */
export function bi(
  mode: AudioMode,
  idText: string,
  enText: string,
  sep = ' • '
): string {
  if (mode === 'id') return idText;
  if (mode === 'en') return enText;
  if (idText.trim().toLowerCase() === enText.trim().toLowerCase()) return idText;
  return `${idText}${sep}${enText}`;
}

export function biObj(mode: AudioMode, text: BilingualText, sep = ' • '): string {
  return bi(mode, text.id, text.en, sep);
}

/**
 * Primary text for single-language slots (e.g., main heading when subtitle is separate).
 */
export function primaryLang(mode: AudioMode, idText: string, enText: string): string {
  return mode === 'en' ? enText : idText;
}

/**
 * Secondary text shown ONLY when mode === "bilingual" (and when ID != EN).
 */
export function secondaryLang(
  mode: AudioMode,
  idText: string,
  enText: string
): string | null {
  if (mode !== 'bilingual') return null;
  if (idText.trim().toLowerCase() === enText.trim().toLowerCase()) return null;
  return enText;
}

/**
 * Bilingual vocabulary & "Sekalian Belajar" (Fun Fact) enrichment for Pulau 1–2 & Pulauku stickers.
 * Indonesian phonics & syllable reading remains 100% decodable in Indonesian while children naturally
 * absorb English vocabulary & facts in `en` and `bilingual` (ID + EN) modes.
 */
export const WORD_BILINGUAL: Record<string, WordBilingualEntry> = {
  apel: {
    wordId: 'apel',
    wordEn: 'Apple',
    soundTextEn: 'Apple! A crunchy fruit full of vitamins.',
    factEn: 'Apples are packed with vitamins and fiber to keep our tummies healthy!',
  },
  ikan: {
    wordId: 'ikan',
    wordEn: 'Fish',
    soundTextEn: 'Fish! Swimming happily in the blue sea.',
    factEn: 'Fish breathe underwater using their gills and swim fast with their fins!',
  },
  ular: {
    wordId: 'ular',
    wordEn: 'Snake',
    soundTextEn: 'Snake! Slithering smoothly across the grass.',
    factEn: 'Snakes have no legs, so they move smoothly by slithering!',
  },
  ember: {
    wordId: 'ember',
    wordEn: 'Bucket',
    soundTextEn: 'Bucket! Handy for carrying clean water.',
    factEn: 'Buckets are used to hold and carry clean water!',
  },
  obat: {
    wordId: 'obat',
    wordEn: 'Medicine',
    soundTextEn: 'Medicine! Helps our body feel better.',
    factEn: 'Medicine helps our body recover when sick, always taken with a doctor’s guidance!',
  },
  mama: {
    wordId: 'mama',
    wordEn: 'Mom',
    soundTextEn: 'Mom! Always loving and cheering for us.',
    factEn: 'Mom loves us and helps us learn new things every day!',
  },
  bola: {
    wordId: 'bola',
    wordEn: 'Ball',
    soundTextEn: 'Boing! The ball bounces high.',
    factEn: 'A ball is round so it can roll and bounce easily!',
  },
  pisang: {
    wordId: 'pisang',
    wordEn: 'Banana',
    soundTextEn: 'Banana! Sweet and full of natural energy.',
    factEn: 'Bananas taste sweet and give us natural energy to play!',
  },
  sapi: {
    wordId: 'sapi',
    wordEn: 'Cow',
    soundTextEn: 'Moo! The cow eats fresh green grass.',
    factEn: 'Cows eat fresh green grass and give us milk that makes bones strong!',
  },
  kucing: {
    wordId: 'kucing',
    wordEn: 'Cat',
    soundTextEn: 'Meow! A gentle cat with cute whiskers.',
    factEn: 'Cats meow softly and have sensitive whiskers to feel around!',
  },
  susu: {
    wordId: 'susu',
    wordEn: 'Milk',
    soundTextEn: 'Milk! Fresh and healthy.',
    factEn: 'Drinking milk helps our bones and teeth grow strong and healthy!',
  },
  buku: {
    wordId: 'buku',
    wordEn: 'Book',
    soundTextEn: 'Book! A window to exciting stories.',
    factEn: 'Reading books opens a window to exciting stories and new discoveries!',
  },
  kuda: {
    wordId: 'kuda',
    wordEn: 'Horse',
    soundTextEn: 'Neigh! The horse runs very fast.',
    factEn: 'Horses have strong legs and can run super fast!',
  },
  topi: {
    wordId: 'topi',
    wordEn: 'Hat',
    soundTextEn: 'Hat! Protects our head from the sun.',
    factEn: 'Wearing a hat protects our head and eyes from the bright sun!',
  },
  kue: {
    wordId: 'kue',
    wordEn: 'Cake',
    soundTextEn: 'Cake! Extra sweet when shared with friends.',
    factEn: 'Sharing food with friends makes everyone feel extra happy!',
  },
};

export function getWordBilingual(word: string): WordBilingualEntry | undefined {
  return WORD_BILINGUAL[word.trim().toLowerCase()];
}
