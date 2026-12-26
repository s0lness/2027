import budgetJson from "./budget.json";
import mesuresJson from "./mesures.json";
import { boite, type Piece, pieceSeule } from "./boite";
import signaturesJson from "./signatures.json";
import oppositionsJson from "./oppositions.json";
import { candidats, etudes, grandesIdees, motsCles, positions, sujets, themes, type Candidat, type Position, type Sujet } from "./donnees";
import { type Bilan, type Choix, classer, cle, cochees, compte, conclure, connu, COURSE_MAXIMUM, COURSE_MINIMUM, couverture, EN_COURSE, type Etape, type Fiche, type Mesure, mesureDe, mesures, MESURES_CHACUN, parcours, pharesDe, type Porteur, proximite, type Proximite, reponses, retenir, sujetDe, themeDe, tranchee, trouver, versions, vuDe } from "./idees";
import { icone, type Theme } from "./icones";
import { bilansSecond, comparable, type Duel, duelSecond, ECARTS_MINIMUM, finalistes, positionsConnues, questionsSecond } from "./second";
import { type Accord, type Carte, cases, dessiner, marques } from "./partage";
import citations from "./jeu.json";
import controle from "./controle.json";
import fichier from "./portraits.json";

const portraits: Record<string, { image: string; auteur: string; licence: string; annee: string; page: string }> = fichier;
const CLE = "2027:idees";
const CLE_ORDRE = "2027:ordre";
const CLE_SUIVIS = "2027:compte";
const THEMES_MINIMUM = 2;
const PARTAGES = 3;
const THEMES_MAXIMUM = 3;
declare const VERSION: string;
const essai = new URLSearchParams(location.search).has("test");
const racine = document.querySelector<HTMLElement>("#vue")!;
type Etat = Choix & { duels: Record<string, string>; budget: Record<string, string>; second: Record<string, string> };
const neuf = (): Etat => ({ themes: [], graine: Math.floor(Math.random() * 2 ** 32), reactions: {}, doubles: [], duels: {}, budget: {}, second: {} });
const melangees: unknown = JSON.parse(lire(CLE) ?? "null");
if (Array.isArray(melangees)) {
  garder(CLE_SUIVIS, JSON.stringify(melangees));
  try { localStorage.removeItem(CLE); } catch {}
}
let mien: Etat = { ...neuf(), ...JSON.parse(lire(CLE) ?? "{}") };
if (mien.reactions["sujet:dette"] === "deux") mien.reactions["sujet:dette"] = "depenses+riches";
const inverse = (lire(CLE_ORDRE) ?? String(Math.random() < 0.5)) === "true";
garder(CLE_ORDRE, String(inverse));
const ordonner = (s: Sujet) => (inverse ? s.options.toReversed() : s.options);
function lire(cle: string) {
  try { return localStorage.getItem(cle); } catch { return null; }
}
function garder(cle: string, valeur: string) {
  try { localStorage.setItem(cle, valeur); } catch {}
}
let suivis: string[] | undefined = JSON.parse(lire(CLE_SUIVIS) ?? "null") ?? undefined;
if (suivis?.includes("economie")) suivis = [...suivis.filter((i) => i !== "economie"), "budget", "travail"];
const mesIdees = () => (suivis
  ? grandesIdees.filter((i) => suivis!.includes(i.id))
  : themes.filter((t) => mien.themes.includes(t.id)).map((t) => ({ titre: t.titre, sujets: sujets.filter((s) => s.theme === t.id).map((s) => s.id), mesures: mesures.filter((m) => !m.sujet && m.theme === t.id).map((m) => m.id) })));
const enregistrer = () => garder(CLE, JSON.stringify(mien));
["2027:choix", "2027:points"].forEach((ancienne) => { try { localStorage.removeItem(ancienne); } catch {} });

const nomComplet = (c: Candidat) => `${c.prenom} ${c.nom}`;
const portrait = (c: Candidat) => portraits[c.id]
  ? `<img class="portrait" src="${portraits[c.id].image}" alt="" decoding="sync">`
  : `<span class="portrait" aria-hidden="true">${c.prenom[0]}${c.nom[0]}</span>`;
const enLettres = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
const licence = (nom: string) => nom === "CC0"
  ? "https://creativecommons.org/publicdomain/zero/1.0/deed.fr"
  : `https://creativecommons.org/licenses/${nom.replace("CC ", "").toLowerCase().replace(" ", "/")}/deed.fr`;
const nommer = (s: Sujet, choix: string) => {
  const [premiere, ...autres] = s.options.filter((o) => cochees(choix).includes(o.id)).map((o) => o.texte);
  return [premiere, ...autres.map((x) => x[0].toLowerCase() + x.slice(1))].join(" + ");
};
const origines = { signe: "Texte signé", parole: "Discours ou interview" };
const provenance = (p: Pick<Position, "origine" | "date" | "source">) => `${p.origine && !p.source.includes("sous-titres") ? `${origines[p.origine].toLowerCase()}, ` : ""}${p.date}`;
const annoncer = (s: Sujet, p: Position) => `${nommer(s, reponses(p).join("+"))}${p.detail ? `<em>${p.detail}</em>` : ""}`;
const insecables = (html: string) => html
  .replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0")
  .replace(/(\d) (?=(ans|euros|points|annuités|€|%|EPR|réponses|questions?|programmes|candidats)(?![\p{L}]))/gu, "$1\u00a0")
  .replace(/ (sur|sur les) (?=\d)/g, " $1\u00a0")
  .replace(/« /g, "«\u00a0")
  .replace(/ ([»?:])/g, "\u00a0$1");

type Tour = { p: (typeof citations)[number]; choix: Candidat[]; reponse?: string };
let partie: Tour[] = [];
function melanger<T>(liste: T[]) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

function nouvellePartie() {
  const trouve = (id: string) => candidats.find((c) => c.id === id)!;
  partie = melanger(citations).map((p) => ({ p, choix: melanger([p.candidat, ...p.leurres].map(trouve)) }));
}

function jeu(numero: number) {
  if (!partie.length || (numero === 1 && partie.every((t) => t.reponse))) nouvellePartie();
  const n = Math.min(numero, partie.findIndex((t) => !t.reponse) + 1 || partie.length);
  const { p, choix, reponse } = partie[n - 1];
  return `<section class="quiz jeu" data-tour="${n}">
    <div class="avance"><progress max="${partie.length}" value="${n}"></progress><span>${n} / ${partie.length}</span></div>
    <div class="enigme"><h1>Qui a dit ça ?</h1><p class="repere">${p.theme}</p><blockquote>« ${p.citation.join(" […] ")} »</blockquote></div>
    <div class="choix">${choix.map((c) => `<button class="bouton" data-candidat="${c.id}">${portrait(c)}<span>${nomComplet(c)}</span></button>`).join("")}</div>
    <div class="pied" ${reponse ? "" : "inert"}><a class="origine" href="${lien(p)}" target="_blank" rel="noreferrer"><span>${p.source}<small>${p.date}</small></span></a><a class="bouton plein" href="${n < partie.length ? `#/jeu/${n + 1}` : "#/score"}">Suivant</a></div>
  </section>`;
}

function marquer() {
  const section = racine.querySelector<HTMLElement>("[data-tour]");
  const tour = section && partie[Number(section.dataset.tour) - 1];
  if (!section || !tour?.reponse) return;
  section.querySelectorAll<HTMLButtonElement>("[data-candidat]").forEach((b) => {
    b.disabled = true;
    if (b.dataset.candidat === tour.p.candidat) b.dataset.juste = "oui";
    else if (b.dataset.candidat === tour.reponse) b.dataset.juste = "non";
  });
  section.querySelector(".pied")!.toggleAttribute("inert", false);
}

function score() {
  if (!partie.length || partie.some((t) => !t.reponse)) return jeu(1);
  const justes = partie.filter((t) => t.reponse === t.p.candidat).length;
  return `<section class="accueil"><h1>${justes} sur ${partie.length}</h1><a class="bouton plein" href="#/jeu/1">Rejouer</a><nav class="entrees"><a class="ligne" href="#/candidats"><span>Lire les programmes</span><b>›</b></a></nav></section>`;
}

function lien(p: Pick<Position, "url" | "citation">) {
  if (p.url.endsWith(".pdf")) return p.url;
  const extrait = p.citation[0].split(/[’«»]/).map((s) => s.trim()).sort((a, b) => b.length - a.length)[0];
  return `${p.url}${p.url.includes("#") ? "" : "#"}:~:text=${encodeURIComponent(extrait).replace(/-/g, "%2D")}`;
}

function extrait(p: NonNullable<Position["contredit"]> & Pick<Position, "contredit">): string {
  return `<blockquote>« ${p.citation.join(" […] ")} »</blockquote>
    <a class="source" href="${lien(p)}" target="_blank" rel="noreferrer"><span>${p.source}<small>${provenance(p)}</small></span></a>${p.contredit ? `<p class="etat">Position plus ancienne, remplacée par celle du dessus</p>${extrait(p.contredit)}` : ""}`;
}

function citation(p: Position) {
  return `${extrait(p)}
    ${p.nonCompte ? `<p class="etat">${p.nonCompte}, non compté</p>` : ""}`;
}

const pret = () => mien.themes.length >= THEMES_MINIMUM;

function reprise() {
  if (!pret()) return "#/themes";
  const { etapes, complet } = parcours(mien);
  return complet ? "#/resultat" : `#/idees/${etapes.findIndex((e) => mien.reactions[cle(e)] === undefined) + 1}`;
}

function accueil() {
  const commence = pret() && Object.keys(mien.reactions).length > 0;
  return `<section class="accueil">
    <h1>Qui porte mes idées ?</h1>
    <p class="promesse">Ce site compare les programmes de ${candidats.length} candidats, déclarés ou pressentis, à la présidentielle de 2027, sujet par sujet, avec leurs phrases exactes et les sources.</p>
    <p class="promesse">Répondez au quiz sans voir les noms : à la fin, vous voyez quels candidats sont les plus proches de vos réponses.</p>
    <nav class="portes">
      <a class="porte quiz-porte" href="${commence ? reprise() : "#/themes"}"><strong>Quiz du 1er tour</strong><span>Une vingtaine de questions sur les sujets que vous choisissez. Puis les mesures des candidats les plus proches de vous, pour les départager.</span><em>${commence ? (parcours(mien).complet ? "Voir mon résultat" : "Reprendre le quiz") : "Commencer le quiz"}</em></a>
      <a class="porte" href="#/second">${icone("second")}<strong>Quiz du 2e tour</strong><span>Dix questions au plus. Puis qui est le plus loin, qui est le plus proche, et chaque duel possible.</span><div class="foule finale">${finalistes.candidats.map(teteDe).join("")}</div></a>
      <a class="porte" href="#/candidats">${icone("candidats")}<strong>Candidats</strong><i>${candidats.length}</i><span>Pour chacun : ses mesures phares, ses refus et ses positions.</span><div class="foule">${candidats.map(portrait).join("")}</div></a>
      <a class="porte" href="#/sujets">${icone("sujets")}<strong>Par sujet</strong><i>${sujets.length}</i><span>Pour chacun : la règle actuelle, qui veut quoi, et ce que disent les études.</span><div class="foule">${themes.map((t) => `<span class="tuile" data-teinte="${t.id}">${icone(t.id)}</span>`).join("")}</div></a>
    </nav>
    <div class="bas"><nav class="entrees"><a class="ligne" href="#/jeu/1">${icone("jeu")}<span>Qui a dit ça ?<small>Un jeu pour reconnaître les candidats à leurs phrases</small></span><b>›</b></a></nav>
    ${commence ? `<button class="credit" data-effacer>Recommencer le quiz</button>` : ""}
    <a class="credit" href="#/methode">Méthode et limites</a></div>
  </section>`;
}

const niveaux: [string, string][] = [["Ce qui compte", "#/themes"], ["Ma shortlist", "#/resultat"], ["Départager", "#/departager/1"]];
function fil(actif: number, part = 100) {
  const ouvert = pret() && parcours(mien).complet ? (calculer().retenus.length ? 3 : 2) : 1;
  return `<nav class="fil" aria-label="Étapes">${niveaux.map(([nom, href], i) => `<a ${i < ouvert ? `href="${href}"` : 'aria-disabled="true"'}${i + 1 === actif ? ' aria-current="step"' : ""}><span><b>${i + 1}</b>${nom}</span><progress max="100" value="${i + 1 < actif ? 100 : i + 1 === actif ? Math.round(part) : 0}"></progress></a>`).join("")}</nav>`;
}

function choisirThemes() {
  return `<section class="etroit choix-themes">${fil(1, 0)}<h1>Quels sujets comptent le plus pour vous ?</h1>
    <p class="repere">Choisissez-en 2 ou 3.</p>
    <div class="themes">${themes.map((t) => `<button data-theme="${t.id}" aria-pressed="${mien.themes.includes(t.id)}"><span class="tuile" data-teinte="${t.id}">${icone(t.id)}</span>${t.titre}</button>`).join("")}</div>
    <div class="fixe"><button class="bouton plein" data-partir>Continuer</button></div></section>`;
}

function limiter() {
  const partir = racine.querySelector<HTMLButtonElement>("[data-partir]");
  if (!partir) return;
  partir.disabled = !pret();
  racine.querySelectorAll<HTMLButtonElement>("[data-theme]").forEach((b) => {
    const choisi = mien.themes.includes(b.dataset.theme as Theme);
    b.setAttribute("aria-pressed", String(choisi));
    b.disabled = !choisi && mien.themes.length >= THEMES_MAXIMUM;
  });
}

const reactionsMesure = [["contre", "Contre"], ["pour", "Pour"], ["inacceptable", "Contre, c’est inacceptable"], ["decisif", "Pour, c’est décisif"]];

const versionDe = (id: string) => versions.find((x) => x.sujet === id && cochees(mien.reactions[`sujet:${id}`]).includes(x.option))!;

function poser(s: Sujet, titre: string, voulu: string, repere: Sujet["repere"], boutons: string[][], reponse = "", multiple = true) {
  const plusieurs = multiple && s.plusieurs;
  return `<div class="question"><div class="vignettes">${icone(s.theme)}</div><div><h1>${titre}</h1>${voulu}${repere ? `<p class="repere">${repere.texte}<small><a href="${repere.url}" target="_blank" rel="noreferrer">${repere.source}</a></small></p>` : ""}${plusieurs ? `<p class="repere consigne">Plusieurs réponses possibles</p>` : ""}</div></div>
    <div class="choix">${boutons.map(([id, texte]) => `<button class="bouton" ${plusieurs ? "data-coche" : "data-reaction"}="${id}" aria-pressed="${cochees(reponse).includes(id)}">${texte}</button>`).join("")}</div>`;
}

