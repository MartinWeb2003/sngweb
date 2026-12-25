import { ANGLES, BACKINGS, FRAMES, SHAPES, TWISTS, suits, type Idea, type Mood } from "./song-ideas";

/**
 * The sound of a song: who sings it and how it is produced.
 *
 * Left to itself Claude described nearly every song the same way ("warm female lead vocal, soft piano, acoustic guitar",
 * G major), so the songs came out alike. Here every style has many clearly different productions and there is a cast
 * of singers. For each order the code draws a small random shortlist (skipping what the same buyer already got), and
 * Claude writes a full brief for THIS story from it, like the hand-written prompts of our first songs: the scene, the
 * singer's age and way of telling it, what each instrument does, the backing vocals and how the song grows.
 * Tempo, key and metre are drawn from the chosen production. No real artists.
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
    {
      id: "trap-pop",
      fits: "mladi, fore, dopisivanje, ironija; brze rime i melodičan refren",
      sound:
        "A bouncy melodic trap pop song with a gliding 808 bass, crisp hi-hat rolls, a bright plucked synth motif and finger snaps. Deadpan rhythmic verses against a sugary, tuneful chorus.",
      bpm: [136, 148],
      keys: ["F minor", "A minor", "C# minor"],
      avoid: "accordion, folk, rock guitar, ballad, orchestra",
    },
    {
      id: "narodnjak-fest",
      fits: "tulum do jutra, rodbina, mame i tete, temperament",
      sound:
        "A theatrical Balkan pop folk hit with fast accordion runs, clarinet trills, darbuka and punchy drums, minor-key verse opening into a triumphant chorus. Handclaps and big drama played with a wink.",
      bpm: [118, 130],
      keys: ["A minor", "E minor", "D minor"],
      avoid: "piano ballad, indie folk, jazz, soft pads",
    },
    {
      id: "country-voznja",
      fits: "slobodnjaci, auti, ceste, majstori, psi",
      sound:
        "A rowdy country road song with twangy telecaster, train-beat snare, fiddle fills, slapped upright bass and a harmonica answering the singer. Dusty, grinning and quick on its feet.",
      bpm: [116, 130],
      keys: ["A major", "E major", "G major"],
      avoid: "synth, edm, accordion, brass band",
    },
    {
      id: "rockabilly",
      fits: "šarmeri, ples, stari auti, okrugli rođendani",
      sound:
        "A fifties rock and roll number with slap double bass, twangy hollow-body guitar, boogie piano, brushed shuffle drums and a honking tenor sax. Diner jukebox energy with hand claps.",
      bpm: [150, 166],
      keys: ["A major", "E major", "C major"],
      avoid: "synth, edm, accordion, strings, trap",
    },
    {
      id: "eurodance-90",
      fits: "generacija devedesetih, nostalgija, plesni podij",
      sound:
        "A shameless 90s eurodance track with a pounding kick, offbeat bass, rave piano stabs, bright saw synth hook and a sky-high chorus. Neon, sweaty and nostalgic.",
      bpm: [130, 140],
      keys: ["A minor", "G minor", "E minor"],
      avoid: "accordion, acoustic guitar, folk, ballad",
    },
    {
      id: "ciganski-swing",
      fits: "šarm, kava, putovanja, vragolasti parovi",
      sound:
        "A quick gypsy jazz tune with two percussive acoustic guitars, a dancing violin, clarinet and bouncing double bass, no drums. Cobbled street cafe, nimble and mischievous.",
      bpm: [120, 136],
      keys: ["D minor", "G minor", "A minor"],
      avoid: "synth, electronic drums, rock guitar, edm",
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
    {
      id: "gitara-solo",
      fits: "iskreno, blisko, malo riječi; pismo nekome",
      sound:
        "A naked singer-songwriter ballad: one fingerpicked nylon guitar with string squeaks, a soft foot tap and a quiet harmonium entering in the chorus. Sung as if across a kitchen table, no polish.",
      bpm: [72, 84],
      keys: ["G major", "D major", "C major"],
      avoid: "drums, synth, piano, orchestra, choir",
    },
    {
      id: "orkestar-film",
      fits: "velike životne priče, roditelji, vjenčanje",
      sound:
        "A sweeping orchestral ballad with grand piano, full strings, French horns and timpani swells. Old cinema grandeur, a restrained verse and a chorus that opens like a curtain.",
      bpm: [64, 76],
      keys: ["Eb major", "C minor", "Ab major"],
      avoid: "synth, electronic drums, accordion, ukulele",
    },
    {
      id: "blues-kasno",
      fits: "ironija, život, dugi brakovi, tvrdoglavi očevi",
      sound:
        "A slow late-night blues with a lazy shuffle on brushes, moaning electric guitar bends, barroom piano, Hammond swells and upright bass. Smoky, honest and a little crooked.",
      bpm: [62, 74],
      keys: ["A minor", "E minor", "G major"],
      meter: 6,
      avoid: "synth, edm, strings, accordion, choir",
    },
    {
      id: "sevdah",
      fits: "čežnja, bake i djedovi, stara ljubav, Bosna",
      sound:
        "A slow sevdah ballad with expressive accordion, violin, nylon guitar and soft double bass, free breathing phrases and long held notes over a minor harmony. Courtyard at night, deep and unashamed.",
      bpm: [66, 78],
      keys: ["D minor", "A minor", "E minor"],
      avoid: "drums, synth, electric guitar, edm",
    },
    {
      id: "akusticni-indie",
      fits: "mladi parovi, putovanja, prijateljstvo",
      sound:
        "A delicate indie ballad with two layered acoustic guitars, glockenspiel, brushed drums arriving in the chorus and a warm cello line. Morning light, understated, growing step by step.",
      bpm: [78, 90],
      keys: ["E major", "A major", "F# minor"],
      avoid: "brass, accordion, edm, heavy drums",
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
    {
      id: "balkan-brass-pop",
      fits: "ulica, grad, ljeto, humor",
      sound:
        "A bright pop song led by a small brass section and clarinet over a tight funk drum groove, round bass and offbeat guitar. Street festival colours in a polished pop chorus.",
      bpm: [104, 116],
      keys: ["D minor", "A minor", "G major"],
      avoid: "piano ballad, edm, strings, metal",
    },
    {
      id: "reggae-sunce",
      fits: "opušteni ljudi, more, lijenost, odmor",
      sound:
        "A sunny reggae pop song with a deep melodic bass, offbeat organ and guitar skanks, rimshot drums, melodica and lazy harmonies. Barefoot, smiling, in no hurry at all.",
      bpm: [76, 90],
      keys: ["G major", "A major", "D major"],
      avoid: "edm, accordion, orchestra, heavy guitar",
    },
    {
      id: "disko-nu",
      fits: "ples, sigurna u sebe, grad noću",
      sound:
        "A sleek nu-disco pop song with filtered guitar loops, rolling octave bass, crisp claps, sparkling strings and a euphoric falsetto hook on top. Mirror ball elegance.",
      bpm: [114, 122],
      keys: ["B minor", "F# minor", "D minor"],
      avoid: "accordion, folk, acoustic ballad, brass band",
    },
    {
      id: "bossa",
      fits: "nježnost, kava, putovanja, zreli parovi",
      sound:
        "A soft bossa nova pop song with nylon guitar, brushed drums, shaker, round upright bass, flute and Rhodes piano. Breezy, clever and close to the ear.",
      bpm: [116, 128],
      keys: ["D major", "F major", "A minor"],
      avoid: "edm, rock guitar, accordion, trap",
    },
    {
      id: "klavirski-pop",
      fits: "optimizam, prijateljstvo, škola, posao, novi početak",
      sound:
        "A galloping piano pop song with hammering upright piano chords, stomping kick, tambourine, handclaps and a soaring singalong chorus. Quirky, theatrical and full of forward motion.",
      bpm: [120, 134],
      keys: ["C major", "F major", "G major"],
      avoid: "accordion, edm, trap, metal",
    },
    {
      id: "mediteran-rock",
      fits: "južnjački temperament, tvrdoglavi i dobri, more",
      sound:
        "A Mediterranean rock song with bouzouki riffs, chugging electric guitar, tight live drums and bass, and a salty chorus over ringing open chords. Sun on stone, wind in the sails.",
      bpm: [108, 122],
      keys: ["E minor", "A minor", "D minor"],
      avoid: "edm, synth pads, jazz, trap",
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
    {
      id: "podravska-lagana",
      fits: "stari kraj, djedovina, zahvala, zdravica",
      sound:
        "A mid-tempo tamburica toast song with rich brač harmony, bugarija on the offbeat, berde and a warm male group joining each second line. Long wooden table, raised glasses, dignified joy.",
      bpm: [96, 110],
      keys: ["G major", "C major", "D major"],
      avoid: "synthesizer, electronic drums, edm, rock guitar",
    },
    {
      id: "dalmatinska-fjera",
      fits: "fešta na moru, konoba, susjedi, ribari",
      sound:
        "A lively Dalmatian feast song with mandolins, acoustic guitars, accordion, double bass and stomping claps, a harbour crowd singing thirds on the chorus. Salt, wine and laughter.",
      bpm: [112, 126],
      keys: ["G major", "D major", "A major"],
      avoid: "synth, edm, trap, electric guitar, tamburica orchestra",
    },
    {
      id: "medimurska",
      fits: "nježno, sjever, majke i bake, jutro",
      sound:
        "A tender Međimurje-style folk song with cimbalom, violin, clarinet and soft bass, a winding old melody and long breathing lines. Morning mist over the river, simple and pure.",
      bpm: [70, 84],
      keys: ["A minor", "D minor", "E minor"],
      avoid: "drums, synth, electric guitar, brass, edm",
    },
    {
      id: "svadbeni-kolo",
      fits: "svadba, kolo, cijela obitelj, brzina",
      sound:
        "A spinning wedding kolo with accordion and violin racing in unison, tapan, chopping guitar and double bass, stomps and whoops from the dancers. Breathless, dusty, joyful.",
      bpm: [132, 146],
      keys: ["D major", "G major", "A minor"],
      avoid: "synth, piano, edm, ballad, pop production",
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
    {
      id: "dzungla",
      fits: "životinje, dinosauri, istraživači",
      sound:
        "A jungle adventure children's song with marimba, congas, wooden flute, tuba and handclaps, and a kids' group echoing the leader line by line. Funny animals behind every bush.",
      bpm: [108, 120],
      keys: ["G major", "C major", "D minor"],
      avoid: "dark, sad, slow ballad, heavy guitar",
    },
    {
      id: "svemir",
      fits: "svemir, roboti, izumitelji, laku noć avanture",
      sound:
        "A dreamy space children's song with bubbling analog synths, toy piano, soft electronic beat and twinkling bells, kids answering in the chorus. Rockets, stars and wide eyes.",
      bpm: [98, 112],
      keys: ["F major", "D major", "A major"],
      avoid: "dark, aggressive, brass band, heavy guitar",
    },
    {
      id: "cirkus",
      fits: "šaljivdžije, ples, velika proslava",
      sound:
        "A tumbling circus song with accordion, xylophone, pizzicato strings, clarinet, cymbal crashes and a grinning tuba. Fast, dizzy and full of comic stops.",
      bpm: [126, 140],
      keys: ["C major", "G major", "A minor"],
      avoid: "dark, sad, slow ballad, edm, rock guitar",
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
    {
      id: "funk-jingle",
      fits: "kreativne tvrtke, moda, ljepota, gastro",
      sound:
        "A slick funk jingle with slap bass, clavinet, tight horns and handclaps around one irresistible hook line. Confident, stylish and short-winded.",
      bpm: [106, 116],
      keys: ["E minor", "A minor", "D minor"],
      avoid: "ballad, folk, accordion, sad",
    },
    {
      id: "tamburica-jingle",
      fits: "tradicija, vino, sir, seoski turizam",
      sound:
        "A cheerful tamburica jingle with brač melody, chopping bugarija, berde and a small singing group answering the brand name. Homemade, proud and catchy.",
      bpm: [116, 128],
      keys: ["G major", "D major", "C major"],
      avoid: "edm, synth, trap, sad",
    },
  ],
};

const KIDS = "Dječja pjesmica";
const FOLK = "Tamburaški / Narodno";

export const VOICES: Voice[] = [
  { id: "z-dubok-alt", g: "f", sound: "a mature woman around 55 with a dark, smoky low alto, unhurried and full of life experience" },
  { id: "z-snazan-belt", g: "f", sound: "a powerful female belter in her 30s with a big chest voice, bright edge and long soaring high notes" },
  { id: "z-saptav", g: "f", sound: "a young woman of about 22 with a breathy, close-miked whispery soprano, fragile and intimate" },
  { id: "z-hrapav-rock", g: "f", noBallads: true, sound: "a raspy female rock singer around 35 with grit, cracks and attitude in her voice" },
  { id: "z-kristal", g: "f", sound: "a crystal-clear high female soprano around 25, light, agile and pure, almost without vibrato" },
  { id: "z-soul", g: "f", sound: "a rich soulful female mezzo around 40 with melismatic runs, deep vibrato and gospel fire" },
  { id: "z-narodni", g: "f", styles: [FOLK, "Veselo i zabavno"], sound: "a full-throated Balkan folk woman around 45 with ornamented phrasing, trills and an open, piercing tone" },
  { id: "z-zaigran", g: "f", styles: [KIDS, "Moderni Jingle", "Pop / Zabavno", "Veselo i zabavno"], sound: "a perky, playful young woman with a bright, bubbly and comical delivery" },
  { id: "z-kazalisna", g: "f", styles: [FOLK, "Veselo i zabavno", "Pop / Zabavno"], sound: "a theatrical woman of 50 to 55 with a strong chest voice, half scolding and half laughing, a born storyteller" },
  { id: "z-jazz", g: "f", styles: ["Pop / Zabavno", "Emotivna balada", "Veselo i zabavno", "Moderni Jingle"], sound: "a sly jazz woman in her 40s with a velvety mezzo, lazy timing and a smile at the end of the line" },
  { id: "z-indie", g: "f", sound: "an unpolished indie girl around 28 with a slightly husky, conversational mezzo and small cracks when it matters" },
  { id: "z-urbana", g: "f", noBallads: true, styles: ["Veselo i zabavno", "Pop / Zabavno", "Moderni Jingle"], sound: "a cool urban woman around 25 with a dry, rhythmic, half-rapped low voice and a suddenly melodic chorus" },
  { id: "m-bas", g: "m", sound: "a man around 50 with a very deep, velvety bass-baritone, slow, calm and close to the microphone" },
  { id: "m-hrapav", g: "m", sound: "a gravelly, weathered male voice around 55, rough as whisky and smoke, half growling the high notes" },
  { id: "m-visoki-tenor", g: "m", sound: "a high, ringing male tenor around 35 with a clean, passionate top register and wide vibrato" },
  { id: "m-falset", g: "m", styles: ["Pop / Zabavno", "Emotivna balada", "Veselo i zabavno"], sound: "a young man around 24 with an airy falsetto that floats above the beat, light and modern" },
  { id: "m-mladi-indie", g: "m", sound: "a boyish, slightly nasal young male indie singer around 23, conversational, imperfect and charming" },
  { id: "m-rock", g: "m", sound: "a full-throttle male rock singer around 38 with a strong, slightly distorted chest voice" },
  { id: "m-narodni", g: "m", styles: [FOLK, "Veselo i zabavno", "Emotivna balada"], sound: "a hearty Slavonian folk man around 45 with a broad open tone, sobbing ornaments and tavern swagger" },
  { id: "m-prijatelj", g: "m", sound: "an ordinary guy of 35 to 45 with a slightly raspy baritone, singing like he is telling a story to friends in a bar" },
  { id: "m-crooner", g: "m", styles: ["Pop / Zabavno", "Emotivna balada", "Veselo i zabavno", "Moderni Jingle"], sound: "a smooth crooner around 45 with a round baritone, elegant phrasing and a raised eyebrow" },
  { id: "m-djed", g: "m", styles: [FOLK, "Emotivna balada", "Pop / Zabavno"], sound: "an old man past 65 with a thin, trembling but proud voice that has sung at a hundred weddings" },
  { id: "m-urbani", g: "m", styles: ["Veselo i zabavno", "Pop / Zabavno", "Moderni Jingle"], sound: "a cheeky urban young man with a tight rhythmic flow in the verses and a light melodic autotuned hook" },
  { id: "m-primorac", g: "m", styles: [FOLK, "Emotivna balada", "Pop / Zabavno", "Veselo i zabavno"], sound: "a sunburnt Dalmatian man around 40 with a bright open tenor, long vowels and easy coastal charm" },
  { id: "z-mama", g: "f", styles: [KIDS], sound: "a smiling mother with a round, soft mezzo, singing as if telling a bedtime story" },
  { id: "z-crtic", g: "f", styles: [KIDS], sound: "a high, squeaky cartoon-character woman, full of giggles and funny accents" },
  { id: "m-tata", g: "m", styles: [KIDS], sound: "a relaxed young dad with a light, friendly tenor and a smile in his voice" },
  { id: "m-carobnjak", g: "m", styles: [KIDS], sound: "a quirky male wizard character with a wobbly, theatrical tenor" },
  { id: "x-djeca", g: "x", styles: [KIDS], sound: "a small group of happy children singing in unison with a young woman leading them" },
  { id: "m-prica", g: "m", styles: [KIDS, "Moderni Jingle"], sound: "a jolly male storyteller with a big round cartoonish baritone" },
  { id: "x-duet", g: "x", styles: ["Emotivna balada", "Pop / Zabavno", "Veselo i zabavno", FOLK], sound: "a duet: a low husky man and a bright clear woman trading lines and joining in harmony for the chorus" },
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

/** A production with its own special moment and backing vocals, so two songs from the same production still differ. */
export type Option = Production & { twist: Idea; backing: Idea };

