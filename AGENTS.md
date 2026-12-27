# 2027

« Qui porte mes idées ? » : comparateur des programmes de la présidentielle 2027, en ligne sur https://2027.sylve.org
(`noindex`). Présentation et installation : `README.md`. Règles de position et calcul : `docs/METHODE.md`.

- `src/donnees.ts` : candidats et thèmes. `src/sujets.json`, `positions.json`, `etudes.json` : contenu. `controle.json` : écarts entre lecteurs.
- `src/idees.ts` : parcours, calcul, sélection des mesures. `src/versions.json` : versions d'une même réponse. `src/app.ts` : vues, jeu. `outils/build.ts` produit `dist/`.
- `outils/simulation.ts` : profils simulés, avec le vrai calcul. `bun outils/simulation.ts 900` (une minute), à relancer après tout changement de données ou de sélection.
- `outils/rejeu.ts` : rejoue de vraies réponses avec le code et les données de la version où elles ont été données, puis avec ceux d'ici. `bun outils/rejeu.ts` après tout changement de questions, de positions ou de calcul (`--depuis <commit>` pour un autre départ), `bun outils/rejeu.ts --ajouter <prénom> < texte` pour une nouvelle fiche. Le texte vient du bouton « Copier mes réponses », visible sur l'accueil et le résultat à l'adresse `/?test=1` seulement. Fiches dans `fiches/` du dépôt principal, jamais dans git : ce sont des opinions politiques. Rien n'est envoyé par le site (25/12/2026 : pour ses données de test, pas une fonction pour les visiteurs).
- Veille (26/12/2026) : mardi et vendredi, sur la machine de l'auteur. Consigne `veille/veille-2027.md`, commandes `veille/veille.ts`, sites et médias admis `veille/sites.ts`, état hors git `veille/etat/`.
  Publie seule les promesses de parrainage. Toute position attend un accord humain : la commande `appliquer <numéro>` l'écrit et la publie ensuite. Chaque phrase est relue mot pour mot dans sa page, puis classée par deux lecteurs qui ne voient pas le nom.
  Zemmour (403) et Lalanne refusent la lecture automatique : à lire à la main. Vidéos, sujets à choix multiple et mesures phares : en session. La routine lit le web, elle n'a donc que ses commandes, jamais `appliquer`.
  `VEILLE_OUTILS` désigne le dossier qui fournit `lanceur.ts` (appel du modèle) et `notify.ts` (alerte), hors de ce dépôt ; sans lui, `lire`, `positions`, `relever` et `nouveautes` marchent. `PDFTOTEXT` désigne l'outil PDF s'il n'est pas dans le PATH.
- `docs/RECHERCHE.md` : études sur la méthode.
- Lancer : `bun install`, `bun run servir`, puis http://127.0.0.1:8427. Avant un push : `bun run types && bun run build`.
- Déployer : `git push` sur `main`, Cloudflare Pages (projet `programmes-2027`) construit (`bun install && bun run build`, sortie `dist`).

## Design

Direction grand public. Depuis le 25/12/2026 : des couleurs, des réponses nuancées, passage direct
à la question suivante avec retour possible, le jeu « Qui a dit ça ? », des photos traitées de façon homogène.

