---
title: Application gratuite pour home trainer, sans abonnement
description: Ce que Spindro fait gratuitement avec un home trainer connecté (ERG, vitesses virtuelles, entraînements, jeux, historique, export FIT), ce qu'il ne fait pas, et la différence avec un abonnement Zwift. Navigateur et Android, sans compte.
date: 2026-11-18
order: 3
kind: guide
image: home
---
Si tu as un home trainer connecté et que tu cherches une application gratuite pour l'utiliser, sans abonnement et sans compte, voici ce que fait Spindro et où il s'arrête. Il se connecte à ton home trainer en Bluetooth, pilote la résistance et enregistre la sortie. Il tourne dans le navigateur (Chrome ou Edge) et en application Android, et il ne coûte rien : pas de mensualité, pas de publicité, pas d'achats intégrés. Le code source est ouvert sur GitHub, sous licence AGPL-3.0.

Beaucoup cherchent une « alternative gratuite à Zwift ». Soyons clairs sur ce que ça veut dire ici : Spindro fait la moitié home trainer du travail. Il n'a pas de monde virtuel rempli d'autres cyclistes. [Le comparatif avec Zwift, MyWhoosh et Rouvy](/fr/compare/) met les faits côte à côte, chacun avec sa source.

![L'écran d'accueil : une sortie libre en ERG avec une cible de 130 W.](shot:home)

## Ce que tu as gratuitement

- **Le mode ERG.** Le home trainer tient la puissance que tu fixes, et − et + la changent. C'est le mode par défaut de l'écran d'accueil. [Comment fonctionne l'ERG](/fr/blog/free-erg-workouts-in-the-browser/).
- **Les vitesses virtuelles.** 24 rapports sur un home trainer pilotable, avec un changement automatique en option, [expliqués ici](/fr/blog/virtual-gears-and-erg/).
- **Des entraînements structurés et des plans.** 34 entraînements de 24 à 90 minutes et quatre plans sur plusieurs semaines, tous en pourcentage de ta FTP. Un test en rampe estime ta FTP si tu ne la connais pas. Tu peux créer tes propres entraînements, importer des fichiers `.zwo` et exporter en `.zwo` ou en fichier d'entraînement Garmin.
- **Six jeux qui sont des entraînements.** Chacun est une séance de 5, 10 ou 20 minutes, pilotée par tes vrais watts. [Comment ils sont conçus](/fr/blog/games-that-are-workouts/).
- **Parcours et vidéo.** Charge un GPX et la pente suit le tracé, ou roule sur une vidéo YouTube qui défile à ta vitesse.
- **Historique et records.** Stockés sur ton appareil. Tu peux exporter un fichier `.fit`, créer une image à partager, ou envoyer la sortie sur Strava si tu choisis de le relier.
- **Tes appareils.** Un seul bouton « Ajouter un appareil » associe un home trainer, une ceinture cardio, un capteur de puissance, un capteur de cadence ou une manette Zwift Click, Play ou Ride.
- **Cinq langues :** anglais, italien, français, espagnol, allemand.

Rien de tout cela n'est une période d'essai. Aucune offre premium ne se cache derrière un bouton.

## Ce qu'il ne fait pas

- **Pas de monde en ligne ni de multijoueur.** Tu ne peux pas rouler avec d'autres personnes dans un espace partagé.
- **Pas d'application pour iPhone ou iPad.** Safari n'a pas le Web Bluetooth, donc l'application web ne peut pas y trouver ton home trainer. Vois [la note sur l'iPhone](/fr/blog/which-smart-trainers-work-with-spindro/#iphone-et-ipad).
- **Google Play n'est pas encore ouvert.** Sur Android, tu installes l'APK depuis notre site, ou tu utilises l'application web.
- **Deux home trainers sont vérifiés pour l'instant.** Le Van Rysel D100 et le Wahoo KICKR CORE ont roulé avec Spindro sur le vrai matériel. Les autres devraient fonctionner grâce aux protocoles standard, mais ils sont indiqués comme tels, pas comme « vérifiés ». La [page de compatibilité](/fr/compatibility/) dit lesquels.
- **Certains home trainers n'envoient pas la cadence.** Le D100 en fait partie : l'application estime la cadence à partir de la vitesse du volant, et tu peux la calibrer dans les Réglages.
- **Garmin Connect n'a pas d'envoi public.** Exporte le `.fit` et importe-le sur le site de Garmin, ou laisse l'application Android diffuser vers ta montre comme un capteur Bluetooth (pas encore testé par nous sur une vraie montre).

## Ce qu'il te faut

Un téléphone Android avec Chrome ou l'application, ou un ordinateur PC, Mac, Linux ou ChromeOS avec Chrome ou Edge et le Bluetooth. Un home trainer accepte une seule connexion Bluetooth à la fois : ferme toute autre application d'entraînement avant de te connecter. Ouvre l'application, appuie sur **Connecte ton home-trainer**, choisis-le dans la liste et lance une sortie.

## Questions

### Spindro est-il vraiment gratuit ?

Oui. Il n'y a ni abonnement, ni publicité, ni achat intégré, et le code est open source.

### Faut-il un compte ?

Non. Les sorties, les records et les réglages restent sur ton appareil. Tu peux exporter une sauvegarde pour les déplacer.

### Est-ce une alternative gratuite à Zwift ?

Pour la partie home trainer, oui : ERG, vitesses virtuelles, entraînements et jeux. Il n'a pas de monde virtuel en ligne ni de multijoueur.

### Ça marche sur iPhone ?

Pas dans Safari. Un navigateur qui ajoute le Web Bluetooth, comme Bluefy, devrait fonctionner, mais nous ne l'avons pas testé.
