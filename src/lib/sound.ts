/**
 * The sound of a song: who sings it and how it is produced.
 *
 * Left to itself Claude described nearly every song the same way ("warm female lead vocal, soft piano, acoustic guitar",
 * G major), so the songs came out alike. Here every style has several clearly different productions and there is a cast
 * of singers. For each order the code draws a small random shortlist, Claude picks what suits the story, and tempo,
 * key and metre are drawn from the chosen production. The music prompt is then put together from these fixed texts.
 *
 * Descriptions are written like the captions ACE-Step was trained on: whole sentences that name the instruments, the
 * groove, the room and how the song grows. No real artists.
 */

export interface Production {
  id: string;
  /** Shown to Claude: when it fits and how the words should feel. */
  fits: string;
  sound: string;
  bpm: [number, number];
  keys: string[];
  /** Beats per bar (ACE-Step takes 2, 3, 4 or 6). */
  meter?: 2 | 3 | 4 | 6;
  avoid: string;
}

export interface Voice {
  id: string;
  g: "f" | "m" | "x";
  sound: string;
  /** Styles the voice suits; missing = any style except children's songs. */
  styles?: string[];
  /** Never offered when the song is, or may become, a ballad. */
  noBallads?: boolean;
}

export const PRODUCTIONS: Record<string, Production[]> = {
  "Veselo i zabavno": [
    {
      id: "truba-party",
      fits: "luda zabava, ekipa, šala; kratki udarni stihovi",
      sound:
        "A wild Balkan brass party track driven by a punchy kick, tapan drum, tuba bass line and fast unison trumpets answering the singer. Shouts and hand claps from the crowd, sweaty live wedding energy, explosive chorus.",
      bpm: [122, 134],
      keys: ["A minor", "D minor", "E minor"],
      avoid: "piano ballad, soft strings, acoustic folk pop",
    },
    {
      id: "disco-funk",
      fits: "vesela osoba, ples, grad, šarm; zaigrani stihovi",
      sound:
        "A glossy retro disco funk track with a rubbery slap bass, tight chicken-scratch electric guitar, four-on-the-floor drums, string stabs and a glittering electric piano. Late 70s dance floor feel, stacked backing vocals in the chorus.",
      bpm: [112, 120],
      keys: ["E minor", "F# minor", "Bb major"],
      avoid: "accordion, folk, acoustic guitar strumming, ballad",
    },
    {
      id: "ska-ljeto",
      fits: "more, ljeto, putovanja, vragolasti ljudi",
      sound:
        "A bouncy ska pop song with offbeat electric guitar chops, walking bass, skipping drums, a cheeky saxophone riff and trombone. Sunny, cheeky, slightly rough live band sound with gang vocals shouting the hook.",
      bpm: [126, 138],
      keys: ["C major", "F major", "A major"],
      avoid: "piano ballad, synth pads, strings",
    },
    {
      id: "pop-rock-himna",
      fits: "ponos, prijateljstvo, okrugli rođendan; široki refren za pjevanje",
      sound:
        "An uplifting stadium pop rock anthem with driving overdriven electric guitars, big live drums with tom fills, pumping eighth-note bass and a huge crowd singing along with the chorus. Tight verse with palm-muted guitar, wide open chorus.",
      bpm: [124, 138],
      keys: ["E major", "D major", "B minor"],
      avoid: "accordion, folk, soft piano ballad, brass band",
    },
    {
      id: "dance-klub",
      fits: "mlada ekipa, izlasci, energija",
      sound:
        "A bright modern dance pop banger with a plucky synth hook, sidechained pads, deep sub bass, crisp claps and a rising build that drops into an instant singalong chorus. Clean, loud, contemporary club production.",
      bpm: [122, 128],
      keys: ["F minor", "C minor", "G minor"],
      avoid: "accordion, folk, acoustic guitar, ballad, brass band",
    },
    {
      id: "latino-fiesta",
      fits: "ljubav uz ples, ljeto, temperament",
      sound:
        "A hot Latin pop song with nylon-string guitar licks, reggaeton-tinged dembow drums, congas, timbales, muted trumpet and a round bass. Flirty, sun-soaked and danceable, with a chanted post-chorus.",
      bpm: [94, 104],
      keys: ["A minor", "B minor", "E minor"],
      avoid: "piano ballad, orchestral strings, accordion",
    },
  ],
  "Emotivna balada": [
    {
      id: "klavir-solo",
      fits: "zahvala, sjećanje, vrlo osobno; malo riječi, puno prostora",
      sound:
        "A bare, intimate piano ballad recorded in a small quiet room: one felt upright piano with audible hammers, a single cello entering in the verse, long silences and natural reverb. Starts almost whispered and swells to one emotional peak.",
      bpm: [62, 72],
      keys: ["Db major", "B minor", "F major"],
      avoid: "drums, guitar, synth, party, choir",
    },
    {
      id: "rock-balada",
      fits: "velika ljubav, prošli kroz teško, snažne emocije",
      sound:
        "A powerful 80s-style rock ballad with clean chorus-drenched electric guitar arpeggios, slow heavy drums with gated reverb, organ pads and a soaring electric guitar solo line behind the chorus. Quiet verse, enormous cathartic chorus.",
      bpm: [68, 78],
      keys: ["E minor", "C# minor", "A major"],
      avoid: "accordion, ukulele, dance beat, soft acoustic folk",
    },
    {
      id: "valcer",
      fits: "bake, djedovi, roditelji, dugi brakovi, stara vremena",
      sound:
        "A nostalgic slow waltz with accordion, upright bass, brushed snare, nylon guitar and a weeping solo violin. Candlelit old-ballroom atmosphere, gentle sway, bittersweet and dignified.",
      bpm: [84, 96],
      keys: ["D minor", "G minor", "C minor"],
      meter: 3,
      avoid: "electronic drums, synth, edm, rock guitar",
    },
    {
      id: "soul-gospel",
      fits: "zahvalnost, ponos, obitelj; topao refren uz zbor",
      sound:
        "A deep soul ballad in a rolling 6/8 with Hammond organ, gospel piano, warm electric bass, brushed drums and a small choir answering the lead in the chorus. Raw, heartfelt, church-like build with a big key moment.",
      bpm: [60, 72],
      keys: ["Bb major", "Eb major", "F major"],
      meter: 6,
      avoid: "synth, edm, accordion, folk",
    },
    {
      id: "moderna-sinematska",
      fits: "mladi parovi, udaljenost, čežnja",
      sound:
        "A modern cinematic pop ballad with a deep pulsing synth bass, airy pads, reversed textures, sparse finger snaps and distant booming drums that open up in the chorus. Dark, spacious, intimate close-miked verse against a wide widescreen chorus.",
      bpm: [74, 86],
      keys: ["F# minor", "C minor", "A minor"],
      avoid: "accordion, acoustic guitar strumming, folk, brass",
    },
    {
      id: "klapa-more",
      fits: "Dalmacija, more, otac, zavičaj",
      sound:
        "A slow Dalmatian coastal ballad where the lead singer tells the story in clear words over soft nylon guitar and tremolo mandolin, and a male klapa choir joins on the same words at the end of each line. Stone courtyard at night, proud and close.",
      bpm: [64, 76],
      keys: ["G major", "C major", "F major"],
      avoid: "drums, synth, piano, electric guitar",
    },
  ],
  "Pop / Zabavno": [
    {
      id: "jadran-pop",
      fits: "ljeto, more, vedrina",
      sound:
        "A breezy Adriatic pop song with strummed acoustic guitar, tremolo mandolin, light live drums, round bass and a whistled melody. Seaside terrace at sunset, easy and melodic.",
      bpm: [98, 110],
      keys: ["D major", "A major", "C major"],
      avoid: "edm, trap, heavy synth, distorted guitar",
    },
    {
      id: "synth-80",
      fits: "nostalgija, ljubav, vožnja gradom",
      sound:
        "An 80s synth pop song with a pulsing analog bass sequence, gated snare, shimmering DX electric piano, neon pads and a bright lead synth hook. Night drive mood, wistful verse and a glowing chorus.",
      bpm: [104, 118],
      keys: ["A minor", "F# minor", "C minor"],
      avoid: "accordion, mandolin, folk, acoustic guitar",
    },
    {
      id: "indie-folk",
      fits: "obitelj, putovanja, iskrena priča puna sitnica",
      sound:
        "A foot-stomping indie folk pop song with fingerpicked banjo, acoustic guitar, stomps and claps, upright bass and a group of friends humming and singing the chorus together. Woody, raw and joyful campfire sound.",
      bpm: [100, 116],
      keys: ["G major", "E major", "B minor"],
      avoid: "synth, edm, trap, brass, piano ballad",
    },
    {
      id: "rnb-glatko",
      fits: "romantika, šarm, zavodljivo i opušteno",
      sound:
        "A smooth contemporary R&B pop song with a laid-back swung beat, warm Rhodes chords, deep bass, muted guitar licks, vinyl crackle and lush stacked harmonies. Late-night, sensual, head-nodding groove.",
      bpm: [84, 96],
      keys: ["Eb minor", "F minor", "Bb minor"],
      avoid: "accordion, folk, rock guitar, party brass",
    },
    {
      id: "swing-jazz",
      fits: "elegancija, humor, gospoda i dame, okrugle obljetnice",
      sound:
        "A swinging big band number with walking double bass, brushed ride cymbal, sparkling jazz piano and a muted brass section punching between the lines. Elegant 1950s nightclub feel with a wink.",
      bpm: [118, 134],
      keys: ["Bb major", "Eb major", "F major"],
      avoid: "synth, electronic drums, folk, accordion, acoustic pop",
    },
    {
      id: "gitarski-rock",
      fits: "ekipa, uspomene, prkos i smijeh",
      sound:
        "A jangly guitar pop rock song with two chiming electric guitars, lively snare-driven drums, melodic bass and tambourine. 90s radio rock energy, honest garage band sound, chorus everybody can shout.",
      bpm: [116, 132],
      keys: ["A major", "D major", "E minor"],
      avoid: "synth, edm, accordion, strings",
    },
  ],
  "Tamburaški / Narodno": [
    {
      id: "becarac",
      fits: "šala, svadba, društvo, nazdravljanje",
      sound:
        "A roaring Slavonian bećarac with a full tamburica band: racing bisernica runs, chopping bugarija chords, brač melody and bouncing berde bass, with whoops and a tavern crowd answering every line. Fast, cheeky, live acoustic.",
      bpm: [126, 140],
      keys: ["G major", "D major", "A major"],
      avoid: "synthesizer, electronic drums, edm, pop production, piano",
    },
    {
      id: "tamburaska-balada",
      fits: "čežnja, ljubav, roditelji, ravnica",
      sound:
        "A slow, aching tamburica song with trembling brač tremolo, soft bugarija chords, bowed berde and a crying violin. Wide Slavonian plain at dusk, full of longing, sung freely.",
      bpm: [68, 82],
      keys: ["D minor", "A minor", "E minor"],
      avoid: "drums, synthesizer, electronic, party, piano",
    },
    {
      id: "starogradska",
      fits: "stariji slavljenici, elegancija, gradska kavana",
      sound:
        "An old-town starogradska waltz with tamburica orchestra, violin and clarinet weaving around the singer, soft double bass on the one. Smoky old cafe, graceful and nostalgic.",
      bpm: [92, 108],
      keys: ["G minor", "C minor", "D minor"],
      meter: 3,
      avoid: "electronic drums, synth, rock guitar, edm",
    },
    {
      id: "zagorska-polka",
      fits: "vedra obitelj, sela, vino, brežuljci",
      sound:
        "A jolly Zagorje polka with button accordion lead, clarinet, tuba oom-pah bass, acoustic guitar on the offbeat and snare brushes. Village fair, rosy-cheeked and bouncing, two-part folk harmonies.",
      bpm: [116, 130],
      keys: ["C major", "F major", "Bb major"],
      meter: 2,
      avoid: "synth, edm, electric guitar, trap, piano ballad",
    },
    {
      id: "folk-rock",
      fits: "mlađi, energija, tradicija s drajvom",
      sound:
        "An energetic folk rock song where fast tamburica riffs ride over electric guitar power chords, rock drums and driving bass. Festival stage, stomping and proud, with a shouted chorus.",
      bpm: [122, 138],
      keys: ["E minor", "A minor", "D minor"],
      avoid: "soft ballad, synth pads, edm",
    },
  ],
  "Dječja pjesmica": [
    {
      id: "ukulele",
      fits: "mala djeca, igra, životinje",
      sound:
        "A sunny children's song with ukulele, glockenspiel, hand claps, shaker and a plucky upright bass. A small group of kids joins in on the chorus. Light, bouncy, giggling.",
      bpm: [104, 118],
      keys: ["C major", "F major", "G major"],
      avoid: "dark, aggressive, heavy drums, adult romance",
    },
    {
      id: "koracnica",
      fits: "junaci, vlakovi, auti, avantura",
      sound:
        "A playful cartoon march with tuba oom-pah, piccolo, snare drum rolls, slide whistle and cheerful brass. Toy parade energy with kids shouting the hook.",
      bpm: [112, 124],
      keys: ["Bb major", "F major", "C major"],
      avoid: "dark, sad, synth, adult romance, guitar ballad",
    },
    {
      id: "uspavanka",
      fits: "bebe, krštenje, laku noć",
      sound:
        "A soft lullaby in three with music box, celesta, harp and a hushed string pad. Starlit nursery, slow rocking motion, tiny and magical.",
      bpm: [72, 84],
      keys: ["D major", "F major", "Eb major"],
      meter: 3,
      avoid: "drums, loud, party, electric guitar, brass",
    },
    {
      id: "crtic-pop",
      fits: "predškolci i školarci, superheroji, ples",
      sound:
        "An energetic cartoon theme pop song with chiptune blips, bright electric guitar, bouncing synth bass, big cartoon drums and a kids' choir chanting the name. Colourful, funny and fast.",
      bpm: [124, 138],
      keys: ["A major", "E major", "D major"],
      avoid: "dark, sad, slow ballad, adult romance",
    },
  ],
  "Moderni Jingle": [
    {
      id: "synth-jingle",
      fits: "tehnologija, moderne tvrtke",
      sound:
        "A crisp radio jingle with a bright synth lead, tight electronic drums, snappy bass and an instantly memorable melodic hook repeated with stacked vocals. Polished broadcast sound.",
      bpm: [112, 124],
      keys: ["E major", "A major", "C major"],
      avoid: "slow ballad, folk, sad",
    },
    {
      id: "retro-jingle",
      fits: "obrti, hrana, kafići, lokalne tvrtke",
      sound:
        "A 60s-style retro commercial jingle with a close-harmony vocal trio, finger snaps, upright bass, vibraphone and brushed drums. Smiling, witty, catchy.",
      bpm: [120, 134],
      keys: ["F major", "Bb major", "C major"],
      avoid: "synth, edm, sad, heavy guitar",
    },
    {
      id: "rock-jingle",
      fits: "sport, auti, majstori, energija",
      sound:
        "A hard-hitting rock jingle with crunchy guitar riff, stomping drums and gang vocals shouting the brand name. Short, bold and confident.",
      bpm: [118, 132],
      keys: ["E minor", "A minor", "D major"],
      avoid: "ballad, accordion, soft, sad",
    },
    {
      id: "akusticni-jingle",
      fits: "OPG, obiteljske tvrtke, turizam, priroda",
      sound:
        "A friendly acoustic jingle with strummed guitar, whistling, claps, light percussion and a simple singalong hook. Fresh, outdoorsy and trustworthy.",
      bpm: [104, 116],
      keys: ["D major", "G major", "A major"],
      avoid: "edm, dark, sad, heavy drums",
    },
  ],
};