function etape(numero: number) {
  const { etapes, total } = parcours(mien);
  const n = Math.min(Math.max(numero || 1, 1), etapes.length);
  const e = etapes[n - 1];
  const s = sujetDe(e.id);
  const precise = e.type === "version" ? versionDe(e.id) : undefined;
  const plusieurs = !precise && s.plusieurs;
  const repere = precise?.repere ?? s.repere;
  const boutons = precise ? precise.versions.map(({ texte }, i) => [String(i), texte]) : ordonner(s).map((o) => [o.id, o.texte]);
  return `<section class="quiz pose ${e.type}${plusieurs ? " plusieurs" : ""}" data-etape="${cle(e)}" data-numero="${n}">
    ${fil(1, (100 * n) / total)}
    ${poser(s, precise ? precise.suite : s.question, precise ? `<p class="voulu">Vous voulez : <strong>${precise.choix}</strong></p>` : "", repere, boutons, mien.reactions[cle(e)], !precise)}
    ${precise ? "" : `<button class="double" data-double="${cle(e)}" aria-pressed="${mien.doubles.includes(cle(e))}"><b>×2</b>Ça compte double pour moi</button>`}
    <div class="pied"><a href="${n > 1 ? `#/idees/${n - 1}` : "#/themes"}">‹ Précédent</a>${e.phase === "course" ? "<small>Hors de vos sujets</small>" : ""}<button data-reaction="${precise ? "toutes" : "sans"}">${precise ? "Peu importe" : "Sans avis"}</button></div>
  </section>`;
}

const prononcer = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;
const nomDe = (id: string) => nomComplet(candidats.find((c) => c.id === id)!);
const titreDe = (e: Etape) => (e.type === "mesure" ? mesureDe(e.id).texte : sujetDe(e.id).titre);
const mots = { pour: "Pour", contre: "Contre", decisif: "Pour, décisif", inacceptable: "Contre, inacceptable" } as Record<string, string>;
const maReaction = (e: Etape, reactions: Record<string, string>) => (e.type === "mesure" ? mots[reactions[cle(e)]] : nommer(sujetDe(e.id), reactions[cle(e)]));

const calculer = () => conclure(mien, mien.duels);
type Calcul = ReturnType<typeof calculer>;

const phrase = (b: Bilan) => {
  const [oui, non] = [b.nombre("identique"), b.nombre("different")];
  if (!oui && !non) return "Aucune de vos idées trouvée, ni pour ni contre";
  return `${oui ? `D’accord avec ${oui > 1 ? `${oui} de vos idées` : "une de vos idées"}` : "D’accord avec aucune de vos idées"}${non ? `, en désaccord sur ${non}` : ""}`;
};
const oppositions: ({ candidat: string; texte: string } & Porteur)[] = oppositionsJson as never;
type Annonce = { candidat: string; nombre?: number; texte: string; date: string; source: string; url: string };
const signatures = signaturesJson as { lu: string; annonces: Annonce[]; validees2022: Record<string, number> };
const SIGNATURES = 500;
const RAISONS = 3;
function raisons(b: Bilan, reactions: Record<string, string>) {
  const mienne = (e: Etape) => Number(mien.doubles.includes(cle(e))) * 2 + Number(mien.themes.includes(themeDe(e)));
  const vues = b.lignes.filter((l) => l.e.type === "mesure");
  return `${([["identique", "Avec vous"], ["different", "Contre vous"]] as const).map(([etat, nom]) => {
    const dedans = b.lignes.filter((l) => l.etat === etat && l.e.type === "sujet").sort((x, y) => mienne(y.e) - mienne(x.e));
    const reste = dedans.length - RAISONS;
    return dedans.length ? `<span class="raison"><strong><b data-etat="${etat}"></b>${nom}</strong> ${dedans.slice(0, RAISONS).map((l) => titreDe(l.e)).join(" · ")}${reste > 0 ? ` · et ${prononcer(reste, "autre", "autres")}` : ""}</span>` : "";
  }).join("")}${vues.length ? `<span class="raison"><strong>Ses mesures</strong> Vous en acceptez ${vues.filter((l) => l.etat === "identique").length} sur ${vues.length}</span>` : ""}${signaux(b, reactions)}`;
}
const comparees = (b: Bilan) => couverture(b).connues;

function portee(m: Mesure, id: string) {
  const autres = m.candidats.filter((c) => c.id !== id).map((c) => nomDe(c.id));
  return autres.length ? `<p class="etat">Aussi portée par ${autres.join(", ")}</p>` : "";
}

type Rangee = { theme: Theme; titre: string; reponses: [string, string][]; note?: string; marques: { id: string; etat: Proximite }[]; corps: string };
const rangeeSujet = ({ theme, titre, reponses, note, marques, corps }: Rangee) => `<details class="point croise"><summary><span class="tuile" data-teinte="${theme}">${icone(theme)}</span><strong>${titre}</strong><span class="reponses">${reponses.map(([qui, quoi]) => `${qui ? `<b>${qui}</b>` : ""}<span${qui ? "" : ` class="seule"`}>${quoi}</span>`).join("")}${note ? `<span class="seule">${note}</span>` : ""}</span>${marques.map(({ id, etat }) => `<b data-etat="${etat}"><span class="lu">${dernier(id)} : ${accords[etat]}</span></b>`).join("")}</summary>${corps}</details>`;
const groupeSujets = (titre: string, rangees: string[], etat?: Proximite, entetes = "") => (rangees.length ? `<section class="croises"><h3>${etat ? `<b data-etat="${etat}"></b>` : ""}${titre}<i>${rangees.length}</i></h3>${entetes}${rangees.join("")}</section>` : "");
const saPosition = (id: string, p: Position, etat: Proximite) => `<p class="etat"><b data-etat="${etat}"></b><span>${nomDe(id)}<strong>${compte(p) ? annoncer(sujetDe(p.sujet), p) : p.nonCompte ?? ""}</strong></span></p>${extrait(p)}`;

function ligneIdee({ e, etat }: Bilan["lignes"][number], id: string, reactions: Record<string, string>) {
  const m = e.type === "mesure" ? mesureDe(e.id) : undefined;
  const porteur = m?.candidats.find((c) => c.id === id);
  const p = trouver(id, m ? m.sujet ?? "" : e.id);
  const ecart = etat === "different" || etat === "proche";
  const dites: [string, string][] = [[etat === "identique" ? "" : "Vous", maReaction(e, reactions)]];
  if (ecart && !porteur && compte(p)) dites.push([dernier(id), nommer(sujetDe(p!.sujet), reponses(p!).join("+"))]);
  return rangeeSujet({
    theme: themeDe(e),
    titre: `${titreDe(e)}${mien.doubles.includes(cle(e)) ? ` <b class="fois">×2</b>` : ""}`,
    reponses: dites,
    marques: [{ id, etat }],
    corps: porteur ? `${extrait(porteur)}${portee(m!, id)}` : p ? saPosition(id, p, etat) : `<p class="vide">Rien trouvé sur ce point au 25 décembre 2026.</p>`,
  });
}

const groupes: [Proximite, string][] = [["different", "En désaccord"], ["proche", "Proche"], ["identique", "D’accord"], ["absent", "Pas de position trouvée"]];
const rangees = (b: Bilan, reactions: Record<string, string>) => {
  const double = (l: Bilan["lignes"][number]) => Number(mien.doubles.includes(cle(l.e)));
  const blocs = groupes.map(([etat, nom]) => {
    const lignes = b.lignes.filter((l) => l.etat === etat).sort((x, y) => double(y) - double(x)).map((l) => ligneIdee(l, b.id, reactions));
    if (etat !== "absent") return groupeSujets(nom, lignes, etat);
    return lignes.length ? `<details class="point muets"><summary><span>${nom}<small>${prononcer(lignes.length, "idée", "idées")}</small></span></summary>${lignes.join("")}</details>` : "";
  });
  return `<div class="colonnes">${blocs.slice(0, 3).join("")}</div>${blocs[3]}`;
};

function signaux(b: Bilan, reactions: Record<string, string>) {
  const siennes = (r: string, etat: Proximite) => b.lignes.filter((l) => l.etat === etat && reactions[cle(l.e)] === r).map((l) => `« ${titreDe(l.e)} »`);
  const alertes = siennes("inacceptable", "different"), decisives = siennes("decisif", "identique");
  return `${decisives.length ? `<span class="signal"><strong>Porte ce qui est décisif pour vous</strong> ${decisives.join(", ")}</span>` : ""}${alertes.length ? `<span class="signal alerte"><strong>Porte ce que vous jugez inacceptable</strong> ${alertes.join(", ")}</span>` : ""}`;
}

const barre = (b: Bilan) => `<span class="barre" aria-hidden="true">${(["identique", "proche", "different"] as const).map((e) => `<b data-etat="${e}"></b>`.repeat(b.nombre(e))).join("")}</span>`;

function carte(b: Bilan, reactions: Record<string, string>) {
  const c = candidats.find((x) => x.id === b.id)!;
  return `<details class="carte"><summary>${portrait(c)}<span>${nomComplet(c)}<small>Comparé sur ${comparees(b)} de vos ${couverture(b).sur} réponses</small>${raisons(b, reactions)}</span></summary>
    ${rangees(b, reactions)}<a class="ligne" href="#/candidat/${c.id}"><span>Toutes ses positions</span><b>›</b></a></details>`;
}

const articleEtude = (e: (typeof etudes)[number]) => `<article class="etude"><h3>${e.titre}</h3><p>${e.texte}</p>${e.limite ? `<p class="limite">À savoir : ${e.limite}</p>` : ""}${e.url ? `<a class="source" href="${e.url}" target="_blank" rel="noreferrer"><span>${e.auteur}${e.financement ? `<small>Financement : ${e.financement[0].toLowerCase()}${e.financement.slice(1)}</small>` : ""}</span><b>›</b></a>` : ""}</article>`;

const accords: Record<Proximite, string> = { identique: "D’accord avec vous", proche: "Proche de vous", different: "En désaccord avec vous", absent: "Pas de position trouvée" };
const TUILES = 6;
const avis = (b: Bilan, s: Sujet, r: string): Proximite => b.lignes.find((l) => l.e.type === "sujet" && l.e.id === s.id)?.etat ?? proximite(s, r, trouver(b.id, s.id));
const visage = (b: Bilan, etat: Proximite) => `<span class="visage">${portrait(candidats.find((c) => c.id === b.id)!)}<b data-etat="${etat}"></b></span>`;
const coutsDe = (retenus: Bilan[]) => retenus.map((b) => ({ b, siennes: mesures.filter((m) => mien.themes.includes(m.theme) && m.candidats.some((c) => c.id === b.id)) })).filter(({ siennes }) => siennes.length);

function tuiles({ retenus, reactions }: Calcul) {
  const ecart = (s: Sujet) => {
    const prises = retenus.map((b) => trouver(b.id, s.id)).filter(compte);
    return Number(prises.some((p) => prises.some((q) => proximite(s, reponses(p!).join("+"), q) !== "identique"))) * 10 + prises.length;
  };
  const choisis = sujets.filter((s) => tranchee(reactions[`sujet:${s.id}`])).sort((a, b) => ecart(b) - ecart(a));
  if (!choisis.length) return "";
  const cartes = choisis.map((s) => `<button class="sujet-carte" data-teinte="${s.theme}" data-ouvrir="${s.id}">${icone(s.theme)}<strong>${s.titre}</strong><span class="visages">${retenus.map((b) => visage(b, avis(b, s, reactions[`sujet:${s.id}`]))).join("")}</span></button>`);
  if (coutsDe(retenus).length) cartes.splice(TUILES - 1, 0, `<button class="sujet-carte" data-ouvrir="couts">${icone("impots")}<strong>Le coût de leurs mesures</strong><span class="visages">${retenus.map((b) => `<span class="visage">${portrait(candidats.find((x) => x.id === b.id)!)}</span>`).join("")}</span></button>`);
  return `<h2 class="partie">Sujet par sujet</h2>
    <p class="legende"><span><b data-etat="identique"></b>D’accord</span><span><b data-etat="proche"></b>Proche</span><span><b data-etat="different"></b>En désaccord</span><span><b data-etat="absent"></b>Rien trouvé</span></p>
    <div class="sujets-cartes">${cartes.join("")}</div>
    ${cartes.length > TUILES ? `<button class="bouton" data-deplier>Voir ${prononcer(cartes.length - TUILES, "autre carte", "autres cartes")}</button>` : ""}`;
}

const feuille = document.querySelector<HTMLDialogElement>("#feuille")!;
function montrerFeuille(teinte: string, dessin: string, titre: string, corps: string) {
  feuille.innerHTML = insecables(`<header data-teinte="${teinte}">${dessin}<h2 tabindex="-1" autofocus>${titre}</h2><button data-fermer aria-label="Fermer">✕</button></header><div class="corps">${corps}</div>`);
  history.pushState({ feuille: true }, "");
  feuille.showModal();
  feuille.scrollTop = 0;
}

function ouvrir(quoi: string) {
  if (quoi.startsWith("partager:")) return void partager(quoi.split(":")[1]);
  if (quoi.startsWith("tete:")) {
    const b = calculerSecond().find((x) => x.id === quoi.split(":")[1])!;
    return montrerFeuille("", teteDe(b.id), nomDe(b.id), `<p class="repere">Comparé sur ${comparees(b)} de vos ${couverture(b).sur} réponses.</p><div class="resultat">${rangees(b, reactionsSecond())}</div><a class="bouton" href="#/candidat/${b.id}">Toutes ses positions</a>`);
  }
  if (quoi.startsWith("second:")) return ouvrirDuel(quoi.split(":")[1], quoi.split(":")[2]);
  const { retenus, reactions } = calculer();
  const couts = quoi === "couts";
  const s = couts ? undefined : sujetDe(quoi);
  const r = reactions[`sujet:${quoi}`];
  const travaux = etudes.filter((e) => e.sujet === quoi);
  const corps = s
    ? `<p class="vous"><small>Vous</small><strong>${nommer(s, r)}</strong></p>
      <ul class="avis">${retenus.map((b) => { const p = trouver(b.id, s.id), etat = avis(b, s, r); return `<li>${visage(b, etat)}<span><small>${nomDe(b.id)}</small>${compte(p) ? `<strong>${annoncer(s, p!)}</strong>` : ""}<small>${p?.nonCompte ?? accords[etat]}</small></span></li>`; }).join("")}</ul>
      ${travaux.length ? `<h3>Ce que disent les études</h3><div class="travaux">${travaux.map(articleEtude).join("")}</div>` : ""}`
    : coutsDe(retenus).map(({ b, siennes }) => `<section class="couts"><h3>${portrait(candidats.find((c) => c.id === b.id)!)}${nomDe(b.id)}</h3><ul>${siennes.map((m) => `<li>${m.texte}<strong>${m.cout}</strong></li>`).join("")}</ul></section>`).join("");
  montrerFeuille(s?.theme ?? "", icone(s?.theme ?? "impots"), s?.question ?? "Le coût de leurs mesures", corps);
}
addEventListener("popstate", () => feuille.close());
feuille.addEventListener("cancel", (e) => { e.preventDefault(); history.back(); });
feuille.addEventListener("click", (e) => { if (e.target === feuille || (e.target as HTMLElement).closest("[data-fermer]")) history.back(); });

const reactionsSecond = () => ({ ...mien.second, ...mien.reactions });
const calculerSecond = () => bilansSecond({ ...mien, reactions: reactionsSecond() });
const dernier = (id: string) => candidats.find((c) => c.id === id)!.nom;
const teteDe = (id: string) => portrait(candidats.find((c) => c.id === id)!);

function second(arg: string): string {
  const questions = questionsSecond(mien.reactions);
  const faites = questions.filter((id) => mien.second[`sujet:${id}`] !== undefined).length;
  if (arg === "resultat") return faites < questions.length ? second(String(questions.findIndex((id) => mien.second[`sujet:${id}`] === undefined) + 1)) : resultatSecond();
  if (Number(arg)) return questions.length ? questionSecond(questions, Math.min(Number(arg), questions.length)) : resultatSecond();
  const deja = sujets.filter((s) => tranchee(mien.reactions[`sujet:${s.id}`])).length;
  const reste = questions.length - faites;
  const suite = deja ? `<p class="repere">${deja > 1 ? `Vos ${deja} réponses` : "Votre réponse"} au quiz du 1er tour ${deja > 1 ? "sont reprises" : "est reprise"}${reste ? `. Il reste ${prononcer(reste, "question", "questions")} sur ce qui sépare ces candidats` : ""}.</p>` : "";
  return `<section class="second entree"><div><h1>Qui est le moins loin de mes idées ?</h1>
    <p class="promesse">Au second tour, il ne reste que deux candidats, et souvent aucun n’est le vôtre. Ici, vous voyez qui est le plus loin et le plus proche de vos réponses, et vous comparez les duels de votre choix.</p>
    <a class="bouton plein" href="#/second/resultat">${reste ? (faites ? "Reprendre" : `Répondre à ${prononcer(reste, "question", "questions")}`) : "Voir mon résultat"}</a>${suite}</div>
    <div class="affiche"><h2>${finalistes.candidats.length} candidats, ${(finalistes.candidats.length * (finalistes.candidats.length - 1)) / 2} duels possibles</h2>
    <ul class="finalistes">${finalistes.candidats.map((id) => `<li>${teteDe(id)}<span>${dernier(id)}</span></li>`).join("")}</ul>
    <p class="repere">${finalistes.regle} ${finalistes.ecartes.map((id) => `${nomDe(id)} aussi, mais on ne connaît son avis que sur ${prononcer(positionsConnues(id), "sujet", "sujets")} sur ${sujets.length} : impossible à comparer. `).join("")}Un sondage n’est pas une prévision : la liste peut changer.<small><a href="${finalistes.url}" target="_blank" rel="noreferrer">${finalistes.source}</a></small></p></div></section>`;
}

function questionSecond(questions: string[], n: number) {
  const s = sujetDe(questions[n - 1]);
  return `<section class="quiz pose${s.plusieurs ? " plusieurs" : ""}" data-etape="sujet:${s.id}" data-second data-numero="${n}">
    <nav class="fil" aria-label="Avancement"><a href="#/second" aria-current="step"><span>Second tour, question ${n} sur ${questions.length}</span><progress max="100" value="${Math.round((100 * n) / questions.length)}"></progress></a></nav>
    ${poser(s, s.question, "", s.repere, ordonner(s).map((o) => [o.id, o.texte]), mien.second[`sujet:${s.id}`])}
    <div class="pied"><a href="${n > 1 ? `#/second/${n - 1}` : "#/second"}">‹ Précédent</a><button data-reaction="sans">Sans avis</button></div>
  </section>`;
}

const issues = { egalite: "Presque à égalité", inconnu: "On n’en sait pas assez" };
const nettetes = ["", "un peu", "nettement", "franchement"];
const signes = ["=", "+", "++", "+++"];
const direIssue = (d: Duel) => (d.issue === "moins-loin" ? `${dernier(d.moinsLoin)} est ${nettetes[d.palier]} moins loin de vous` : issues[d.issue]);
let enDuel: string | undefined;

function rangDuel(d: Duel) {
  const [moi, autre] = d.a === enDuel ? [d.a, d.b] : [d.b, d.a];
  const gagne = d.issue === "moins-loin";
  const [gauche, droite] = gagne && d.moinsLoin === autre ? [autre, moi] : [moi, autre];
  const noms = `<strong>${dernier(gauche)}</strong>${gagne ? `<small>face à ${dernier(droite)}</small>` : `<strong>ou ${dernier(droite)}</strong>`}`;
  const mot = gagne ? nettetes[d.palier] : d.issue === "egalite" ? "presque à égalité" : "on n’en sait pas assez";
  return `<li><button data-ouvrir="second:${moi}:${autre}" data-palier="${d.issue === "inconnu" ? "inconnu" : d.palier}">${teteDe(gauche)}<span>${noms}</span><em><span aria-hidden="true">${d.issue === "inconnu" ? "?" : signes[d.palier]}</span><span class="lu">${mot}</span></em>${teteDe(droite)}</button></li>`;
}

function duelsDe() {
  const bilans = calculerSecond();
  const lui = bilans.find((b) => b.id === enDuel)!;
  const cote = (d: Duel) => (d.issue === "inconnu" ? -2 : d.issue === "egalite" ? 0 : d.moinsLoin === enDuel ? d.force : -d.force);
  const duels = bilans.filter((b) => b !== lui).map((b) => duelSecond(lui, b)).sort((x, y) => cote(y) - cote(x));
  return `<div class="duels"><div class="qui-duel" role="group" aria-label="Candidat">${finalistes.candidats.map((id) => `<button data-duels-de="${id}" aria-pressed="${id === enDuel}">${teteDe(id)}<span>${dernier(id)}</span></button>`).join("")}</div><ul>${duels.map(rangDuel).join("")}</ul></div>`;
}

const MARQUES = [["identique", "accord", "accords"], ["proche", "proche", "proches"], ["different", "désaccord", "désaccords"]] as const;

function pole(b: Bilan, etat: "identique" | "different") {
  const dedans = b.lignes.filter((l) => l.etat === etat);
  const reste = dedans.length - RAISONS;
  return `<article class="pole">${teteDe(b.id)}<h3><button data-ouvrir="tete:${b.id}">${nomDe(b.id)}</button></h3><p class="compte">${MARQUES.map(([e, un, plusieurs]) => `<span><b data-etat="${e}"></b>${b.nombre(e)}<span class="lu"> ${b.nombre(e) > 1 ? plusieurs : un}</span></span>`).join("")}</p>${dedans.length ? `<h4><b data-etat="${etat}"></b>${etat === "identique" ? "Avec vous" : "Contre vous"}</h4><ul>${dedans.slice(0, RAISONS).map((l) => `<li>${titreDe(l.e)}</li>`).join("")}${reste > 0 ? `<li>et ${prononcer(reste, "autre", "autres")}</li>` : ""}</ul>` : ""}</article>`;
}

function colonnePoles(titre: string, bilans: Bilan[], etat: "identique" | "different") {
  const [premier, ...autres] = bilans.map((b) => pole(b, etat));
  return `<section><h2>${titre}</h2>${premier}${autres.length ? `<div class="ex-aequo">${autres.join("")}</div>` : ""}</section>`;
}

const PILE = 72;
function pile(b: Bilan) {
  const total = comparees(b);
  let y = 0;
  return `<svg class="pile" viewBox="0 0 24 ${PILE}" aria-hidden="true">${[...MARQUES].reverse().map(([e]) => {
    const h = (PILE * b.nombre(e)) / total;
    const milieu = y + h / 2;
    y += h;
    return h ? `<rect y="${y - h}" width="24" height="${h}" fill="${marques[e].fond}"/>${h > 15 ? `<path d="${marques[e].trace}" transform="translate(12,${milieu}) scale(.6)" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>` : ""}` : "";
  }).join("")}</svg>`;
}

function polesSecond() {
  const connus = calculerSecond().filter(comparable).sort((a, b) => a.score - b.score);
  const loins = connus.filter((b) => b.score - connus[0].score < 1e-9);
  const proches = connus.filter((b) => connus.at(-1)!.score - b.score < 1e-9 && !loins.includes(b));
  const devant = proches.length ? proches : loins;
  const pres = devant[0]?.score > 0 ? "plus proche" : "moins loin";
  return { connus, loins, proches, devant, pres, bout: loins[0]?.score < 0 ? "Le plus loin" : "Le moins proche" };
}

function preparerCarte(quoi: string): Carte {
  const deuxieme = quoi === "second";
  const { connus, loins, proches, pres, bout } = polesSecond();
  const calcul = deuxieme ? undefined : calculer();
  const bilans = calcul ? calcul.retenus.slice(0, PARTAGES) : proches.length ? [loins[0], proches[0]] : [loins[0]];
  const reactions = calcul ? calcul.reactions : reactionsSecond();
  const questions = [...new Map(bilans.flatMap((b) => b.lignes).filter((l) => l.e.type === "sujet").map((l) => [cle(l.e), l.e])).values()];
  const rangs = questions.map((e) => ({ sujet: titreDe(e), reponse: maReaction(e, reactions), accords: bilans.map((b) => (b.lignes.find((l) => cle(l.e) === cle(e))?.etat ?? "absent") as Accord) }));
  const connues = rangs.filter((r) => r.accords.some((a) => a !== "absent"));
  const separe = ({ accords: [a, b] }: { accords: Accord[] }) => a !== "absent" && b !== "absent" && a !== b;
  const separent = deuxieme ? rangs.filter(separe) : [];
  const tete = (b: Bilan) => {
    const c = candidats.find((x) => x.id === b.id)!;
    return { nom: nomDe(b.id), court: c.nom, initiales: c.prenom[0] + c.nom[0], image: portraits[b.id]?.image, bilan: bilanCourt(b) };
  };
  return {
    fond: deuxieme ? "#beacff" : "#ff9d85",
    tour: deuxieme ? "2e tour" : "1er tour",
    titre: deuxieme ? "Et s’il n’en reste que\u00a0deux ?" : "Qui porte mes idées ?",
    adresse: deuxieme ? "2027.sylve.org/second-tour" : "2027.sylve.org",
    tetes: bilans.map(tete),
    faces: deuxieme ? [{ titre: proches.length ? bout : "À égalité", tetes: loins.map(tete) }, ...(proches.length ? [{ titre: `Le ${pres}`, tetes: proches.map(tete) }] : [])] : undefined,
    ordre: deuxieme ? connus.map(tete) : [],
    sousTitre: separent.length ? "Ce qui les sépare" : "Comment j’en arrive là",
    rangs: separent.length ? separent : connues,
  };
}

function preparerTexte(quoi: string) {
  const { loins, proches, pres, bout } = polesSecond();
  const barre = (b: Bilan) => cases([b.nombre("identique"), b.nombre("proche"), b.nombre("different")]);
  const cote = (titre: string, bilans: Bilan[]) => bilans.map((b) => `${titre} : ${dernier(b.id)}\n${barre(b)}`);
  const [titre, lignes, adresse] = quoi === "second"
    ? ["2027, 2e tour : et s’il n’en reste que deux ?", proches.length ? [...cote(`Le ${pres}`, proches), ...cote(bout, loins)] : cote("À égalité", loins), "2027.sylve.org/second-tour"]
    : ["2027, 1er tour : qui porte mes idées ?", calculer().retenus.slice(0, PARTAGES).map((b) => `${dernier(b.id)}\n${barre(b)}`), "2027.sylve.org"];
  return `${titre}\n\n${lignes.join("\n")}\n\n⬜ proche\n${adresse}`;
}

const enTexte = (fichier: File) => new Promise<string>((ok, ko) => {
  const lecteur = new FileReader();
  lecteur.onload = () => ok(lecteur.result as string);
  lecteur.onerror = ko;
  lecteur.readAsDataURL(fichier);
});

async function partager(quoi: string) {
  const carte = preparerCarte(quoi);
  const texte = preparerTexte(quoi);
  const toile = document.createElement("canvas");
  const peindre = async (avecReponses: boolean) => {
    await dessiner(toile, carte, avecReponses);
    return new File([await new Promise<Blob>((ok, ko) => toile.toBlob((b) => (b ? ok(b) : ko()), "image/png"))], "mon-resultat-2027.png", { type: "image/png" });
  };
  let image = await peindre(false);
  const envoi = () => {
    const avecTexte = { files: [image], text: `${carte.titre} https://${carte.adresse}` };
    return navigator.canShare?.(avecTexte) ? avecTexte : { files: [image] };
  };
  const parTelephone = matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [image] });
  montrerFeuille("", "", "Partager mon résultat", `<div class="formes"><button class="bouton" data-forme="image" aria-pressed="true">Image</button><button class="bouton" data-forme="texte" aria-pressed="false">Texte</button></div><div data-vue="image"><label class="avec"><input type="checkbox">Montrer aussi mes réponses</label><img class="carte-partage" alt="Image de votre résultat" src="${await enTexte(image)}" width="${toile.width}" height="${toile.height}"><p class="repere" role="status">L’image est faite sur votre appareil. Le site ne reçoit rien.</p><div class="actions-partage">${parTelephone ? `<button class="bouton plein" data-envoyer>Partager</button>` : ""}<button class="bouton${parTelephone ? "" : " plein"}" data-copier-image>Copier l’image</button><button class="bouton" data-garder>Enregistrer</button></div></div><div data-vue="texte" hidden><p class="texte-partage">${texte}</p><p class="repere">Une case vaut environ un dixième des réponses comparées. Vos réponses n’y sont pas.</p><div class="actions-partage seule"><button class="bouton plein" data-copier>Copier en texte</button></div></div>`);
  feuille.querySelectorAll<HTMLElement>("[data-forme]").forEach((b, _, tous) => b.addEventListener("click", () => {
    tous.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    feuille.querySelectorAll<HTMLElement>("[data-vue]").forEach((v) => (v.hidden = v.dataset.vue !== b.dataset.forme));
  }));
  feuille.querySelector<HTMLElement>("[data-copier]")!.addEventListener("click", async (e) => {
    const bouton = e.currentTarget as HTMLElement;
    try {
      await navigator.clipboard.writeText(texte);
      bouton.textContent = "Copié";
    } catch {
      getSelection()!.selectAllChildren(feuille.querySelector(".texte-partage")!);
      bouton.textContent = "Texte sélectionné, copiez-le";
    }
  });
  const vue = feuille.querySelector<HTMLImageElement>(".carte-partage")!;
  const envoyer = feuille.querySelector<HTMLButtonElement>("[data-envoyer]");
  const copier = feuille.querySelector<HTMLButtonElement>("[data-copier-image]")!;
  const garder = feuille.querySelector<HTMLButtonElement>("[data-garder]")!;
  const choix = feuille.querySelector<HTMLInputElement>(".avec input")!;
  const bloquer = (oui: boolean) => [choix, ...feuille.querySelectorAll<HTMLButtonElement>("[data-vue=image] .actions-partage button")].forEach((x) => (x.disabled = oui));
  const avis = feuille.querySelector<HTMLElement>("[role=status]")!;
  const prevenir = (message: string) => {
    avis.textContent = message;
    avis.scrollIntoView({ block: "center" });
  };
  choix.addEventListener("change", async () => {
    bloquer(true);
    image = await peindre(choix.checked);
    Object.assign(vue, { src: await enTexte(image), width: toile.width, height: toile.height });
    copier.textContent = "Copier l’image";
    bloquer(false);
  });
  envoyer?.addEventListener("click", async () => {
    try {
      await navigator.share(envoi());
    } catch (e) {
      if (!["AbortError", "InvalidStateError"].includes((e as Error).name)) prevenir("Le partage n’a pas marché. Copiez l’image ou enregistrez-la.");
    }
  });
  copier.addEventListener("click", async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": Promise.resolve(image) })]);
      copier.textContent = "Image copiée";
    } catch {
      prevenir("La copie n’a pas marché. Enregistrez l’image, ou gardez le doigt appuyé dessus.");
    }
  });
  garder.addEventListener("click", () => {
    const lien = Object.assign(document.createElement("a"), { href: URL.createObjectURL(image), download: image.name });
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 10_000);
  });
}

