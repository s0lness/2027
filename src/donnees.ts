import etudesJson from "./etudes.json";
import positionsJson from "./positions.json";
import sujetsJson from "./sujets.json";
import type { Icone, Theme } from "./icones";

export type Statut = "Complet" | "En construction" | "Partiel" | "Aucun trouvé";

export type Sujet = {
  id: string;
  theme: Theme;
  titre: string;
  question: string;
  repere?: { texte: string; source: string; url: string };
  plusieurs?: boolean;
  options: { id: string; texte: string; seule?: boolean }[];
  proches: string[][];
};

export type Candidat = {
  id: string;
  prenom: string;
  nom: string;
  parti: string;
  statut: Statut;
  programme?: string;
  note?: string;
};

export type Position = {
  candidat: string;
  sujet: string;
  option?: string;
  aussi?: string[];
  detail?: string;
  citation: string[];
  source: string;
  url: string;
  date: string;
  nonCompte?: string;
  origine?: "signe" | "parole";
  contredit?: Pick<Position, "citation" | "source" | "url" | "date" | "origine">;
};

export type Etude = {
  sujet: string;
  bloc: "mesure" | "projection" | "ecart" | "choix";
  titre: string;
  texte: string;
  limite?: string;
  auteur?: string;
  financement?: string;
  url?: string;
};

export const motsCles: Record<string, string> = {
  "medecins": "désert médical docteur généraliste santé hôpital",
  "remboursement": "sécurité sociale mutuelle assurance maladie franchise santé médicaments",
  "fin-de-vie": "fin de vie euthanasie suicide assisté mourir santé",
  "prix": "inflation pouvoir d’achat tva carburant essence blocage vie chère",
  "smic": "salaire minimum pouvoir d’achat rémunération paie",
  "chomage": "assurance chômage france travail pôle emploi indemnités",
  "temps-travail": "35 heures 32 heures 39 heures semaine emploi",
  "retraites": "64 ans 62 ans 60 ans âge départ réforme",
  "pensions": "retraités indexation inflation",
  "capitalisation": "fonds de pension épargne retraite",
  "succession": "donation patrimoine impôts",
  "fortune": "isf ifi zucman riches milliardaires patrimoine impôts",
  "aides-entreprises": "subventions exonérations patronat",
  "dette": "déficit budget économies austérité impôts",
  "fonctionnaires": "agents publics service public postes état",
  "mineurs": "jeunes délinquance justice excuse de minorité",
  "prisons": "détention cellules justice peines",
  "police": "gendarmes légitime défense contrôle d’identité violences",
  "immigration-nombre": "migrants étrangers quotas visas titres de séjour",
  "droit-sol": "nationalité naturalisation",
  "regularisation": "clandestins métiers en tension titres de séjour",
  "controle-frontieres": "schengen douane",
  "ame": "aide médicale d’état ame santé",
  "aides-etrangers": "préférence nationale priorité nationale allocations rsa caf",
  "parcoursup": "bac étudiants orientation lycée",
  "ecole-privee": "enseignement catholique éducation nationale",
  "universite": "étudiants fac sélection",
  "nucleaire": "epr centrales énergie climat",
  "prix-electricite": "facture edf énergie",
  "eolien": "éoliennes panneaux renouvelables climat",
  "pesticides": "glyphosate acétamipride agriculture environnement",
  "europe": "ue bruxelles frexit euro",
  "libre-echange": "mercosur ceta douane protectionnisme agriculture",
  "israel": "palestine gaza cisjordanie colonies netanyahou proche-orient guerre boycott",
  "aide-pays-pauvres": "développement afrique algérie comores expulsion oqtf solidarité internationale",
  "ukraine": "russie guerre poutine armes",
  "otan": "états-unis défense alliance",
  "budget-defense": "militaire défense guerre",
  "service": "militaire civique jeunes conscription",
  "ric": "ric démocratie directe vote pétition",
  "mandat": "sixième république président assemblée constituante",
  "signes-religieux": "laïcité foulard islam religion",
  "audiovisuel": "france télévisions radio france médias redevance",
  "logements-sociaux": "hlm loi sru",
  "loyers": "locataires encadrement propriétaires airbnb"
};