const KIDS = "Dječja pjesmica";
const FOLK = "Tamburaški / Narodno";

export const VOICES: Voice[] = [
  { id: "z-dubok-alt", g: "f", sound: "a mature woman with a dark, smoky low alto, unhurried and full of life experience" },
  { id: "z-snazan-belt", g: "f", sound: "a powerful female belter with a big chest voice, bright edge and long soaring high notes" },
  { id: "z-saptav", g: "f", sound: "a young woman with a breathy, close-miked whispery soprano, fragile and intimate" },
  { id: "z-hrapav-rock", g: "f", noBallads: true, sound: "a raspy female rock singer with grit, cracks and attitude in her voice" },
  { id: "z-kristal", g: "f", sound: "a crystal-clear high female soprano, light, agile and pure, almost without vibrato" },
  { id: "z-soul", g: "f", sound: "a rich soulful female mezzo with melismatic runs, deep vibrato and gospel fire" },
  { id: "z-narodni", g: "f", styles: [FOLK, "Veselo i zabavno"], sound: "a full-throated Balkan folk woman with ornamented phrasing, trills and an open, piercing tone" },
  { id: "z-zaigran", g: "f", styles: [KIDS, "Moderni Jingle", "Pop / Zabavno", "Veselo i zabavno"], sound: "a perky, playful young woman with a bright, bubbly and comical delivery" },
  { id: "m-bas", g: "m", sound: "a man with a very deep, velvety bass-baritone, slow, calm and close to the microphone" },
  { id: "m-hrapav", g: "m", sound: "a gravelly, weathered male voice, rough as whisky and smoke, half growling the high notes" },
  { id: "m-visoki-tenor", g: "m", sound: "a high, ringing male tenor with a clean, passionate top register and wide vibrato" },
  { id: "m-falset", g: "m", styles: ["Pop / Zabavno", "Emotivna balada", "Veselo i zabavno"], sound: "a young man with an airy falsetto that floats above the beat, tender and modern" },
  { id: "m-mladi-indie", g: "m", sound: "a boyish, slightly nasal young male indie singer, conversational, imperfect and charming" },
  { id: "m-rock", g: "m", sound: "a full-throttle male rock singer with a strong, slightly distorted chest voice" },
  { id: "m-narodni", g: "m", styles: [FOLK, "Veselo i zabavno", "Emotivna balada"], sound: "a hearty Slavonian folk man with a broad open tone, sobbing ornaments and tavern swagger" },
  { id: "z-mama", g: "f", styles: [KIDS], sound: "a smiling mother with a round, soft mezzo, singing as if telling a bedtime story" },
  { id: "z-crtic", g: "f", styles: [KIDS], sound: "a high, squeaky cartoon-character woman, full of giggles and funny accents" },
  { id: "m-tata", g: "m", styles: [KIDS], sound: "a relaxed young dad with a light, friendly tenor and a smile in his voice" },
  { id: "m-carobnjak", g: "m", styles: [KIDS], sound: "a quirky male wizard character with a wobbly, theatrical tenor" },
  { id: "x-djeca", g: "x", styles: [KIDS], sound: "a small group of happy children singing in unison with a young woman leading them" },
  { id: "m-prica", g: "m", styles: [KIDS, "Moderni Jingle"], sound: "a jolly male storyteller with a big round cartoonish baritone" },
  { id: "x-duet", g: "x", styles: ["Emotivna balada", "Pop / Zabavno", "Veselo i zabavno", FOLK], sound: "a duet: a low husky man and a bright clear woman trading lines and joining in harmony for the chorus" },
];

