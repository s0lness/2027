import { candidats, sujets } from "./donnees";
import { type Bilan, type Choix, comparer, compte, connu, couverture, type Etape, proximite, type Reactions, reponses, sujetDe, tranchee, trouver } from "./idees";
import finalistesJson from "./finalistes.json";

const scores: Record<string, number> = finalistesJson.scores;
const atteignent = candidats.filter((c) => scores[c.id] >= finalistesJson.seuil).sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map((c) => c.id);
export const positionsConnues = (id: string) => sujets.filter((s) => compte(trouver(id, s.id))).length;
const assezConnu = (id: string) => positionsConnues(id) >= sujets.length / 3;
export const finalistes = { ...finalistesJson, candidats: atteignent.filter(assezConnu), ecartes: atteignent.filter((id) => !assezConnu(id)) };
export const QUESTIONS_SECOND = 10;
export const ECARTS_MINIMUM = 3;
const ECARTS_VISES = 5;
const EGALITE = 0.2;
const PRUDENCE = 3;
const PALIERS = [0.35, 0.6];
const LOIN = -1 / 3;

export type Issue = "moins-loin" | "egalite" | "inconnu";
export type Ecart = { sujet: string; vers: string; force: number };
export type Duel = { a: string; b: string; issue: Issue; moinsLoin: string; palier: number; force: number; loin: boolean; ecarts: Ecart[]; communs: number };

const paires = finalistes.candidats.flatMap((a, i) => finalistes.candidats.slice(i + 1).map((b) => [a, b] as const));
const etapeSujet = (id: string): Etape => ({ phase: "choisi", type: "sujet", id });

function separe(sujet: string, a: string, b: string) {
  const [p, q] = [trouver(a, sujet), trouver(b, sujet)];
  return compte(p) && compte(q) && proximite(sujetDe(sujet), reponses(p!).join("+"), q) !== "identique";
}

export function questionsSecond(reactions: Reactions): string[] {
  const faits = sujets.filter((s) => tranchee(reactions[`sujet:${s.id}`])).map((s) => s.id);
  const nombre = paires.map(([a, b]) => faits.filter((s) => separe(s, a, b)).length);
  const reste = sujets.map((s) => s.id).filter((id) => reactions[`sujet:${id}`] === undefined);
  const gain = (s: string) => paires.reduce((n, [a, b], i) => n + (nombre[i] < ECARTS_VISES && separe(s, a, b) ? 1 / (1 + nombre[i]) : 0), 0);
  const choisies: string[] = [];
  while (choisies.length < QUESTIONS_SECOND) {
    const mieux = reste.filter((s) => !choisies.includes(s)).reduce<string | undefined>((x, y) => (x === undefined || gain(y) > gain(x) ? y : x), undefined);
    if (!mieux || !gain(mieux)) break;
    choisies.push(mieux);
    paires.forEach(([a, b], i) => { nombre[i] += Number(separe(mieux, a, b)); });
  }
  return choisies;
}

export function bilansSecond(choix: Choix): Bilan[] {
  const etapes = sujets.filter((s) => tranchee(choix.reactions[`sujet:${s.id}`])).map((s) => etapeSujet(s.id));
  return finalistes.candidats.map((id) => comparer(id, etapes, choix));
}

export const comparable = (b: Bilan) => couverture(b).connues >= ECARTS_MINIMUM && connu(b);

export function duelSecond(x: Bilan, y: Bilan): Duel {
  const communes = x.lignes.map((l, i) => [l, y.lignes[i]] as const).filter(([l, m]) => l.etat !== "absent" && m.etat !== "absent");
  const ecarts = communes
    .map(([l, m]) => ({ sujet: l.e.id, vers: l.valeur > m.valeur ? x.id : y.id, force: l.poids * Math.abs(l.valeur - m.valeur) }))
    .filter((e) => e.force > 1e-9)
    .sort((e, f) => f.force - e.force);
  const total = ecarts.reduce((n, e) => n + e.force, 0);
  const avance = ecarts.reduce((n, e) => n + (e.vers === x.id ? e.force : -e.force), 0);
  const poids = communes.reduce((n, [l]) => n + l.poids, 0);
  const moyenne = (rang: 0 | 1) => communes.reduce((n, c) => n + c[rang].poids * c[rang].valeur, 0) / poids;
  const issue = ecarts.length < ECARTS_MINIMUM ? "inconnu" : Math.abs(avance) < EGALITE * total ? "egalite" : "moins-loin";
  const force = total ? (Math.abs(avance) / total) * (ecarts.length / (ecarts.length + PRUDENCE)) : 0;
  return { a: x.id, b: y.id, issue, force, palier: issue === "moins-loin" ? 1 + PALIERS.filter((p) => force >= p).length : 0, moinsLoin: avance > 0 ? x.id : y.id, loin: communes.length >= ECARTS_MINIMUM && moyenne(0) <= LOIN && moyenne(1) <= LOIN, ecarts, communs: communes.length };
}