export type Idee = { id: string; titre: string; icone: Icone; teinte: Theme; sujets: string[]; mesures: string[] };

export const grandesIdees: Idee[] = [
  { id: "droit", titre: "État de droit", icone: "droit", teinte: "institutions", sujets: ["mandat", "police", "audiovisuel"], mesures: ["m25", "m36", "m39", "m40", "m41", "m42", "m77", "m85", "m98", "m100", "m112", "m113", "m129"] },
  { id: "libertes", titre: "Libertés individuelles", icone: "libertes", teinte: "logement", sujets: ["fin-de-vie", "signes-religieux", "police"], mesures: ["m3", "m92", "m98", "m99", "m100", "m102"] },
  { id: "budget", titre: "Budget, impôts et dette", icone: "impots", teinte: "impots", sujets: ["dette", "fortune", "succession", "fonctionnaires"], mesures: ["m27", "m29", "m34", "m35", "m46", "m47", "m63", "m66", "m105", "m110", "m117", "m119"] },
  { id: "travail", titre: "Travail et entreprises", icone: "travail", teinte: "travail", sujets: ["smic", "temps-travail", "chomage", "aides-entreprises", "libre-echange"], mesures: ["m1", "m2", "m3", "m21", "m23", "m24", "m30", "m55", "m56", "m65", "m66", "m67", "m78", "m104", "m106", "m107", "m108", "m110", "m117", "m120", "m121", "m122", "m130"] },
  { id: "social", titre: "Protection sociale", icone: "sante", teinte: "sante", sujets: ["remboursement", "medecins", "prix", "smic", "chomage", "retraites", "pensions", "capitalisation", "aides-etrangers", "logements-sociaux", "loyers"], mesures: ["m1", "m19", "m21", "m26", "m49", "m52", "m56", "m79", "m80", "m81", "m82", "m86", "m94", "m106", "m116", "m121", "m127", "m130", "m133"] },
  { id: "services", titre: "Services publics", icone: "institutions", teinte: "ecole", sujets: ["medecins", "fonctionnaires", "ecole-privee", "parcoursup", "universite", "audiovisuel"], mesures: ["m10", "m11", "m12", "m13", "m14", "m29", "m51", "m78", "m86", "m116", "m118"] },
  { id: "citoyens", titre: "Pouvoir des citoyens", icone: "urne", teinte: "retraites", sujets: ["ric", "mandat"], mesures: ["m9", "m16", "m20", "m22", "m28", "m41", "m73", "m76", "m77", "m83", "m84", "m91", "m111", "m112", "m113", "m126", "m127", "m128"] },
  { id: "securite", titre: "Sécurité et justice", icone: "securite", teinte: "securite", sujets: ["prisons", "mineurs", "police"], mesures: ["m36", "m37", "m58", "m59", "m61", "m92", "m93", "m94", "m95", "m101"] },
  { id: "immigration", titre: "Immigration", icone: "immigration", teinte: "immigration", sujets: ["immigration-nombre", "controle-frontieres", "droit-sol", "regularisation", "ame", "aides-etrangers", "signes-religieux"], mesures: ["m53", "m101", "m102", "m132", "m133"] },
  { id: "ecologie", titre: "Écologie et énergie", icone: "ecologie", teinte: "ecologie", sujets: ["pesticides", "nucleaire", "eolien", "prix-electricite"], mesures: ["m16", "m17", "m19", "m32", "m43", "m44", "m45", "m47", "m68", "m69", "m70", "m71", "m72", "m122"] },
  { id: "monde", titre: "Politique étrangère et défense", icone: "monde", teinte: "monde", sujets: ["europe", "otan", "ukraine", "israel", "aide-pays-pauvres", "libre-echange", "budget-defense", "service"], mesures: ["m6", "m30", "m32", "m97", "m108", "m113", "m114", "m135", "m136"] },
];

