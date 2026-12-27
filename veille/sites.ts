export type Site = { departs: string[]; garde: RegExp; max: number };

export const sites: Record<string, Site> = {
  arthaud: { departs: ["https://www.nathalie-arthaud.info/"], garde: /nathalie-arthaud\.info\/|lutte-ouvriere\.org\/medias\/document\//, max: 40 },
  asselineau: { departs: ["https://upr.fr/notre-programme", "https://upr.fr/"], garde: /upr\.fr\/.*(programme|president|2027)/, max: 30 },
  attal: { departs: ["https://attalpresident.fr/programme"], garde: /attalpresident\.fr\/programme/, max: 420 },
  batho: { departs: ["https://www.delphinebatho.fr/priorites/", "https://www.delphinebatho.fr/"], garde: /delphinebatho\.fr\/(priorites|actualites|[a-z-]+\/?$)/, max: 60 },
  becht: { departs: ["https://becht2027.fr/projet-france/le-livre/", "https://becht2027.fr/"], garde: /becht2027\.fr\//, max: 80 },
  bertrand: { departs: ["https://www.nousfrance.fr/"], garde: /nousfrance\.fr\/(202[67]|programme|vision)/, max: 40 },
  branco: { departs: ["https://ruches.org/le-projet"], garde: /ruches\.org\/(le-projet|projet)/, max: 60 },
  "dupont-aignan": { departs: ["https://www.debout-la-france.fr/notre-projet/"], garde: /debout-la-france\.fr\/(notre-)?projet/, max: 80 },
  durif: { departs: ["https://2027presidentielle.fr/sylvain-pierre-durif"], garde: /2027presidentielle\.fr\/sylvain/, max: 10 },
  egger: { departs: ["https://solutiondemocratique.fr/"], garde: /solutiondemocratique\.fr\/.*(programme|proposition|mesure|projet|2027|egger)/i, max: 50 },
  glucksmann: { departs: ["https://glucks2027.fr/"], garde: /glucks2027\.fr\/|place-publique\.eu\/document\//, max: 40 },
  kazib: { departs: ["https://anasse2027.fr/programme", "https://anasse2027.fr/"], garde: /anasse2027\.fr\//, max: 50 },
  labib: { departs: ["https://npa-revolutionnaires.org/"], garde: /npa-revolutionnaires\.org\/.*(labib|president|2027|programme)/, max: 40 },
  "le-pen": { departs: ["https://marinelepen.com/", "https://marinelepen.com/actualites"], garde: /marinelepen\.com\//, max: 80 },
  lisnard: { departs: ["https://www.unenouvelleenergie.fr/notre-programme/"], garde: /unenouvelleenergie\.fr\/.*programme/, max: 60 },
  markovic: { departs: ["https://parti-animaliste.fr/mira-markovic-2027"], garde: /parti-animaliste\.fr\/.*(2027|programme|mira|president)/, max: 40 },
  mathieu: { departs: ["https://benoitmathieu2027.fr/programme", "https://benoitmathieu2027.fr/"], garde: /benoitmathieu2027\.fr\//, max: 60 },
  melenchon: { departs: ["https://melenchon2027.fr/programme/livre/", "https://melenchon2027.fr/programme/"], garde: /melenchon2027\.fr\/programme\//, max: 120 },
  mikolajczak: { departs: ["https://parti-equinoxe.fr/programme-2027/"], garde: /parti-equinoxe\.fr\/.*(programme|reforme|2027|proposition|contre-budget)/, max: 60 },
  mlekuz: { departs: ["https://trajectoire2027.fr/"], garde: /trajectoire2027\.fr\//, max: 40 },
  philippe: { departs: ["https://www.edouardphilippe.fr/programme"], garde: /www\.edouardphilippe\.fr\/programme/, max: 60 },
  philippot: { departs: ["https://les-patriotes.fr/projetpourlafrance/"], garde: /les-patriotes\.fr\/.*(proj|programme|president|2027)/i, max: 40 },
  polony: { departs: ["https://www.npolony.fr/projet"], garde: /npolony\.fr\/(projet|discours|natacha-polony|communiques)/, max: 60 },
  retailleau: { departs: ["https://www.avecretailleau.fr/projet"], garde: /avecretailleau\.fr\/projet/, max: 220 },
  riner: { departs: ["https://www.riner2027.fr/"], garde: /riner2027\.fr\//, max: 40 },
  roussel: { departs: ["https://www.fabienroussel2027.fr/"], garde: /fabienroussel2027\.fr\//, max: 50 },
  villepin: { departs: ["https://lafrancehumaniste.fr/programme/reussir-a-nouveau/"], garde: /lafrancehumaniste\.fr\/programme\//, max: 60 },
  zemmour: { departs: ["https://www.ericzemmour.fr/"], garde: /ericzemmour\.fr\//, max: 70 },
};

export function chezLui({ garde }: Site, url: string) {
  const { host, pathname } = new URL(url);
  return new RegExp(`^(?:[\\w-]+\\.)*(?:${garde.source})`, garde.flags).test(host + pathname);
}

export const PRESSE = /(^|\.)(franceinfo\.fr|lemonde\.fr|lefigaro\.fr|liberation\.fr|lexpress\.fr|lepoint\.fr|20minutes\.fr|publicsenat\.fr|lcp\.fr|orange\.fr|cnews\.fr|sudradio\.fr|ici\.fr|radiofrance\.fr|politiquematin\.fr|nicepremium\.fr|la-croix\.com|lesechos\.fr|lopinion\.fr|legrandcontinent\.eu|marianne\.net|humanite\.fr|rfi\.fr|france24\.com|sudouest\.fr|lavoixdunord\.fr|courrier-picard\.fr|conseil-constitutionnel\.fr|vie-publique\.fr)$/;
