/**
 * The order wizard's people and questions. One heartfelt question per screen, phrased for the person the song is
 * for ("o njoj / o njemu / o njima"), with "Pitaj me nešto drugo" cycling through the list. Edit freely: the
 * question text is saved in front of each answer, so the brief always shows what was asked.
 */

export type Gender = "f" | "m" | "pl";
export type Relation = "roditelj" | "partner" | "dijete" | "prijatelj";

export interface Recipient {
  id: string;
  g: Gender;
  rel: Relation;
}

/** Words people use for the recipient (without č ć š ž đ), so the questions can say "o njoj" or "o njemu". */
const WORDS: [Gender, Relation, string][] = [
  ["f", "partner", "supruga suprugu zena zenu zeni cura curu curi djevojka djevojku djevojci zarucnica zarucnicu ljubavnica"],
  ["m", "partner", "suprug suprugu muz muza muzu decko decka decku momak momka zarucnik zarucnika"],
  ["f", "roditelj", "mama mamu mami majka majku majci mater baka baku baki nona nonu nana nanu svekrva svekrvu punica punicu"],
  ["m", "roditelj", "tata tatu tati otac oca ocu cale caca djed djeda djedu deda dida didu nono nonic svekar svekra punac punca"],
  ["f", "dijete", "kci kcer kceri kcerka kcerku kcerkica curica curicu unuka unuku unucica"],
  ["m", "dijete", "sin sina sinu sincic unuk unucic djecak djecaka beba bebu"],
  ["f", "prijatelj", "sestra sestru sestri seka seku prijateljica prijateljicu prijateljici frendica frendicu kuma kumu kumi kolegica kolegicu sefica seficu teta tetu tetka uciteljica uciteljicu profesorica susjeda susjedu rodica rodicu necakinja necakinju sogorica nevjesta"],
  ["m", "prijatelj", "brat brata bratu buraz prijatelj prijatelja prijatelju frend frenda kum kumu kolega kolegu sef sefa ujak ujaka stric strica tetak ucitelj profesor trener trenera susjed susjeda rodak rodaka necak necaka sogor zet"],
  ["pl", "roditelj", "roditelji roditelje roditeljima"],
  ["pl", "dijete", "djeca djecu blizanci blizance unuci unuke"],
  ["pl", "prijatelj", "ekipa ekipu kolege kolegice prijatelji prijatelje prijateljice frendovi kumovi kumove obitelj mladenci"],
];

const LOOKUP = new Map<string, Recipient>();
for (const [g, rel, words] of WORDS) for (const id of words.split(" ")) if (!LOOKUP.has(id)) LOOKUP.set(id, { id, g, rel });

/** Reads "za koga" as typed ("moja najbolja prijateljica") → who that is; undefined when no known word is in it. */
export function recipientFrom(text: string): Recipient | undefined {
  const words = text.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z]+/);
  const found = words.map((w) => LOOKUP.get(w)).filter((r) => !!r);
  // "mama i tata": two people.
  if (found.length > 1 && words.includes("i")) return { ...found[0], g: "pl" };
  return found[0];
}

export const VOICES = ["Ženski glas", "Muški glas", "Svejedno"] as const;

interface P {
  acc: string; // nju / njega / njih
  cl: string; // je / ga / ih (short form after "bi", "svi")
  gen: string; // nje / njega / njih
  dat: string; // njoj / njemu / njima (also "o njoj")
  ins: string; // s njom / s njim / s njima
  nom: string; // ona / on / oni
  pick: (f: string, m: string, pl: string) => string;
}

export function pronouns(g: Gender): P {
  const pick = (f: string, m: string, pl: string) => (g === "f" ? f : g === "m" ? m : pl);
  return {
    acc: pick("nju", "njega", "njih"),
    cl: pick("je", "ga", "ih"),
    gen: pick("nje", "njega", "njih"),
    dat: pick("njoj", "njemu", "njima"),
    ins: pick("s njom", "s njim", "s njima"),
    nom: pick("ona", "on", "oni"),
    pick,
  };
}

/** [first screen, second screen] question lists. The last entry of each list is the open "write anything" option. */
export function questionsFor(rel: Relation, g: Gender): [string[], string[]] {
  const p = pronouns(g);
  const open = `Ili jednostavno napiši što god želiš o ${p.dat}.`;
  switch (rel) {
    case "roditelj":
      return [
        [
          `Po čemu bi ${p.cl} svatko prepoznao? Neka izreka, navika ili fora.`,
          `Koja ti je najdraža uspomena ${p.ins}?`,
          `Što si naučio/la od ${p.gen}, što ti ostaje za cijeli život?`,
          open,
        ],
        [
          `Što ${p.acc} najviše veseli? Hobi, mjesto, jelo, klub.`,
          `Što bi ${p.dat} htio/la reći, a nikad nisi?`,
          `Neka zgoda koju cijela obitelj i danas prepričava?`,
          open,
        ],
      ];
    case "partner":
      return [
        [
          `Kako ste se upoznali?`,
          `Čime te ${p.nom} uvijek nasmije?`,
          `Koja vam je najdraža zajednička uspomena?`,
          open,
        ],
        [
          `Imate li svoju pjesmu, mjesto ili internu foru?`,
          `Što bi ${p.dat} htio/la reći, a nikad nisi?`,
          `Po čemu je ${p.nom} ${p.pick("posebna", "poseban", "posebni")}, samo tebi?`,
          open,
        ],
      ];
    case "dijete":
      return [
        [
          `${p.pick("Kakva je bila kao mala?", "Kakav je bio kao mali?", "Kakvi su bili kao mali?")}`,
          `Na što si najponosniji/a kod ${p.gen}?`,
          `Koja ti je najdraža uspomena ${p.ins}?`,
          open,
        ],
        [
          `Što ${p.acc} najviše veseli? Hobi, sport, crtić, ljubimac.`,
          `Što bi ${p.dat} poručio/la za život?`,
          `Neka smiješna rečenica ili zgoda koju pamtiš?`,
          open,
        ],
      ];
    default:
      return [
        [
          `Koja vas zgoda uvijek nasmije?`,
          `Po čemu ${p.cl} svi znaju? Nadimak, navika, fora.`,
          `Kako ste se upoznali?`,
          open,
        ],
        [
          `Neka interna fora koju samo vi razumijete?`,
          `Što ${p.acc} najviše veseli? Hobi, klub, mjesto.`,
          `Što bi ${p.dat} htio/la reći, a nikad nisi?`,
          open,
        ],
      ];
  }
}

export const INVITE_QUESTIONS: [string, string] = [
  "Kada je i gdje je proslava?",
  "Nešto o slavljeniku? Ime bebe, roditelji, kumovi, fora.",
];
