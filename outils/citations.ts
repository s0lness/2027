import { Glob } from "bun";

const HESITATION = /(,?) ?(?<![\p{L}\p{N}’'-])(?:euh+|heu+|hum+|hmm+|(?<![\dIVX] ?)e)(?![\p{L}\p{N}’'-])(,?) ?/giu;
const PETIT_MOT = "(?:le|la|les|un|une|de|des|du|au|aux|à|et|en|on|je|il|ils|elle|que|qui|dans|pour|sur|par|ce|c['’]est|pas)";
const BEGAIEMENT = new RegExp(`(?<![\\p{L}\\p{N}’'-])(${PETIT_MOT}(?: ${PETIT_MOT}){0,2})(?: \\1)+(?![\\p{L}\\p{N}’'-])`, "giu");

export function propre(texte: string) {
  const sans = texte
    .replace(HESITATION, (trouve, avant: string, apres: string, place: number) => {
      const suite = texte.slice(place + trouve.length);
      if (!place) return "";
      return !suite || /^[.…)]/.test(suite) ? "" : avant || apres ? ", " : " ";
    })
    .replace(BEGAIEMENT, "$1");
  return /^\p{Lu}/u.test(texte) ? sans.replace(/^\p{Ll}/u, (l) => l.toUpperCase()) : sans;
}

const citations = (noeud: unknown): string[] =>
  !noeud || typeof noeud !== "object" ? [] : Object.entries(noeud).flatMap(([cle, v]) => (cle === "citation" || (cle === "detail" && typeof v === "string") ? [v].flat() : citations(v)));

export async function aNettoyer() {
  const trouvees: { fichier: string; avant: string; apres: string }[] = [];
  for (const nom of new Glob("*.json").scanSync(`${import.meta.dir}/../src`)) {
    const fichier = `${import.meta.dir}/../src/${nom}`;
    for (const avant of citations(await Bun.file(fichier).json())) if (propre(avant) !== avant) trouvees.push({ fichier, avant, apres: propre(avant) });
  }
  return trouvees;
}

if (import.meta.main) {
  const trouvees = await aNettoyer();
  for (const { avant, apres } of trouvees) console.log(`- ${avant}\n+ ${apres}\n`);
  if (process.argv.includes("--ecrire"))
    for (const { fichier, avant, apres } of trouvees) await Bun.write(fichier, (await Bun.file(fichier).text()).replaceAll(JSON.stringify(avant), JSON.stringify(apres)));
  console.log(`${trouvees.length} citations`);
}
