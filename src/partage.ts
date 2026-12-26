export type Accord = "identique" | "proche" | "different" | "absent";
export const ORDRE = ["different", "proche", "identique"] as const;
export type Tete = { nom: string; court: string; initiales: string; image?: string; bilan: string; comptes: number[] };
export type Face = { titre: string; tetes: Tete[] };
export type Rang = { sujet: string; reponse: string; accords: Accord[] };
export type Carte = { fond: string; tour: string; titre: string; tetes: Tete[]; faces?: Face[]; ordre: Tete[]; sousTitre: string; rangs: Rang[]; adresse: string };

const LARGEUR = 1080;
const MARGE = 64;
const BORD = 36;
const COLONNE = 132;
const TITRE = 78;
const LIGNE = 184;
const HAUT = 44;
const PASTILLE = 100;
const FACE = 504;
const RANGEE = 252;
const PETIT = 48;
const NOM = 36;
const ENCRE = "#17181b";
const DOUX = "#5c5f66";
export const marques: Record<Accord, { mot: string; fond: string; trait: string; trace: string }> = {
  identique: { mot: "D’accord", fond: "#2b7a4b", trait: "#fff", trace: "M-9 0l6 7 12-14" },
  proche: { mot: "Proche", fond: "#807d74", trait: "#fff", trace: "M-9 0q4.5-7 9 0t9 0" },
  different: { mot: "Pas d’accord", fond: "#b93a2c", trait: "#fff", trace: "M-7-7l14 14M7-7l-14 14" },
  absent: { mot: "Avis inconnu", fond: "transparent", trait: DOUX, trace: "M-5 0h10" },
};

const charger = (source: string) => new Promise<HTMLImageElement>((ok, ko) => {
  const image = new Image();
  image.onload = () => ok(image);
  image.onerror = ko;
  image.src = source;
});