/** Shapes for the chorus, so not every song is four even lines with the same rhyme. */
export const SHAPES = [
  "Refren: 4 stiha, rima ABAB, izmjena dužih i kraćih stihova (8-6-8-6 slogova).",
  "Refren: 4 stiha, rima AABB, svaki po 7 slogova, udarno.",
  "Refren: 5 stihova, zadnji je vrlo kratak (3 do 4 sloga) i ponavlja glavnu misao.",
  "Refren: 4 stiha; 2. i 4. stih su isti kratki pripjev (hook) od 4 do 6 slogova koji kupac može odmah pjevati.",
  "Refren: 6 kratkih stihova (5 do 6 slogova), rima AABCCB, poskočno.",
  "Refren: 4 stiha; ime se pjeva na početku 1. i 3. stiha, rima samo na 2. i 4.",
];

export const ANGLES = [
  "Strofa je jedna konkretna scena, kao kadar iz filma: gdje su, što rade, što se čuje ili miriše.",
  "Strofa niže male dokaze ljubavi ili karaktera, svaki stih druga sitnica iz priče.",
  "Strofa kreće od prošlosti (kako je počelo) i završava danas.",
  "Strofa kreće s nečim smiješnim ili neočekivanim iz priče, a zadnji stih iznenadi emocijom.",
  "Strofa citira nešto što ta osoba stvarno govori ili radi, pa na to odgovara.",
];

