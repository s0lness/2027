import { mkdir, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import type { Bilan, Fiche } from "../src/idees";

type Moteur = typeof import("../src/idees") & Pick<typeof import("../src/donnees"), "candidats" | "sujets" | "themes">;
type Partielle = Pick<Fiche, "version" | "reactions" | "doubles"> & { manque: string };
type Gardee = (Fiche | Partielle) & { nom: string; date: string };

const option = (nom: string) => { const i = process.argv.indexOf(nom); return i < 0 ? undefined : process.argv[i + 1]; };
const dossier = join(dirname(resolve((await Bun.$`git rev-parse --git-common-dir`.text()).trim())), "fiches");
await mkdir(dossier, { recursive: true });

const charger = async (src: string): Promise<Moteur> => ({ ...(await import(join(src, "donnees.ts"))), ...(await import(join(src, "idees.ts"))) });
const present = await charger(join(import.meta.dir, "../src"));
async function auCommit(ref: string) {
  const sha = (await Bun.$`git rev-parse --verify ${`${ref}^{commit}`}`.text()).trim();
  const racine = join(tmpdir(), "2027-rejeu", sha);
  await new Bun.Archive(await Bun.$`git archive --format=tar ${sha} src`.quiet().arrayBuffer()).extract(racine);
  return charger(join(racine, "src"));
}

function traduire({ reactions, duels }: Pick<Fiche, "reactions" | "duels">, avant: Moteur, apres: Moteur) {
  const pertes: string[] = [], retouches: string[] = [];
  const gardees: Fiche["reactions"] = {}, avis: Fiche["duels"] = {};
  for (const [quoi, reponse] of Object.entries(reactions)) {
    const [type, id] = quoi.split(":");
    const [ancien, nouveau] = [avant, apres].map((m) => m.sujets.find((s) => s.id === id));
    const titre = ancien?.titre ?? id;
    if (!ancien) { pertes.push(`${titre} : sujet inconnu dans la version de la fiche`); continue; }
    if (!nouveau) { pertes.push(`${titre} : le sujet n'existe plus`); continue; }
    if (type === "version") {
      const versionsDe = (m: Moteur) => m.versions.find((v) => v.sujet === id && avant.cochees(reactions[`sujet:${id}`] ?? "").includes(v.option));
      const texte = versionsDe(avant)?.versions[Number(reponse)]?.texte;
      const rang = reponse === "toutes" ? "toutes" : String(versionsDe(apres)?.versions.findIndex((v) => v.texte === texte) ?? -1);
      if (rang === "-1" || !versionsDe(apres)) pertes.push(`${titre} : la précision « ${texte ?? reponse} » n'existe plus`);
      else gardees[quoi] = rang;
      continue;
    }
    if (ancien.question !== nouveau.question) retouches.push(`${titre} : question « ${ancien.question} » devenue « ${nouveau.question} »`);
    if (!ancien.plusieurs && nouveau.plusieurs) retouches.push(`${titre} : plusieurs réponses maintenant possibles, une seule l'était`);
    if (reponse === "sans") { gardees[quoi] = reponse; continue; }
    const restent = avant.cochees(reponse).filter((o) => {
      const [vieux, neuf] = [ancien, nouveau].map((s) => s.options.find((x) => x.id === o)?.texte);
      if (!neuf) pertes.push(`${titre} : la réponse « ${vieux ?? o} » n'existe plus`);
      else if (vieux !== neuf) retouches.push(`${titre} : réponse « ${vieux} » devenue « ${neuf} »`);
      return neuf !== undefined;
    });
    if (restent.length > 1 && !nouveau.plusieurs) pertes.push(`${titre} : ${restent.length} réponses cochées, une seule possible maintenant`);
    else if (restent.length) gardees[quoi] = restent.join("+");
  }
  for (const [id, reponse] of Object.entries(duels)) {
    const [ancienne, nouvelle] = [avant, apres].map((m) => m.mesures.find((x) => x.id === id)?.texte);
    if (!nouvelle) { pertes.push(`mesure « ${ancienne ?? id} » : n'existe plus`); continue; }
    if (ancienne !== nouvelle) retouches.push(`mesure « ${ancienne} » devenue « ${nouvelle} »`);
    avis[id] = reponse;
  }
  return { reactions: gardees, duels: avis, pertes, retouches };
}

const etats = { identique: "d'accord", proche: "proche", different: "en désaccord", absent: "rien trouvé" };
const nomDe = (id: string) => present.candidats.find((c) => c.id === id)?.nom ?? id;
const liste = (ids: string[]) => ids.map(nomDe).join(", ") || "personne";
const bloc = (titre: string, lignes: string[]) => { if (lignes.length) console.log(`  ${titre}\n${lignes.map((l) => `    ${l}`).join("\n")}`); };

const rangDe = (n: number) => `${n + 1}${n ? "e" : "er"}`;

function raisons(a: Bilan | undefined, b: Bilan, avant: Moteur) {
  const lignes = (x?: Bilan) => new Map(x?.lignes.map((l) => [`${l.e.type}:${l.e.id}`, l]));
  const [vieilles, neuves] = [lignes(a), lignes(b)];
  return [...new Set([...vieilles.keys(), ...neuves.keys()])].flatMap((k) => {
    const [v, n] = [vieilles.get(k), neuves.get(k)];
    if ((v?.valeur ?? 0) === (n?.valeur ?? 0) && (v?.poids ?? 0) === (n?.poids ?? 0)) return [];
    const id = k.slice(k.indexOf(":") + 1);
    const titre = k.startsWith("mesure") ? `mesure « ${[...present.mesures, ...avant.mesures].find((m) => m.id === id)?.texte} »` : [...present.sujets, ...avant.sujets].find((s) => s.id === id)?.titre;
    const dire = (l?: Bilan["lignes"][number]) => (l ? `${etats[l.etat]}${l.etat === "absent" ? "" : ` (${l.valeur.toFixed(2)} × ${l.poids})`}` : "pas compté");
    return [`${titre} : ${dire(v)} → ${dire(n)}`];
  });
}

function rejouer(f: Fiche, copie: Moteur, avant: Moteur) {
  const origine = copie.conclure(f, f.duels);
  const fidele = Bun.deepEquals(copie.vuDe(origine), f.vu);
  console.log(`  copie : ${fidele ? "le rejeu redonne exactement l'écran" : "ÉCART entre le rejeu et l'écran copié"}`);
  if (!fidele) process.exitCode = 1;
  const { etapes } = copie.parcours(f);
  const jouer = (m: Moteur) => {
    const t = traduire(f, copie, m);
    const choix = { ...f, ...t };
    const gardees = etapes.filter((e) => t.reactions[copie.cle(e)] !== undefined);
    return { ...t, choix, gardees, fin: m.conclure(choix, t.duels, gardees) };
  };
  const [a, b] = [jouer(avant), jouer(present)];
  bloc("réponses devenues impossibles, non comptées :", b.pertes);
  bloc("formulations changées depuis la réponse, à relire :", b.retouches);
  bloc("sujets choisis qui n'existent plus :", f.themes.filter((t) => !present.themes.some((x) => x.id === t)));

  const { etapes: route, complet } = present.parcours(b.choix);
  const titre = (e: (typeof route)[number]) => `${present.sujetDe(e.id).titre}${e.type === "version" ? " (précision)" : ""}`;
  const cles = new Set(b.gardees.map(present.cle));
  bloc("le quiz poserait maintenant aussi (sans réponse, le parcours s'arrête là) :", route.filter((e) => b.choix.reactions[present.cle(e)] === undefined).map(titre));
  bloc("répondu, mais le quiz ne le demanderait plus (compté quand même ici) :", !complet ? [] : b.gardees.filter((e) => !route.some((r) => present.cle(r) === present.cle(e))).map(titre));
  bloc("répondu plus tôt, de nouveau demandé (pas compté ici) :", route.filter((e) => b.choix.reactions[present.cle(e)] !== undefined && !cles.has(present.cle(e))).map(titre));
  bloc("nouvelles mesures à départager, sans avis :", b.fin.questions.filter((e) => b.duels[e.id] === undefined && !a.fin.questions.some((x) => x.id === e.id)).map((e) => present.mesureDe(e.id).texte));

  const ids = (l: Bilan[]) => l.map((x) => x.id);
  console.log(`  avant : ${liste(ids(a.fin.retenus))}${a.fin.flous.length ? ` ; à part : ${liste(ids(a.fin.flous))}` : ""}`);
  console.log(`  après : ${liste(ids(b.fin.retenus))}${b.fin.flous.length ? ` ; à part : ${liste(ids(b.fin.flous))}` : ""}`);
  const ecarts = b.fin.bilans.flatMap((n, rang) => {
    const ancien = a.fin.bilans.findIndex((x) => x.id === n.id);
    const v = a.fin.bilans[ancien];
    const pourquoi = raisons(v, n, avant);
    if (v && Math.abs(v.score - n.score) < 1e-9 && !pourquoi.length) return [];
    return [`${nomDe(n.id)} : ${v ? `${rangDe(ancien)} → ${rangDe(rang)}, ${v.score.toFixed(3)} → ${n.score.toFixed(3)}` : `nouveau, ${rangDe(rang)}, ${n.score.toFixed(3)}`}`, ...(pourquoi.length ? pourquoi : ["mêmes réponses, c'est le calcul qui a changé"]).map((x) => `  ${x}`)];
  });
  const partis = a.fin.bilans.filter((x) => !b.fin.bilans.some((y) => y.id === x.id)).map((x) => `${nomDe(x.id)} : n'est plus candidat`);
  if (ecarts.length + partis.length) bloc("écarts :", [...ecarts, ...partis]);
  else console.log("  aucun écart");
}

const nom = option("--ajouter");
if (nom) {
  const texte = await Bun.stdin.text();
  const fiche = JSON.parse(texte.slice(texte.indexOf("{"), texte.lastIndexOf("}") + 1)) as Fiche;
  const date = new Date().toLocaleDateString("sv");
  const chemin = join(dossier, `${nom}-${date}.json`);
  if (await Bun.file(chemin).exists()) throw new Error(`${chemin} existe déjà`);
  await Bun.write(chemin, JSON.stringify({ nom, date, ...fiche }, null, 1));
  console.log(`Gardée : ${chemin}`);
}

const depuis = option("--depuis");
for (const fichier of (await readdir(dossier)).filter((x) => x.endsWith(".json")).sort()) {
  const f = (await Bun.file(join(dossier, fichier)).json()) as Gardee;
  console.log(`\n${f.nom}, ${f.date}, réponses données sur la version ${f.version.slice(0, 7)}`);
  const copie = await auCommit(f.version);
  if ("manque" in f) {
    const { pertes, retouches } = traduire({ ...f, duels: {} }, copie, present);
    console.log(`  fiche incomplète, pas de classement : ${f.manque}`);
    bloc("réponses devenues impossibles :", pertes);
    bloc("formulations changées depuis la réponse, à relire :", retouches);
  } else rejouer(f, copie, depuis ? await auCommit(depuis) : copie);
}