function resultatSecond() {
  const { connus, loins, proches, devant, pres, bout } = polesSecond();
  if (!connus.length) return `<section class="etroit resultat second"><h1>On n’en sait pas assez</h1><p class="repere">Il faut au moins ${ECARTS_MINIMUM} réponses comparables avec un candidat.</p><a class="bouton plein" href="#/second/1">Revoir les questions</a></section>`;
  const noms = new Intl.ListFormat("fr").format(devant.map((b) => nomDe(b.id)));
  enDuel ??= connus.at(-1)!.id;
  return `<section class="etroit resultat second"><h1>${noms} ${devant.length > 1 ? "sont" : "est"} ${devant.length > 1 ? `les ${pres.replace("proche", "proches")}` : `le ${pres}`} de vos idées</h1>
    <p class="repere">Parmi les ${enLettres[finalistes.candidats.length]} candidats comparés ici.</p>
    ${proches.length ? `<div class="poles">${colonnePoles(bout, loins, "different")}<div class="milieu"><p class="sens" aria-hidden="true"><span>Plus loin</span><span>Plus proche</span></p><ol class="echelle" aria-label="Du plus loin au plus proche">${connus.map((b) => `<li${loins.includes(b) || proches.includes(b) ? ` class="extreme"` : ""}><button data-ouvrir="tete:${b.id}">${teteDe(b.id)}${pile(b)}<span>${dernier(b.id)}</span></button></li>`).join("")}</ol></div>${colonnePoles(`Le ${pres}`, proches, "identique")}</div>` : loins.map((b) => carte(b, reactionsSecond())).join("")}
    <button class="bouton plein" data-ouvrir="partager:second">Partager mon résultat</button>
    <h2 class="partie">Duel par duel</h2>
    <p class="repere">Choisissez un candidat pour voir ses ${enLettres[finalistes.candidats.length - 1]} duels. Le nom en couleur est le moins loin de vous, de + (un peu) à +++ (franchement). = : presque à égalité. ? : on n’en sait pas assez.</p>
    ${duelsDe()}
    <h2 class="partie">Comment c’est calculé</h2>
    <p>Pour chaque duel, seuls comptent les sujets où l’avis des deux est connu et où l’un est plus proche de vous que l’autre. Il en faut au moins ${ECARTS_MINIMUM}. L’écart compte moins quand il repose sur peu de sujets : « franchement » en demande au moins cinq. « Les deux sont loin » : chacun a au moins deux fois plus de désaccords que d’accords avec vous sur les sujets où leur avis à tous deux est connu.</p>
    <a class="bouton" href="#/second/1">Revoir ces questions</a><a class="bouton" href="${reprise()}">${pret() && parcours(mien).complet ? "Mon résultat au quiz" : "Faire le quiz complet"}</a></section>`;
}

