import { cp, mkdir, rm } from "node:fs/promises";
import { aNettoyer } from "./citations";
import budget from "../src/budget.json";
import mesures from "../src/mesures.json";

const src = `${import.meta.dir}/../src`;
const dist = `${import.meta.dir}/../dist`;

const orales = await aNettoyer();
if (orales.length) {
  console.error(`${orales.length} citations avec des hésitations : bun outils/citations.ts, relire, puis --ecrire`);
  process.exit(1);
}

const manquantes = budget.flatMap((p) => p.choix).flatMap((c) => ("piece" in c && c.piece && !(c.piece in mesures) ? [c.piece] : []));
if (manquantes.length) {
  console.error(`Mesures absentes de src/mesures.json : ${manquantes.join(", ")}. Lancer bun outils/mesures.ts ../budget-2027`);
  process.exit(1);
}

const version = process.env.CF_PAGES_COMMIT_SHA ?? (await Bun.$`git rev-parse HEAD`.text()).trim();

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
const { success } = await Bun.build({ entrypoints: [`${src}/app.ts`], outdir: dist, minify: true, define: { VERSION: JSON.stringify(version) } });
if (!success) process.exit(1);
for (const fichier of ["index.html", "style.css", "icone.svg", "icone-180.png", "icone-192.png", "icone-512.png", "apercu.png", "apercu-second.png", "robots.txt", "app.webmanifest", "_headers"]) await cp(`${src}/${fichier}`, `${dist}/${fichier}`);
let page = await Bun.file(`${dist}/index.html`).text();
for (const fichier of ["app.js", "style.css"]) page = page.replace(`"${fichier}"`, `"${fichier}?v=${Bun.hash(await Bun.file(`${dist}/${fichier}`).arrayBuffer()).toString(36)}"`);
const empreinte = async (fichier: string) => `/${fichier}?v=${Bun.hash(await Bun.file(`${dist}/${fichier}`).arrayBuffer()).toString(36)}`;
await Bun.write(`${dist}/index.html`, page.replace("/apercu.png", await empreinte("apercu.png")));
const remplacer = (texte: string, avant: string, apres: string) => {
  if (!texte.includes(avant)) throw new Error(`Absent de index.html : ${avant}`);
  return texte.replaceAll(avant, apres);
};
await Bun.write(`${dist}/second-tour.html`, [
  ["Qui porte mes idées ? Présidentielle 2027", "Qui est le moins loin de mes idées ? Second tour 2027"],
  ["Quiz Présidentielles 2027", "Qui est le moins loin de mes idées ? Second tour 2027"],
  ["Trouvez votre candidat sur 2027.sylve.org", "Pour chaque duel possible au second tour de la présidentielle 2027, le candidat le moins loin de vos réponses, phrases exactes et sources à l’appui."],
  ["Ce que veulent faire les candidats à la présidentielle 2027, phrases exactes et sources à l’appui, et un quiz pour voir qui porte vos idées.", "Pour chaque duel possible au second tour de la présidentielle 2027, le candidat le moins loin de vos réponses, phrases exactes et sources à l’appui."],
  ['content="https://2027.sylve.org/"', 'content="https://2027.sylve.org/second-tour"'],
  ["/apercu.png", await empreinte("apercu-second.png")],
].reduce((texte, [avant, apres]) => remplacer(texte, avant, apres), page));
if (process.argv.includes("--servir")) {
  const politique = (await Bun.file(`${src}/_headers`).text()).match(/Content-Security-Policy: (.*)/i)![1];
  const serveur = Bun.serve({
    hostname: "127.0.0.1",
    port: 8427,
    fetch: (requete) => {
      const chemin = new URL(requete.url).pathname;
      return new Response(Bun.file(`${dist}${chemin === "/" ? "/index.html" : chemin === "/second-tour" ? "/second-tour.html" : chemin}`), { headers: { "Content-Security-Policy": politique } });
    },
  });
  console.log(serveur.url.href);
}
