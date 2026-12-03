---
title: Utiliser un Zwift Click (ou Play, Ride) sans Zwift
description: Utiliser un Zwift Click, Play ou Ride comme manette et télécommande gratuite pour ton home trainer connecté, sans l'application Zwift : ce qui fonctionne, ce qui a été testé sur un vrai Click, la vérification des touches et les limites.
date: 2026-11-18
order: 5
kind: guide
image: keycheck
---
Un Zwift Click est une petite manette Bluetooth avec des touches + et −. Tu peux l'utiliser sans Zwift, pour changer de vitesse et comme télécommande dans Spindro, une application gratuite et open source pour home trainer connecté. Elle fonctionne sans compte Zwift, sans l'application Zwift et sans aucune connexion aux serveurs de Zwift. C'est vrai aussi, en théorie, pour le Zwift Play et le Zwift Ride. Cette page dit ce que nous avons réellement testé, c'est-à-dire moins que la manette entière.

![La vérification des touches : elle montre quelle touche l'application reçoit d'un Zwift Click.](shot:keycheck)

## Ce que nous avons testé sur du vrai matériel

Seules les **touches + et − d'un Click v2** ont été utilisées sur un vrai appareil, un Click livré avec un Van Rysel D100. Elles fonctionnent. Les flèches et les touches A, B, Y et Z suivent des tables open source et ne sont pas confirmées. Le Zwift Play et le Zwift Ride ont été écrits à partir de projets open source et testés uniquement avec des appareils simulés.

Donc : utilise les touches + et − en confiance, et considère tout le reste comme « devrait fonctionner, à vérifier ».

## Ce que font les touches

- En mode **vitesses virtuelles**, + monte une vitesse et − en descend une.
- En mode **ERG**, + et − changent la cible de puissance de 5 W.
- Pendant un **entraînement**, elles augmentent ou baissent l'intensité de 5 %.
- **Dans les menus**, les flèches déplacent la sélection, A valide et B revient en arrière : pas besoin de toucher le téléphone posé sur le cintre. Ces touches font partie de celles qui ne sont pas confirmées.
- Appuyer sur + et − en même temps ouvre le menu de la manette.

## Le connecter

Utilise le même bouton **Ajouter un appareil** que pour le home trainer. Un seul bouton connecte tous les modèles : Spindro cherche un appareil Bluetooth nommé Zwift ou qui propose le service des manettes Zwift. Appuie une fois sur une touche pour que l'application sache de quel modèle il s'agit.

Un home trainer qui expose aussi le service Zwift, comme le D100, est traité comme un home trainer et jamais comme une manette. Le Click est un appareil à part.

## La vérification des touches

Comme la plupart des touches ne sont pas confirmées, Spindro intègre une **vérification des touches**. Ouvre **Appareils**, puis **Options avancées**, et appuie sur **Vérifie ta manette**, ou passe par le menu de la manette. Appuie sur n'importe quelle touche : elle s'allume à l'écran, et tu vois ce que l'application reçoit. Tu peux attribuer un rôle à une touche (+, −, haut, bas, valider, retour, aucun), et l'application produit un court rapport que tu peux nous envoyer. C'est ainsi qu'une touche non confirmée devient une touche confirmée.

## Les limites et ce qui peut mal tourner

- **Firmware chiffré.** Certaines versions du firmware du Play et du Ride chiffrent les messages des touches. Nous n'avons pas mis en œuvre l'échange chiffré : sur ces versions, les touches peuvent ne rien faire. Dans ce cas, utilise les boutons à l'écran.
- **Play gauche et droit.** Les deux manettes Play envoient les mêmes champs : l'application ne peut pas les distinguer et leur donne les mêmes rôles.
- **Click v1.** Nous ne l'avons pas testé.
- **L'application Android et deux manettes à la fois** n'ont pas été essayées sur du vrai matériel.
- **Les noms appartiennent à Zwift.** Zwift, Click, Play et Ride sont des marques de leurs propriétaires. Spindro n'est pas affilié à Zwift, n'utilise aucun code de Zwift et ne parle qu'à la manette, en Bluetooth.

La prise en charge de ces manettes vient de travaux open source sur le protocole Bluetooth, utilisés pour que du matériel qui t'appartient fonctionne avec une application gratuite.

## Questions

### Puis-je utiliser un Zwift Click sans Zwift ?

Oui, dans Spindro. Il ne faut ni compte Zwift ni application Zwift. Nous avons testé les touches + et − d'un Click v2 sur un vrai appareil.

### Un Zwift Play ou un Zwift Ride fonctionnent-ils ?

Ils sont pris en charge par le code, mais testés uniquement avec des appareils simulés. Certains firmwares chiffrent les boutons, ce que Spindro ne gère pas.

### Quelles touches sont confirmées ?

Seulement + et − sur un Click v2. Utilise la vérification des touches de l'application pour voir ce qu'envoient les autres touches.