function ouvrirDuel(a: string, b: string) {
  const bilans = calculerSecond();
  const [x, y] = [a, b].map((id) => bilans.find((l) => l.id === id)!);
  const d = duelSecond(x, y);
  const reactions = reactionsSecond();
  const etats = (sujet: string) => [x, y].map((l) => l.lignes.find((k) => k.e.id === sujet)!.etat);
  const oppose = (sujet: string) => Number(etats(sujet).includes("identique") && etats(sujet).includes("different"));
  const rangee = (sujet: string, vers?: string) => {
    const s = sujetDe(sujet);
    const marques = etats(sujet).map((etat, i) => ({ id: [a, b][i], etat }));
    return rangeeSujet({
      theme: s.theme,
      titre: s.titre,
      reponses: [["Vous", nommer(s, reactions[`sujet:${sujet}`])]],
      note: vers && marques[0].etat === marques[1].etat ? `${dernier(vers)} un peu plus près` : "",
      marques,
      corps: marques.map(({ id, etat }) => saPosition(id, trouver(id, sujet)!, etat)).join(""),
    });
  };
  const separes = [...d.ecarts].sort((e, f) => oppose(f.sujet) - oppose(e.sujet));
  const pareils = x.lignes.filter((l, i) => l.etat !== "absent" && y.lignes[i].etat !== "absent" && !d.ecarts.some((e) => e.sujet === l.e.id));
  const entetes = `<p class="entetes" aria-hidden="true">${[a, b].map((id) => `<span>${teteDe(id)}${dernier(id)}</span>`).join("")}</p>`;
  montrerFeuille("", `<span class="deux">${teteDe(a)}${teteDe(b)}</span>`, `${dernier(a)} ou ${dernier(b)} ?`, `<p><strong>${direIssue(d)}</strong>${d.loin ? "<br>Les deux sont loin de vous." : ""}</p>
    ${groupeSujets("Ce qui les sépare", separes.map((e) => rangee(e.sujet, e.vers)), undefined, entetes)}${groupeSujets("À la même distance de vous", pareils.map((l) => rangee(l.e.id)), undefined, entetes)}
    ${x.lignes.length > d.communs ? `<p class="repere">Sur ${prononcer(x.lignes.length - d.communs, "sujet", "sujets")}, l’avis d’au moins un des deux n’a pas été trouvé.</p>` : ""}`);
}

