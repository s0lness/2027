import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { propre } from "../outils/citations";

const AGENT = "veille-programmes/1.0";
const INTERDITS = ["dieudolalanne2027.com", "institutmontaigne.org", "ladepeche.fr", "tf1info.fr", "bfmtv.com", "leparisien.fr", "lejdd.fr", "europe1.fr", "ouest-france.fr", "reporterre.net", "x.com", "twitter.com"];
const PDFTOTEXT = process.env.PDFTOTEXT ?? Bun.which("pdftotext") ?? [join(Bun.spawnSync(["git", "--exec-path"]).stdout.toString().trim(), "../../bin/pdftotext.exe")].find(existsSync) ?? "pdftotext";
const ENTITES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", laquo: "«", raquo: "»", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", euro: "€", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", icirc: "î", ucirc: "û", ugrave: "ù", iuml: "ï", Eacute: "É", Agrave: "À", oelig: "œ", ndash: "–", mdash: "—" };

export type Page = { code: number; url: string; lignes: string[]; liens: string[] };

export const normal = (t: string) => propre(t.normalize("NFKC")).toLowerCase().replace(/[’‘]/g, "'").replace(/[«»“”"*]/g, " ").replace(/\s+/g, " ").replace(/ ([.,;:!?)…])/g, "$1").trim();

export function refusee(adresse: string) {
  const u = new URL(adresse);
  const hote = u.hostname;
  if (u.protocol !== "https:" || !/\.[a-z]{2,}$/i.test(hote)) return "adresse https publique seulement";
  return INTERDITS.some((h) => hote === h || hote.endsWith(`.${h}`)) ? "site à ne pas lire automatiquement" : null;
}

const decoder = (t: string) => t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (tout, e: string) => (e[0] !== "#" ? (ENTITES[e] ?? tout) : String.fromCodePoint(e[1]?.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));

async function demander(adresse: string): Promise<Response> {
  let url = adresse;
  for (let i = 0; i < 6; i++) {
    const non = refusee(url);
    if (non) throw new Error(non);
    const r = await fetch(url, { redirect: "manual", headers: { "user-agent": AGENT, "accept-language": "fr" }, signal: AbortSignal.timeout(30_000) });
    const suite = r.status >= 300 && r.status < 400 && r.headers.get("location");
    if (!suite) return Object.defineProperty(r, "url", { value: url });
    url = new URL(suite, url).href;
  }
  throw new Error("trop de redirections");
}

const regles = new Map<string, Promise<{ permis: boolean; motif: RegExp; long: number }[]>>();
const lireRegles = async (origine: string) => {
  const r = await demander(`${origine}/robots.txt`);
  if (!r.ok) return [];
  const sortie: { permis: boolean; motif: RegExp; long: number }[] = [];
  let pourMoi = false, enTete = false;
  for (const brute of (await r.text()).split(/\r?\n/)) {
    const [, cle, valeur] = /^\s*([\w-]+)\s*:\s*(.*?)\s*(?:#.*)?$/.exec(brute) ?? [];
    if (!cle) continue;
    if (/^user-agent$/i.test(cle)) {
      pourMoi = (enTete && pourMoi) || valeur === "*";
      enTete = true;
      continue;
    }
    enTete = false;
    if (pourMoi && valeur && /^(dis)?allow$/i.test(cle))
      sortie.push({ permis: /^allow$/i.test(cle), long: valeur.length, motif: new RegExp(`^${valeur.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\$$/, "$")}`) });
  }
  return sortie;
};

async function permise(url: URL) {
  if (!regles.has(url.origin)) regles.set(url.origin, lireRegles(url.origin));
  const r = (await regles.get(url.origin)!).filter((x) => x.motif.test(url.pathname + url.search)).sort((a, b) => b.long - a.long || Number(b.permis) - Number(a.permis));
  return r[0]?.permis ?? true;
}

async function pdf(octets: ArrayBuffer) {
  const dossier = await mkdtemp(join(tmpdir(), "veille-"));
  try {
    await Bun.write(join(dossier, "a.pdf"), octets);
    const p = Bun.spawnSync([PDFTOTEXT, "-enc", "UTF-8", "a.pdf", "a.txt"], { cwd: dossier, windowsHide: true });
    if (p.exitCode) throw new Error("pdf illisible");
    return (await Bun.file(join(dossier, "a.txt")).text()).split(/\r?\n\s*\r?\n|\f/);
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
}

export async function lire(adresse: string): Promise<Page> {
  const u = new URL(adresse);
  const non = refusee(adresse);
  if (non) throw new Error(non);
  if (!(await permise(u))) throw new Error("refusé par robots.txt");
  const r = await demander(adresse);
  if (!r.ok) return { code: r.status, url: r.url, lignes: [], liens: [] };
  const octets = await r.arrayBuffer();
  let blocs: string[], liens: string[] = [];
  if (new TextDecoder().decode(octets.slice(0, 5)) === "%PDF-") blocs = await pdf(octets);
  else {
    const html = new TextDecoder().decode(octets);
    liens = [...html.matchAll(/href=["']([^"'#]+)/g)].flatMap(([, l]) => (URL.canParse(decoder(l!), r.url) ? [new URL(decoder(l!), r.url).href] : []));
    blocs = html
      .replace(/<(script|style|svg|noscript|head)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/?(p|div|li|ul|ol|h\d|br|section|article|tr|td|header|footer|nav|main|blockquote|button|figure|figcaption|summary|details|dt|dd)\b[^>]*>/gi, "\u0001")
      .replace(/<[^>]+>/g, "")
      .split("\u0001")
      .map(decoder);
  }
  return { code: r.status, url: r.url, lignes: blocs.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean), liens };
}

const colle = (t: string) => normal(t).replace(/\s/g, "");
export const contient = (lignes: string[], citation: string) => colle(lignes.join(" ")).includes(colle(citation).replace(/[.…]+$/, ""));