- Une couleur par thème, jamais par candidat ou parti. Vert et rouge : juste ou faux dans le jeu, recettes et dépenses dans le budget et, depuis le 26/12/2026 (demande de Sylve : « vert rouge gris que ce soit simple à comprendre »), accord et désaccord. Un seul code partout, site, image et texte collé : rouge ✕ désaccord, gris ~ proche, vert ✓ accord, tiret sans couleur quand rien n'est trouvé. Toujours dans l'ordre ✕ ~ ✓, de gauche à droite et de haut en bas (demande de Sylve, 26/12/2026 : « mets tjrs pas d'accord à gauche et d'accord à droite ») : `ORDRE` dans `src/partage.ts`, seul endroit où il s'écrit ; candidats du plus loin à gauche au plus proche à droite. Toujours le signe avec la couleur : vert et rouge se confondent pour un daltonien. La couleur porte sur la réponse, jamais sur un portrait ou un nom. Au 2e tour (26/12/2026), une barre rouge, gris, vert sous chaque portrait remplace le dégradé (essayé aussi : un axe à l'échelle, où les points se chevauchent), et le détail d'un duel met d'abord les sujets qui séparent les deux candidats. La fiche d'un candidat et le détail d'un duel partagent `rangeeSujet()` : icône du sujet, réponses, signe ; désaccords, proches, accords, en une colonne sur téléphone (26/12/2026).
- Une seule police, celle du système, citations comprises (25/12/2026). Dans une carte : 17 px gras pour le titre, 15 px pour tout le reste. Aucun logo de parti.
- `src/portraits.json` : photos libres et crédits. Ne jamais corriger la luminosité d'un visage.
- `src/icones.ts` : une icône au trait par thème (25/12/2026).
- `insecables` dans `app.ts` empêche de couper un nombre ou une unité en fin de ligne.

## Pièges

- « Qui a dit ça ? » (25/12/2026) : `src/jeu.json`, choisi à la main. Une phrase complète, claire seule, une
  mesure précise. Aucun des trois autres candidats proposés ne doit défendre la même chose : le vérifier dans leur programme.
- La couleur de page (`--page`) est sur `html` et `body`. Safari iOS 26 recopie celle de `html` derrière l'heure et sous sa barre, et ignore `theme-color`.
  Bandes d'une ancienne teinte vues le 25/12/2026 : `accorder` change `html` de 1 % pendant 100 ms, deux fois, pour forcer la relecture. À confirmer sur l'iPhone.
  Aucun élément teinté `fixed` ou `sticky` au bord de l'écran : Safari en prend la couleur et peut la garder.
- Un candidat dont l'avis est connu sur moins d'un tiers des
  réponses est montré à part, « On n'en sait pas assez », avec la raison (nouveau tri, 25/12/2026).
- Toujours en clair, même si l'appareil est en sombre (25/12/2026). Pas de mode sombre, ne pas le reproposer (réponse de Sylve, 26/12/2026). Certains lecteurs forcent le sombre avec leur navigateur ou une extension, qui recolore fonds et textes mais laisse ombres, dégradés et images : un signe utile passe par `currentColor` ou se lit sur blanc comme sur noir, jamais par un dégradé (26/12/2026). Page candidat : mesures phares et refus en cartes, la couleur du thème.
- « Ce qui compte pour vous » (25/12/2026, remplace le choix sujet par sujet, jugé trop précis et trop long) : onze grandes idées à cocher,
  `grandesIdees` dans `donnees.ts`, choix gardé dans `2027:compte` (jamais `2027:idees`, la clé des réponses du quiz : la confusion a fait planter Candidats et effacé des réponses le 25/12/2026) ; tant que rien n'est coché, les thèmes du quiz servent. Sur chaque candidat, mesures puis positions liées en tête,
  pour ou contre. Aucun effet sur le quiz. Tout nouveau sujet, et toute mesure sans `sujet`, se rattache à au moins une idée.
- Trois étapes nommées en haut de chaque écran (25/12/2026) : ce qui compte, ma shortlist, départager. Le départage a ses
  écrans, change l'ordre, jamais la liste. Le résultat dit sur quoi un candidat est avec ou contre vous, pas des nombres : ils n'aident pas à choisir. Le départage montre les mesures phares des noms retenus, avec leur nom.
- Le départage doit trancher (26/12/2026) : moyenne des avis sur les mesures du candidat (pour 1, contre −1, décisif 2, inacceptable −2, sans avis 0),
  fois `POIDS_DEPARTAGE` (0,5), ajoutée au score du quiz. Simulé sur 350 profils : celui qu'on préfère nettement passe devant 91 à 98 fois sur 100, contre 17 à 72 avec l'ancien calcul. Vraie égalité : « Vous hésitez entre… ».
