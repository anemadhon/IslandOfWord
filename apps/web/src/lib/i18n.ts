export {
  bi,
  biObj,
  primaryLang,
  secondaryLang,
  type BilingualText,
} from '@edtech/client-kit/i18n';

export interface WordBilingualEntry {
  wordId: string;
  wordEn: string;
  soundTextEn: string;
  factEn: string;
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
  lampu: {
    wordId: 'lampu',
    wordEn: 'Lamp',
    soundTextEn: 'Lamp! Lights up our room at night.',
    factEn: 'Turning off lamps during the day helps save energy!',
  },
  nanas: {
    wordId: 'nanas',
    wordEn: 'Pineapple',
    soundTextEn: 'Pineapple! Sweet and tangy tropical fruit.',
    factEn: 'Pineapples wear a green leafy crown on top!',
  },
  domba: {
    wordId: 'domba',
    wordEn: 'Sheep',
    soundTextEn: 'Baa! The sheep has soft fluffy wool.',
    factEn: 'Sheep wool can be spun into warm yarn for cozy sweaters!',
  },
  gajah: {
    wordId: 'gajah',
    wordEn: 'Elephant',
    soundTextEn: 'Elephant! Huge ears and a long trunk.',
    factEn: 'Elephants use their long trunks to pick up food and spray water!',
  },
  roda: {
    wordId: 'roda',
    wordEn: 'Wheel',
    soundTextEn: 'Wheel! Round and rolls smoothly.',
    factEn: 'Round wheels help bicycles and cars roll smoothly!',
  },
  ceri: {
    wordId: 'ceri',
    wordEn: 'Cherry',
    soundTextEn: 'Cherry! Bright red and sweet.',
    factEn: 'Cherries are bright red fruits that taste fresh and sweet!',
  },
  jeruk: {
    wordId: 'jeruk',
    wordEn: 'Orange',
    soundTextEn: 'Orange! Juicy and rich in vitamin C.',
    factEn: 'Oranges are full of vitamin C to keep our bodies strong!',
  },
  harimau: {
    wordId: 'harimau',
    wordEn: 'Tiger',
    soundTextEn: 'Roar! A brave tiger with unique stripes.',
    factEn: 'Every tiger has its own unique stripe pattern, just like fingerprints!',
  },
  wortel: {
    wordId: 'wortel',
    wordEn: 'Carrot',
    soundTextEn: 'Carrot! Crunchy and great for your eyes.',
    factEn: 'Carrots are rich in vitamin A, which helps keep our eyes healthy!',
  },
  yoyo: {
    wordId: 'yoyo',
    wordEn: 'Yo-yo',
    soundTextEn: 'Yo-yo! Spins up and down on a string.',
    factEn: 'Playing with a yo-yo builds hand-eye coordination!',
  },
  foto: {
    wordId: 'foto',
    wordEn: 'Photo',
    soundTextEn: 'Photo! Captures happy family memories.',
    factEn: 'Photos help us remember happy adventures with family!',
  },
  vas: {
    wordId: 'vas',
    wordEn: 'Vase',
    soundTextEn: 'Vase! Holds fresh flowers neatly.',
    factEn: 'A flower vase keeps fresh flowers standing tall on the table!',
  },
  quokka: {
    wordId: 'quokka',
    wordEn: 'Quokka',
    soundTextEn: 'Quokka! A friendly little animal that always looks like it is smiling.',
    factEn: 'Quokkas live in Australia and love munching on fresh green leaves!',
  },
  xilofon: {
    wordId: 'xilofon',
    wordEn: 'Xylophone',
    soundTextEn: 'Xylophone! Colorful musical bars that ring cheerfully.',
    factEn: 'Each bar on a xylophone has a different length to play a different musical note!',
  },
  zebra: {
    wordId: 'zebra',
    wordEn: 'Zebra',
    soundTextEn: 'Zebra! Black and white stripes on the savanna.',
    factEn: 'A zebra’s black-and-white stripes help camouflage it in the grass!',
  },
  gigi: {
    wordId: 'gigi',
    wordEn: 'Teeth',
    soundTextEn: 'Teeth! Keep them clean and shiny.',
    factEn: 'Brushing our teeth twice a day keeps our smile bright and healthy!',
  },
  roti: {
    wordId: 'roti',
    wordEn: 'Bread',
    soundTextEn: 'Bread! Warm, soft, and delicious.',
    factEn: 'Bread is made from wheat and gives us energy to learn!',
  },
  keju: {
    wordId: 'keju',
    wordEn: 'Cheese',
    soundTextEn: 'Cheese! Tasty and rich in calcium.',
    factEn: 'Cheese is made from milk and helps our bones grow strong!',
  },
  hati: {
    wordId: 'hati',
    wordEn: 'Heart',
    soundTextEn: 'Heart! Kind and full of love.',
    factEn: 'A kind heart that loves to share makes friends smile!',
  },
  kayu: {
    wordId: 'kayu',
    wordEn: 'Wood',
    soundTextEn: 'Wood! Strong and comes from trees.',
    factEn: 'Wood comes from sturdy tree trunks used to build tables and homes!',
  },
  sepeda: {
    wordId: 'sepeda',
    wordEn: 'Bicycle',
    soundTextEn: 'Ring ring! Riding a bicycle in the park.',
    factEn: 'Riding a bicycle makes our legs strong and keeps the air clean!',
  },
  kelapa: {
    wordId: 'kelapa',
    wordEn: 'Coconut',
    soundTextEn: 'Coconut! Fresh beach fruit.',
    factEn: 'Coconut trees grow by the beach and their water is super refreshing!',
  },
  perahu: {
    wordId: 'perahu',
    wordEn: 'Boat',
    soundTextEn: 'Boat! Floats across rivers and seas.',
    factEn: 'Boats float on water to carry travelers across rivers and seas!',
  },
  awan: {
    wordId: 'awan',
    wordEn: 'Cloud',
    soundTextEn: 'Cloud! Floating gently in the blue sky.',
    factEn: 'Clouds are made of tiny water droplets gathered high in the sky!',
  },
  bulan: {
    wordId: 'bulan',
    wordEn: 'Moon',
    soundTextEn: 'Moon! Glowing softly at night.',
    factEn: 'The moon shines at night by reflecting sunlight!',
  },
  kapal: {
    wordId: 'kapal',
    wordEn: 'Ship',
    soundTextEn: 'Ship! Sailing across the wide ocean.',
    factEn: 'Big ships sail far across wide oceans!',
  },
  katak: {
    wordId: 'katak',
    wordEn: 'Frog',
    soundTextEn: 'Ribbit! The frog jumps super far.',
    factEn: 'Frogs live both in water and on land with strong jumping legs!',
  },
  bebek: {
    wordId: 'bebek',
    wordEn: 'Duck',
    soundTextEn: 'Quack! The duck paddles in the pond.',
    factEn: 'Ducks have webbed feet that work like paddles in the water!',
  },
  rumah: {
    wordId: 'rumah',
    wordEn: 'House',
    soundTextEn: 'House! Cozy shelter for our family.',
    factEn: 'A house keeps our family safe from rain and hot sun!',
  },
  pintu: {
    wordId: 'pintu',
    wordEn: 'Door',
    soundTextEn: 'Door! Knock gently before entering.',
    factEn: 'Knocking gently and saying hello before entering is polite!',
  },
  panda: {
    wordId: 'panda',
    wordEn: 'Panda',
    soundTextEn: 'Panda! Cute bear who loves bamboo.',
    factEn: 'Pandas have black-and-white fur and love munching bamboo!',
  },
  bunga: {
    wordId: 'bunga',
    wordEn: 'Flower',
    soundTextEn: 'Flower! Colorful and smells lovely.',
    factEn: 'Colorful flowers invite butterflies and bees to visit!',
  },
  singa: {
    wordId: 'singa',
    wordEn: 'Lion',
    soundTextEn: 'Roar! The lion with a fluffy mane.',
    factEn: 'Male lions grow a big fluffy mane around their head!',
  },
  pelangi: {
    wordId: 'pelangi',
    wordEn: 'Rainbow',
    soundTextEn: 'Rainbow! Seven bright colors in the sky.',
    factEn: 'Rainbows appear when sunlight shines through raindrops!',
  },
  pantai: {
    wordId: 'pantai',
    wordEn: 'Beach',
    soundTextEn: 'Beach! Soft sand and cool ocean waves.',
    factEn: 'Beaches have soft sand, gentle waves, and tall palm trees!',
  },
  pulau: {
    wordId: 'pulau',
    wordEn: 'Island',
    soundTextEn: 'Island! Land surrounded by blue water.',
    factEn: 'Indonesia is an archipelago with thousands of beautiful islands!',
  },
  tupai: {
    wordId: 'tupai',
    wordEn: 'Squirrel',
    soundTextEn: 'Squirrel! Quick tree climber.',
    factEn: 'Squirrels climb trees fast and love storing nuts and seeds!',
  },
  bintang: {
    wordId: 'bintang',
    wordEn: 'Star',
    soundTextEn: 'Star! Twinkling brightly in the night sky.',
    factEn: 'Stars are giant glowing spheres far away in outer space!',
  },
  sama: {
    wordId: 'sama',
    wordEn: 'Together',
    soundTextEn: 'Together! Playing together makes everyone happy.',
    factEn: 'Playing and learning together with friends makes every day more fun!',
  },
  saku: {
    wordId: 'saku',
    wordEn: 'Pocket',
    soundTextEn: 'Pocket! Handy for keeping small treasures safe.',
    factEn: 'Pockets on clothes and bags help us keep small items neat and safe!',
  },
  nasi: {
    wordId: 'nasi',
    wordEn: 'Rice',
    soundTextEn: 'Rice! Warm and full of energy.',
    factEn: 'Rice gives us energy to learn, run, and play every day!',
  },
  naga: {
    wordId: 'naga',
    wordEn: 'Dragon',
    soundTextEn: 'Dragon! A magical character from exciting storybooks.',
    factEn: 'Dragons are fun fantasy creatures often found in adventure stories!',
  },
  cuci: {
    wordId: 'cuci',
    wordEn: 'Wash',
    soundTextEn: 'Wash! Keep our hands clean with soap.',
    factEn: 'Washing hands with soap keeps germs away and keeps us healthy!',
  },
  penyu: {
    wordId: 'penyu',
    wordEn: 'Sea Turtle',
    soundTextEn: 'Sea Turtle! Tutu’s ocean cousin who swims far across the sea.',
    factEn: 'Sea turtles use their flipper-like arms to swim smoothly across wide oceans!',
  },
  nyanyi: {
    wordId: 'nyanyi',
    wordEn: 'Sing',
    soundTextEn: 'Sing! Singing cheerful songs with friends.',
    factEn: 'Singing songs together makes learning words and rhythms extra joyful!',
  },
  meja: {
    wordId: 'meja',
    wordEn: 'Table',
    soundTextEn: 'Table! A neat place for reading and drawing.',
    factEn: 'In Indonesian, meja uses the clear e sound, just like ember and bebek!',
  },
  emas: {
    wordId: 'emas',
    wordEn: 'Gold',
    soundTextEn: 'Gold! Bright and shiny yellow metal.',
    factEn: 'In Indonesian, emas uses the soft e sound, just like kelapa!',
  },
  kereta: {
    wordId: 'kereta',
    wordEn: 'Train',
    soundTextEn: 'Choo choo! The train glides fast along the tracks.',
    factEn: 'Fun fact! The Indonesian word ke-re-ta has BOTH the soft e and clear e sounds!',
  },
  'ibu beli apel.': {
    wordId: 'Ibu beli apel.',
    wordEn: 'Mom buys an apple.',
    soundTextEn: 'Mom buys an apple.',
    factEn: 'A short sentence tells us who does what!',
  },
  'kucing minum susu.': {
    wordId: 'Kucing minum susu.',
    wordEn: 'The cat drinks milk.',
    soundTextEn: 'The cat drinks milk.',
    factEn: 'Reading a full sentence helps us understand the whole story!',
  },
  'tutu bermain bola.': {
    wordId: 'Tutu bermain bola.',
    wordEn: 'Tutu plays ball.',
    soundTextEn: 'Tutu plays ball.',
    factEn: 'Action words tell us what our friends are doing!',
  },
  'gajah minum di sungai.': {
    wordId: 'Gajah minum di sungai.',
    wordEn: 'The elephant drinks at the river.',
    soundTextEn: 'The elephant drinks at the river.',
    factEn: 'Place phrases like "at the river" tell us where it happens!',
  },
  'di mana bola tutu?': {
    wordId: 'Di mana bola Tutu?',
    wordEn: 'Where is Tutu’s ball?',
    soundTextEn: 'Where is Tutu’s ball?',
    factEn: 'A question mark (?) lifts our voice gently at the end!',
  },
  'wah, pelangi indah!': {
    wordId: 'Wah, pelangi indah!',
    wordEn: 'Wow, a beautiful rainbow!',
    soundTextEn: 'Wow, a beautiful rainbow!',
    factEn: 'An exclamation mark (!) shows excitement and wonder!',
  },
  'tutu berbagi kue.': {
    wordId: 'Tutu berbagi kue.',
    wordEn: 'Tutu shares cake.',
    soundTextEn: 'Tutu shares cake.',
    factEn: 'Sharing makes friends happy and builds warm friendships!',
  },
  'ayo cuci tangan!': {
    wordId: 'Ayo cuci tangan!',
    wordEn: 'Let’s wash our hands!',
    soundTextEn: 'Let’s wash our hands!',
    factEn: 'Washing hands with soap keeps germs away and keeps us healthy!',
  },
};

export function getWordBilingual(word: string): WordBilingualEntry | undefined {
  return WORD_BILINGUAL[word.trim().toLowerCase()];
}