type Rng = () => number;

/** Small seeded generator, so an order's shortlist can be reproduced from its seed. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: Rng, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];

function sample<T>(r: Rng, xs: readonly T[], n: number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

export interface Shortlist {
  productions: Production[];
  voices: Voice[];
  shape: string;
  angle: string;
  /** The buyer typed a style of their own: Claude describes it, the production only lends tempo and key. */
  custom?: string;
}

/** "Glas: Ženski glas" as the order form writes it into the story. */
export const wantedVoice = (story?: string | null): "f" | "m" | null => {
  const v = story?.match(/^Glas:\s*(\S+)/m)?.[1]?.toLowerCase();
  return v?.startsWith("žensk") ? "f" : v?.startsWith("mušk") ? "m" : null;
};

/** Draws what Claude may choose from. The buyer's style and voice are always respected. */
export function shortlist(seed: number, o: { style?: string | null; occasion?: string | null; story?: string | null }): Shortlist {
  const r = rng(seed);
  const typed = o.style?.trim() ?? "";
  const known = Object.keys(PRODUCTIONS).find((k) => k.toLowerCase() === typed.toLowerCase()) ?? (/dje[cč]j/i.test(typed) ? KIDS : undefined);
  const custom = typed && !known ? typed : undefined;
  const style = known ?? (!custom && /jingle|reklam/i.test(o.occasion ?? "") ? "Moderni Jingle" : null);
  // No style chosen: one production from each of the adult styles, so Claude can match the story's mood.
  const productions = style
    ? sample(r, PRODUCTIONS[style], 3)
    : sample(r, ["Veselo i zabavno", "Emotivna balada", "Pop / Zabavno", FOLK], 4).map((s) => pick(r, PRODUCTIONS[s]));

  // Without a chosen style a ballad is always among the productions, so it counts as a possible ballad too.
  const ballad = custom ? /balad/i.test(custom) : !style || style === "Emotivna balada";
  const adult = ["Veselo i zabavno", "Emotivna balada", "Pop / Zabavno", FOLK];
  const fits = VOICES.filter((v) => !(ballad && v.noBallads) && (style === KIDS ? v.styles?.includes(KIDS) : !v.styles || (style ? v.styles.includes(style) : adult.some((s) => v.styles!.includes(s)))));
  const g = wantedVoice(o.story);
  let voices: Voice[];
  if (g) voices = sample(r, fits.filter((v) => v.g === g), 3);
  else {
    // Free choice: a coin decides which gender leads the list, the other one stays possible if the story needs it.
    const lead = r() < 0.5 ? "f" : "m";
    voices = [...sample(r, fits.filter((v) => v.g === lead || v.g === "x"), 2), ...sample(r, fits.filter((v) => v.g !== lead && v.g !== "x"), 1)];
  }
  return { productions, voices, shape: pick(r, SHAPES), angle: pick(r, ANGLES), ...(custom && { custom }) };
}