- 500 signatures (26/12/2026) : `src/signatures.json`, page `#/signatures` et une ligne par candidat. Avant la collecte officielle (fin janvier 2027), seulement des promesses annoncées, datées et sourcées, jamais présentées comme validées.
  Dès la première publication du Conseil constitutionnel, ses chiffres remplacent les promesses. 2022 : compté dans son fichier `parrainagestotal.csv`.
- Accueil sur ordinateur : le jeu, « Recommencer » et la méthode tiennent sur une seule ligne sous les cartes (26/12/2026). Quatre cartes : quiz, second tour, candidats, sujets (26/12/2026) ; tout tient en 1280 × 720.
- Cloudflare fait garder `app.js` et `style.css` 4 h aux navigateurs malgré `_headers` : `outils/build.ts` leur ajoute `?v=`.
- « Recommencer le quiz » (25/12/2026) : sous les boutons du résultat, et sur l’accueil dès qu’une réponse existe. Demande une confirmation, puis efface réponses, sujets et budget.
- Double toucher (26/12/2026) : dans le quiz et le départage, un toucher est ignoré pendant `TEMPS_DE_LIRE` (0,5 s) après chaque nouvel écran, sinon il répond à une question pas encore lue.
- « Déclarés ou pressentis » (26/12/2026) : Xavier Bertrand n'a pas encore annoncé sa candidature et aucune n'est validée. À revoir à la liste officielle.
- Tout montant de `cout` dit qui le donne (« selon son auteur »).
- « Et au second tour ? » (26/12/2026) : `src/second.ts`, page `#/second`, à part du quiz. Logique du moins loin, pas du plus proche. Réponses gardées à part (`second`), celles du quiz reprises et jamais modifiées. Jamais le mot « ennemi ».
  `src/finalistes.json` : les candidats comparés, la règle et le sondage, à revoir à chaque grande enquête. Le soir du premier tour, n'y laisser que les deux qualifiés et revoir les textes qui disent « cinq ».
