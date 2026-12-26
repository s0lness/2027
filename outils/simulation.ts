import { candidats, sujets, themes } from "../src/donnees";
import { cle, compte, conclure, mesureDe, parcours, proximite, reponses, sujetDe, trouver, versions, type Choix, type Etape } from "../src/idees";

const TIRAGES = Number(process.argv[2] ?? 3000);
const ids = candidats.map((c) => c.id);
const un = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
const melange = <T>(l: T[]) => l.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
type Personne = (e: Etape) => string;

const auHasard: Personne = (e) => {
  if (e.type === "sujet") {
    const { options, plusieurs } = sujetDe(e.id);
    if (Math.random() < 0.15) return "sans";
    const cochees = plusieurs ? options.filter((o) => !o.seule && Math.random() < 0.4).map((o) => o.id) : [];
    return cochees.join("+") || un(options).id;
  }
  if (e.type === "version") return String(Math.floor(Math.random() * versions.find((v) => v.sujet === e.id)!.versions.length));
  return un(["pour", "pour", "contre", "contre", "sans"]);
};
const statuQuo: Personne = (e) => {
  if (e.type === "sujet") return sujetDe(e.id).options.some((o) => o.id === "actuel") ? "actuel" : "sans";
  return e.type === "mesure" ? un(["contre", "contre", "sans"]) : "toutes";
};
const accord = new Map(ids.flatMap((a) => ids.map((b) => {
  const communs = sujets.filter((s) => compte(trouver(a, s.id)) && compte(trouver(b, s.id)));
  const total = communs.reduce((n, s) => n + { identique: 1, proche: 0.5, different: 0, absent: 0 }[proximite(s, reponses(trouver(a, s.id)!).join("+"), trouver(b, s.id))], 0);
  return [`${a}/${b}`, communs.length ? total / communs.length : 0.5] as const;
})));
const voisins = new Map(ids.map((a) => [a, ids.filter((b) => b !== a).sort((x, y) => accord.get(`${a}/${y}`)! - accord.get(`${a}/${x}`)!).slice(0, 6)]));
const fidele = (id: string): Personne => (e) => {
  if (e.type === "sujet") {
    if (Math.random() < 0.15) return un(sujetDe(e.id).options).id;
    const p = trouver(id, e.id);
    if (compte(p)) return reponses(p!).join("+");
    if (Math.random() < 0.3) return "sans";
    return voisins.get(id)!.map((v) => trouver(v, e.id)).find(compte)?.option ?? un(sujetDe(e.id).options).id;
  }
  if (e.type === "version") {
    const k = versions.find((v) => v.sujet === e.id)!.versions.findIndex((v) => v.candidats.includes(id));
    return k < 0 ? "toutes" : String(k);
  }
  const m = mesureDe(e.id);
  if (m.candidats.some((c) => c.id === id)) return Math.random() < 0.85 ? "pour" : "sans";
  const p = Math.max(...m.candidats.map((c) => accord.get(`${id}/${c.id}`)!));
  const r = Math.random();
  return r < p * 0.8 ? "pour" : r < 0.8 ? "contre" : "sans";
};

function essai(personne: Personne, choisis: Choix["themes"]) {
  const choix: Choix = { themes: choisis, graine: Math.floor(Math.random() * 2 ** 32), reactions: {}, doubles: [] };
  let route = parcours(choix);
  while (!route.complet) {
    for (const e of route.etapes) choix.reactions[cle(e)] ??= personne(e);
    route = parcours(choix);
  }
  const avant = conclure(choix, {}, route.etapes);
  const noms = avant.retenus.map((b) => b.id);
  const mesures = noms.length > 1 ? avant.questions : [];
  const fin = conclure(choix, Object.fromEntries(mesures.map((e) => [e.id, personne(e)])), route.etapes).retenus;
  return { retenus: avant.retenus, flous: avant.flous, noms, fin, questions: route.etapes.length, mesures: mesures.length };
}
const themesAuSort = () => melange(themes.map((t) => t.id)).slice(0, un([2, 3]));
const pour100 = (n: number, total: number) => `${Math.round((n * 100) / Math.max(total, 1))} %`;

for (const [nom, personne] of [["hasard", auHasard], ["statu quo", statuQuo]] as const) {
  const sorties = new Map(ids.map((id) => [id, 0]));
  let vide = 0, plus = 0;
  for (let i = 0; i < TIRAGES; i++) {
    const { noms } = essai(personne, themesAuSort());
    noms.forEach((id) => sorties.set(id, sorties.get(id)! + 1));
    vide += Number(!noms.length);
    plus += Number(noms.length > 3);
  }
  console.log(`${nom} : personne ${pour100(vide, TIRAGES)}, plus de 3 noms ${pour100(plus, TIRAGES)}\n  ${[...sorties].sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${pour100(n, TIRAGES)}`).join(", ")}`);
}

const somme = { n: 0, questions: 0, mesures: 0, dedans: 0, premier: 0, fin: 0, vide: 0, listes: 0, compares: 0, faibles: 0, flou: 0, net: 0, juste: 0, longue: 0 };
const lignes = ids.map((id) => {
  const n = Math.max(40, Math.round(TIRAGES / ids.length));
  let dedans = 0, flou = 0;
  for (let i = 0; i < n; i++) {
    const r = essai(fidele(id), themesAuSort());
    dedans += Number(r.noms.includes(id));
    flou += Number(r.flous.some((b) => b.id === id));
    somme.n++;
    somme.questions += r.questions;
    somme.longue = Math.max(somme.longue, r.questions);
    somme.mesures += r.mesures;
    somme.premier += Number(r.noms[0] === id);
    somme.fin += Number(r.fin[0]?.id === id);
    somme.vide += Number(!r.noms.length);
    if (r.fin.length > 1 && r.fin[0].score - r.fin[1].score >= 0.08) { somme.net++; somme.juste += Number(r.fin[0].id === id); }
    for (const b of r.retenus) {
      const c = b.lignes.length - b.nombre("absent");
      somme.listes++;
      somme.compares += c;
      somme.faibles += Number(c < 4);
    }
  }
  somme.dedans += dedans;
  somme.flou += flou;
  return { id, n, dedans, flou };
});
console.log(`profils cohérents, thèmes au sort : ${(somme.questions / somme.n).toFixed(1)} questions (${somme.longue} au plus), ${(somme.mesures / somme.n).toFixed(1)} mesures ; comparés sur ${(somme.compares / somme.listes).toFixed(1)} réponses, moins de 4 : ${pour100(somme.faibles, somme.listes)} ; retrouvé ${pour100(somme.dedans, somme.n)}, à part ${pour100(somme.flou, somme.n)}, premier avant mesures ${pour100(somme.premier, somme.n)}, après ${pour100(somme.fin, somme.n)}, personne ${pour100(somme.vide, somme.n)}, un nom nettement devant ${pour100(somme.net, somme.n)}`);
console.log(`  ${lignes.sort((a, b) => a.dedans / a.n - b.dedans / b.n).map((l) => `${l.id} ${pour100(l.dedans, l.n)}${l.flou ? ` (à part ${pour100(l.flou, l.n)})` : ""}`).join(", ")}`);
