/*
 * Sta vodic ume da kaze — malo stablo odgovora, napisano iz onoga sto na
 * sajtu stvarno pise (rok isporuke, paketi, kontakt).
 *
 * Ovde stoji SAMO struktura: koji odgovor nudi koja dugmad i gde ona vode.
 * Tekst je u prevodima pod `chat.answers` i `chat.options`, pa vodic prica
 * jezikom koji je posetilac izabrao. Ako kasnije dodje pravi AI odgovor sa
 * servera, ova stabla ostaju kao rezerva i kao dugmad.
 */

export type NodeId =
  | "start"
  | "work"
  | "drop"
  | "delivery"
  | "business"
  | "human"
  | "unknown";

export type OptionId =
  | "work"
  | "drop"
  | "business"
  | "human"
  | "gallery"
  | "about"
  | "whatWeDo"
  | "shop"
  | "custom"
  | "delivery"
  | "businessPage"
  | "packages"
  | "contact"
  | "email"
  | "instagram"
  | "back";

export type GuideAction =
  /** Sledeci odgovor u stablu. */
  | { kind: "node"; node: NodeId }
  /** Strana na ovom sajtu; moze da nosi i #sidro. */
  | { kind: "route"; to: string }
  /** Spolja: mejl, Instagram. */
  | { kind: "link"; href: string };

export interface GuideOption {
  id: OptionId;
  action: GuideAction;
}

export interface GuideNode {
  options: GuideOption[];
}

export const EMAIL = "trivelabusiness@gmail.com";
export const INSTAGRAM = "https://www.instagram.com/trivelagroup";

const BACK: GuideOption = { id: "back", action: { kind: "node", node: "start" } };

/* Cetiri teme sa kojih sve krece — i na koje se vraca sa "nesto drugo". */
const TOPICS: GuideOption[] = [
  { id: "work", action: { kind: "node", node: "work" } },
  { id: "drop", action: { kind: "node", node: "drop" } },
  { id: "business", action: { kind: "node", node: "business" } },
  { id: "human", action: { kind: "node", node: "human" } },
];

export const guide: Record<NodeId, GuideNode> = {
  start: { options: TOPICS },
  unknown: { options: TOPICS },

  work: {
    options: [
      { id: "whatWeDo", action: { kind: "route", to: "/#what-we-do" } },
      { id: "gallery", action: { kind: "route", to: "/gallery" } },
      { id: "about", action: { kind: "route", to: "/history" } },
      BACK,
    ],
  },

  drop: {
    options: [
      { id: "shop", action: { kind: "route", to: "/drop" } },
      { id: "custom", action: { kind: "route", to: "/drop#custom-case" } },
      { id: "delivery", action: { kind: "node", node: "delivery" } },
      BACK,
    ],
  },

  delivery: {
    options: [
      { id: "shop", action: { kind: "route", to: "/drop" } },
      { id: "human", action: { kind: "node", node: "human" } },
      BACK,
    ],
  },

  business: {
    options: [
      { id: "businessPage", action: { kind: "route", to: "/business" } },
      { id: "packages", action: { kind: "route", to: "/#packages" } },
      { id: "contact", action: { kind: "route", to: "/getInTouch" } },
      BACK,
    ],
  },

  human: {
    options: [
      { id: "contact", action: { kind: "route", to: "/getInTouch" } },
      { id: "email", action: { kind: "link", href: `mailto:${EMAIL}` } },
      { id: "instagram", action: { kind: "link", href: INSTAGRAM } },
      BACK,
    ],
  },
};

/*
 * Reci na koje ukucano pitanje moze da se nakaci, na oba jezika. Redosled je
 * vazan: ide se odozgo nadole, pa "dostava maskice" pogadja dostavu, a ne
 * prodavnicu. Srpski je i sa i bez kvacica — niko ne kuca pazljivo u chatu.
 */
const KEYWORDS: [NodeId, string[]][] = [
  [
    "delivery",
    [
      "deliver", "shipping", "ship", "courier", "post", "pay", "payment", "how long",
      "dostav", "isporuk", "slanje", "kurir", "posta", "pošta", "placanj", "plaćanj", "kad stize", "kad stiže",
    ],
  ],
  [
    "drop",
    [
      "case", "cover", "phone", "drop", "shop", "buy", "order", "custom", "gift", "price", "cost",
      "maskic", "maskica", "futrol", "telefon", "prodavnic", "kupi", "kupov", "porudzb", "porudžb", "narudzb", "narudžb", "poklon", "cena", "kost",
    ],
  ],
  [
    "business",
    [
      "company", "business", "brand", "marketing", "pr ", "agency", "package", "sponsor", "advertis",
      "firma", "kompanij", "posao", "poslovn", "paket", "saradnj", "reklam", "brend", "agencij",
    ],
  ],
  [
    "human",
    [
      "person", "human", "talk", "contact", "email", "mail", "call", "whatsapp", "instagram",
      "kontakt", "covek", "čovek", "poziv", "telefon", "razgovor", "javite", "broj",
    ],
  ],
  [
    "work",
    [
      "what do you", "who are", "about", "gallery", "work", "player", "athlete", "portfolio",
      "sta radite", "šta radite", "ko ste", "galerij", "radovi", "igrac", "igrač", "sportist", "o vama",
    ],
  ],
  ["start", ["hi", "hello", "hey", "help", "zdravo", "cao", "ćao", "pomoc", "pomoć"]],
];

/** Odgovor na koji ukucana poruka pokazuje. Bez pogotka — "unknown". */
export function matchGuide(text: string): NodeId {
  const input = text.toLowerCase();
  for (const [node, words] of KEYWORDS) {
    /* Rec mora da pocinje rec — da "pr" ne okine na "pravo", "sport" na "port". */
    if (words.some((word) => new RegExp(`(^|[^\\p{L}])${word}`, "u").test(input))) {
      return node;
    }
  }
  return "unknown";
}