- Page Candidats (26/12/2026) : signatures promises visibles dans la liste, tri au choix (alphabétique, signatures), au hasard par défaut. L'ordre au hasard est tiré une fois par ouverture du site, pour ne pas bouger au retour d'une fiche.
- « Ne répond pas à notre question » (26/12/2026) remplace « Position pas assez claire » : la phrase est souvent nette, c'est notre question qui ne la couvre pas. La question est rappelée sous la phrase.
- Réponses neutres (26/12/2026) : « Garder cette loi / L'abroger », pas « ce droit » ; « Ce n'est pas la priorité » pour la dette. Le sujet s'appelle « Loi sur l'aide à mourir » pour que « L'abroger » se comprenne sur la fiche d'un candidat.
- Aperçu du second tour (26/12/2026) : `/second-tour`, page produite par `build.ts` avec son titre et `src/apercu-second.png`, car une messagerie ne lit pas ce qui suit le `#`. `afficher` met l'adresse à `/second-tour` sur ces écrans et à `/` ailleurs. Au retour arrière entre les deux adresses, le navigateur n'envoie pas `hashchange` : c'est `popstate` qui redessine. Barre du haut : « 1er tour », « 2e tour ».
- Résultat du 2e tour (26/12/2026) : le plus loin à gauche, le plus proche à droite, et le titre répond à la question de la page. Montrer seulement le plus loin prêtait à confusion.
- Rangée du 2e tour (26/12/2026) : les candidats comparables, du plus loin à gauche au plus proche à droite, entre les deux extrêmes sur ordinateur (pleine largeur), en dessous sur téléphone : les extrêmes se voient toujours en premier. Un ordre, pas une mesure : les écarts sont égaux.
- Partage (26/12/2026) : `src/partage.ts` dessine une image sur l'appareil, que la personne envoie elle-même ; jamais de lien contenant des réponses. Case pour cacher ses réponses. L'image tient entière dans le panneau, au-dessus des boutons, barre de Safari affichée (393 × 658) ; celle du 2e tour ne porte que « 2e tour » en grand, les deux cartes et l'adresse : ni question, ni ligne des neuf candidats, ni crédits (demandes de Sylve, 26/12/2026). Les crédits se lisent par « Crédits photo », en bas des pages du 2e tour. Ouvert à tous le 26/12/2026 ; seul « Copier mes réponses » reste derrière `?test`. L'image est prête avant le toucher (iOS refuse `navigator.share` sans geste direct) et les boutons sont bloqués pendant qu'elle se redessine, sinon l'ancienne image, avec les réponses, pourrait partir. « Copier » est toujours là, « Partager » s'ajoute sur téléphone. Le presse-papiers reçoit l'image seule : avec un texte à côté, certaines applis colleraient le texte à la place. L'adresse est donc écrite en grand sur l'image, et jointe au message dans le menu de partage. En texte : `cases()`, dix cases par candidat, dans l'ordre accord, proche, désaccord, encadrées par ✓ et ✕.
- Liste du 2e tour (26/12/2026, demande de l'auteur : plus de candidats) : une règle, jamais un choix à la main. 3 % dans au moins une liste de la dernière grande enquête, et un tiers des sujets connus ; le code écarte et cite seul ceux qui manquent de positions. À une nouvelle enquête : changer `scores`, `regle`, `url` dans `src/finalistes.json`, retirer ceux qui ne sont plus candidats, lancer `bun outils/simulation-second.ts` et mettre à jour `docs/METHODE.md`. Duels (choix de Sylve, 26/12/2026, contre la liste des huit duels d'un candidat, jugée pas claire) : on touche deux candidats, le plus loin s'affiche à gauche et le plus proche à droite, une phrase donne le résultat et jusqu'à quatre sujets disent pourquoi. Un troisième candidat touché remplace le plus ancien des deux. Ni signe à décoder ni légende.
- « Contre » à gauche, « Pour » à droite (25/12/2026).
- Question de précision : une question courte (« Comment ? », « Jusqu’où ? »), puis dessous le choix déjà fait dans un encadré (« Vous voulez… »).
  Les deux textes sont écrits à la main dans `versions.json` (`choix`, `suite`).
  Dessous, le chiffre actuel pour comparer (25/12/2026) : celui du sujet, ou un `repere` propre à la version quand il ne parle pas de la même chose que les réponses.
- Fiche d'un candidat dans le résultat (25/12/2026, contre la longue liste) : trois colonnes, d'accord, proche, en désaccord, une petite carte par sujet ; « Vous » et le nom du candidat face à face
  quand les réponses diffèrent. Sur téléphone, les colonnes glissent de côté. « Pas de position trouvée » reste replié dessous.
- « Sujet par sujet » (25/12/2026, contre le long défilement) : une carte par sujet, les plus clivants d'abord, six visibles ; elle ouvre
  la fiche `<dialog id="feuille">`. Le retour du téléphone la ferme (`pushState`), la page ne bouge pas.
