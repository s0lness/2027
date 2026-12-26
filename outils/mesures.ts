import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

type Piece = { id: string; g: "rp" | "rm" | "dp" | "dm"; v: number; nom: string; src: string };
type Copie = Record<string, { nom: string; nature: string; effet: number; url: string }>;

const jeu = resolve(process.argv[2] ?? join(import.meta.dir, "../../budget-2027"));
const { pieces } = (await import(pathToFileURL(join(jeu, "src/donnees.ts")).href)) as { pieces: Piece[] };
const budget = (await Bun.file("src/budget.json").json()) as { choix: { piece?: string }[] }[];
const fichier = Bun.file("src/mesures.json");
const avant: Copie = (await fichier.exists()) ? await fichier.json() : {};

const apres: Copie = Object.fromEntries(budget.flatMap((p) => p.choix).flatMap(({ piece }) => {
  if (!piece) return [];
  const p = pieces.find((x) => x.id === piece);
  if (!p) throw new Error(`Mesure absente du jeu : ${piece}`);
  return [[piece, { nom: p.nom, nature: p.g[0] === "r" ? "recettes" : "dépenses", effet: p.g === "rm" || p.g === "dp" ? p.v : -p.v, url: p.src }]];
}));

for (const [id, m] of Object.entries(apres)) {
  if (avant[id]?.effet !== m.effet) console.log(`${id} : ${avant[id]?.effet ?? "nouveau"} → ${m.effet}`);
  if (avant[id] && avant[id].url !== m.url) console.log(`${id} : source changée, relire « quoi » et « source » dans budget.json\n  ${m.url}`);
}
await Bun.write(fichier, JSON.stringify(apres, null, 1));
