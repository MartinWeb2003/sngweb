/**
 * "za Ljerku" when the accusative is known (Claude writes it with the lyrics, gen.name_acc), otherwise
 * "s imenom Ljerka", which is right for every name without declining it.
 */
export const forWhom = (name: string, acc?: string | null) => (acc ? `za ${acc}` : `s imenom ${name}`);

export const forWhomRow = (r: { recipient_name: string; gen?: { name_acc?: string } | null }) => forWhom(r.recipient_name, r.gen?.name_acc);
