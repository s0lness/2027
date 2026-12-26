import { cp, mkdir, rm } from "node:fs/promises";
import { aNettoyer } from "./citations";
import budget from "./src/budget.json";
import mesures from "./src/mesures.json";

const src = `${import.meta.dir}/src`;
const dist = `${import.meta.dir}/dist`;

const orales = await aNettoyer();
if (orales.length) {
  console.error(`${orales.length} citations avec des hésitations : bun citations.ts, relire, puis --ecrire`);
  process.exit(1);
}

const manquantes = budget.flatMap((p) => p.choix).flatMap((c) => ("piece" in c && c.piece && !(c.piece in mesures) ? [c.piece] : []));
if (manquantes.length) {
  console.error(`Mesures absentes de src/mesures.json : ${manquantes.join(", ")}. Lancer bun mesures.ts ../budget-2027`);
  process.exit(1);
}

const version = process.env.CF_PAGES_COMMIT_SHA ?? (await Bun.$`git rev-parse HEAD`.text()).trim();

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
const { success } = await Bun.build({ entrypoints: [`${src}/app.ts`], outdir: dist, minify: true, define: { VERSION: JSON.stringify(version) } });
if (!success) process.exit(1);
for (const fichier of ["index.html", "style.css", "icone.svg", "icone-180.png", "icone-192.png", "icone-512.png", "apercu.png", "robots.txt", "app.webmanifest", "_headers"]) await cp(`${src}/${fichier}`, `${dist}/${fichier}`);
let page = await Bun.file(`${dist}/index.html`).text();
for (const fichier of ["app.js", "style.css"]) page = page.replace(`"${fichier}"`, `"${fichier}?v=${Bun.hash(await Bun.file(`${dist}/${fichier}`).arrayBuffer()).toString(36)}"`);
page = page.replace("/apercu.png", `/apercu.png?v=${Bun.hash(await Bun.file(`${dist}/apercu.png`).arrayBuffer()).toString(36)}`);
await Bun.write(`${dist}/index.html`, page);
if (process.argv.includes("--servir")) {
  const politique = (await Bun.file(`${src}/_headers`).text()).match(/Content-Security-Policy: (.*)/i)![1];
  const serveur = Bun.serve({
    hostname: "127.0.0.1",
    port: 8427,
    fetch: (requete) => {
      const chemin = new URL(requete.url).pathname;
      return new Response(Bun.file(`${dist}${chemin === "/" ? "/index.html" : chemin}`), { headers: { "Content-Security-Policy": politique } });
    },
  });
  console.log(serveur.url.href);
}