function duel(numero: number) {
  if (!pret() || !parcours(mien).complet) return resultat();
  const { retenus, questions } = calculer();
  if (!retenus.length) return resultat();
  if (!questions.length || numero > questions.length) return verdict();
  const n = Math.max(numero, 1);
  const m = mesureDe(questions[n - 1].id);
  const porteurs = retenus.filter((b) => m.candidats.some((c) => c.id === b.id)).map((b) => candidats.find((c) => c.id === b.id)!);
  return `<section class="quiz pose mesure" data-duel="${m.id}" data-numero="${n}">
    ${fil(3, (100 * n) / questions.length)}
    <div class="question"><div class="vignettes">${porteurs.map(portrait).join("")}</div><div><h1>${m.texte}</h1><p class="avant">Ce que ${porteurs.length > 1 ? "veulent" : "veut"} faire <strong>${new Intl.ListFormat("fr").format(porteurs.map(nomComplet))}</strong></p>${m.cout === "Aucun coût donné" ? "" : `<p class="repere">${m.cout}</p>`}</div></div>
    <div class="choix">${reactionsMesure.map(([id, texte]) => `<button class="bouton" data-tranche="${id}" aria-pressed="${mien.duels[m.id] === id}">${texte}</button>`).join("")}</div>
    <div class="pied"><a href="${n > 1 ? `#/departager/${n - 1}` : "#/resultat"}">‹ Précédent</a><button data-tranche="sans">Sans avis</button></div>
  </section>`;
}

const ECART_NET = 0.08;

function verdict() {
  const calcul = calculer();
  const { retenus, base, questions, reactions } = calcul;
  const devant = retenus.filter((b) => retenus[0].score - b.score < ECART_NET);
  const avant = base.filter((b) => retenus.some((r) => r.id === b.id)).map((b) => b.id);
  const faites = questions.filter((e) => tranchee(mien.duels[e.id]));
  const noms = new Intl.ListFormat("fr").format(devant.map((b) => nomDe(b.id)));
  const titre = retenus.length === 1 ? `${noms} porte le plus vos idées` : devant.length > 1 ? `Vous hésitez entre ${noms}` : `${noms} porte le plus vos idées`;
  return `<section class="etroit resultat">${fil(3)}
    <h1>${titre}</h1>
    ${faites.length && retenus.length > 1 ? `<p class="repere">${devant.length > 1 ? "Vos réponses et vos avis sur leurs mesures les mettent presque à égalité." : devant[0].id !== avant[0] ? "Vos avis sur leurs mesures ont changé qui est devant." : "Vos avis sur leurs mesures n’ont pas changé qui est devant."}</p>` : ""}
    ${retenus.map((b) => carte(b, reactions)).join("")}
    ${tuiles(calcul)}
    ${questions.length ? `<a class="bouton" href="#/departager/1">Revoir leurs mesures</a>` : `<p class="repere">Aucune mesure phare trouvée pour les départager.</p>`}
    <a class="bouton" href="#/budget">Combien coûtent mes réponses ?</a> <a class="bouton" href="#/second">Et au second tour ?</a> <a class="bouton" href="#/aucun">Aucun ne me convient</a>
    <a class="credit" href="#/methode">Comment le résultat est calculé</a></section>`;
}

const bilanCourt = (b: Bilan) => [[b.nombre("identique"), "accord", "accords"] as const, [b.nombre("different"), "désaccord", "désaccords"] as const, [b.nombre("proche"), "proche", "proches"] as const].filter(([n]) => n).map(([n, un, plusieurs]) => prononcer(n, un, plusieurs)).join(", ") || "Rien de comparable trouvé";
const rangFace = (b: Bilan, texte: string) => { const c = candidats.find((x) => x.id === b.id)!; return `<li><a class="ligne haute" href="#/face/${c.id}">${portrait(c)}<span>${nomComplet(c)}<small>${texte}</small></span><b>›</b></a></li>`; };
const ELOIGNES = 3;

function autrement({ bilans, reactions }: Calcul) {
  const miens = mien.themes.flatMap((t) => sujets.filter((s) => s.theme === t && tranchee(reactions[`sujet:${s.id}`])));
  const loin = bilans.filter((b) => b.score < 0 && connu(b)).toReversed().slice(0, ELOIGNES);
  return `${miens.length ? `<h2 class="partie">Qui défend vos réponses ?</h2><p class="repere">Sur les sujets que vous avez choisis.</p><div>${miens.map((s) => {
    const r = reactions[`sujet:${s.id}`];
    const qui = candidats.filter((c) => compte(trouver(c.id, s.id)) && cochees(r).every((o) => reponses(trouver(c.id, s.id)!).includes(o)));
    return `<details class="point"><summary><span>${s.titre}<small>${nommer(s, r)} : ${qui.length ? prononcer(qui.length, "candidat", "candidats") : "aucun candidat"}</small></span></summary>${qui.length ? `<ul>${qui.map((c) => `<li><a class="ligne" href="#/candidat/${c.id}">${portrait(c)}<span>${nomComplet(c)}</span><b>›</b></a></li>`).join("")}</ul>` : `<p class="vide">Personne, parmi les positions trouvées.</p>`}</details>`;
  }).join("")}</div>` : ""}
    ${loin.length ? `<h2 class="partie">Les plus éloignés de vos réponses</h2><ul>${loin.map((b) => rangFace(b, bilanCourt(b))).join("")}</ul>` : ""}
    <h2 class="partie">Voter blanc</h2>
    <p>Une enveloppe vide ou un papier blanc. Votre vote est compté parmi les votants, mais pas dans les suffrages exprimés, ceux qui servent à désigner le vainqueur. Même très nombreux, les votes blancs n’empêchent donc pas un candidat d’être élu.</p>
    <a class="source" href="https://www.justice.fr/fiche/elections-politiques-deroulement-scrutin" target="_blank" rel="noreferrer"><span>Justice.fr, déroulement du scrutin, lu le 25 décembre 2026</span></a>`;
}

function aucun() {
  if (!pret() || !parcours(mien).complet) return resultat();
  return `<section class="etroit resultat">${fil(2)}<h1>Aucun ne vous convient ?</h1>${autrement(calculer())}<a class="bouton" href="#/resultat">Revenir au résultat</a></section>`;
}

function resultat() {
  if (!pret()) return choisirThemes();
  const route = parcours(mien);
  if (!route.complet) return etape(route.etapes.findIndex((e) => mien.reactions[cle(e)] === undefined) + 1);
  const calcul = calculer();
  const { retenus, flous, bilans, reactions, questions } = calcul;
  const reste = questions.findIndex((e) => mien.duels[e.id] === undefined) + 1;
  return `<section class="etroit resultat">${fil(2)}
    <h1>${retenus.length ? (retenus.length > 1 ? "Ils portent le plus vos idées" : "Un seul porte vraiment vos idées") : "Personne ne porte vraiment ces idées"}</h1>
    <p class="repere">${retenus.length ? "Touchez un nom pour voir ses phrases exactes et vos désaccords." : "Aucun candidat assez connu ne partage au moins deux de vos réponses avec plus d’accords que de désaccords."}</p>
    ${retenus.map((b) => carte(b, reactions)).join("")}
    ${retenus.length ? `<button class="bouton plein" data-ouvrir="partager:quiz">Partager mon résultat</button><a class="bouton" href="#/departager/${reste || questions.length + 1}">${reste ? "Voir ce qu’ils veulent faire" : "Voir le départage"}</a><a class="bouton" href="#/budget">Combien coûtent mes réponses ?</a><a class="bouton" href="#/second">Et au second tour ?</a><a class="bouton" href="#/aucun">Aucun ne me convient</a>`.replace("ce qu’ils veulent", retenus.length > 1 ? "ce qu’ils veulent" : "ce que ce candidat veut") : autrement(calcul)}
    <button class="bouton" data-effacer>Recommencer le quiz</button>
    ${flous.length ? `<h2 class="partie">On n’en sait pas assez</h2><p class="repere">Ce que nous avons trouvé va plutôt dans votre sens. Mais leur avis n’est connu que sur moins d’un tiers de vos réponses : impossible de les comparer aux autres.</p><ul>${flous.map((b) => rangFace(b, `Avis connu sur ${comparees(b)} de vos ${couverture(b).sur} réponses : ${bilanCourt(b)}`)).join("")}</ul>` : ""}
    <h2 class="partie">Un candidat vous attire quand même ?</h2>
    <details class="point"><summary><span>Voir les ${candidats.length} candidats<small>Ce que chacun porte ou non de vos idées</small></span></summary><ul class="tous">${candidats.map((c) => { const b = bilans.find((x) => x.id === c.id)!; return rangFace(b, bilanCourt(b)); }).join("")}</ul></details>
    <a class="bouton" href="#/idees/1">Revoir mes réponses</a><a class="bouton" href="#/themes">Changer de sujets</a>
    <a class="credit" href="#/methode">Comment le résultat est calculé</a>
  </section>`;
}

type Poste = { sujet: string; choix: { option: string; texte: string; piece?: string; nom?: string; nature?: string; effet?: number; quoi?: string; source?: string; url?: string }[] };
const communes: Record<string, { nom: string; nature: string; effet: number; url: string }> = mesuresJson;
const postes = (budgetJson as Poste[]).map((p) => ({ ...p, choix: p.choix.map((c) => (c.piece ? { ...c, ...communes[c.piece] } : c)) }));
const pieces = postes.flatMap((p) => p.choix.filter((c) => c.effet).map((c) => ({ ...c, id: `${p.sujet}-${c.option}`, sujet: p.sujet }) as Piece)).sort((a, b) => Math.abs(b.effet) - Math.abs(a.effet));
const DEFICIT = 152.5;
const milliards = (n: number) => Math.abs(n).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function choixQuiz(p: Poste) {
  if (!tranchee(mien.reactions[`sujet:${p.sujet}`])) return undefined;
  const miennes = cochees(mien.reactions[`sujet:${p.sujet}`]).flatMap((o) => p.choix.find((c) => c.option === o) ?? []);
  return miennes.find((c) => c.effet !== undefined) ?? miennes[0];
}
const choixBudget = (p: Poste) => (mien.budget[p.sujet] === undefined ? choixQuiz(p) : p.choix.find((c) => c.option === mien.budget[p.sujet]));
const posteDe = (id: string) => postes.find((p) => p.sujet === id)!;
const posee = (p: Piece) => choixBudget(posteDe(p.sujet))?.option === p.option;
const dansQuiz = (p: Piece) => choixQuiz(posteDe(p.sujet))?.option === p.option;
const montant = (p: Piece) => `${p.effet > 0 ? "+" : "−"}${milliards(p.effet)}`;

function solde() {
  const effet = pieces.filter(posee).reduce((n, p) => n + p.effet, 0);
  return `<p class="total">Déficit : <strong>${milliards(DEFICIT + effet)}</strong> milliards</p>
    <p class="repere"><a href="https://www.insee.fr/fr/statistiques/8988847" target="_blank" rel="noreferrer">${milliards(DEFICIT)} en 2025</a>${Math.abs(effet) < 0.05 ? "" : `. Vos choix ${effet > 0 ? "ajoutent" : "retirent"} ${milliards(effet)}`}</p>`;
}
const sansMontant = () => {
  const muets = postes.flatMap((p) => { const c = choixBudget(p); return c && c.effet === undefined ? [`${sujetDe(p.sujet).titre} (${c.texte.toLowerCase()})`] : []; });
  return muets.length ? `Aucun montant assez sûr pour ces réponses, elles ne sont pas comptées : ${muets.join(", ")}.` : "";
};
const lienSource = (p: Piece) => `<a href="${p.url}" target="_blank" rel="noreferrer">${p.source}</a>`;
const cartePiece = (p: Piece) => `<li class="piece"><button data-piece="${p.id}" aria-pressed="${posee(p)}">${pieceSeule(p)}<span>${p.nom}</span><b>${montant(p)}</b></button><p>${p.quoi === p.nom ? lienSource(p) : `${p.quoi} (${lienSource(p)})`}</p></li>`;

function budget() {
  const [miennes, autres] = [pieces.filter(dansQuiz), pieces.filter((p) => !dansQuiz(p))];
  return `<section class="budget"><a class="remonter" href="#/resultat">‹ ${pret() && parcours(mien).complet ? "Résultat" : "Quiz"}</a><h1>Combien coûtent vos réponses ?</h1>
    <div class="caisse"><div class="solde" aria-live="polite">${solde()}</div><div class="boite">${boite(pieces.filter(posee), DEFICIT)}<div class="bulle" hidden></div></div>
      <p class="legende"><span>1 carré = 1 milliard</span><span><i class="recettes"></i>Recettes</span><span><i class="depenses"></i>Dépenses</span><span><i class="creuse"></i>Creuse le déficit</span></p></div>
    <div class="reserve">${miennes.length ? `<h2>Vos réponses au quiz</h2><ul>${miennes.map(cartePiece).join("")}</ul>` : ""}<h2>${miennes.length ? "D’autres mesures à essayer" : "Glissez ou touchez une mesure"}</h2><ul>${autres.map(cartePiece).join("")}</ul>
      <p class="repere muettes">${sansMontant()}</p><p class="repere">Ce sont des ordres de grandeur. Vos réponses au quiz ne changent pas.</p></div>
    <div class="fixe"><a class="bouton plein" href="#/memes">Qui fait les mêmes choix ?</a></div></section>`;
}

const cubes = (ou: ParentNode) => new Map([...ou.querySelectorAll("[data-cubes]")].flatMap((g) => [...g.querySelectorAll("rect")].map((r, i) => [`${(g as SVGElement).dataset.cubes}:${i}`, r] as const)));

function basculer(id: string) {
  const p = pieces.find((x) => x.id === id)!;
  const cadre = racine.querySelector<HTMLElement>(".boite")!;
  const avant = new Map([...cubes(racine.querySelector(".reserve")!), ...cubes(cadre)].map(([k, r]) => [k, r.getBoundingClientRect()]));
  if (!posee(p)) mien.budget[p.sujet] = p.option;
  else if (dansQuiz(p)) mien.budget[p.sujet] = "";
  else delete mien.budget[p.sujet];
  enregistrer();
  decrire();
  cadre.querySelector("svg")!.outerHTML = boite(pieces.filter(posee), DEFICIT);
  racine.querySelector(".solde")!.innerHTML = insecables(solde());
  racine.querySelector(".muettes")!.innerHTML = insecables(sansMontant());
  racine.querySelectorAll<HTMLElement>("[data-piece]").forEach((b) => b.setAttribute("aria-pressed", String(posee(pieces.find((x) => x.id === b.dataset.piece)!))));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const [k, r] of cubes(cadre)) {
    const [de, vers] = [avant.get(k), r.getBoundingClientRect()];
    if (!de || (Math.abs(de.x - vers.x) < 1 && Math.abs(de.y - vers.y) < 1)) continue;
    const echelle = 10 / vers.width;
    r.animate([{ transform: `translate(${(de.x - vers.x) * echelle}px, ${(de.y - vers.y) * echelle}px)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
}

function decrire(id?: string) {
  const cadre = racine.querySelector<HTMLElement>(".boite")!, bulle = cadre.querySelector<HTMLElement>(".bulle")!;
  cadre.querySelectorAll<SVGElement>("[data-cubes]").forEach((g) => g.classList.toggle("vif", g.dataset.cubes === id));
  bulle.hidden = !id;
  if (!id) return;
  const p = pieces.find((x) => x.id === id)!;
  bulle.innerHTML = insecables(`<span>${p.nom}<b>${p.nature === "recettes" ? "Recettes" : "Dépenses"}, déficit ${montant(p)}</b></span><button data-retirer="${id}" aria-label="Retirer : ${p.nom}">✕</button>`);
  const [c, g] = [cadre.getBoundingClientRect(), cadre.querySelector(`[data-cubes="${id}"]`)!.getBoundingClientRect()];
  bulle.style.left = `${Math.max(0, Math.min(c.width - bulle.offsetWidth, g.x + g.width / 2 - c.x - bulle.offsetWidth / 2))}px`;
  bulle.style.top = `${g.bottom - c.y + 6}px`;
}

let vol: { id: string; x: number; y: number; ombre?: SVGElement } | undefined;
let vientDeGlisser = false;
document.addEventListener("pointerdown", (e) => {
  const b = (e.target as Element).closest<HTMLElement>("[data-piece]");
  vientDeGlisser = false;
  if (!b || e.button || b.getAttribute("aria-pressed") === "true" || (e.pointerType !== "mouse" && !(e.target as Element).closest(".forme"))) return;
  vol = { id: b.dataset.piece!, x: e.clientX, y: e.clientY };
});
document.addEventListener("pointermove", (e) => {
  if (!vol) return;
  if (!vol.ombre) {
    if (Math.hypot(e.clientX - vol.x, e.clientY - vol.y) < 6) return;
    vol.ombre = racine.querySelector(`[data-piece="${vol.id}"] .forme`)!.cloneNode(true) as SVGElement;
    vol.ombre.classList.add("vole");
    document.body.append(vol.ombre);
    decrire();
  }
  vol.ombre.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
  const cadre = racine.querySelector(".boite")!;
  cadre.classList.toggle("vise", cadre.contains(document.elementFromPoint(e.clientX, e.clientY)));
});
const lacher = (e: PointerEvent) => {
  const [v, cadre] = [vol, racine.querySelector(".boite")];
  vol = undefined;
  if (!v?.ombre) return;
  v.ombre.remove();
  vientDeGlisser = true;
  const dedans = cadre?.classList.contains("vise");
  cadre?.classList.remove("vise");
  if (dedans && e.type === "pointerup") basculer(v.id);
};
document.addEventListener("pointerup", lacher);
document.addEventListener("pointercancel", lacher);
document.addEventListener("click", (e) => {
  const cible = e.target as Element;
  if (racine.querySelector(".boite") && !cible.closest(".bulle, [data-piece]")) decrire(cible.closest<SVGElement>(".boite [data-cubes]")?.dataset.cubes);
});
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse" || vol) return;
  const g = (e.target as Element).closest<SVGElement>(".boite [data-cubes]");
  if (g) decrire(g.dataset.cubes);
});

const MEMES = 6;
function memes() {
  const pris = postes.flatMap((p) => { const c = choixBudget(p); return c ? [{ id: p.sujet, option: c.option }] : []; });
  const reactions = Object.fromEntries(pris.map(({ id, option }) => [`sujet:${id}`, option]));
  const bilans = classer(pris.map(({ id }): Etape => ({ phase: "choisi", type: "sujet", id })), { ...mien, themes: [], reactions });
  const connus = bilans.filter((b) => connu(b) && comparees(b));
  const flous = bilans.filter((b) => !connus.includes(b));
  if (!pris.length) return budget();
  return `<section class="etroit resultat"><a class="remonter" href="#/budget">‹ Votre budget</a><h1>Qui fait les mêmes choix ?</h1>
    <p class="repere">Sur vos ${prononcer(pris.length, "choix", "choix")} de budget, du plus proche au plus éloigné. Nous comparons les choix, pas les montants : les programmes ne sont pas tous chiffrés.</p>
    ${connus.slice(0, MEMES).map((b) => carte(b, reactions)).join("")}
    ${connus.length > MEMES ? `<details class="point"><summary><span>${prononcer(connus.length - MEMES, "autre candidat", "autres candidats")}</span></summary>${connus.slice(MEMES).map((b) => carte(b, reactions)).join("")}</details>` : ""}
    ${flous.length ? `<h2 class="partie">On n’en sait pas assez</h2><p class="repere">Avis connu sur moins d’un tiers de vos choix : ${new Intl.ListFormat("fr").format(flous.map((b) => nomDe(b.id)))}.</p>` : ""}</section>`;
}

