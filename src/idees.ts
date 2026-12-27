import { candidats, positions, sujets, type Position, type Sujet } from "./donnees";
import type { Theme } from "./icones";
import pharesJson from "./phares.json";
import versionsJson from "./versions.json";

export type Porteur = { id: string; rang?: number; citation: string[]; source: string; url: string; date: string; origine?: "signe" | "parole" };
export type Mesure = { id: string; theme: Theme; texte: string; cout: string; sujet?: string; option?: string; objectif?: boolean; candidats: Porteur[] };
export type Etape = { phase: "choisi" | "precis" | "course" | "mesure"; type: "sujet" | "version" | "mesure"; id: string };
export type Reactions = Record<string, string>;
export type Choix = { themes: Theme[]; graine: number; reactions: Reactions; doubles: string[] };
export type Proximite = "identique" | "proche" | "different" | "absent";

export const mesures = pharesJson as Mesure[];
export const versions = versionsJson as { sujet: string; option: string; choix: string; suite: string; repere?: { texte: string; source: string; url: string }; versions: { texte: string; candidats: string[] }[] }[];

export const VERSIONS_MAXIMUM = 3;
export const QUESTIONS_VISEES = 20;
export const COURSE_MINIMUM = 6;
export const COURSE_MAXIMUM = 12;
export const EN_COURSE = 10;
export const MESURES_CHACUN = 3;
export const PART_CONNUE = 1 / 3;
const POIDS_CHOISI = 2;
const PRUDENCE = 4;
export const POIDS_DEPARTAGE = 0.5;
const AVIS: Record<string, number> = { decisif: 2, pour: 1, contre: -1, inacceptable: -2 };
const ACCORDS_MINIMUM = 2;

const parSujet = new Map(sujets.map((s) => [s.id, s]));
const parMesure = new Map(mesures.map((m) => [m.id, m]));
const parPosition = new Map(positions.map((p) => [`${p.candidat}/${p.sujet}`, p]));

export const trouver = (candidat: string, sujet: string) => parPosition.get(`${candidat}/${sujet}`);
export const compte = (p?: Position) => p?.option !== undefined && !p.nonCompte;
export const sujetDe = (id: string) => parSujet.get(id)!;
export const mesureDe = (id: string) => parMesure.get(id)!;
export const cle = (e: Pick<Etape, "type" | "id">) => `${e.type}:${e.id}`;
export const themeDe = (e: Etape) => (e.type === "mesure" ? mesureDe(e.id) : sujetDe(e.id)).theme;
export const tranchee = (r?: string) => r !== undefined && r !== "sans" && r !== "toutes";

export const cochees = (choix: string) => choix.split("+");
export const reponses = (p: Position) => [p.option!, ...(p.aussi ?? [])];

function partage(choix: string, p: Position) {
  const [miennes, siennes] = [cochees(choix), reponses(p)];
  return miennes.filter((o) => siennes.includes(o)).length / new Set([...miennes, ...siennes]).size;
}

export function proximite(s: Sujet, choix: string, p?: Position): Proximite {
  if (!compte(p)) return "absent";
  const [miennes, siennes] = [cochees(choix), reponses(p!)];
  const commun = partage(choix, p!);
  if (commun) return commun === 1 ? "identique" : "proche";
  return s.proches.some(([a, b]) => (miennes.includes(a) && siennes.includes(b)) || (miennes.includes(b) && siennes.includes(a))) ? "proche" : "different";
}

