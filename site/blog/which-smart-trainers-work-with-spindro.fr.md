---
title: FTMS, Tacx FE-C, Wahoo : les protocoles Bluetooth du home trainer
description: Ce que sont FTMS, Tacx FE-C en Bluetooth, Wahoo legacy et le service Cycling Power en lecture seule, comment chacun règle l'ERG et la pente, dans quel ordre Spindro les essaie, et comment savoir quel protocole utilise ton home trainer.
date: 2026-11-18
updated: 2026-12-03
order: 7
kind: guide
image: devices
---
Spindro pilote un home trainer connecté en Bluetooth avec l'un de trois protocoles : FTMS, Tacx FE-C ou Wahoo legacy. D'autres appareils envoient seulement des données. Ce guide explique chaque protocole, comment il règle l'ERG et la pente, l'ordre où Spindro les choisit, et comment savoir lequel utilise ton home trainer. Les modèles sont listés à un seul endroit, la [page de compatibilité](/fr/compatibility/), avec notre degré de certitude.

![La fenêtre Appareils avec un home trainer connecté. Le protocole se lit dans Options avancées.](shot:devices)

## Les protocoles côte à côte

|Protocole|Service Bluetooth|ERG|Pente|
|---|---|---|---|
|FTMS|`0x1826`|Opcode `0x05`|Opcode `0x11`|
|Tacx FE-C|`6e40fec1-b5a3-f393-e0a9-e50e24dcca9e`|Page `0x31`|Page `0x33`|
|Wahoo legacy|`0x1818`, avec la caractéristique `a026e005-0a7d-4ab3-97fa-f1500f9feb8b`|Opcode `0x42`|Opcodes `0x43`, `0x46`|
|Lecture seule|`0x1818` ou `0x1816`|Non|Non|

## FTMS

FTMS (Fitness Machine Service) est le standard Bluetooth des appareils de fitness. L'appareil envoie vitesse, cadence et puissance dans des notifications Indoor Bike Data (`0x2AD2`) et reçoit les commandes sur le Control Point (`0x2AD9`). L'application demande le contrôle avec l'opcode `0x00`, puis écrit une commande à la fois. L'appareil répond sur la même caractéristique : `0x80`, l'opcode, un code de résultat (1 pour un succès).

Le mode ERG est l'opcode `0x05` suivi des watts sur 16 bits. La pente est l'opcode `0x11` avec vitesse du vent, pente en unités de 0,01 %, résistance au roulement et coefficient de vent. La caractéristique Feature (`0x2ACC`) dit si l'appareil les prend en charge. Voir aussi [l'ERG et les vitesses virtuelles](/fr/blog/virtual-gears-and-erg/).

Particularités connues : certains appareils ne répondent pas à toutes les commandes ; Spindro attend 1,5 seconde et continue. D'autres, comme le [Van Rysel D100](/fr/blog/van-rysel-d100-without-zwift/), n'envoient pas la cadence dans les données FTMS : Spindro écoute donc aussi le service Cycling Power.

## Tacx FE-C en Bluetooth

FE-C est le profil ANT+ des appareils de fitness. Les Tacx comme le Flux, le Neo et le Vortex Smart transportent ses messages dans un service Bluetooth de type série : l'appareil notifie sur `6e40fec2-…`, l'application écrit sur `6e40fec3-…`.

L'ERG est la page de données `0x31`, en unités de 0,25 W. La pente est la page `0x33`, en unités de 0,01 % avec un décalage de −200 %, après le poids du cycliste (page `0x37`) et le vent (`0x32`). Puissance et cadence reviennent dans la page `0x19`, la vitesse dans la `0x10`. Contrairement à FTMS, une commande ne reçoit pas de réponse directe : son résultat se demande avec la page `0x47`.

## Wahoo legacy

Les KICKR, KICKR SNAP et KICKR CORE au firmware antérieur à FTMS (avant 2020 environ) reçoivent les commandes sur une caractéristique propriétaire, dans le service standard Cycling Power. Puissance et cadence arrivent dans des mesures Cycling Power Measurement ordinaires (`0x2A63`). Pas de documentation publique officielle : les formats viennent de code open source.

L'application déverrouille le contrôle avec `0x20 0xEE 0xFC`. L'ERG est `0x42` suivi des watts. La pente est `0x43` (poids, résistance au roulement, coefficient de vent), puis `0x46` avec la pente. L'appareil répond `0x01` suivi de l'opcode ; certains firmwares sautent la réponse.

## Lecture seule : Cycling Power et Speed & Cadence

Un appareil qui n'a que Cycling Power (`0x1818`) ou Cycling Speed and Cadence (`0x1816`) envoie des watts, ou des tours de roue et de manivelle qui donnent vitesse et cadence. Pas de canal de commande : la résistance se règle sur l'appareil lui-même.

## L'ordre choisi par Spindro, et pourquoi

Une fois connecté, Spindro lit les services de l'appareil et prend le premier trouvé : FTMS, puis Tacx FE-C, puis Wahoo legacy, puis la lecture seule. FTMS passe en premier même sur les Tacx, dont les firmwares récents proposent les deux : c'est le chemin le plus emprunté par l'application, et aucun défaut du FTMS de Tacx, documenté publiquement et reproductible, ne justifie une liste d'exceptions.

## Comment savoir quel protocole utilise ton home trainer

1. Ferme les autres applications connectées au home trainer, ouvre Spindro et appuie sur **Connecte ton home-trainer**.
2. Regarde la ligne d'état en haut de l'accueil. À côté de **Rouleau**, elle affiche le nom de l'appareil, puis le protocole : FTMS, FE-C ou Wahoo. En lecture seule, elle n'affiche que le nom.
3. Appuie sur la ligne d'état pour ouvrir **Appareils**, puis ouvre **Options avancées**.
4. Lis l'entrée du home trainer : « Home-trainer · FTMS » et, en dessous, « Protocole : FTMS ». Les valeurs sont FTMS, FE-C, Wahoo et CP/CSC, c'est-à-dire lecture seule.

## Vérifier avec un scanner Bluetooth

Une application de scan Bluetooth générique, qui affiche les services d'un appareil, donne la même réponse sans Spindro. Connecte-la au home trainer et compare ses services au tableau ci-dessus. La caractéristique Wahoo est dans le service Cycling Power. Déconnecte le scanner avant d'ouvrir Spindro : un home trainer ne parle qu'à une application à la fois.

Si Spindro ne peut pas utiliser un appareil, son message liste ses services Bluetooth.

## iPhone et iPad

Le protocole est la moitié de la connexion ; l'autre est le Web Bluetooth. Tous les navigateurs iOS utilisent le moteur d'Apple, qui n'en a pas, et Spindro n'a pas d'application iOS. Utilise un téléphone Android ou un ordinateur avec Chrome ou Edge.

## Questions

### Quel protocole Spindro utilise-t-il si mon home trainer a FTMS et FE-C ?

FTMS. Dans l'application web, la console du navigateur permet de forcer le choix pour déboguer, avec `localStorage.setItem('trainerProtocol', 'fec')` (ou `'ftms'`, `'wahoo'`) ; supprime la clé pour revenir à l'automatique.

### Mon home trainer prend-il en charge le mode ERG ?

Si Spindro affiche FTMS, FE-C ou Wahoo, l'appareil accepte les commandes ; en FTMS et FE-C, il déclare aussi si l'ERG en fait partie. Un appareil affiché comme CP/CSC est en lecture seule : pas d'ERG.

### Quels home trainers utilisent quel protocole ?

La [page de compatibilité](/fr/compatibility/) liste chaque home trainer avec son protocole et notre degré de certitude.
