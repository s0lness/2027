import { compte, reponses, sujetDe, trouver } from "../src/idees";
import { bilansSecond, comparable, duelSecond, finalistes, questionsSecond } from "../src/second";

const TIRAGES = Number(process.argv[2] ?? 3000);
const BRUIT = 0.15;
const un = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
const questions = questionsSecond({});

function auHasard(sujet: string) {
  if (Math.random() < 0.1) return "sans";
  const { options, plusieurs } = sujetDe(sujet);
  const cochees = plusieurs ? options.filter((o) => !o.seule && Math.random() < 0.4).map((o) => o.id) : [];
  return cochees.join("+") || un(options).id;
}
const comme = (id: string, bruit: number) => (sujet: string) => {
  const p = trouver(id, sujet);
  if (Math.random() < bruit) return auHasard(sujet);
  return compte(p) ? reponses(p!).join("+") : un(["sans", auHasard(sujet)]);
};
const juger = (repondre: (sujet: string) => string) => bilansSecond({ themes: [], graine: 1, doubles: [], reactions: Object.fromEntries(questions.map((q) => [`sujet:${q}`, repondre(q)])) });
const part = (n: number, total: number) => `${Math.round((100 * n) / total)} %`;

const loin: Record<string, number> = {};
let duels = 0;
let inconnus = 0;
for (let i = 0; i < TIRAGES; i++) {
  const bilans = juger(auHasard);
  const connus = bilans.filter(comparable).sort((a, b) => a.score - b.score);
  const derniers = connus.filter((b) => b.score - connus[0].score < 1e-9);
  for (const b of derniers) loin[b.id] = (loin[b.id] ?? 0) + 1 / derniers.length;
  bilans.forEach((x, k) => bilans.slice(k + 1).forEach((y) => { duels++; inconnus += Number(duelSecond(x, y).issue === "inconnu"); }));
}
console.log(`${questions.length} questions, ${finalistes.candidats.length} candidats, écartés : ${finalistes.ecartes.join(", ") || "aucun"}`);
console.log(`Duels sans réponse : ${part(inconnus, duels)}`);
console.log(`Le plus loin, réponses au hasard : ${Object.entries(loin).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${part(n, TIRAGES)}`).join(", ")}`);

const ESSAIS = Math.ceil(TIRAGES / 10);
for (const id of finalistes.candidats) {
  const premier = (bruit: number) => Array.from({ length: ESSAIS }, () => juger(comme(id, bruit)).filter(comparable).sort((a, b) => b.score - a.score)[0]?.id === id).filter(Boolean).length;
  console.log(`${id} : trouvé premier ${part(premier(0), ESSAIS)}, avec ${part(BRUIT, 1)} de hasard ${part(premier(BRUIT), ESSAIS)}`);
}
