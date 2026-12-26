# Méthode

Ce que le site compte, ce qu'il écarte, et ses limites. Les études qui appuient ces choix sont dans
[RECHERCHE.md](RECHERCHE.md). Les chiffres de ce document datent du 25 et du 26 décembre 2026.

## But

Montrer de quels programmes vos idées sont proches, texte et source à l'appui. Le site ne devine pas un vote et
ne recommande personne. Les réponses restent sur l'appareil : ni compte, ni statistiques, ni réponse dans l'adresse.

## Choix des sujets

53 sujets possibles ont été écrits avant de lire les programmes ([SUJETS-RESERVE.txt](SUJETS-RESERVE.txt)). Chacun
porte sur une décision que l'État peut prendre. Un thème entre s'il figure parmi les préoccupations mesurées par au
moins deux de ces enquêtes, ou si les programmes s'y opposent assez :

- [Ipsos bva-CESI, décembre 2026](https://www.ipsos.com/sites/default/files/ct/news/documents/2026-12/Ipsos-bva-CESI-La-Tribune-Dimanche-Barometre-Politique-decembre-2026.pdf)
- [Enquête électorale Cevipof, vague 4](https://www.ipsos.com/sites/default/files/ct/news/documents/2026-12/enquete-electorale-francaise-2026-vague-4-rapport-complet-web.pdf)
- [Fractures françaises 2026](https://www.jean-jaures.org/publication/une-france-en-colere-mais-pas-resignee-les-grands-enseignements-de-fractures-francaises-2026/)
- [CSA pour CNEWS, Europe 1 et le JDD, 15 octobre 2026](https://www.cnews.fr/france/2026-10-15/sondage-pouvoir-dachat-insecurite-et-sante-au-coeur-des-priorites-des-francais), lu dans l'article du commanditaire

Les trois premières sont réalisées par Ipsos, la quatrième par CSA : deux instituts, pas quatre.

Un sujet entre si au moins 5 candidats prennent position et si au moins deux réponses différentes sont défendues. Un
thème réduit à une question en prend une deuxième dès 4 positions.

**À savoir.** Le seuil était d'abord de 8 positions. Il a été abaissé après un premier classement, en sachant quels
sujets entraient. Plusieurs questions n'ont donc qu'un ou deux candidats d'un côté. Des sujets oubliés au départ ont
été ajoutés ensuite : dette publique, voile et signes religieux, nombre de fonctionnaires, règles de la police, aides
sociales des étrangers, audiovisuel public, sélection à l'université, fin de vie, Israël, aide aux pays pauvres.

## Questions

Une question porte sur un sens (plus, moins, comme aujourd'hui), avec des réponses concrètes tirées des programmes.
S'y ajoutent des réponses que des lecteurs peuvent avoir sans qu'aucun candidat les porte. La règle en vigueur est
rappelée avec sa source. Le montant exact voulu par un candidat est écrit sous sa réponse et ne compte pas. Sur
quelques sujets, plusieurs réponses sont possibles. Le sens des réponses est tiré au sort une fois par appareil.

## Positions

1. Un candidat est rattaché à une réponse seulement si sa phrase le permet : un lecteur ordinaire la range sans
   hésiter, et le candidat signerait la réponse telle quelle. Trop vague : affichée, non comptée.
2. « Pas de position trouvée » ne vaut ni neutre ni désaccord.
3. Comptent : le programme 2027, un texte signé, un discours ou un entretien du candidat, datés de 2026, avec lien et
   date. Pour Israël et l'aide aux pays pauvres, depuis janvier 2025. Le programme prime, sauf déclaration plus récente
   qui le contredit clairement. Un texte du parti seul ou d'une élection passée ne compte pas, un vote non plus.
4. Les autres comparateurs servent à trouver un document, jamais de source.
5. Chaque citation est retrouvée mot pour mot dans sa page par un script. Des lecteurs automatiques (des modèles
   d'IA) la classent sans voir le nom du candidat. Leurs désaccords sont tranchés un par un sur le texte.
6. Un site qui refuse la lecture automatique n'est pas contourné : la presse, ou une lecture à la main.

Les citations de vidéos viennent souvent de sous-titres automatiques. Aucune relecture humaine complète n'a été faite.

## Calcul du quiz

On choisit deux ou trois thèmes et on répond à toutes leurs questions. Trois questions au plus précisent une réponse.
Puis viennent 6 à 12 questions hors de ces thèmes, choisies une par une : celle qui sépare le plus les dix candidats
en tête à ce moment.

- Réponse identique : +1. Désaccord : −1. Réponse voisine ou autre version de la même idée : 0. À choix multiple :
  selon la part commune.
- Poids 2 dans un thème choisi, 1 ailleurs, doublé par « Ça compte double pour moi ».
- La somme est divisée par le poids total plus 4, pour ne pas mettre en tête un candidat comparé sur trois réponses.
- Trois noms au plus, ex æquo compris au-delà, avec deux accords au moins.
- Avis connu sur moins d'un tiers des réponses : montré à part, « On n'en sait pas assez », jamais classé.

**Départager.** On juge ensuite les mesures phares des noms retenus, même nombre pour chacun si possible. La moyenne de
ces avis, fois 0,5, s'ajoute au score du quiz. Elle change l'ordre, jamais la liste.

## Second tour

Une page à part montre le candidat le plus loin et le plus proche de vos réponses, puis compare deux à deux ceux de votre
choix. Elle reprend les réponses du quiz et pose 10 questions au plus, choisies parce qu'elles séparent ces candidats.

**Qui est comparé.** Tous ceux qui atteignent 3 % dans au moins une des cinq listes testées par la dernière grande enquête
Ipsos (12 490 personnes, 26 novembre au 3 décembre 2026,
[notice officielle](https://www.commission-des-sondages.fr/files/notices/2026/decembre/10415-pres-enquete-electorale-v4-ipsos-bva-6-decembre.pdf#page=31)),
et dont l'avis est connu sur au moins un tiers de nos sujets. Meilleur score de chacun dans `src/finalistes.json`. Neuf
passent les deux conditions. Teddy Riner atteint 3 %, mais son avis n'est connu que sur 2 sujets sur 45 : il est cité, pas
comparé. Marine Tondelier atteignait 3 % aussi ; elle s'est retirée en décembre.

- Pour un duel, seuls comptent les sujets où l'avis des deux est connu et où l'un est plus proche de vous que l'autre. Il
  en faut trois, sinon « On n'en sait pas assez ».
- Écart de moins d'un cinquième du total : « Presque à égalité ».
- « Les deux sont loin » : chacun a au moins deux fois plus de désaccords que d'accords.

**Vérifié avec des profils simulés** qui ne répondent qu'aux 10 questions :

- Qui répond comme un candidat le trouve premier : 100 % pour les neuf, et de 94 à 100 % si 15 % des réponses sont
  données au hasard.
- 3 000 profils au hasard : chacun sort « le plus loin » dans 7 à 14 % des cas, pour 11 % attendus. À cinq candidats,
  Marine Le Pen sortait à 38 %.
- La couleur d'un duel dit la taille de l'écart : « un peu », « nettement » à partir de 0,35, « franchement » à partir de
  0,6. L'écart va de 0 à 1 et il est réduit quand il repose sur peu de sujets : « franchement » en demande au moins cinq.
  Sur 900 profils simulés, le gagnant des 10 questions l'est aussi sur les autres sujets dans plus de 8 duels sur 10 pour
  « franchement », environ 6 sur 10 pour « nettement », à peine plus d'un sur deux pour « un peu ».
- Limite : 31 % des duels restent sans réponse avec ces 10 questions, faute de trois sujets qui les séparent. Il en
  resterait 13 % avec 15 questions. Le quiz du premier tour fait baisser ce nombre.

## Mesures phares

Jusqu'à 5 par candidat, dans l'ordre où il les met en avant : sa liste de priorités, sa page d'accueil, son tract, son
discours de lancement. Une formule qui énonce seulement un objectif partagé par presque tous n'est pas posée dans le
départage. La plupart de ces mesures n'ont pas été cherchées chez les autres candidats.

## Vérifier le calcul

`bun outils/simulation.ts 900` crée des profils qui pensent comme un candidat et regarde si le quiz le retrouve. Avec les
thèmes tirés au sort, il est retrouvé dans environ 65 % des cas et affiché à part, faute de positions connues, dans
12 à 13 %. Le résultat dépend des questions posées et de ce qu'on a trouvé chez chaque candidat.

## Études

Travaux publics ou universitaires d'abord. Un centre de réflexion est admis avec son orientation indiquée. Pour chaque
sujet : ce qui est mesuré, ce qui est projeté, où les études divergent, ce qui relève d'un choix. Beaucoup sont
étrangères ou anciennes, la limite est écrite sous chacune.

## Signatures

Avant la collecte officielle, seulement des promesses annoncées, datées et sourcées, jamais présentées comme validées.
Les signatures de 2022 viennent du fichier du Conseil constitutionnel.