- Avis sur les mesures gardés à part (`duels`), sinon ils changeraient le parcours déjà fait. Le parcours dépend des réponses : changer une réponse peut changer les questions suivantes.
- Page de garde (25/12/2026) : sur ordinateur, présenter le site avant le quiz ; sur téléphone, dire aussi ce qu'est le site, gros bouton visible sans défiler. Pas de dates des tours sur le site (25/12/2026). Menu : « Le quiz ».
- Le site montre de quels programmes les idées sont proches, il ne devine pas le vote.
- Tout sourcer, toujours revenir au texte du programme, ne rien inventer pour un candidat.
- Une nouvelle position passe par deux classements sans nom de candidat, puis la citation est retrouvée dans la page.
- Discours, interviews et textes signés du candidat comptent depuis le 25/12/2026 (`origine` dans `positions.json`). Textes du parti seul : non.
- Un lien vers une vidéo ouvre au moment de la phrase (`&t=`, 3 s avant), calé sur les sous-titres. Deux vidéos sans sous-titres au 25/12/2026 : `rPrZUXhr1_A`, `42SMexUXT5k`.
- Les citations de vidéos viennent de sous-titres automatiques, à réécouter avant toute mise en avant.
- `src/oppositions.json` : 3 refus explicites au plus par candidat, citation exacte, affichés « Ses refus » sous les mesures phares ; aucun effet sur le quiz.
- `src/phares.json` : mesures, sans nom dans `texte` ni `cout`. `rang` = mise en avant par ce candidat ; sans `rang` = porteur trouvé dans
  ses positions. Ne jamais écrire « le seul » pour une mesure sans `sujet` : elle n'a pas été cherchée chez tous.
- debout-la-france.fr : seules les pages marquées « Projet 2027 » comptent. Au 25/12/2026, les pages `/projet/` ne portent plus
  ce titre : retenir celles modifiées fin 2026 (`dateModified`), pas `enseignement-superieur` (2024).
- marinelepen.fr n'est pas le site de campagne, c'est marinelepen.com.
- Les réponses restent dans `localStorage`, jamais dans l'adresse ni sur un serveur.
- `src/_headers` interdit toute connexion sortante et tout script extérieur : ni traceur, ni envoi. Ne pas l'assouplir.
  Il bloque aussi tout attribut `style` dans le HTML : passer par une classe. Le serveur local applique la même règle.
  `no-transform` empêche Cloudflare d'insérer sa mesure d'audience, active sur toute la zone sylve.org. Il coupe aussi la compression : jamais sur le JS ni le CSS (27/12/2026).
- edouardphilippe.fr sans `www` renvoie toute page vers l'accueil : toujours `www.edouardphilippe.fr`.
- Chaque réponse d’un sujet se comprend sans sa question, car la page d’un candidat ne montre que le titre et la réponse : jamais « Oui » seul (25/12/2026, sur Parcoursup).
- Israël et aide aux pays pauvres (25/12/2026) : déclarations acceptées depuis janvier 2025, dit dans la page Méthode. Ailleurs, 2026.
- Page candidat : toutes les positions visibles, sans section à déplier (25/12/2026).
- « Liberté économique » est devenue deux cases, « Budget, impôts et dette » et « Travail et entreprises » (25/12/2026) ; un ancien choix `economie` est repris comme les deux.
- Choix multiple (25/12/2026) sur dette, prix, prix-electricite et logements-sociaux : `plusieurs` dans `sujets.json`, `seule` pour la réponse qui exclut les autres. Réaction gardée jointe par « + ».
  Un candidat a `option` puis `aussi`, seulement les réponses dites dans ses citations. Mêmes réponses exactement : identique, 1. Une partie en commun : proche, mais compté selon la part commune (`partage`), pas 0.
- « Ça compte double pour moi » (25/12/2026) : `doubles` dans `2027:idees`, sur les sujets seulement, multiplie par deux le poids de la réponse. Pas sur les questions de précision.
  Au moins 14 px entre les réponses et ce bouton, même sur fenêtre basse (vu collé) : vérifier aussi en 375x553, 390x600 et 1400x720.
