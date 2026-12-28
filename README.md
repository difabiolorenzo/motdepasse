<p align="center">
  <a href="https://difabiolorenzo.github.io/motdepasse/"><img src="src/img/readme/banniere.png" alt="Mot de passe : faites deviner le mot à votre équipe"></a>
</p>

# Mot de Passe

Jeu de devinettes de mots inspiré de l'émission télévisée *Mot de Passe*. Le jeu tire des mots aléatoires dans sa propre liste (`mots.js`) ou depuis l'API [trouve-mot.fr](https://trouve-mot.fr/), et les joueurs doivent les faire deviner à leur équipe.

## Nouveautés de la version 1.0.0

- **Le jeu fonctionne sans internet** : ses mots viennent d'une liste locale, et il s'ouvre hors ligne après une première visite
- Installation comme une application, avec de nouvelles icônes
- Interface refaite dans le style d'origine, avec un mode sombre

## Captures d'écran

| Accueil | Paramètres | Partie | Fin de partie |
| :---: | :---: | :---: | :---: |
| <img src="src/img/readme/accueil.png" width="200" alt="Accueil : boutons Lancer et Paramètres, règles et crédits"> | <img src="src/img/readme/parametres.png" width="200" alt="Paramètres : nombre de mots, source des mots et chronomètres"> | <img src="src/img/readme/partie.png" width="200" alt="Partie en cours : chronomètre, suivi des mots, mot à deviner et boutons Raté, Passer et Trouvé"> | <img src="src/img/readme/fin-de-partie.png" width="200" alt="Fin de partie : 4 mots trouvés sur 5, avec le résultat de chaque mot"> |

Sur ordinateur, en mode sombre (le jeu suit le réglage de l'appareil) :

<img src="src/img/readme/ordinateur-sombre.png" alt="Partie en cours sur un écran d'ordinateur, en mode sombre">

## Fonctionnalités

- **Jouable hors ligne** : après une première ouverture en ligne, le jeu et sa liste de mots restent sur l'appareil
- Tirage de mots aléatoires dans la liste du jeu (`mots.js`) ou depuis l'API trouve-mot.fr
- Chronomètre global ou par mot
- Système de passe (mot repassé en fin de liste)
- Indicateurs visuels par mot (correct, raté, passé)
- Récap en fin de partie
- Système de design accessible et responsive, tiré du style d'origine (`tokens.css`, `style.css`)
- Application web progressive (PWA) : installable sur téléphone et ordinateur

## Utilisation

Ouvrez `index.html` dans un navigateur ou hébergez les fichiers sur un serveur web.

1. Cliquez sur **Lancer** pour démarrer une partie
2. Un mot s'affiche, les joueurs doivent le faire deviner
3. Utilisez les boutons :
   - **Trouvé** (coche) : mot trouvé
   - **Passer** (flèche) : passer le mot
   - **Raté** (croix) : mot non trouvé
4. Consultez le récap en fin de partie

## Paramètres

- Nombre de mots (1 à 10)
- Source des mots : liste du jeu (par défaut) ou trouve-mot.fr (connexion internet nécessaire)
- Chronomètre global ou par mot
- Durée du chronomètre

## Règles

- Pas de mime
- Pas de mot composé
- Pas de mot de même famille
- Pas de mot commençant par le même son

## Technologies

- HTML / CSS / JavaScript vanilla
- Aucune bibliothèque externe : icônes dessinées pour le jeu, police de l'appareil
- [API trouve-mot.fr](https://trouve-mot.fr/) par [Brice Eliasse](https://brice-eliasse.com/)
- PWA (`Manifest.webmanifest`, `sw.js`)

## Crédits

Développé avec l'aide de [Claude](https://claude.ai/), l'IA d'Anthropic.

## Licence

MIT, sauf la liste de mots `mots.js`, tirée de [Lexique 3.83](http://www.lexique.org/) (Boris New et Christophe Pallier) et sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr).