export async function dessiner(toile: HTMLCanvasElement, carte: Carte, avecReponses: boolean) {
  const c = toile.getContext("2d")!;
  const tous = [...carte.tetes, ...carte.ordre];
  const images = new Map(await Promise.all(tous.filter((t) => t.image).map(async (t) => [t.image!, await charger(t.image!)] as const)));
  const police = (taille: number, graisse = 400) => { c.font = `${graisse} ${taille}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; };
  const couper = (texte: string, largeur: number) => texte.split(" ").reduce<string[]>((lignes, mot) => {
    const essai = lignes.length ? `${lignes.at(-1)} ${mot}` : mot;
    if (lignes.length && c.measureText(essai).width <= largeur) return [...lignes.slice(0, -1), essai];
    return [...lignes, mot];
  }, []);
  const ecrire = (lignes: string[], x: number, y: number, pas: number, couleur = ENCRE) => {
    c.fillStyle = couleur;
    lignes.forEach((l, i) => c.fillText(l, x, y + i * pas));
    return y + lignes.length * pas;
  };
  const bloc = (x: number, y: number, l: number, h: number, fond: string, rayon = 36) => {
    c.fillStyle = fond;
    c.beginPath();
    c.roundRect(x, y, l, h, rayon);
    c.fill();
  };
  const marque = (accord: Accord, x: number, y: number, cote = 42) => {
    const m = marques[accord];
    bloc(x - cote / 2, y - cote / 2, cote, cote, m.fond, cote * 0.28);
    c.save();
    c.translate(x, y);
    c.scale(cote / 42, cote / 42);
    c.strokeStyle = m.trait;
    c.lineWidth = 4;
    c.lineCap = c.lineJoin = "round";
    c.stroke(new Path2D(m.trace));
    c.restore();
  };

  const ajuster = (texte: string, taille: number, graisse: number, largeur: number) => {
    do police(taille--, graisse); while (c.measureText(texte).width > largeur && taille > 18);
  };
  const visage = (t: Tete, cx: number, cy: number, rayon: number) => {
    c.save();
    c.beginPath();
    c.arc(cx, cy, rayon, 0, 7);
    c.clip();
    c.fillStyle = "#dcd6ec";
    c.fillRect(cx - rayon, cy - rayon, 2 * rayon, 2 * rayon);
    const image = images.get(t.image!);
    if (image) c.drawImage(image, cx - rayon, cy - rayon, 2 * rayon, 2 * rayon);
    else {
      police(rayon * 0.64, 750);
      c.textAlign = "center";
      ecrire([t.initiales], cx, cy - rayon * 0.36, 40);
    }
    c.restore();
  };

  const compter = (t: Tete, milieu: number, y: number, cote: number) => {
    police(cote * 0.86, 750);
    const larges = t.comptes.map((n) => cote * 1.2 + c.measureText(String(n)).width);
    const ecart = cote * 0.5;
    let x = milieu - (larges.reduce((n, l) => n + l, 0) + 2 * ecart) / 2;
    c.textAlign = "left";
    c.textBaseline = "middle";
    ORDRE.forEach((etat, i) => {
      marque(etat, x + cote / 2, y, cote);
      ecrire([String(t.comptes[i])], x + cote * 1.2, y + 2, 0);
      x += larges[i] + ecart;
    });
    c.textBaseline = "top";
  };

  const interieur = LARGEUR - 2 * MARGE;
  const texte = interieur - 2 * BORD - carte.tetes.length * COLONNE - 16;
  police(TITRE, 850);
  const titre = couper(carte.titre, interieur);
  police(30, 650);
  const sujets = carte.rangs.map((r) => couper(r.sujet, texte));
  police(27);
  const reponses = carte.rangs.map((r) => couper(r.reponse, texte));
  const hauteurs = carte.rangs.map((_, i) => sujets[i].length * 38 + reponses[i].length * 35 + 30);
  const haut = carte.faces ? HAUT : MARGE;
  const hautTetes = carte.faces ? HAUT + PASTILLE + 26 : MARGE + 134 + titre.length * (TITRE + 6) + 34;
  const rangee = carte.ordre.length ? RANGEE : 40;
  const hautTableau = hautTetes + (carte.faces ? FACE + rangee : carte.tetes.length * LIGNE + 2 * BORD + 32);
  const hauteurTableau = 150 + hauteurs.reduce((n, h) => n + h, 0) + 24;
  const bas = avecReponses ? hautTableau + hauteurTableau + 32 : hautTableau;
  toile.width = LARGEUR;
  toile.height = bas + (avecReponses ? 64 : 0) + (carte.faces ? 150 : 190);

  c.fillStyle = carte.fond;
  c.fillRect(0, 0, toile.width, toile.height);
  c.textBaseline = "top";
  police(62, 850);
  bloc(MARGE, haut, c.measureText(carte.tour).width + 72, PASTILLE, ENCRE, 50);
  c.textBaseline = "middle";
  ecrire([carte.tour], MARGE + 36, haut + 53, 0, "#fff");
  c.textBaseline = "top";
  police(TITRE, 850);
  if (!carte.faces) ecrire(titre, MARGE, MARGE + 134, TITRE + 6);

  if (carte.faces) {
    const large = (interieur - 24 * (carte.faces.length - 1)) / carte.faces.length;
    carte.faces.forEach((f, i) => {
      const x = MARGE + i * (large + 24);
      const milieu = x + large / 2;
      bloc(x, hautTetes, large, FACE, i ? "#fff" : "#e3dbff");
      c.textAlign = "center";
      police(42, 800);
      ecrire([f.titre], milieu, hautTetes + 22, 48);
      const deux = f.tetes.slice(0, 2);
      const place = (k: number) => milieu + (k - (deux.length - 1) / 2) * Math.min(large / 2, 300);
      deux.forEach((t, k) => visage(t, place(k), hautTetes + 212, deux.length > 1 ? 92 : 126));
      const noms = f.tetes.length > 1 ? f.tetes.map((t) => t.court).join(", ") : f.tetes[0].nom;
      ajuster(noms, 46, 800, large - 32);
      ecrire([noms], milieu, hautTetes + 356, 54);
      deux.forEach((t, k) => compter(t, place(k), hautTetes + 452, deux.length > 1 ? 32 : 54));
      c.textAlign = "left";
    });
    const y = hautTetes + FACE + RANGEE / 2;
    const pas = (interieur - 2 * PETIT) / Math.max(1, carte.ordre.length - 1);
    c.fillStyle = ENCRE;
    if (carte.ordre.length) c.fillRect(MARGE + PETIT, y - 2, interieur - 2 * PETIT, 4);
    const poser = () => carte.ordre.map((t, i) => {
      const x = MARGE + PETIT + i * pas;
      const large = c.measureText(t.court).width;
      return { t, x, i, large, debut: Math.min(Math.max(x - large / 2, MARGE - 24), LARGEUR - MARGE + 24 - large) };
    });
    let taille = NOM;
    const serre = () => poser().some((p, i, l) => l[i + 2] && p.debut + p.large + 24 > l[i + 2].debut);
    do police(taille--, 700); while (serre() && taille > 18);
    for (const p of poser()) {
      visage(p.t, p.x, y, PETIT);
      police(taille + 1, 700);
      ecrire([p.t.court], p.debut, p.i % 2 ? y - PETIT - 50 : y + PETIT + 12, 40);
    }
  } else {
    bloc(MARGE, hautTetes, interieur, carte.tetes.length * LIGNE + 2 * BORD, "#fff");
    carte.tetes.forEach((t, i) => {
      const cy = hautTetes + BORD + (i + 0.5) * LIGNE;
      if (i) { c.fillStyle = "#dededa"; c.fillRect(MARGE + BORD + 188, cy - LIGNE / 2, interieur - 2 * BORD - 188, 2); }
      visage(t, MARGE + BORD + 78, cy, 78);
      const x = MARGE + BORD + 188;
      ajuster(t.nom, 54, 800, interieur - 2 * BORD - 188);
      ecrire([t.nom], x, cy - 52, 64);
      police(30);
      ecrire([t.bilan], x, cy + 16, 38, DOUX);
    });
  }

  if (avecReponses) {
    bloc(MARGE, hautTableau, interieur, hauteurTableau, "#fff");
    police(38, 750);
    ecrire([carte.sousTitre], MARGE + BORD, hautTableau + 32, 46);
    const colonne = (i: number) => LARGEUR - MARGE - BORD - (carte.tetes.length - i - 0.5) * COLONNE;
    c.textAlign = "center";
    carte.tetes.forEach((t, i) => {
      let taille = 24;
      do police(taille--, 650); while (c.measureText(t.court).width > COLONNE - 8);
      ecrire([t.court], colonne(i), hautTableau + 98, 30);
    });
    c.textAlign = "left";
    let y = hautTableau + 150;
    carte.rangs.forEach((r, i) => {
      c.fillStyle = "#dededa";
      c.fillRect(MARGE + BORD, y - 8, interieur - 2 * BORD, 2);
      police(30, 650);
      const suite = ecrire(sujets[i], MARGE + BORD, y + 6, 38);
      police(27);
      ecrire(reponses[i], MARGE + BORD, suite, 35, DOUX);
      r.accords.forEach((a, k) => marque(a, colonne(k), y - 8 + hauteurs[i] / 2));
      y += hauteurs[i];
    });
    let x = MARGE;
    police(25);
    for (const a of ([...ORDRE, "absent"] as Accord[]).filter((a) => carte.rangs.some((r) => r.accords.includes(a)))) {
      marque(a, x + 21, bas + 14);
      ecrire([marques[a].mot], x + 52, bas, 30);
      x += 52 + c.measureText(marques[a].mot).width + 34;
    }
  }
  const pied = toile.height - (carte.faces ? 146 : 160);
  ajuster(carte.adresse, 68, 850, interieur);
  ecrire([carte.adresse], MARGE, pied, 80);
  police(23);
  ecrire(["Crédits des photos : 2027.sylve.org/#/credits"], MARGE, pied + (carte.faces ? 82 : 88), 30);
}

const CASES = 10;
const CARRES = { different: "🟥", proche: "⬜", identique: "🟩" };

export function cases(comptes: [number, number, number]) {
  const total = comptes[0] + comptes[1] + comptes[2];
  const infidele = (parts: number[]) => parts.reduce((n, p, i) => {
    const cachee = comptes[i] > 0 !== p > 0 ? 100 : 0;
    const j = (i + 1) % 3;
    const ordre = Math.sign(comptes[i] - comptes[j]) * Math.sign(p - parts[j]) < 0 || (comptes[i] === comptes[j] && p !== parts[j]) ? 10 : 0;
    return n + cachee + ordre + Math.abs(p - (comptes[i] * CASES) / total);
  }, 0);
  const barres = Array.from({ length: CASES + 1 }, (_, a) => Array.from({ length: CASES + 1 - a }, (_, b) => [a, b, CASES - a - b])).flat();
  const barre = barres.reduce((mieux, b) => (infidele(b) < infidele(mieux) - 1e-9 ? b : mieux));
  return `${barre[0] ? "✕" : ""}${ORDRE.map((etat, i) => CARRES[etat].repeat(barre[i])).join("")}${barre[2] ? "✓" : ""}`;
}