export interface Sound {
  production: string;
  voice: string;
  style: string;
  negative: string;
  bpm: number;
  key: string;
  meter?: number;
}

/**
 * The sound of the second version: the next arrangement and singer on the same shortlist, so it differs from the first.
 * The singer keeps the gender (the lyrics may say "volio" or "voljela"); without one that fits, the same singer stays.
 */
export function otherSound(list: Shortlist, first: Sound, out: { custom_sound?: string; custom_bpm?: number }) {
  const used = VOICES.find((v) => v.id === first.voice);
  const rest = list.voices.filter((v) => v.id !== first.voice);
  const voice = rest.find((v) => v.g === used?.g) ?? rest.find((v) => v.g === "x") ?? used;
  const production = list.productions.find((p) => p.id !== first.production) ?? list.productions[0];
  const seed = Math.floor(Math.random() * 2_000_000_000);
  return { ...soundOf(seed, { ...list, voices: voice ? [voice] : list.voices }, { ...out, production: production.id, voice: voice?.id ?? "" }), seed };
}

const BASE_AVOID = "mumbled lyrics, slurred words, robotic voice, spoken word, off-key singing, generic background music";

/** The music prompt from Claude's pick (falls back to the first on the list when an id is unknown). */
export function soundOf(seed: number, list: Shortlist, out: { production: string; voice: string; arrangement?: string; custom_sound?: string; custom_bpm?: number }): Sound {
  const p = list.productions.find((x) => x.id === out.production) ?? list.productions[0];
  const v = list.voices.find((x) => x.id === out.voice) ?? list.voices[0];
  const r = rng(seed ^ 0x5bd1e995);
  const own = list.custom ? out.custom_sound?.trim().slice(0, 600) : "";
  const ownBpm = own && out.custom_bpm ? Math.min(170, Math.max(56, Math.round(out.custom_bpm))) : 0;
  const other = v.g === "f" ? "male lead vocal, " : v.g === "m" ? "female lead vocal, " : "";
  const lead = v.g === "f" ? "Female lead vocal" : v.g === "m" ? "Male lead vocal" : "Male and female lead vocals";
  return {
    production: own ? "vlastiti-stil" : p.id,
    voice: v.id,
    style: `${own || p.sound} ${lead}: ${v.sound}. The singing is in Croatian, up front in the mix, every word intelligible. ${(out.arrangement ?? "").trim().slice(0, 400)}`.trim(),
    negative: `${other}${own ? "" : `${p.avoid}, `}${BASE_AVOID}`,
    bpm: ownBpm || Math.round(p.bpm[0] + r() * (p.bpm[1] - p.bpm[0])),
    key: pick(r, p.keys),
    ...(!own && p.meter && { meter: p.meter }),
  };
}
