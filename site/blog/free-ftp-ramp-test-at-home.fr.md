---
title: Test FTP en rampe gratuit à la maison, sur home trainer connecté
description: Fais un test FTP en rampe gratuit à la maison sur un home trainer connecté en mode ERG, sans abonnement : 20 W de plus chaque minute, FTP à 75 % de ta meilleure minute.
date: 2026-12-03
order: 3
kind: guide
image: ramptest
---
Tu peux faire un test FTP en rampe gratuit à la maison, avec un home trainer connecté et un navigateur. [Spindro](/fr/) déroule le test en mode ERG : le home trainer ajoute 20 W chaque minute jusqu'à ce que tu ne puisses plus pédaler, et l'application estime ta FTP à 75 % de ta meilleure minute. Pas de compte, pas d'abonnement. Cette page dit comment le test se déroule, comment le chiffre est calculé et où il sert.

![Le test en rampe au palier 8 : la cible est de 240 W, le palier suivant est à 260 W.](shot:ramptest)

## Ce qu'est le test

La FTP est la puissance que tu peux tenir environ une heure. Les entraînements de Spindro sont écrits en pourcentage de la FTP : le chiffre doit donc être à peu près juste.

Le test est un entraînement de la liste, appelé **Test FTP en rampe**. Sa forme est fixe :

- **Échauffement :** 5 minutes à 90 W.
- **Paliers :** une minute chacun. Le palier 1 est à 100 W et chaque palier ajoute 20 W : 120, 140, 160, etc.
- **Fin :** quand tu ne peux plus tourner les jambes.

Les paliers sont en watts fixes, pas en pourcentage : le test est le même quelle que soit la FTP réglée, et + et − ne le changent pas. L'étiquette de l'application indique 15 à 25 minutes. Le chrono affiche 45:00 car la rampe est dessinée jusqu'au palier 40.

## Avant de commencer

- Il faut un home trainer que l'application peut piloter : vois la [page de compatibilité](/fr/compatibility/). Si l'ERG est nouveau pour toi, lis [les entraînements ERG gratuits dans le navigateur](/fr/blog/free-erg-workouts-in-the-browser/).
- Ferme toute autre application qui utilise le home trainer.
- Le test s'arrête à ta limite : fais-le reposé, avec un ventilateur et un bidon, et arrête-toi si tu te sens mal.
- Continue de pédaler. Après l'échauffement, 8 secondes sous 40 rpm terminent le test.

## Faire le test en cinq étapes

1. Ouvre [l'application web](/app/) dans Chrome ou Edge, ou l'application Android, et appuie sur **Connecte ton home-trainer**.
2. Appuie sur **Séances**, va à la fin de la liste et appuie sur **Choisir** sous **Test FTP en rampe**.
3. Commence à pédaler, ou appuie sur **Démarrer**. **Passer le palier** saute l'échauffement si tu es déjà échauffé.
4. Suis les paliers : le home trainer augmente la résistance tout seul chaque minute.
5. Quand tu ne tiens plus, arrête de pédaler ou appuie sur **Terminer l'entraînement**. L'application affiche la FTP estimée et demande s'il faut l'enregistrer. Appuie sur **Oui**.

Si tu n'as jamais réglé de FTP, il y a un raccourci : la première fois que tu choisis un entraînement, l'application demande **Quelle est ta puissance ?** et propose **Faire le test (20 min)**.

## Comment la FTP est calculée

Pendant le test, l'application enregistre ta puissance, une fois par seconde. À la fin, elle cherche ta meilleure minute : la moyenne la plus haute sur 60 secondes d'affilée. Ta FTP vaut 75 % de cette valeur, arrondie au watt.

Un exemple. Tu finis le palier à 280 W et tu lâches après 30 secondes dans le palier à 300 W. Ta meilleure minute est pour moitié à 280 W et pour moitié à 300 W, soit 290 W. La FTP estimée est de 218 W.

L'application demande alors, par exemple : « Meilleure minute : 290 W. Ta FTP estimée est de 218 W (avant : 200 W). On l'enregistre ? » Si la meilleure minute est de 80 W ou moins, elle dit **Test trop court pour estimer ta FTP** et ne change rien.

C'est une estimation tirée d'un effort court. Si les entraînements te semblent ensuite trop faciles ou trop durs, corrige le chiffre à la main.

## Où va le résultat

La FTP est enregistrée sur ton appareil. Elle s'affiche dans les **Réglages**, section **Toi**, où tu peux aussi la saisir (de 80 à 500 W). Dès lors, elle fixe :

- les watts de chaque entraînement et des quatre plans, qui contiennent tous ce test ;
- les couleurs des zones de puissance ;
- les efforts demandés par les [jeux](/fr/blog/games-that-are-workouts/) ;
- la première cible d'une sortie libre en ERG, soit 60 % de la FTP.

Après le test, la sortie continue, avec la cible à 50 % de ta FTP, pour tourner les jambes. Appuie sur **Terminer** quand tu as fini : le test est enregistré comme n'importe quelle sortie et s'exporte en fichier `.fit`.

L'historique estime aussi la FTP depuis n'importe quelle sortie, à 95 % de ta meilleure moyenne sur 20 minutes.

## Limites

- L'application ne demande jamais plus de 600 W au home trainer. Le palier 26 est à 600 W : le test plafonne donc à une FTP estimée d'environ 450 W.
- Si la page se recharge ou si l'application se ferme pendant le test, il ne reprend pas. Recommence-le.
- L'estimation est aussi précise que les watts envoyés par ton home trainer.
- Pas d'iPhone ni d'iPad : leurs navigateurs n'ont pas le Web Bluetooth.

Spindro n'a pas d'offre payante. Ce que coûtent et exigent Zwift, MyWhoosh et Rouvy est dans le [comparatif](/fr/compare/).

## Questions

### Le test FTP en rampe est-il gratuit ?

Oui. Le test, les entraînements et les plans sont gratuits, sans compte et sans abonnement.

### Combien de temps dure le test en rampe ?

Cinq minutes d'échauffement plus une minute par palier. Un cycliste qui s'arrête dans le palier à 280 W a fini en 15 minutes environ.

### Puis-je faire le test sans home trainer connecté ?

Pas vraiment. Avec un simple capteur de puissance, l'application affiche les paliers et enregistre les watts, mais elle ne peut pas régler la résistance. Tu devrais tenir chaque cible toi-même.
