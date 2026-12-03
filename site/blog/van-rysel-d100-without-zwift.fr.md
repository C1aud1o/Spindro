---
title: Van Rysel D100 (Decathlon) sans Zwift : l'application gratuite
description: Une application gratuite pour le home trainer Van Rysel D100 : connexion Bluetooth, mode ERG ou vitesses virtuelles, calibrage de la cadence, et ce que nous avons testé sur le vrai appareil. Sans Zwift, sans abonnement.
date: 2026-11-18
order: 4
kind: guide
image: devices
---
Le Van Rysel D100 est le home trainer connecté vendu par Decathlon, et beaucoup de ses propriétaires cherchent une application pour l'utiliser sans Zwift et sans abonnement. Spindro est une application gratuite et open source faite pour ce home trainer : c'est celui que nous avons testé sur le vrai matériel. Cette page dit ce que nous avons vérifié, comment le connecter, et la seule chose que le D100 fait autrement.

![La fenêtre Appareils avec un Van Rysel D100 connecté.](shot:devices)

## Ce que nous avons testé

Nous avons roulé sur un vrai D100 avec Spindro et vérifié la connexion, les vitesses virtuelles, le mode ERG et le mode pente. Tout a fonctionné. Notre affirmation s'arrête là : un seul home trainer, l'installation d'une seule personne. Si le tien se comporte autrement, dis-le-nous.

Le D100 parle FTMS, le protocole Bluetooth standard des appareils de fitness : il n'y a rien de spécial à installer et aucun compte à créer.

## Le connecter en quatre étapes

1. Ferme toute autre application qui utilise le home trainer (l'application de Decathlon, Zwift, un autre onglet du navigateur). Un home trainer parle à une seule application à la fois.
2. Réveille le home trainer en donnant quelques coups de pédale, pour que son voyant s'allume.
3. Ouvre [l'application web](/app/) dans Chrome ou Edge, ou l'application Android, et appuie sur **Connecte ton home-trainer**. Android demande une fois l'autorisation « Appareils à proximité ».
4. Choisis l'entrée dont le nom contient Van Rysel ou D100. Les watts s'affichent aussitôt.

Si la liste est vide, garde le téléphone à moins de deux mètres et vérifie que rien d'autre n'est connecté au home trainer. Les appareils déjà connus se reconnectent tout seuls quand la plateforme le permet.

## Le D100 n'envoie pas la cadence

Contrairement à beaucoup de home trainers, le D100 ne transmet pas la cadence. Spindro l'estime à partir de la vitesse du volant, avec un coefficient tiré de données du D100. Ce coefficient dépend du plateau et du pignon : mieux vaut le calibrer une fois. Dans les **Réglages**, le calibrage maintient une résistance légère pendant que tu pédales au rythme d'un bip, puis prend une mesure. Si tu as un capteur de cadence, ou un capteur de puissance qui donne la cadence, c'est la vraie valeur qui est utilisée et aucune estimation n'est nécessaire.

## Pourquoi l'application répète la cible de puissance

Le D100 semble fixer sa résistance, pour la puissance demandée, à la vitesse du moment. Si tu accélères, la résistance reste où elle était jusqu'à la commande suivante. En ERG, l'application renvoie donc la cible toutes les deux secondes environ, même quand elle n'a pas changé. Résultat : les watts restent proches de la cible quand ta cadence varie. Le détail technique est dans [notre article sur l'ERG et les vitesses virtuelles](/fr/blog/virtual-gears-and-erg/).

## Choisir un mode

- **ERG :** le home trainer tient les watts que tu fixes. Le meilleur choix pour les entraînements. [En savoir plus sur l'ERG dans le navigateur](/fr/blog/free-erg-workouts-in-the-browser/).
- **Vitesses virtuelles :** 24 rapports que tu passes toi-même.
- **Pente :** le home trainer imite une pente, pour les parcours.

## Un Zwift Click avec ton D100

Le Zwift Click que nous avons testé était livré avec un D100. Nous avons utilisé ses touches + et − sur le vrai matériel : en ERG, elles changent la cible de 5 W ; en mode vitesses, elles changent de vitesse. Nous n'avons pas confirmé les autres touches. [Utiliser un Zwift Click sans Zwift](/fr/blog/zwift-click-without-zwift/).

## Limites

Nous avons testé un seul D100. Nous n'avons pas testé toutes les versions de firmware, et nous ne pouvons pas promettre que l'application se comporte de la même façon sur toutes. Spindro n'est affilié ni à Decathlon ni à Van Rysel, et n'a pas de monde en ligne : il n'y a pas de multijoueur. Pour les autres home trainers, vois la [page de compatibilité](/fr/compatibility/) ; pour les protocoles qu'ils utilisent, [FTMS, Tacx FE-C et Wahoo](/fr/blog/which-smart-trainers-work-with-spindro/).

## Questions

### Le Van Rysel D100 fonctionne-t-il sans Zwift ?

Oui. C'est un home trainer FTMS standard, et Spindro le pilote directement en Bluetooth. Nous avons testé la connexion, les vitesses virtuelles, l'ERG et la pente sur un vrai D100.

### Pourquoi ma cadence est-elle fausse ou absente ?

Le D100 n'envoie pas la cadence. Spindro l'estime à partir de la vitesse du volant ; calibre-la dans les Réglages, ou connecte un capteur de cadence.

### Puis-je l'utiliser sur un iPhone ?

Pas dans Safari, qui n'a pas le Web Bluetooth. Utilise un téléphone Android ou un ordinateur avec Chrome ou Edge.
