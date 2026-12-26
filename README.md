[![Qui porte mes idées ? Présidentielle 2027](.github/entete.png)](https://2027.sylve.org)

# presidentielle-2027

**Compare les programmes des candidats à la présidentielle de 2027 à vos idées, avec leurs phrases exactes et les
sources.**

En ligne : https://2027.sylve.org

- **Le quiz** : une vingtaine de questions sans voir les noms, puis les candidats les plus proches de vos réponses.
- **Quiz du 2e tour** : parmi neuf candidats, le plus loin et le plus proche de vos réponses, puis les duels de votre choix.
- **Candidats** : pour chacun, ses mesures phares, ses refus, ses positions et l'état de ses 500 signatures.
- **Par sujet** : la règle actuelle, qui veut quoi, et ce que disent les études.

Ce n'est pas un conseil de vote. Vos réponses restent sur votre appareil : le site n'a ni compte, ni traceur, ni serveur
qui les reçoive.

## D'où viennent les positions

- **Relevé** : le programme 2027 du candidat, ses textes signés, ses discours et ses entretiens. Pas les textes d'une
  élection passée, ni ceux du parti seul.
- **Source** : chaque position porte la phrase exacte, la date et le lien vers la page. Un script vérifie que la phrase
  s'y trouve mot pour mot.
- **Classement** : des modèles d'IA rangent chaque phrase sans voir le nom du candidat. Un désaccord est tranché sur
  le texte. Une phrase trop vague est affichée mais ne compte pas.
- **Limites** : il n'y a pas eu de relecture humaine complète, et on en sait moins sur les petits candidats.

Le détail est dans [la méthode](docs/METHODE.md), les études qui l'appuient dans [les recherches](docs/RECHERCHE.md).

## Signaler une erreur

Une phrase mal classée, une source périmée, une position oubliée : ouvrez une
[issue](https://github.com/s0lness/presidentielle-2027/issues) avec le nom du candidat, le sujet et le lien vers la page qui le montre.
N'y mettez pas vos propres réponses au quiz.

## Lancer

Il faut [Bun](https://bun.sh).

```sh
bun install
bun run servir            # http://127.0.0.1:8427, reconstruit à chaque lancement
bun run types             # vérifie les types
bun run build             # construit le site dans dist/
bun outils/simulation.ts 900 # essaie le quiz sur des profils simulés, une minute environ
```

Le site est statique. Les positions sont dans `src/positions.json`, les questions dans `src/sujets.json`, le calcul dans
`src/idees.ts`.

## Photos

Les portraits viennent de Wikimedia Commons ou de l'espace presse des candidats, recadrés et passés en deux couleurs.
Ils gardent la licence de leur auteur : CC0, CC BY 2.0, CC BY 4.0, CC BY-SA 3.0 ou CC BY-SA 4.0. L'auteur, l'année,
la licence et la page d'origine de chacun sont dans `src/portraits.json` et sur https://2027.sylve.org/#/credits.
Sans photo libre, le site montre des initiales.

## Licence

Code sous licence [MIT](LICENSE). Les citations restent à leurs auteurs, et les photos gardent la licence indiquée plus haut.
