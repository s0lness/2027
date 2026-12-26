import candidats from "../src/positions.json";
import phares from "../src/phares.json";
import oppositions from "../src/oppositions.json";
import { contient, lire, normal } from "./pages";
import { sites, type Site } from "./sites";

export type Releve = { pages: Record<string, string[]>; citees: Record<string, boolean>; pannes: string[] };
type Citee = { candidat: string; url: string; citation: string };

export const ETAT = `${import.meta.dir}/etat`;
const EXCLUS = /\.(css|js|png|jpe?g|svg|webp|ico|woff2?|mp4|zip|xml|json|csv|xlsx?|ods|docx?)(\?|$)|wp-json|\/feed|[?&](share|replytocom|lang)=|\/(category|author|donner|soutenir[a-z-]*)\/|\/(don|boutique|panier|contact)s?(\/|$)|xmlrpc|\/en\/|\/tag\//;

const citees: Citee[] = [
  ...candidats,
  ...oppositions,
  ...phares.flatMap((p) => p.candidats.map((c) => ({ ...c, candidat: c.id }))),
].flatMap((x) => [x.citation].flat().map((citation) => ({ candidat: x.candidat, url: x.url.split("#")[0]!, citation })));

export const cleCitee = (c: Citee) => `${c.url} ${c.citation}`;
export const citeesDe = (id: string) => [...new Map(citees.filter((c) => c.candidat === id && sites[id] && chezLui(sites[id]!, c.url)).map((c) => [cleCitee(c), c])).values()];

const chezLui = (site: Site, url: string) => URL.canParse(url) && site.garde.test(new URL(url).host + new URL(url).pathname);
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function relever(id: string, avant?: Releve): Promise<Releve> {
  const site = sites[id]!;
  const sources = citeesDe(id);
  const file = [...new Set([...site.departs, ...sources.map((c) => c.url), ...Object.keys(avant?.pages ?? {})])];
  const max = Math.min(450, Math.max(site.max, file.length + 40));
  const vues = new Set<string>();
  const releve: Releve = { pages: {}, citees: {}, pannes: [] };
  const suivre = async () => {
    for (let url = file.shift(); url; url = file.shift()) {
      if (vues.has(url) || vues.size >= max) continue;
      vues.add(url);
      try {
        const p = await lire(url);
        if (p.code === 404 || p.code === 410) continue;
        if (p.code !== 200) throw new Error(`code ${p.code}`);
        releve.pages[url] = p.lignes;
        for (const l of p.liens) {
          const lien = l.split("#")[0]!;
          if (chezLui(site, lien) && !EXCLUS.test(lien) && !vues.has(lien)) file.push(lien);
        }
      } catch (e) {
        releve.pannes.push(`${url} : ${String(e).slice(0, 80)}`);
        const ancienne = avant?.pages[url];
        if (ancienne) releve.pages[url] = ancienne;
      }
      await pause(150);
    }
  };
  await Promise.all([0, 1, 2].map(async (n) => {
    await pause(n * 2500);
    await suivre();
  }));
  for (const c of sources) releve.citees[cleCitee(c)] = contient(releve.pages[c.url] ?? [], c.citation);
  return releve;
}

const phrases = (r: Releve) => new Map(Object.entries(r.pages).flatMap(([url, lignes]) => lignes.filter((l) => l.length >= 40).map((l) => [normal(l), { url, texte: l }] as const)));

export type Ecart = { ajouts: { url: string; texte: string }[]; retraits: { url: string; texte: string }[]; disparues: string[] };

export function comparer(avant: Releve, apres: Releve): Ecart {
  const a = phrases(avant), b = phrases(apres);
  return {
    ajouts: [...b].filter(([k]) => !a.has(k)).map(([, v]) => v),
    retraits: [...a].filter(([k]) => !b.has(k)).map(([, v]) => v),
    disparues: Object.keys(apres.citees).filter((k) => avant.citees[k] && !apres.citees[k]),
  };
}
