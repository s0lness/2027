export type Piece = { id: string; sujet: string; option: string; nom: string; nature: "recettes" | "dépenses"; effet: number; quoi: string; source: string; url: string };
type Case = [number, number];

const RANGS = 8;
const COTE = 10;
const LARGEURS = [23, 27, 32, 40];

const place = (i: number, base: number): Case => {
  const a = i < base ? i : i - base;
  const colonne = Math.floor(a / RANGS), k = a % RANGS;
  return [colonne + (i < base ? 0 : Math.ceil(base / RANGS) + 0.6), colonne % 2 ? k : RANGS - 1 - k];
};

const forme = (n: number): Case[] => {
  const h = n > 12 ? 5 : n > 9 ? 4 : n > 3 ? 3 : n > 1 ? 2 : 1;
  return Array.from({ length: n }, (_, i) => [Math.floor(i / h), h - 1 - (i % h)]);
};

function contour(cases: Case[]) {
  const la = new Set(cases.map(([x, y]) => `${x.toFixed(1)},${y}`));
  const libre = (x: number, y: number) => !la.has(`${x.toFixed(1)},${y}`);
  return cases.map(([x, y]) => {
    const [g, h, d, b] = [x * COTE, y * COTE, (x + 1) * COTE, (y + 1) * COTE];
    return `${libre(x - 1, y) ? `M${g} ${h}V${b}` : ""}${libre(x + 1, y) ? `M${d} ${h}V${b}` : ""}${libre(x, y - 1) ? `M${g} ${h}H${d}` : ""}${libre(x, y + 1) ? `M${g} ${b}H${d}` : ""}`;
  }).join("");
}

const carres = (cases: Case[]) => cases.map(([x, y]) => `<rect x="${x * COTE}" y="${y * COTE}" width="${COTE}" height="${COTE}"/>`).join("");
const dessin = (p: Piece, cases: Case[]) => `<g class="cubes ${p.nature === "recettes" ? "recettes" : "depenses"}${p.effet > 0 ? " creuse" : ""}" data-cubes="${p.id}">${carres(cases)}<path d="${contour(cases)}"/></g>`;

export function pieceSeule(p: Piece) {
  const cases = forme(Math.max(1, Math.round(Math.abs(p.effet))));
  const [l, h] = [Math.max(...cases.map((c) => c[0])) + 1, Math.max(...cases.map((c) => c[1])) + 1];
  return `<svg class="forme" viewBox="-1,-1,${l * COTE + 2},${h * COTE + 2}" width="${l * 14}" height="${h * 14}" aria-hidden="true">${dessin(p, cases)}</svg>`;
}

export function boite(posees: Piece[], deficit: number) {
  const base = Math.round(deficit);
  const ranger = (pieces: Piece[], debut: number) => {
    let somme = debut;
    return pieces.map((p) => {
      const de = Math.round(somme);
      somme += Math.abs(p.effet);
      return { p, cases: Array.from({ length: Math.round(somme) - de }, (_, i) => place(de + i, base)) };
    });
  };
  const couts = ranger(posees.filter((p) => p.effet > 0), base);
  const gains = ranger(posees.filter((p) => p.effet < 0), 0);
  const fond = Array.from({ length: base }, (_, i) => place(i, base));
  const large = Math.max(...[...fond, ...couts.flatMap((c) => c.cases)].map(([x]) => x)) + 1;
  const colonnes = LARGEURS.find((n) => n >= large) ?? Math.ceil(large);
  return `<svg class="grille" viewBox="-1,-1,${colonnes * COTE + 2},${RANGS * COTE + 2}" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><g class="trou">${carres(fond)}</g>${[...couts, ...gains].filter((c) => c.cases.length).map(({ p, cases }) => dessin(p, cases)).join("")}</svg>`;
}