function face(id: string) {
  const c = candidats.find((x) => x.id === id);
  if (!c || !pret() || !parcours(mien).complet) return resultat();
  const { bilans, reactions } = calculer();
  const b = bilans.find((x) => x.id === id)!;
  const siennes = pharesDe(id);
  return `<section class="etroit resultat fiche">
    <header>${portrait(c)}<div><h1>${nomComplet(c)}</h1><p>${c.parti}</p></div></header>
    <p class="phrase">${phrase(b)}${comparees(b) ? barre(b) : ""}<small>Comparé sur ${comparees(b)} de vos ${couverture(b).sur} réponses</small>${signaux(b, reactions)}</p>
    <div>${rangees(b, reactions)}</div>
    <h2 class="partie">Ses mesures phares</h2>
    ${siennes.length ? `<div>${siennes.map(({ m, x }) => { const r = reactions[`mesure:${m.id}`]; return `<details class="point"><summary><span>${m.texte}<small>${m.objectif ? "Objectif sans choix précis : ne compte pas" : r && mots[r] ? `Vous : ${mots[r]}` : m.cout}</small></span></summary>${r && mots[r] ? `<p class="face"><span>${m.cout}</span></p>` : ""}${extrait(x)}${portee(m, id)}</details>`; }).join("")}</div>` : `<p class="vide">Aucune mesure phare trouvée.</p>`}
    <a class="bouton" href="#/candidat/${c.id}">Toutes ses positions</a><a class="credit" href="#/resultat">Revenir au résultat</a></section>`;
}

const prises = (c: Candidat) => positions.filter((p) => p.candidat === c.id && compte(p)).length;
const publie = { "Complet": "Programme publié en entier.", "En construction": "Programme publié au fur et à mesure, pas encore terminé.", "Partiel": "Quelques mesures publiées, pas de programme complet.", "Aucun trouvé": "Aucun programme trouvé." };

const boutonCompte = (depuis = "", texte = "Ce qui compte pour moi") => `<a class="bouton choisir" href="#/mes-sujets${depuis && `/${depuis}`}">${icone("compte")}${texte}</a>`;

const promis = (id: string) => signatures.annonces.find((a) => a.candidat === id)?.nombre ?? 0;
function promises(id: string) {
  if (!promis(id)) return "";
  const texte = signatures.annonces.find((a) => a.candidat === id)!.texte.replace(/ promesses$/, " signatures promises").replace(/ promesse$/, " signature promise");
  return `<small class="parrains">${texte}<progress max="${SIGNATURES}" value="${promis(id)}" aria-hidden="true"></progress></small>`;
}

const auHasard = melanger(candidats);
const alphabetique = [...candidats].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
const tris: Record<string, { nom: string; liste: Candidat[] }> = {
  hasard: { nom: "Au hasard", liste: auHasard },
  alphabet: { nom: "Alphabétique", liste: alphabetique },
  signatures: { nom: "Signatures", liste: [...alphabetique].sort((a, b) => promis(b.id) - promis(a.id)) },
};
let tri = "hasard";

