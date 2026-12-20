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

export const RECIPIENTS: Recipient[] = [
  { id: "Mama", g: "f", rel: "roditelj" },
  { id: "Tata", g: "m", rel: "roditelj" },
  { id: "Supruga", g: "f", rel: "partner" },
  { id: "Suprug", g: "m", rel: "partner" },
  { id: "Cura", g: "f", rel: "partner" },
  { id: "Dečko", g: "m", rel: "partner" },
  { id: "Kći", g: "f", rel: "dijete" },
  { id: "Sin", g: "m", rel: "dijete" },
  { id: "Baka", g: "f", rel: "roditelj" },
  { id: "Djed", g: "m", rel: "roditelj" },
  { id: "Sestra", g: "f", rel: "prijatelj" },
  { id: "Brat", g: "m", rel: "prijatelj" },
  { id: "Prijateljica", g: "f", rel: "prijatelj" },
  { id: "Prijatelj", g: "m", rel: "prijatelj" },
  { id: "Kuma", g: "f", rel: "prijatelj" },
  { id: "Kum", g: "m", rel: "prijatelj" },
  { id: "Ekipa / kolege", g: "pl", rel: "prijatelj" },
  { id: "Netko drugi", g: "pl", rel: "prijatelj" },
];

/** Invitation orders ask about the event instead. */
export const EVENTS = ["Krštenje", "Vjenčanje", "Rođendan", "Pričest / krizma", "Nešto drugo"] as const;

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