export interface Shortlist {
  productions: Option[];
  voices: Voice[];
  frames: Idea[];
  shape: Idea;
  angle: Idea;
  /** The buyer typed a style of their own: Claude describes it, the production only lends key and avoid list. */
  custom?: string;
}

/** Ids this buyer already got (productions, singers, ideas), newest song first. */
export type Used = readonly string[];

/** "Glas: Ženski glas" as the order form writes it into the story. */
export const wantedVoice = (story?: string | null): "f" | "m" | null => {
  const v = story?.match(/^Glas:\s*(\S+)/m)?.[1]?.toLowerCase();
  return v?.startsWith("žensk") ? "f" : v?.startsWith("mušk") ? "m" : null;
};

/** Random n, but what the buyer already got comes last (and of that, the longest ago first). */
function fresh<T extends { id: string }>(r: Rng, xs: readonly T[], n: number, used: Used): T[] {
  const age = (x: T) => {
    const i = used.indexOf(x.id);
    return i < 0 ? Infinity : i;
  };
  return sample(r, xs, xs.length)
    .sort((a, b) => (age(a) === age(b) ? 0 : age(b) - age(a)))
    .slice(0, n);
}

/** Ideas that would contradict the arrangement (the model gets worse when the prompt disagrees with itself). */
const clashes = (p: Production, id: string) =>
  (/(^|, )choir/.test(p.avoid) && id === "zbor-tiho") || ((/(^|, )drums/.test(p.avoid) || /no drums/.test(p.sound)) && ["late-drums", "crowd", "half-time"].includes(id));