function trier(choix: string) {
  tri = choix;
  racine.querySelectorAll<HTMLElement>("[data-tri]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tri === tri)));
  racine.querySelector(".candidats")!.append(...tris[tri].liste.map((c) => racine.querySelector(`[data-qui="${c.id}"]`)!));
}

function liste() {
  return `<section><h1>Candidats</h1><p class="repere">Liste provisoire, avant la liste officielle de mars. Les signatures sont celles que chaque camp annonce, sur les ${SIGNATURES} nécessaires : rien n’est encore validé. Sans mention, aucun chiffre trouvé. À droite, le nombre de sujets sur lesquels une position claire a été trouvée.</p>
    <div class="actions">${boutonCompte()}<a class="bouton choisir" href="#/chiffres">${icone("chiffres")}Les candidats en quelques chiffres</a><a class="bouton choisir" href="#/signatures">${icone("signature")}Les 500 signatures</a></div>
    <div class="tris" role="group" aria-label="Trier les candidats"><span>Trier</span>${Object.entries(tris).map(([id, { nom }]) => `<button data-tri="${id}" aria-pressed="${id === tri}">${nom}</button>`).join("")}</div>
    <ul class="candidats">${tris[tri].liste.map((c) => `<li data-qui="${c.id}"><a class="ligne haute" href="#/candidat/${c.id}">${portrait(c)}<span class="qui"><span>${nomComplet(c)}<small>${c.parti}</small></span>${promises(c.id)}</span><i>${prononcer(prises(c), "position", "positions")}</i><b>›</b></a></li>`).join("")}</ul>
    <a class="credit-photo" href="#/credits">Crédits photo</a>
  </section>`;
}

const noms = (ids: string[]) => new Intl.ListFormat("fr").format(ids.map((id) => nomComplet(candidats.find((c) => c.id === id)!)));

function methode() {
  const comptees = positions.filter(compte).length;
  const parties = [
    ["Ce que fait cette page", `Vous choisissez 2 ou 3 sujets, vous répondez à des questions sans savoir qui pense quoi, puis vous voyez les candidats les plus proches et ce qu’ils veulent faire. Le site ne dit pas pour qui voter. Le quiz n’utilise ni sondage ni chance de gagner. Seule la page « Et au second tour ? » se sert d’un sondage, pour choisir les candidats à comparer deux à deux : ceux qui atteignent ${finalistes.seuil} % dans au moins une de ses listes.`],
    ["Le parcours", `D’abord toutes les questions de vos sujets. Quand des candidats donnent la même réponse avec des versions différentes, on vous demande laquelle. Puis ${COURSE_MINIMUM} à ${COURSE_MAXIMUM} questions hors de vos sujets. Elles dépendent de vos réponses : à chaque fois, celle qui sépare le mieux les ${EN_COURSE} candidats les plus proches de vous à ce moment-là. Deux personnes ne voient donc pas les mêmes.`],
    ["Le calcul", `Même réponse que le candidat : +1. Réponse opposée : −1. Réponse proche, ou autre version de la même réponse : 0. Sur ${enLettres[sujets.filter((s) => s.plusieurs).length]} questions, vous pouvez cocher plusieurs réponses, et un candidat peut en défendre plusieurs : le point est alors partagé. Deux réponses cochées, une seule en commun : 0,5. Les mêmes réponses exactement : 1. « Sans avis » et position non trouvée ne comptent pas. Vos sujets pèsent 2, les autres 1. « Ça compte double » multiplie ce poids par deux : aucune étude trouvée ne montre que cela rend le résultat plus juste, c’est votre choix. La somme est divisée par le total des poids plus 4 : avec peu de réponses comparées, un candidat ne peut pas avoir un score très haut.`],
    ["Qui apparaît", `Les 3 meilleurs scores positifs, avec au moins deux accords. Les ex aequo sont tous montrés, dans un ordre tiré au sort. Tous les autres candidats restent accessibles en bas du résultat.`],
    ["On n’en sait pas assez", `Certains candidats ont publié très peu. Si leur avis est connu sur moins d’un tiers de vos réponses, ils ne sont pas classés avec les autres : deux ou trois accords ne disent rien du reste. Ils sont montrés à part, avec le nombre de réponses comparées. Le tiers est notre choix. À la moitié, des candidats qui se sont exprimés sur beaucoup de sujets disparaîtraient trop souvent.`],
    ["Départager", `Vous voyez ensuite les mesures que ces candidats mettent eux-mêmes en avant, avec leur nom : ${MESURES_CHACUN} au plus par candidat, le même nombre pour chacun quand c’est possible, vos sujets d’abord. « Pour » vaut 1, « contre » −1, « décisif » 2, « inacceptable » −2, « sans avis » 0. La moyenne d’un candidat, divisée par deux, s’ajoute à son score du quiz. Ces avis pèsent donc lourd : ils peuvent changer l’ordre, jamais la liste. Si l’écart avec le premier est inférieur à ${String(ECART_NET).replace(".", ",")}, le site dit que vous hésitez.`],
    ["Combien coûtent vos réponses", `Le point de départ est le déficit de 2025, 152,5 milliards d’euros. Chaque montant est celui d’une mesure précise, avec sa source, pas celui de votre réponse en général : « plus tard » pour la retraite compte le passage à 65 ans. Plusieurs montants viennent de ceux qui défendent la mesure : leur nom est écrit. Les années diffèrent, et les gens réagissent aux mesures : le total n’est qu’un ordre de grandeur. Sans montant trouvé, le choix n’est pas compté. Cet écran ne change ni vos réponses au quiz ni votre liste.`],
    ["Si personne ne vous convient", `Le site montre qui défend vos réponses sujet par sujet, les candidats les plus éloignés de vous, et ce que change un vote blanc. Il ne fixe pas de score sous lequel il faudrait voter blanc : aucune étude ne permet de le faire.`],
    ["Décisif, inacceptable", `« Décisif » compte deux fois plus que « pour », « inacceptable » deux fois plus que « contre ». Ces mots n’écartent personne : le résultat les met en avant.`],
    ["Les mesures qui ne comptent pas", `Certaines mesures ne disent qu’un but que presque tout le monde partage, sans acte, règle, montant ni interdiction. Elles ne sont pas posées et ne comptent pas. Elles se lisent sur la page du candidat. Deux lecteurs sans nom doivent être d’accord pour écarter une mesure ; sinon elle compte. Une mesure irréaliste mais tranchée compte aussi. ${mesures.filter((m) => m.objectif).length} mesures sur ${mesures.length} sont écartées.`],
    ["Ce que nous ne savons pas", `Aucune étude ne teste ce parcours. Nous l’avons essayé avec 900 profils simulés par cas, pas avec de vraies personnes. Une personne qui pense comme un candidat, avec des sujets au hasard, est comparée aux autres sur 11 réponses en moyenne. Elle retrouve ce candidat dans sa liste 66 fois sur 100, et sous « On n’en sait pas assez » 12 fois. Pour la plupart des candidats qui ont publié beaucoup, c’est plus de 95 fois sur 100. Avec des réponses au hasard, le résultat montre quand même quelqu’un 99 fois sur 100 : trois noms ne prouvent pas une vraie proximité.`],
    ["Les candidats difficiles à voir", `Un candidat qui a pris peu de positions claires sur nos sujets n’entre jamais, ou presque, dans la liste. C’est le cas de ${noms(["bertrand", "egger", "legrand", "markovic", "mathieu", "mlekuz", "platret", "riner"])}. ${noms(["arthaud", "batho", "durif"])} y entrent rarement. Vous pouvez les choisir en bas du résultat.`],
    ["Le relevé", `Programmes lus le 25 décembre 2026. Pour ${candidats.filter((c) => c.statut === "Aucun trouvé").length} candidats sur ${candidats.length}, aucun programme 2027 trouvé à cette date.`],
    ["Les questions", `Chaque question porte sur un sens : plus, moins ou comme aujourd’hui. Un sujet entre si au moins 5 candidats prennent position, dans leur programme ou leurs déclarations de campagne, et si au moins deux réponses différentes sont défendues. Six sujets au plus par thème. Un thème réduit à une question en prend une deuxième dès 4 positions. Le nom et le parti n’entrent pas dans le choix. Ce seuil a été abaissé de 8 à 5 le 25 décembre 2026, quand les questions sont passées des montants aux directions.`],
    ["Les sujets écartés", `Les peines minimales, les groupes de niveau au collège ou l’indexation des salaires : trop peu de positions assez précises, ou une seule réponse défendue.`],
    ["Les positions", `Le programme 2027 passe d’abord. À défaut, un texte signé, un discours ou une interview du candidat compte aussi, s’il date de 2026 et si la phrase est explicite. Pour Israël et l’aide aux pays pauvres, nous sommes remontés à janvier 2025 : la date est écrite sous chaque phrase. L’origine est écrite partout. Une déclaration n’écarte le programme que si elle est plus récente et le contredit clairement. Les textes du parti seul et les anciens programmes ne comptent pas. « Pas de position trouvée » veut dire cherché et non trouvé au 25 décembre 2026. Cela ne vaut ni accord ni désaccord. ${positions.length} citations affichées, ${comptees} comptées.`],
    ["Les mesures phares", `Les cinq premières mesures que chaque candidat met lui-même en avant : sa liste de priorités, sinon l’accueil de son site, son tract ou son discours de lancement. Elles sont reformulées sans son nom. Quand une mesure correspond à un de nos sujets, nous avons cherché qui d’autre la porte. Pour les autres mesures, cette recherche n’est pas faite : d’autres candidats peuvent les défendre aussi.`],
    ["Le contrôle", `Les hésitations de l’oral, comme « euh » ou un petit mot répété, sont retirées des citations. Un programme informatique retrouve chaque citation dans le texte d’origine. Deux intelligences artificielles classent ensuite chaque citation sans voir le nom du candidat. Elles divergent sur ${controle.ecarts} citations sur ${controle.lues}. Une troisième a tranché en relisant le texte. Les 152 phrases d’abord jugées pas assez claires ont été relues une seconde fois de la même façon, car la première consigne était trop stricte : 64 comptent maintenant. Aucune relecture humaine complète n’a encore eu lieu.`],
    ["Les corrections", `Un classement change si un texte du candidat le justifie. Il n’existe pas encore d’adresse pour signaler une erreur.`],
    ["Vos réponses", `Elles restent sur cet appareil. Ni compte, ni envoi, ni mesure d’audience. Aucun total de réponses n’est publié. Le sens des réponses est tiré au sort une fois par appareil.`],
  ];
  return `<section class="etroit methode"><h1>Méthode et limites</h1>${parties.map(([titre, texte]) => `<h2>${titre}</h2><p>${texte}</p>`).join("")}
    <h2>Réponses proches</h2>${sujets.map((s) => `<details class="point"><summary><span>${s.titre}</span></summary>${s.proches.length ? `<ul>${s.proches.map(([a, b]) => `<li>${nommer(s, a)} <b>et</b> ${nommer(s, b)}</li>`).join("")}</ul>` : "<p>Aucune</p>"}</details>`).join("")}</section>`;
}

function credits() {
  return `<section class="etroit"><h1>Crédits photo</h1><p class="repere">Photos recadrées et passées en deux tons. Chaque version garde la licence de l’original.</p>
    <ul class="credits">${candidats.filter((c) => portraits[c.id]).map((c) => {
      const p = portraits[c.id];
      return `<li><a href="${p.page}" target="_blank" rel="noreferrer">${nomComplet(c)}</a>, ${p.annee} : ${p.auteur}, <a href="${licence(p.licence)}" target="_blank" rel="noreferrer">${p.licence}</a></li>`;
    }).join("")}</ul></section>`;
}

const REPARTITION_MINIMUM = 8;

function repartir(s: Sujet) {
  const prises = positions.filter((p) => p.sujet === s.id && compte(p));
  const parts = s.options.map((o) => ({ o, qui: prises.filter((p) => reponses(p).includes(o.id)).map((p) => candidats.find((c) => c.id === p.candidat)!) }));
  const tete = [...parts].sort((a, b) => b.qui.length - a.qui.length)[0];
  return { s, parts, tete, total: prises.length, part: tete.qui.length / prises.length };
}

function chiffres() {
  const tout = sujets.map(repartir);
  const assez = tout.filter((r) => r.total >= REPARTITION_MINIMUM);
  const parPart = [...assez].sort((a, b) => b.part - a.part || b.total - a.total);
  const inchange = tout.filter((r) => r.parts.some(({ o, qui }) => (o.id === "actuel" || o.id === "rien") && !qui.length));
  const seuls = assez.flatMap((r) => r.parts.filter(({ qui }) => qui.length === 1).map(({ o, qui }) => ({ r, o, c: qui[0] })));
  const tuile = (s: Sujet) => `<span class="tuile" data-teinte="${s.theme}">${icone(s.theme)}</span>`;
  const rang = (s: Sujet, texte: string, droite: string) => `<li><a class="ligne haute" href="#/sujet/${s.id}">${tuile(s)}<span>${s.question}<strong>${texte}</strong></span><i>${droite}</i><b>›</b></a></li>`;
  const bloc = (titre: string, note: string, lignes: string[]) => lignes.length ? `<section class="theme"><div><h2>${titre}</h2><p class="repere">${note}</p></div><ul>${lignes.join("")}</ul></section>` : "";
  return `<section class="chiffres"><h1>Les candidats en quelques chiffres</h1>
    <p class="repere">Seuls comptent les candidats dont une position claire a été trouvée au 25 décembre 2026. Les autres n’ont peut-être rien dit, ou rien d’assez précis.</p>
    ${bloc("Ce qui les rassemble", `Au moins 3 candidats sur 4 donnent la même réponse, sur les sujets où ${REPARTITION_MINIMUM} ou plus se prononcent.${assez.some((r) => r.part === 1) ? "" : " Ils ne sont tous d’accord sur aucun."}`, parPart.filter((r) => r.part >= 0.75).map((r) => rang(r.s, r.tete.o.texte, `<em>${r.tete.qui.length}</em> sur ${r.total}`)))}
    ${bloc("Ce qui les divise le plus", "Aucune réponse ne réunit la moitié des candidats.", parPart.filter((r) => r.part < 0.5).reverse().map((r) => `<li><a class="ligne haute" href="#/sujet/${r.s.id}">${tuile(r.s)}<span>${r.s.question}${r.parts.filter(({ qui }) => qui.length).map(({ o, qui }) => `<small class="camp-chiffre"><em>${qui.length}</em>${o.texte}</small>`).join("")}</span><b>›</b></a></li>`))}
    ${bloc("Seul à le défendre", `Une réponse portée par un seul candidat, quand ${REPARTITION_MINIMUM} ou plus se prononcent.`, seuls.map(({ r, o, c }) => `<li><a class="ligne haute" href="#/sujet/${r.s.id}">${portrait(c)}<span>${nomComplet(c)}<small>${r.s.question}</small><strong>${o.texte}</strong></span><i><em>1</em> sur ${r.total}</i><b>›</b></a></li>`))}
    ${bloc("Personne pour ne rien changer", `Sur ${inchange.length} des ${sujets.length} sujets, aucun candidat relevé ne propose de garder la règle actuelle.`, [`<li class="etiquettes">${inchange.map((r) => `<a href="#/sujet/${r.s.id}">${r.s.titre}</a>`).join("")}</li>`])}
    ${bloc("Ce dont ils parlent le moins", `Nombre de candidats, sur ${candidats.length}, avec une position claire.`, [...tout].sort((a, b) => a.total - b.total).slice(0, 5).map((r) => `<li><a class="ligne" href="#/sujet/${r.s.id}">${tuile(r.s)}<span>${r.s.titre}</span><i><em>${r.total}</em> sur ${candidats.length}</i><b>›</b></a></li>`))}
  </section>`;
}

function listeSignatures() {
  const { annonces, validees2022, lu } = signatures;
  const passe = (id: string) => validees2022[id] ? `<small>En 2022 : ${validees2022[id]} validées</small>` : "";
  const rang = (id: string, corps: string) => { const c = candidats.find((x) => x.id === id)!; return `<li class="signataire"><a href="#/candidat/${id}">${portrait(c)}</a><div><a href="#/candidat/${id}">${nomComplet(c)}</a>${corps}${passe(id)}</div></li>`; };
  const annonce = (a: Annonce) => rang(a.candidat, `<strong>${a.texte}</strong>${a.nombre ? `<progress max="${SIGNATURES}" value="${a.nombre}" aria-hidden="true"></progress>` : ""}<a class="source" href="${a.url}" target="_blank" rel="noreferrer"><span>${a.source}<small>${a.date}</small></span></a>`);
  const muets = candidats.filter((c) => !annonces.some((a) => a.candidat === c.id));
  const bloc = (titre: string, note: string, lignes: string[]) => `<section class="theme"><div><h2>${titre}</h2><p class="repere">${note}</p></div><ul>${lignes.join("")}</ul></section>`;
  return `<section class="chiffres"><h1>Où en sont les 500 signatures ?</h1>
    <p class="repere">Pour être candidat, il faut la signature de 500 élus, d’au moins 30 départements ou collectivités d’outre-mer. <strong>Aucune n’est encore validée, pour personne</strong> : la collecte officielle commence fin janvier 2027, <a class="lien" href="https://www.elysee.fr/emmanuel-macron/2026/12/23/communique-de-presse-1" target="_blank" rel="noreferrer">selon l’Élysée</a>. En attendant, il n’y a que des promesses, annoncées par les candidats et que personne ne peut vérifier.</p>
    ${bloc("Un chiffre annoncé", `Le plus récent trouvé au ${lu}. Les dates vont de septembre à décembre : ce n’est pas un classement.`, annonces.filter((a) => a.nombre).map(annonce))}
    ${bloc("Ils en parlent, sans chiffre", "Leur dernière déclaration trouvée.", annonces.filter((a) => !a.nombre).map(annonce))}
    ${bloc("Aucun chiffre trouvé", "Cela ne veut pas dire aucune promesse. Les partis qui ont beaucoup d’élus en parlent peu.", muets.map((c) => rang(c.id, "")))}
    <p class="repere">Signatures de 2022 : <a class="lien" href="https://presidentielle2022.conseil-constitutionnel.fr/les-parrainages/tous-les-parrainages.html" target="_blank" rel="noreferrer">Conseil constitutionnel</a>, liste définitive du 7 mars 2022.</p>
  </section>`;
}

function choisirIdees(depuis: string) {
  const c = candidats.find((x) => x.id === depuis);
  return `<section class="etroit suivis"><h1>Ce qui compte pour vous</h1><p class="repere">Les mesures liées passent en tête sur la page de chaque candidat, qu’il soit pour ou contre.${!suivis && mien.themes.length ? " Pour l’instant, ce sont les thèmes de votre quiz." : ""}</p>
    <div class="themes">${grandesIdees.map((i) => `<button data-suivre="${i.id}"><span class="tuile" data-teinte="${i.teinte}">${icone(i.icone)}</span>${i.titre}</button>`).join("")}</div>
    <div class="fixe suite"><a class="bouton plein" href="#/${c ? `candidat/${c.id}` : "candidats"}">${c ? `Voir ${nomComplet(c)}` : "Voir les candidats"}</a></div></section>`;
}

function cocher() {
  racine.querySelectorAll<HTMLElement>("[data-suivre]").forEach((b) => b.setAttribute("aria-pressed", String(!!suivis?.includes(b.dataset.suivre!))));
  racine.querySelector(".suite")?.toggleAttribute("data-attente", !mesIdees().length);
}

function cocherReponse(bouton: HTMLElement) {
  const quiz = bouton.closest<HTMLElement>("[data-etape]")!;
  const seule = (b: HTMLElement) => sujetDe(quiz.dataset.etape!.split(":")[1]).options.find((o) => o.id === b.dataset.coche)!.seule;
  const boutons = [...quiz.querySelectorAll<HTMLElement>("[data-coche]")];
  const met = bouton.getAttribute("aria-pressed") !== "true";
  if (met) boutons.filter((b) => seule(b) || seule(bouton)).forEach((b) => b.setAttribute("aria-pressed", "false"));
  bouton.setAttribute("aria-pressed", String(met));
  valider();
}

function valider() {
  const suite = racine.querySelector<HTMLElement>(".plusieurs .pied button");
  if (!suite) return;
  const choix = [...racine.querySelectorAll<HTMLElement>('[data-coche][aria-pressed="true"]')].map((b) => b.dataset.coche);
  suite.dataset.reaction = choix.join("+") || "sans";
  suite.textContent = choix.length ? "Continuer" : "Sans avis";
  suite.classList.toggle("pret", choix.length > 0);
}

function suivre(id: string) {
  suivis = suivis?.includes(id) ? suivis.filter((i) => i !== id) : [...(suivis ?? []), id];
  garder(CLE_SUIVIS, JSON.stringify(suivis));
  cocher();
}

const essentiel = (titre: string, points: { texte: string; cout?: string; theme?: Theme; p: Parameters<typeof extrait>[0] }[]) => points.length
  ? `<section class="essentiel">${titre ? `<h2>${titre}</h2>` : ""}<ul>${points.map(({ texte, cout, theme, p }) => `<li><details data-teinte="${theme ?? ""}"><summary>${icone(theme ?? "refus")}<span>${texte}</span></summary>${cout ? `<p class="repere">${cout}</p>` : ""}${extrait(p)}</details></li>`).join("")}</ul></section>`
  : "";

function fiche(id: string) {
  const c = candidats.find((x) => x.id === id);
  if (!c) return liste();
  const idees = mesIdees();
  const choisis = sujets.filter((s) => idees.some((i) => i.sujets.includes(s.id)));
  const sans = sujets.filter((s) => !trouver(c.id, s.id));
  const siennes = pharesDe(c.id);
  const liee = (m: Mesure, i = idees) => i.some((x) => x.mesures.includes(m.id) || (m.sujet && x.sujets.includes(m.sujet)));
  const enTete = siennes.filter(({ m }) => liee(m));
  const phares = (lesquelles: typeof siennes) => lesquelles.map(({ m, x }) => ({ texte: m.texte, cout: m.cout === "Aucun coût donné" ? undefined : m.cout, theme: m.theme, p: x }));
  const cartes = (lesquels: Sujet[]) => lesquels.flatMap((s) => {
    const p = trouver(c.id, s.id);
    return p ? [{ texte: `<small>${s.titre}</small>${p.option ? nommer(s, reponses(p).join("+")) : p.nonCompte?.startsWith("Ne correspond") ? "Ne répond pas à notre question" : p.nonCompte}`, cout: p.option ? p.detail : `Notre question : ${s.question}`, theme: s.theme, p }] : [];
  });
  const autres = cartes(themes.flatMap((t) => sujets.filter((s) => s.theme === t.id && !choisis.includes(s))));
  const premieres = [...phares(enTete), ...cartes(choisis.filter((s) => !enTete.some(({ m }) => m.sujet === s.id))).sort((a, b) => Number(!a.p.option) - Number(!b.p.option))];
  const muettes = idees.filter((i) => !siennes.some(({ m }) => liee(m, [i])) && !i.sujets.some((s) => trouver(c.id, s)));
  return `<section class="fiche">
    <header>${portrait(c)}<div><h1>${nomComplet(c)}</h1><p>${c.parti}</p></div>
      ${c.programme ? `<a class="bouton" href="${c.programme}" target="_blank" rel="noreferrer">Lire le programme</a>` : ""}</header>
    <p class="repere">${c.note ?? publie[c.statut]} Nous avons trouvé une position claire sur ${prises(c)} des ${sujets.length} sujets du site.</p>
    <a class="credit signatures-fiche" href="#/signatures">500 signatures : <strong>${signatures.annonces.find((a) => a.candidat === c.id)?.texte ?? "aucun chiffre trouvé"}</strong> ›</a>
    ${idees.length
      ? `<div class="mes-sujets">${essentiel("Ce qui compte pour vous", premieres) || `<section class="essentiel"><h2>Ce qui compte pour vous</h2></section>`}
        ${muettes.length ? `<p class="repere">Rien trouvé sur : ${muettes.map((i) => i.titre).join(", ")}</p>` : ""}${boutonCompte(c.id, "Changer")}</div>`
      : boutonCompte(c.id)}
    ${essentiel(enTete.length ? "Ses autres mesures phares" : "Ses mesures phares", phares(siennes.filter((x) => !enTete.includes(x))))}
    ${essentiel("Ses refus", oppositions.filter((o) => o.candidat === c.id).map((o) => ({ texte: o.texte, p: o })))}
    ${essentiel(choisis.length ? "Ses positions sur les autres sujets" : "Ses positions", autres)}
    ${sans.length ? `<section class="theme manque"><h2>Pas de position trouvée</h2><ul>${sans.map((s) => `<li><a href="#/sujet/${s.id}">${s.titre}</a></li>`).join("")}</ul></section>` : ""}
    ${portraits[c.id] ? `<a class="credit-photo" href="#/credits">Crédit photo</a>` : ""}
  </section>`;
}

const nombreEnTete = (p: Position) => p.detail?.match(/^(\d+(?: \d{3})*(?:,\d+)?)\s+(\S+)/);

function parMesure(a: { c: Candidat; p: Position }, b: { c: Candidat; p: Position }) {
  const [x, y] = [nombreEnTete(a.p), nombreEnTete(b.p)];
  if (x && y) return x[2].localeCompare(y[2], "fr") || parseFloat(x[1].replace(/ /g, "").replace(",", ".")) - parseFloat(y[1].replace(/ /g, "").replace(",", ".")) || a.c.nom.localeCompare(b.c.nom, "fr");
  return Number(!x) - Number(!y) || Number(!a.p.detail) - Number(!b.p.detail) || a.c.nom.localeCompare(b.c.nom, "fr");
}

const presence = (s: Sujet) => candidats.filter((c) => trouver(c.id, s.id)).length;
const portees = (s: Sujet) => mesures.filter((m) => m.sujet === s.id).length;
const parPresence = [...sujets].sort((a, b) => presence(b) - presence(a) || portees(b) - portees(a) || a.titre.localeCompare(b.titre, "fr"));
const MARGE_PUCES = 20;
const natures = { mesure: "Ce qu’on a observé", projection: "Ce que prévoient les calculs", ecart: "Ce qui contredit", choix: "Ce qui relève d’un choix" };

function sujet(id: string) {
  const s = sujets.find((x) => x.id === id) ?? sujets[0];
  const tous = candidats.flatMap((c) => { const p = trouver(c.id, s.id); return p ? [{ c, p }] : []; });
  const colonne = (titre: string, dedans: typeof tous) => `<section class="camp"><h2>${titre}<i>${dedans.length || ""}</i></h2><div>
    ${dedans.length ? dedans.sort(parMesure).map(({ c, p }) => `<details><summary>${portrait(c)}<span>${nomComplet(c)}${p.detail && compte(p) ? `<strong>${p.detail}</strong>` : ""}</span></summary>${extrait(p)}</details>`).join("") : `<p class="vide">Aucun candidat</p>`}</div></section>`;
  const flous = tous.filter(({ p }) => !compte(p));
  const sans = candidats.filter((c) => !trouver(c.id, s.id));
  const travaux = (Object.keys(natures) as (keyof typeof natures)[]).flatMap((b) => {
    const bloc = etudes.filter((e) => e.sujet === s.id && e.bloc === b);
    return bloc.length ? [{ b, bloc }] : [];
  });
  return `<section class="sujet">
    <nav class="puces">${parPresence.filter((x) => x.theme === s.theme).map((x) => `<a href="#/sujet/${x.id}" ${x.id === s.id ? 'aria-current="page"' : ""}>${x.titre}</a>`).join("")}</nav>
    <header data-teinte="${s.theme}">${icone(s.theme)}<div><h1>${s.question}</h1>
    ${s.repere ? `<a class="repere" href="${s.repere.url}" target="_blank" rel="noreferrer">${s.repere.texte}<small>${s.repere.source}</small></a>` : ""}</div></header>
    <div class="camps">${s.options.map((o) => colonne(o.texte, tous.filter(({ p }) => compte(p) && reponses(p).includes(o.id)))).join("")}</div>
    ${flous.length ? `<section class="theme"><h2>Phrases non comptées</h2><div class="flous">${flous.map(({ c, p }) => `<details><summary>${portrait(c)}<span>${nomComplet(c)}</span></summary>${citation(p)}</details>`).join("")}</div></section>` : ""}
    ${sans.length ? `<section class="theme manque"><h2>Pas de position trouvée</h2><ul>${sans.map((c) => `<li><a href="#/candidat/${c.id}">${nomComplet(c)}</a></li>`).join("")}</ul></section>` : ""}
    ${travaux.length ? `<h2 class="partie">Ce que disent les études</h2>${travaux.map(({ b, bloc }) => `<section class="theme"><h2>${natures[b]}</h2><div>${bloc.map(articleEtude).join("")}</div></section>`).join("")}` : ""}
  </section>`;
}

const simplifier = (texte: string) => texte.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'").toLowerCase();
const index = sujets.map((s) => ({ s, texte: simplifier([s.titre, s.question, motsCles[s.id], ...s.options.map((o) => o.texte), ...grandesIdees.filter((i) => i.sujets.includes(s.id)).map((i) => i.titre)].join(" ")) }));
const chercher = (requete: string) => {
  const mots = simplifier(requete).split(/\s+/).filter(Boolean);
  const trouves = index.filter(({ texte }) => mots.every((m) => ` ${texte}`.includes(` ${m}`) || texte.includes(`'${m}`))).map(({ s }) => s);
  return parPresence.filter((s) => trouves.includes(s)).sort((a, b) => Number(simplifier(b.titre).includes(mots[0])) - Number(simplifier(a.titre).includes(mots[0])));
};
const carteSujet = (s: Sujet) => `<a class="sujet-carte" data-teinte="${s.theme}" href="#/sujet/${s.id}">${icone(s.theme)}<strong>${s.titre}</strong><span>${s.question}</span><i>${prononcer(presence(s), "candidat en parle", "candidats en parlent")}</i></a>`;

function rayons(requete: string) {
  if (!requete.trim()) return `<div class="sujets-cartes tout categories">${grandesIdees.map((i) => `<a class="sujet-carte" data-teinte="${i.teinte}" href="#/sujets/${i.id}">${icone(i.icone)}<strong>${i.titre}</strong><i>${prononcer(i.sujets.length, "sujet", "sujets")}</i></a>`).join("")}</div>`;
  const trouves = chercher(requete);
  return trouves.length ? `<div class="sujets-cartes tout detail">${trouves.map(carteSujet).join("")}</div>` : `<p class="repere">Aucun sujet trouvé. Essayez un mot plus court ou plus courant.</p>`;
}

function listeSujets(id: string) {
  const idee = grandesIdees.find((i) => i.id === id);
  if (idee) return `<section class="rayon"><a class="remonter" href="#/sujets">‹ Tous les sujets</a><h1>${idee.titre}</h1>
    <div class="sujets-cartes tout detail">${parPresence.filter((s) => idee.sujets.includes(s.id)).map(carteSujet).join("")}</div></section>`;
  return `<section class="rayon"><div class="tete-rayon"><h1>Par sujet</h1><input class="recherche" type="search" placeholder="Chercher : retraite, Smic, Europe…" aria-label="Chercher un sujet" autocomplete="off" enterkeyhint="search"></div>
    <div id="rayons" aria-live="polite">${rayons("")}</div></section>`;
}

function reprendreRecherche() {
  const champ = racine.querySelector<HTMLInputElement>(".recherche");
  if (!champ || !history.state?.recherche) return;
  champ.value = history.state.recherche;
  montrerRayons(champ.value);
}

const montrerRayons = (requete: string) => { racine.querySelector("#rayons")!.innerHTML = insecables(rayons(requete)); };

function montrerPuce(rangee: HTMLElement) {
  const active = rangee.querySelector("[aria-current]")?.getBoundingClientRect();
  if (!active) return;
  const cadre = rangee.getBoundingClientRect();
  rangee.scrollLeft += Math.min(0, active.left - cadre.left - MARGE_PUCES) + Math.max(0, active.right - cadre.right + MARGE_PUCES);
}

function proposerCopie() {
  const bouton = Object.assign(document.createElement("button"), { className: "bouton plein", textContent: "Copier mes réponses" });
  racine.prepend(bouton);
  bouton.addEventListener("click", async () => {
    const { themes, graine, reactions, doubles, duels } = mien;
    const fiche: Fiche = { version: VERSION, themes, graine, reactions, doubles, duels, vu: vuDe(calculer()) };
    const texte = JSON.stringify(fiche);
    try {
      await navigator.clipboard.writeText(texte);
      bouton.textContent = "Copié : collez dans la conversation";
    } catch {
      const zone = Object.assign(document.createElement("textarea"), { className: "recherche", readOnly: true, value: texte });
      bouton.replaceWith(zone);
      zone.select();
    }
  });
}

const ADRESSE_SECOND = "/second-tour";
let chemin = "";
const TEMPS_DE_LIRE = 500;
let afficheA = 0;

function afficher() {
  afficheA = performance.now();
  if (location.pathname === ADRESSE_SECOND && !location.hash) history.replaceState(history.state, "", "#/second");
  const [, page = "", arg = ""] = location.hash.split("/");
  const adresse = page === "second" ? ADRESSE_SECOND : "/";
  if (location.pathname !== adresse) history.replaceState(history.state, "", adresse + location.search + location.hash);
  chemin = adresse;
  document.title = page === "second" ? "Qui est le moins loin de mes idées ? Second tour 2027" : "Qui porte mes idées ? Présidentielle 2027";
  const vues: Record<string, () => string> = {
    second: () => second(arg), themes: choisirThemes, idees: () => (pret() ? etape(Number(arg)) : choisirThemes()), resultat, departager: () => duel(Number(arg) || 1), aucun, budget, memes, face: () => face(arg),
    jeu: () => jeu(Math.max(Number(arg) || 1, 1)), score, credits, methode, sujets: () => listeSujets(arg), candidats: liste, candidat: () => fiche(arg), "mes-sujets": () => choisirIdees(arg), sujet: () => sujet(arg), chiffres, signatures: listeSignatures,
  };
  const avant = racine.querySelector<HTMLElement>("nav.puces");
  const quittee = avant && avant.getBoundingClientRect().bottom > 0 ? { noms: avant.textContent, x: avant.scrollLeft, y: scrollY } : undefined;
  racine.innerHTML = insecables((vues[page] ?? accueil)());
  if (essai && (!page || page === "resultat") && pret() && parcours(mien).complet) proposerCopie();
  marquer();
  limiter();
  cocher();
  valider();
  reprendreRecherche();
  const cours = racine.querySelector<HTMLElement>("[data-etape]");
  const enDuel = racine.querySelector<HTMLElement>("[data-duel]")?.dataset.duel;
  const teinte = cours?.dataset.second !== undefined ? sujetDe(cours.dataset.etape!.split(":")[1]).theme : cours ? themeDe(parcours(mien).etapes[Number(cours.dataset.numero) - 1]) : enDuel && mesureDe(enDuel).theme;
  document.documentElement.dataset.teinte = teinte || (page === "second" && !arg ? "second" : page === "jeu" || page === "score" ? "jeu" : vues[page] ? "" : "accueil");
  const section = { themes: "idees", idees: "idees", resultat: "idees", departager: "idees", aucun: "idees", second: "second", budget: "idees", memes: "idees", face: "idees", candidats: "candidats", candidat: "candidats", "mes-sujets": "candidats", chiffres: "candidats", signatures: "candidats", sujet: "sujet", sujets: "sujet" }[page];
  document.querySelectorAll<HTMLElement>("[data-section]").forEach((a) => a.toggleAttribute("aria-current", a.dataset.section === section));
  document.querySelector<HTMLAnchorElement>('[data-section="idees"]')!.href = reprise();
  accorder();
  const rangee = racine.querySelector<HTMLElement>("nav.puces");
  const gardee = rangee && quittee?.noms === rangee.textContent ? quittee : undefined;
  scrollTo(0, gardee?.y ?? history.state?.y ?? 0);
  if (!rangee) return;
  rangee.scrollLeft = gardee?.x ?? 0;
  montrerPuce(rangee);
}

const RELANCES = [50, 600];

function accorder() {
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = getComputedStyle(document.body).backgroundColor;
  const page = document.documentElement;
  for (const delai of RELANCES) setTimeout(() => {
    page.dataset.relance = "";
    setTimeout(() => delete page.dataset.relance, 100);
  }, delai);
}


racine.addEventListener("click", (e) => {
  const bouton = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!bouton || (bouton.closest("[data-etape], [data-duel]") && performance.now() - afficheA < TEMPS_DE_LIRE)) return;
  const { theme, reaction, tranche } = bouton.dataset;
  if (bouton.dataset.tri) trier(bouton.dataset.tri);
  if (bouton.dataset.suivre) suivre(bouton.dataset.suivre);
  if (theme) {
    mien.themes = mien.themes.includes(theme as Theme) ? mien.themes.filter((t) => t !== theme) : [...mien.themes, theme as Theme];
    enregistrer();
    limiter();
  }
  if (bouton.dataset.ouvrir) ouvrir(bouton.dataset.ouvrir);
  if (bouton.dataset.deplier !== undefined) {
    racine.querySelector(".sujets-cartes")!.classList.add("tout");
    bouton.remove();
  }
  if (bouton.dataset.partir !== undefined) location.hash = reprise();
  if (bouton.dataset.piece && !vientDeGlisser) basculer(bouton.dataset.piece);
  if (bouton.dataset.retirer) basculer(bouton.dataset.retirer);
  if (bouton.dataset.double) {
    const id = bouton.dataset.double, etait = mien.doubles.includes(id);
    mien.doubles = etait ? mien.doubles.filter((x) => x !== id) : [...mien.doubles, id];
    bouton.setAttribute("aria-pressed", String(!etait));
    enregistrer();
  }
  if (bouton.dataset.coche) cocherReponse(bouton);
  if (reaction && bouton.closest("[data-second]")) {
    const { etape: quoi, numero } = bouton.closest<HTMLElement>("[data-etape]")!.dataset;
    const total = questionsSecond(mien.reactions).length;
    mien.second[quoi!] = reaction;
    enregistrer();
    location.hash = Number(numero) < total ? `#/second/${Number(numero) + 1}` : "#/second/resultat";
  } else if (reaction) {
    const { etape: quoi, numero } = bouton.closest<HTMLElement>("[data-etape]")!.dataset;
    mien.reactions[quoi!] = reaction;
    enregistrer();
    location.hash = Number(numero) < parcours(mien).etapes.length ? `#/idees/${Number(numero) + 1}` : "#/resultat";
  }
  if (tranche) {
    const { duel: quel, numero } = bouton.closest<HTMLElement>("[data-duel]")!.dataset;
    mien.duels[quel!] = tranche;
    enregistrer();
    location.hash = `#/departager/${Number(numero) + 1}`;
  }
  if (bouton.dataset.effacer !== undefined && confirm("Effacer toutes vos réponses et recommencer ?")) {
    mien = neuf();
    enregistrer();
    location.hash = "#/themes";
  }
  if (bouton.dataset.candidat) {
    partie[Number(bouton.closest<HTMLElement>("[data-tour]")!.dataset.tour) - 1].reponse = bouton.dataset.candidat;
    marquer();
  }
});

racine.addEventListener("click", (e) => {
  const id = (e.target as HTMLElement).closest<HTMLElement>("[data-duels-de]")?.dataset.duelsDe;
  if (!id) return;
  enDuel = id;
  racine.querySelector(".duels")!.outerHTML = insecables(duelsDe());
  racine.querySelector<HTMLElement>(`[data-duels-de="${id}"]`)!.focus();
});
racine.addEventListener("input", (e) => {
  const champ = e.target as HTMLInputElement;
  if (!champ.matches(".recherche")) return;
  history.replaceState({ ...history.state, recherche: champ.value }, "");
  montrerRayons(champ.value);
});

const retenirHauteur = () => history.replaceState({ ...history.state, y: scrollY }, "");
history.scrollRestoration = "manual";
document.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest('a[href^="#"]')) retenirHauteur(); }, true);
addEventListener("pagehide", retenirHauteur);
addEventListener("hashchange", afficher);
addEventListener("popstate", () => { if (location.pathname !== chemin) afficher(); });
afficher();
addEventListener("pageshow", accorder);
document.addEventListener("visibilitychange", () => document.hidden || accorder());
