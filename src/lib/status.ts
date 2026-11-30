/** Order statuses = the admin board columns, in order. Safe to import on client and server. */
export const STATUSES = [
  { id: "ceka_uplatu", label: "Čeka uplatu", hint: "Nova narudžba, uplata još nije stigla" },
  { id: "placeno", label: "Plaćeno", hint: "Uplata potvrđena, čeka izradu" },
  { id: "u_izradi", label: "U izradi", hint: "Radimo pjesmu" },
  { id: "isporuceno", label: "Isporučeno", hint: "Poslano kupcu, nestaje s ploče nakon 7 dana" },
] as const;

export type OrderStatus = (typeof STATUSES)[number]["id"];

export const isStatus = (v: unknown): v is OrderStatus => STATUSES.some((s) => s.id === v);

export const statusLabel = (s: OrderStatus) => STATUSES.find((x) => x.id === s)?.label ?? s;

/** Delivered orders stay on the board this many days, then only live in the database. */
export const DELIVERED_VISIBLE_DAYS = 7;