export const themes: { id: Theme; titre: string }[] = [
  { id: "sante", titre: "Santé" },
  { id: "travail", titre: "Travail" },
  { id: "retraites", titre: "Retraites" },
  { id: "impots", titre: "Impôts et budget" },
  { id: "securite", titre: "Sécurité" },
  { id: "immigration", titre: "Immigration" },
  { id: "ecole", titre: "École" },
  { id: "energie", titre: "Énergie" },
  { id: "ecologie", titre: "Écologie et animaux" },
  { id: "monde", titre: "Europe et monde" },
  { id: "institutions", titre: "Institutions" },
  { id: "logement", titre: "Logement" },
];

export const sujets = sujetsJson as Sujet[];
export const positions = positionsJson as Position[];
export const etudes = etudesJson as Etude[];

export const candidats: Candidat[] = [
  { id: "arthaud", prenom: "Nathalie", nom: "Arthaud", parti: "Lutte ouvrière", statut: "Partiel", programme: "https://www.lutte-ouvriere.org/medias/document/fichiers/2026/11/Depliant-NA-3nov.pdf" },
  { id: "asselineau", prenom: "François", nom: "Asselineau", parti: "UPR", statut: "Aucun trouvé", note: "Programme 2027 annoncé « prochainement » par l’UPR. Les programmes de 2012, 2017 et 2022 ne sont pas comptés." },
  { id: "attal", prenom: "Gabriel", nom: "Attal", parti: "Renaissance", statut: "En construction", programme: "https://attalpresident.fr/programme" },
  { id: "batho", prenom: "Delphine", nom: "Batho", parti: "Génération écologie", statut: "Partiel", programme: "https://www.delphinebatho.fr/priorites/" },
  { id: "becht", prenom: "Olivier", nom: "Becht", parti: "Sans parti indiqué", statut: "Complet", programme: "https://becht2027.fr/projet-france/le-livre/" },
  { id: "bertrand", prenom: "Xavier", nom: "Bertrand", parti: "Nous France", statut: "Aucun trouvé", note: "Pages de programme vides sur le site de Nous France le 25 décembre 2026." },
  { id: "branco", prenom: "Juan", nom: "Branco", parti: "Les Ruches", statut: "Complet", programme: "https://ruches.org/projet-1784217879253.pdf" },
  { id: "dupont-aignan", prenom: "Nicolas", nom: "Dupont-Aignan", parti: "Debout la France", statut: "Partiel", programme: "https://www.debout-la-france.fr/notre-projet/", note: "Seules les pages marquées 2027 sur son site sont lues." },
  { id: "durif", prenom: "Sylvain", nom: "Durif", parti: "Elvita", statut: "Aucun trouvé", note: "Aucun programme officiel trouvé le 25 décembre 2026." },
  { id: "egger", prenom: "Clara", nom: "Egger", parti: "Solution démocratique", statut: "Partiel", programme: "https://solutiondemocratique.fr/wp-content/uploads/2026/11/Programme-de-Solution-Democratique-a-lelection-presidentielle-2027.pdf", note: "Sa campagne porte sur le référendum d’initiative citoyenne et renvoie les autres choix au vote." },
  { id: "glucksmann", prenom: "Raphaël", nom: "Glucksmann", parti: "Place publique", statut: "Partiel", programme: "https://place-publique.eu/document/6J8wjk3EW8dBCLwKxa7J96/projet-placepublique-acte1.pdf" },
  { id: "kazib", prenom: "Anasse", nom: "Kazib", parti: "Révolution permanente", statut: "Partiel", programme: "https://anasse2027.fr/programme" },
  { id: "labib", prenom: "Selma", nom: "Labib", parti: "NPA-Révolutionnaires", statut: "Aucun trouvé", note: "Discours et articles du NPA-Révolutionnaires, mais pas de programme 2027 trouvé le 25 décembre 2026." },
  { id: "lalanne", prenom: "Francis", nom: "Lalanne", parti: "Sans parti indiqué", statut: "Partiel", programme: "https://dieudolalanne2027.com/programme/" },
  { id: "legrand", prenom: "Pierre", nom: "Legrand", parti: "Citoyens souverains", statut: "Aucun trouvé", note: "Aucun programme officiel trouvé le 25 décembre 2026." },
  { id: "le-pen", prenom: "Marine", nom: "Le Pen", parti: "Rassemblement national", statut: "Partiel", programme: "https://marinelepen.com/", note: "Mesures publiées une à une, pas de programme complet le 25 décembre 2026." },
  { id: "lisnard", prenom: "David", nom: "Lisnard", parti: "Nouvelle Énergie", statut: "En construction", programme: "https://www.unenouvelleenergie.fr/notre-programme/" },
  { id: "markovic", prenom: "Mira", nom: "Markovic", parti: "Parti animaliste", statut: "Aucun trouvé", note: "Sa page 2027 ne contient aucune mesure le 25 décembre 2026. Le programme de 2022 n’est pas compté." },
  { id: "mathieu", prenom: "Benoît", nom: "Mathieu", parti: "Sans parti indiqué", statut: "Partiel", programme: "https://benoitmathieu2027.fr/programme", note: "Sa campagne porte sur une nouvelle Constitution, sans programme économique ni social, par choix." },
  { id: "melenchon", prenom: "Jean-Luc", nom: "Mélenchon", parti: "La France insoumise", statut: "Complet", programme: "https://melenchon2027.fr/programme/livre/" },
  { id: "mikolajczak", prenom: "Antoine", nom: "Mikolajczak", parti: "Équinoxe", statut: "Partiel", programme: "https://parti-equinoxe.fr/programme-2027/" },
  { id: "mlekuz", prenom: "Manolo", nom: "Mlekuz", parti: "Trajectoire", statut: "Partiel", programme: "https://trajectoire2027.fr/programme", note: "Sa campagne porte sur une nouvelle Constitution." },
  { id: "philippe", prenom: "Édouard", nom: "Philippe", parti: "Horizons", statut: "En construction", programme: "https://www.edouardphilippe.fr/programme" },
  { id: "philippot", prenom: "Florian", nom: "Philippot", parti: "Les Patriotes", statut: "Complet", programme: "https://les-patriotes.fr/wp-content/uploads/2026/09/Projet-pour-la-France-2026-v2.pdf" },
  { id: "platret", prenom: "Gilles", nom: "Platret", parti: "Divers droite", statut: "Aucun trouvé", note: "Aucun programme officiel trouvé le 25 décembre 2026." },
  { id: "polony", prenom: "Natacha", nom: "Polony", parti: "Sans parti indiqué", statut: "En construction", programme: "https://www.npolony.fr/projet" },
  { id: "retailleau", prenom: "Bruno", nom: "Retailleau", parti: "Les Républicains", statut: "En construction", programme: "https://www.avecretailleau.fr/projet" },
  { id: "riner", prenom: "Teddy", nom: "Riner", parti: "Sans parti indiqué", statut: "En construction", programme: "https://www.riner2027.fr/", note: "Dix engagements généraux publiés, mesures détaillées annoncées mais pas en ligne le 25 décembre 2026." },
  { id: "roussel", prenom: "Fabien", nom: "Roussel", parti: "Parti communiste", statut: "Partiel", programme: "https://www.fabienroussel2027.fr/pages/1rwsiNi7SAI0XvTGq0MO4N/nos-propositions" },
  { id: "villepin", prenom: "Dominique", nom: "de Villepin", parti: "La France humaniste", statut: "Complet", programme: "https://lafrancehumaniste.fr/programme/reussir-a-nouveau/" },
  { id: "zemmour", prenom: "Éric", nom: "Zemmour", parti: "Reconquête", statut: "Partiel", programme: "https://assets.ericzemmour.fr/ressources/tracts/avenir-est-a-nous.pdf" },
];