- « Combien coûtent vos réponses ? » (`#/budget`, puis `#/memes` ; 25/12/2026) : `src/budget.json`, un choix par réponse d'un sujet, `effet` en milliards sur le déficit de 2025 (152,5).
  Un montant = une mesure précise, lue à sa source ; sans montant, `effet` absent, dit à l'écran et non compté. Pré-rempli par le quiz, gardé à part (`budget`), ne change ni les réponses ni la liste.
  Écran en boîte de carrés comme dans le jeu (25/12/2026, contre la liste) : `src/boite.ts`. Un carré = un milliard, vert pour les recettes, rouge pour les dépenses,
  plein = réduit le déficit, pointillé = le creuse. Toucher ou glisser une mesure la pose, une seule par sujet ; toucher dans la boîte ouvre la bulle qui la retire.
  Jamais de déficit calculé pour un candidat : les programmes ne sont pas tous chiffrés. institutmontaigne.org refuse les lecteurs automatiques : ne pas l'ouvrir, chercher une autre source.
- Mesures communes avec le jeu (25/12/2026) : la référence est `pieces` dans `src/donnees.ts` du dépôt du jeu. Un choix commun porte `piece` ; montant et lien
  viennent de `src/mesures.json`, copie écrite par `bun outils/mesures.ts <dossier du jeu>`, à relire puis pousser. Jamais pendant la construction : un travail en cours dans le jeu partirait en ligne. Sans montant depuis le 25/12/2026, comme dans le jeu : éolien 5 (chiffre du seul RN), cotisations 3,9 (barème refondu en 2026), chômage 2 (remplacé par l'accord de 2026).
  Ne rattacher que la même mesure. Gardent leur montant : aides aux étrangers (autres aides que `etrang`) et suppression de l'aide médicale. Armée : 6,68 (Sénat) moins 0,25 au texte final
  (https://www.ici.fr/infos/economie-social/budget-2027-les-grandes-mesures-du-texte-en-passe-d-etre-definitivement-adopte-8867547). Aucun lien visible entre les deux sites.
- Le jeu https://budget-2027.sylve.org (autre dépôt) a déjà les montants du budget, relus : les reprendre, ne pas les refaire.
- « Pas assez clair » (25/12/2026, première consigne jugée trop stricte) : une phrase compte si un électeur ordinaire la range sans hésiter et si le candidat signerait la réponse telle quelle. Une mesure partielle compte si son sens est net. Relecture : trois lecteurs sans nom, deux accords suffisent, puis contrôle du contexte.
- Question trop étroite (25/12/2026, sur les logements sociaux) : si une phrase nette tombe dans « pas assez claire », c'est souvent la question qui est mal posée. L'élargir avant d'écarter la phrase.
  Chercher chaque sujet avec plusieurs mots dans les textes de chaque candidat. Les programmes de 2017 et 2022 encore en ligne (Asselineau, Kazib) ne comptent pas.
- Loyers, police, remboursement : recherche web complète le 25/12/2026 pour tous les candidats sans position, 5 phrases sur 64 cases vides. Ne pas la refaire avant de nouveaux programmes. Un vote à l’Assemblée n’est pas une phrase : Attal et Le Pen ont voté la présomption de tir légal, non compté.
- Âge de la retraite : abroger la réforme de 2023 vaut « partir plus tôt », car la règle en vigueur monte à 64 ans
  (Service-Public F14043). C’est ainsi que Le Pen et Glucksmann sont comptés.
- Une question porte sur un sens (plus, moins, comme aujourd’hui), jamais sur un montant. Le chiffre du
  candidat va dans `detail`, sous la réponse, et doit figurer dans sa citation.
- Photos : licence et auteur vérifiés à la source le 25/12/2026 (Commons, ou l'espace presse du candidat). Sans licence claire, initiales.
  Restent en initiales : Labib, Legrand, Markovic. Recherche refaite à fond le 26/12/2026 (Commons, Wikidata, Openverse et Flickr, vidéos YouTube sous Creative Commons, sites des partis) : rien de libre. Les images du NPA-R sur Commons y ont été versées par des tiers, auteur inconnu : ne pas les prendre. Durif : image d'une vidéo CC BY de chatzefratz, licence relue par Commons.
- Aperçu de lien (25/12/2026) : `src/apercu.png`, 1200 × 630, titre et portraits des 31 candidats, tous à la même taille, dans un ordre tiré au sort, initiales sans photo ; `src/apercu-second.png` montre ceux de `finalistes.json` (choix de Sylve, 26/12/2026). Les refaire quand une photo ou une liste change. `robots.txt` laisse lire le site, c’est `noindex` qui le tient hors des moteurs : bloquer `robots.txt` casserait l’aperçu. Titre et texte du lien de base choisis par Sylve (27/12/2026) : « Quiz Présidentielles 2027 », « Trouvez votre candidat sur 2027.sylve.org ». Le titre de l’onglet reste « Qui porte mes idées ? ».
- Barre du haut sous 860 px : 44 px de haut, texte 15 px, étapes du quiz à 18 px au moins de la ligne (25/12/2026, sur Android). Android affiche Roboto, plus large que la police de l’iPhone : contrôler aussi avec Arial, en 360 et 412 px.
- Largeur des textes (26/12/2026) : la police de ce PC est plus étroite que celle d'Apple, un texte qui tient ici peut déborder sur Mac et iPhone. Contrôler en Verdana, à 320, 390, 720 et 1280 px, et mesurer l'écart entre deux textes voisins : 8 px au moins. Dans les duels, des signes (+, ++, +++, =, ?) et non des mots.
- Images de partage (26/12/2026) : le tour écrit en gros, une shortlist au 1er tour, un face à face au 2e. Les réponses sont des opinions politiques : « Montrer aussi mes réponses » est décoché au départ.
- Pas d'avertissement « ce n'est pas un conseil de vote », ni de formule du même genre, sur le site, les images ou le README (Sylve, 26/12/2026). Le site reste neutre : aucun texte ne recommande un candidat.
- Pas de bandeau « version d'essai » (25/12/2026). La date du relevé est dans la page Méthode, à changer à chaque relecture complète des sources.
- Page des sujets (25/12/2026) : les onze `grandesIdees` en cartes, puis leurs sujets en cartes, et une recherche. Un sujet peut être dans plusieurs catégories.
  La recherche lit titre, question, réponses, catégories et `motsCles` (`donnees.ts`, à remplir pour tout nouveau sujet) ; elle reste au retour arrière (`history.state`).
  Dans une catégorie, tri par nombre de candidats avec une phrase sourcée (`presence`), puis mesures rattachées, puis alphabet. Calculé, jamais écrit à la main.
  Ce compte dépend de nos questions et de notre relevé : corrélation de rang 0,37 avec la présence des mots du sujet dans les textes gardés de 28 candidats. Ne pas l'appeler « importance ».
- Le site retient lui-même la hauteur de page (`history.state.y`, `scrollRestoration` à `manual`) : un retour ramène là où on était, un lien ouvre en haut.
- `afficher` redessine tout : la rangée `nav.puces` et la hauteur de page sont remises à leur place quand on passe d'une pilule à l'autre, et la pilule active est toujours montrée.
- Hésitations de l'oral (25/12/2026) : `bun outils/citations.ts` montre avant et après, relire une par une, puis `--ecrire`. La construction s'arrête s'il en reste.
  Seuls « euh », « heu », « hum », « e » isolés et les petits mots répétés tels quels partent. « nous nous », « plus, plus », « bah », « le la » restent.
  Pour vérifier une citation contre sa source, passer les deux dans `propre` (`outils/citations.ts`).
- Quiz sans saut (25/12/2026) : icône ou portrait à gauche, question à droite, contexte dessous ; `.pose` réserve leur hauteur (`--enonce`) ; icône, titre, première réponse et navigation ne bougent
  pas d'un écran à l'autre, en sujet, version et mesure. Une question ou une mesure plus longue que 107 caractères : vérifier qu'elle tient en 375x667. Sur écran trop court, seules les réponses défilent.