/** For Claude, so both versions of a song suit the same lyrics. */
export const tempoOf = (p: Production) => (p.bpm[1] <= 90 ? "sporo" : p.bpm[1] <= 112 ? "srednje" : "brzo");

const moodOf = (p: Production): Mood => (p.bpm[1] <= 100 ? "soft" : "fun");

/** Draws what Claude may choose from. The buyer's style and voice are always respected. */
export function shortlist(seed: number, o: { style?: string | null; occasion?: string | null; story?: string | null }, used: Used = []): Shortlist {
  const r = rng(seed);
  const typed = o.style?.trim() ?? "";
  const known = Object.keys(PRODUCTIONS).find((k) => k.toLowerCase() === typed.toLowerCase()) ?? (/dje[cč]j/i.test(typed) ? KIDS : undefined);
  const custom = typed && !known ? typed : undefined;
  const style = known ?? (!custom && /jingle|reklam/i.test(o.occasion ?? "") ? "Moderni Jingle" : null);
  // No style chosen: one production from each of the adult styles, so Claude can match the story's mood.
  const drawn = style
    ? fresh(r, PRODUCTIONS[style], 3, used)
    : sample(r, ["Veselo i zabavno", "Emotivna balada", "Pop / Zabavno", FOLK], 4).map((s) => fresh(r, PRODUCTIONS[s], 1, used)[0]);
  const taken: string[] = [];
  const own = <T extends Idea & { mood: "fun" | "soft" | "any" }>(xs: readonly T[], p: Production): Idea => {
    const x = fresh(r, xs.filter(suits(moodOf(p))).filter((i) => !taken.includes(i.id) && !clashes(p, i.id)), 1, used)[0];
    taken.push(x.id);
    return x;
  };
  const productions = drawn.map((p) => ({ ...p, twist: own(TWISTS, p), backing: own(BACKINGS, p) }));

  // Without a chosen style a ballad is always among the productions, so it counts as a possible ballad too.
  const ballad = custom ? /balad/i.test(custom) : !style || style === "Emotivna balada";
  const adult = ["Veselo i zabavno", "Emotivna balada", "Pop / Zabavno", FOLK];
  const fits = VOICES.filter((v) => !(ballad && v.noBallads) && (style === KIDS ? v.styles?.includes(KIDS) : !v.styles || (style ? v.styles.includes(style) : adult.some((s) => v.styles!.includes(s)))));
  const g = wantedVoice(o.story);
  let voices: Voice[];
  if (g) voices = fresh(r, fits.filter((v) => v.g === g), 3, used);
  else {
    // Free choice: a coin decides which gender leads the list, the other one stays possible if the story needs it.
    const lead = r() < 0.5 ? "f" : "m";
    voices = [...fresh(r, fits.filter((v) => v.g === lead || v.g === "x"), 3, used), ...fresh(r, fits.filter((v) => v.g !== lead && v.g !== "x"), 2, used)];
  }

  const slow = style === "Emotivna balada" || (custom && ballad);
  const frames = fresh(r, FRAMES.filter((f) => !(slow ? f.mood === "fun" : style && f.mood === "soft")), 4, used);
  return { productions, voices, frames, shape: fresh(r, SHAPES, 1, used)[0], angle: fresh(r, ANGLES, 1, used)[0], ...(custom && { custom }) };
}

