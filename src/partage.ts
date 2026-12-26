export type Accord = "identique" | "proche" | "different" | "absent";
export type Tete = { nom: string; court: string; initiales: string; image?: string; titre?: string; bilan: string };
export type Rang = { sujet: string; reponse: string; accords: Accord[] };
export type Carte = { fond: string; question: string; titre: string; tetes: Tete[]; rangs: Rang[]; adresse: string };

const LARGEUR = 1080;
const MARGE = 64;
const BORD = 36;
const COLONNE = 132;
const ENCRE = "#17181b";
const DOUX = "#5c5f66";
const marques: Record<Accord, { mot: string; fond: string; trait: string; trace: string }> = {
  identique: { mot: "D’accord", fond: "#7a5cf0", trait: "#fff", trace: "M-9 0l6 7 12-14" },
  proche: { mot: "Proche", fond: "#d9cfff", trait: ENCRE, trace: "M-9 0q4.5-7 9 0t9 0" },
  different: { mot: "Pas d’accord", fond: "#d2d2ce", trait: ENCRE, trace: "M-7-7l14 14M7-7l-14 14" },
  absent: { mot: "Avis inconnu", fond: "#fff", trait: DOUX, trace: "M-5 0h10" },
};

const charger = (source: string) => new Promise<HTMLImageElement>((ok, ko) => {
  const image = new Image();
  image.onload = () => ok(image);
  image.onerror = ko;
  image.src = source;
});

export async function dessiner(toile: HTMLCanvasElement, carte: Carte, avecReponses: boolean) {
  const c = toile.getContext("2d")!;
  const images = await Promise.all(carte.tetes.map((t) => (t.image ? charger(t.image) : undefined)));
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
  const marque = (accord: Accord, x: number, y: number) => {
    const m = marques[accord];
    bloc(x - 21, y - 21, 42, 42, m.fond, 12);
    c.save();
    c.translate(x, y);
    c.strokeStyle = m.trait;
    c.lineWidth = 3.5;
    c.lineCap = c.lineJoin = "round";
    c.stroke(new Path2D(m.trace));
    c.restore();
  };

  const interieur = LARGEUR - 2 * MARGE;
  const texte = interieur - 2 * BORD - carte.tetes.length * COLONNE - 16;
  police(64, 800);
  const titre = couper(carte.titre, interieur);
  police(30, 650);
  const sujets = carte.rangs.map((r) => couper(r.sujet, texte));
  police(27);
  const reponses = carte.rangs.map((r) => couper(r.reponse, texte));
  const hauteurs = carte.rangs.map((_, i) => sujets[i].length * 38 + reponses[i].length * 35 + 30);
  const hautTetes = MARGE + 56 + titre.length * 72 + 24;
  const parTete = carte.tetes.some((t) => t.titre) ? 214 : 172;
  const hautTableau = hautTetes + carte.tetes.length * parTete + 20;
  const hauteurTableau = 150 + hauteurs.reduce((n, h) => n + h, 0) + 24;
  const bas = avecReponses ? hautTableau + hauteurTableau + 32 : hautTableau;
  toile.width = LARGEUR;
  toile.height = bas + (avecReponses ? 64 : 0) + 150;

  c.fillStyle = carte.fond;
  c.fillRect(0, 0, toile.width, toile.height);
  c.textBaseline = "top";
  police(32, 650);
  ecrire([carte.question], MARGE, MARGE, 40);
  police(64, 800);
  ecrire(titre, MARGE, MARGE + 56, 72);

  carte.tetes.forEach((t, i) => {
    const y = hautTetes + i * parTete;
    const h = parTete - 20;
    bloc(MARGE, y, interieur, h, "#fff");
    const [cx, cy] = [MARGE + BORD + 56, y + h / 2];
    c.save();
    c.beginPath();
    c.arc(cx, cy, 56, 0, 7);
    c.clip();
    c.fillStyle = "#dcd6ec";
    c.fillRect(cx - 56, cy - 56, 112, 112);
    const image = images[i];
    if (image) {
      const cote = Math.min(image.width, image.height);
      c.drawImage(image, (image.width - cote) / 2, 0, cote, cote, cx - 56, cy - 56, 112, 112);
    } else {
      police(36, 750);
      c.textAlign = "center";
      ecrire([t.initiales], cx, cy - 20, 40);
    }
    c.restore();
    const x = cx + 56 + 32;
    let ligne = cy - (t.titre ? 66 : 44);
    if (t.titre) { police(27, 650); ligne = ecrire([t.titre], x, ligne, 40, DOUX); }
    police(42, 750);
    ligne = ecrire([t.nom], x, ligne, 54);
    police(28);
    ecrire([t.bilan], x, ligne, 36, DOUX);
  });

  if (avecReponses) {
    bloc(MARGE, hautTableau, interieur, hauteurTableau, "#fff");
    police(38, 750);
    ecrire(["Comment j’en arrive là"], MARGE + BORD, hautTableau + 32, 46);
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
    for (const a of Object.keys(marques) as Accord[]) {
      marque(a, x + 21, bas + 14);
      ecrire([marques[a].mot], x + 52, bas, 30);
      x += 52 + c.measureText(marques[a].mot).width + 34;
    }
  }
  const pied = toile.height - 118;
  police(34, 750);
  ecrire([carte.adresse], MARGE, pied, 46);
  police(23);
  ecrire(["Ce n’est pas un conseil de vote. Crédits des photos : 2027.sylve.org/#/credits"], MARGE, pied + 48, 30);
}