function hasard(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function melanger<T>(liste: T[], tirer: () => number) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(tirer() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

function autreVersion(candidat: string, id: string, reactions: Reactions) {
  const version = reactions[`version:${id}`];
  if (!tranchee(version)) return false;
  const siennes = reponses(trouver(candidat, id)!);
  const choisies = versions.find((v) => v.sujet === id && cochees(reactions[`sujet:${id}`]).includes(v.option) && siennes.includes(v.option));
  return choisies !== undefined && !choisies.versions[Number(version)].candidats.includes(candidat) && choisies.versions.some((v) => v.candidats.includes(candidat));
}

function valeur(candidat: string, e: Etape, trouve: Proximite, reactions: Reactions) {
  if (trouve === "identique") return 1;
  if (trouve === "different") return -1;
  return e.type === "sujet" && !autreVersion(candidat, e.id, reactions) ? partage(reactions[cle(e)], trouver(candidat, e.id)!) : 0;
}

export function etat(candidat: string, e: Etape, reactions: Reactions): Proximite {
  const reaction = reactions[cle(e)];
  if (!tranchee(reaction)) return "absent";
  if (e.type === "sujet") {
    const direct = proximite(sujetDe(e.id), reaction, trouver(candidat, e.id));
    return direct === "identique" && autreVersion(candidat, e.id, reactions) ? "proche" : direct;
  }
  if (e.type === "version") return "absent";
  if (!mesureDe(e.id).candidats.some((c) => c.id === candidat)) return "absent";
  return reaction === "pour" || reaction === "decisif" ? "identique" : "different";
}

export type Ligne = { e: Etape; etat: Proximite; valeur: number; poids: number };
export type Bilan = { id: string; lignes: Ligne[]; score: number; nombre: (x: Proximite) => number };

export function comparer(id: string, etapes: Etape[], { themes, reactions, doubles }: Choix): Bilan {
  let somme = 0;
  let poids = 0;
  const lignes = etapes.filter((e) => e.type !== "version" && tranchee(reactions[cle(e)])).flatMap((e): Ligne[] => {
    if (e.type === "mesure" && !mesureDe(e.id).candidats.some((c) => c.id === id)) return [];
    const trouve = etat(id, e, reactions);
    if (trouve === "absent") return [{ e, etat: trouve, valeur: 0, poids: 0 }];
    if (e.type === "mesure") return [{ e, etat: trouve, valeur: AVIS[reactions[cle(e)]], poids: 0 }];
    const w = (themes.includes(themeDe(e)) ? POIDS_CHOISI : 1) * (doubles.includes(cle(e)) ? 2 : 1);
    const v = valeur(id, e, trouve, reactions);
    somme += w * v;
    poids += w;
    return [{ e, etat: trouve, valeur: v, poids: w }];
  });
  return { id, lignes, score: somme / (poids + PRUDENCE), nombre: (x) => lignes.filter((l) => l.etat === x).length };
}

export function classer(etapes: Etape[], choix: Choix, parmi = candidats.map((c) => c.id)) {
  const tirage = melanger(parmi, hasard(choix.graine + 7));
  return tirage.map((id) => comparer(id, etapes, choix)).sort((a, b) => (Math.abs(a.score - b.score) < 1e-9 ? 0 : b.score - a.score));
}

export const couverture = (b: Bilan) => {
  const reponses = b.lignes.filter((l) => l.e.type === "sujet");
  return { connues: reponses.filter((l) => l.etat !== "absent").length, sur: reponses.length };
};
export const connu = (b: Bilan) => { const { connues, sur } = couverture(b); return connues >= sur * PART_CONNUE; };

export function retenir(classes: Bilan[]) {
  const proches = classes.filter((b) => b.score > 0 && b.nombre("identique") >= ACCORDS_MINIMUM);
  const bons = proches.filter(connu);
  const seuil = bons[Math.min(2, bons.length - 1)]?.score ?? 0;
  return { retenus: bons.filter((b) => b.score >= seuil - 1e-9), flous: proches.filter((b) => !connu(b) && b.score >= seuil) };
}

function ecart(sujet: string, course: string[]) {
  const s = sujetDe(sujet);
  const prises = course.map((id) => trouver(id, sujet)).filter(compte);
  return prises.reduce((n, p, i) => n + prises.slice(0, i).filter((q) => proximite(s, reponses(p!).join("+"), q) !== "identique").length, 0);
}

export function parcours(choix: Choix): { etapes: Etape[]; complet: boolean; total: number } {
  const { themes, graine, reactions } = choix;
  const tirer = hasard(graine);
  const faite = (e: Etape) => reactions[cle(e)] !== undefined;
  const etapes: Etape[] = sujets.filter((s) => themes.includes(s.theme)).map((s) => ({ phase: "choisi", type: "sujet", id: s.id }));
  const suite = Math.min(COURSE_MAXIMUM, Math.max(COURSE_MINIMUM, QUESTIONS_VISEES - etapes.length));
  const ordre = melanger(sujets.filter((s) => !themes.includes(s.theme)), tirer).map((s) => s.id);
  const tirage = melanger(versions, tirer);
  if (!etapes.every(faite)) return { etapes, complet: false, total: etapes.length + suite };

  etapes.push(...tirage
    .filter((v) => cochees(reactions[`sujet:${v.sujet}`] ?? "").includes(v.option) && themes.includes(sujetDe(v.sujet).theme))
    .slice(0, VERSIONS_MAXIMUM)
    .map((v): Etape => ({ phase: "precis", type: "version", id: v.sujet })));
  const total = etapes.length + suite;
  if (!etapes.every(faite)) return { etapes, complet: false, total };

  while (etapes.length < total) {
    const course = classer(etapes, choix).slice(0, EN_COURSE).map((b) => b.id);
    const reste = ordre.filter((id) => !etapes.some((e) => e.id === id));
    const e: Etape = { phase: "course", type: "sujet", id: reste.reduce((a, b) => (ecart(b, course) > ecart(a, course) ? b : a)) };
    etapes.push(e);
    if (!faite(e)) return { etapes, complet: false, total };
  }
  return { etapes, complet: true, total };
}

export const pharesDe = (id: string) => mesures
  .flatMap((m) => { const x = m.candidats.find((c) => c.id === id && c.rang); return x ? [{ m, x }] : []; })
  .sort((p, q) => p.x.rang! - q.x.rang!);

export function departager(retenus: string[], themes: Theme[]): Etape[] {
  const siennes = retenus.map((id) => pharesDe(id).map(({ m }) => m).filter((m) => !m.objectif).sort((a, b) => Number(themes.includes(b.theme)) - Number(themes.includes(a.theme))));
  const nombre = Math.min(MESURES_CHACUN, ...siennes.map((l) => l.length).filter(Boolean));
  if (!Number.isFinite(nombre)) return [];
  const ids = Array.from({ length: nombre }, (_, i) => siennes.flatMap((l) => l[i]?.id ?? [])).flat();
  return [...new Set(ids)].map((id) => ({ phase: "mesure", type: "mesure", id }));
}

function penchant(b: Bilan, questions: Etape[]) {
  const posees = questions.filter((e) => mesureDe(e.id).candidats.some((c) => c.id === b.id)).length;
  const somme = b.lignes.filter((l) => l.e.type === "mesure").reduce((n, l) => n + l.valeur, 0);
  return posees ? somme / posees : 0;
}

export function conclure(choix: Choix, duels: Reactions, etapes = parcours(choix).etapes) {
  const base = classer(etapes, choix);
  const { retenus: liste, flous } = retenir(base);
  const retenus = liste.map((b) => b.id);
  const questions = departager(retenus, choix.themes);
  const reactions = { ...choix.reactions, ...Object.fromEntries(questions.map((e) => [cle(e), duels[e.id]])) };
  const bilans = classer([...etapes, ...questions], { ...choix, reactions })
    .map((b) => ({ ...b, score: b.score + POIDS_DEPARTAGE * penchant(b, questions) }))
    .sort((a, b) => b.score - a.score);
  return { base, bilans, flous, questions, reactions, retenus: bilans.filter((b) => retenus.includes(b.id)) };
}

export type Fiche = Choix & { version: string; duels: Reactions; vu: { retenus: string[]; flous: string[]; scores: Record<string, number> } };
export const vuDe = ({ retenus, flous, bilans }: ReturnType<typeof conclure>): Fiche["vu"] => ({
  retenus: retenus.map((b) => b.id), flous: flous.map((b) => b.id), scores: Object.fromEntries(bilans.map((b) => [b.id, Number(b.score.toFixed(4))])),
});