/**
 * One word in a section tag: "[Chorus - anthemic]". Only these: with longer directions ("bouncy unison kids, claps")
 * the model sang the directions themselves in 2 of 6 test songs (25 Dec 2026). The details belong in the brief.
 */
export const DIRECTIONS = ["anthemic", "energetic", "explosive", "powerful", "emotional", "playful", "rhythmic", "intimate", "soft", "melancholic", "dreamy", "building"] as const;
export const DIRECTED = ["chorus", "verse", "verse2", "prechorus", "bridge", "final", "outro"] as const;
export type Directions = Partial<Record<(typeof DIRECTED)[number], string>>;

/** One version of the song as Claude describes it. */
export interface Version {
  production: string;
  voice: string;
  brief: string;
  arc: string;
  directions: Directions;
}

export interface Sound {
  production: string;
  voice: string;
  style: string;
  /** How the whole song grows: only for the full song, the 45 s preview has no bridge or last chorus. */
  arc?: string;
  directions?: Directions;
  negative: string;
  bpm: number;
  key: string;
  meter?: number;
}

const BASE_AVOID = "mumbled lyrics, slurred words, robotic voice, spoken word, off-key singing, generic background music";
const CLEAR = "The singing is in Croatian, up front in the mix, every word intelligible.";

const plain = (s: string | undefined, max: number) => (s ?? "").replace(/[[\]\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

const cleanDirections = (d: Directions | undefined): Directions =>
  Object.fromEntries(DIRECTED.map((k) => [k, d?.[k]]).filter(([, w]) => (DIRECTIONS as readonly (string | undefined)[]).includes(w)));

/** The finished sound of one version. Without a usable brief the prompt is put together from the fixed descriptions. */
export function soundOf(seed: number, list: Shortlist, out: Partial<Version> & { custom_bpm?: number }): Sound {
  const p = list.productions.find((x) => x.id === out.production) ?? list.productions[0];
  const v = list.voices.find((x) => x.id === out.voice) ?? list.voices[0];
  const r = rng(seed ^ 0x5bd1e995);
  const bpm = list.custom && out.custom_bpm ? Math.min(170, Math.max(56, Math.round(out.custom_bpm))) : 0;
  const other = v.g === "f" ? "male lead vocal, " : v.g === "m" ? "female lead vocal, " : "";
  const lead = v.g === "f" ? "Female lead vocal" : v.g === "m" ? "Male lead vocal" : "Male and female lead vocals";
  const brief = plain(out.brief, 1500);
  // A brief that doesn't match the picked production or singer (unknown id) would contradict the rest of the prompt.
  const ok = brief.length > 250 && v.id === out.voice && (!!list.custom || p.id === out.production);
  const named = v.g === "x" ? /duet|male and female|female and male|children|kids/i.test(brief) : new RegExp(v.g === "f" ? "\\bfemale lead" : "\\bmale lead", "i").test(brief);
  const style = ok ? `${named ? "" : `${lead}. `}${brief} ${CLEAR}` : `${list.custom ? `${list.custom}. ` : p.sound} ${lead}: ${v.sound}. ${CLEAR}`;
  const rapped = !!list.custom && /rap|trap|hip|drill/i.test(list.custom);
  return {
    production: list.custom ? "vlastiti-stil" : p.id,
    voice: v.id,
    style,
    ...(ok && { arc: plain(out.arc, 400), directions: cleanDirections(out.directions) }),
    negative: `${other}${list.custom ? "" : `${p.avoid}, `}${rapped ? BASE_AVOID.replace("spoken word, ", "") : BASE_AVOID}`,
    bpm: bpm || Math.round(p.bpm[0] + r() * (p.bpm[1] - p.bpm[0])),
    key: pick(r, p.keys),
    ...(!list.custom && p.meter && { meter: p.meter }),
  };
}

/**
 * The sound of the second version: another arrangement and another singer than the first. The singer keeps the gender
 * (the lyrics may say "volio" or "voljela"; a duet or children leave that open); without another one, the same stays.
 */
export function otherSound(list: Shortlist, first: Sound, out: Partial<Version> & { custom_bpm?: number }) {
  const used = VOICES.find((v) => v.id === first.voice);
  const others = list.voices.filter((v) => v.id !== first.voice && (used?.g === "x" || v.g === used?.g || v.g === "x"));
  const voice = others.find((v) => v.id === out.voice) ?? others[0] ?? used;
  // The lyrics are written for the first tempo; much slower, they leave a wordless opening.
  const rest = list.productions.filter((p) => p.id !== first.production).sort((a, b) => Math.abs(a.bpm[0] - first.bpm) - Math.abs(b.bpm[0] - first.bpm));
  const production = rest.find((p) => p.id === out.production) ?? rest[0] ?? list.productions[0];
  const seed = Math.floor(Math.random() * 2_000_000_000);
  // Swapped by us: Claude's brief was written for something else, so it is left out.
  const same = voice?.id === out.voice && (!!list.custom || production.id === out.production);
  return {
    ...soundOf(seed, { ...list, productions: list.custom ? list.productions : [production], voices: voice ? [voice] : list.voices }, same ? out : { custom_bpm: out.custom_bpm, production: production.id, voice: voice?.id }),
    seed,
  };
}

/** Everything drawn for this song that a returning buyer shouldn't get again (kept as gen.recipe). */
export function recipeOf(list: Shortlist, frame: string | undefined, sounds: Pick<Sound, "production">[]) {
  const mine = list.productions.filter((p) => sounds.some((s) => s.production === p.id));
  return [...new Set([list.frames.find((f) => f.id === frame)?.id, list.shape.id, list.angle.id, ...mine.flatMap((p) => [p.twist.id, p.backing.id])])].filter((x): x is string => !!x);
}
