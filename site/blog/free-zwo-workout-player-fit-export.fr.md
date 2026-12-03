---
title: Lecteur .zwo gratuit sans Zwift, et export .fit pour Garmin
description: Ouvre et lance tes fichiers .zwo gratuitement dans le navigateur, sans Zwift ni abonnement. Exporte un entraînement en .fit pour Garmin et une sortie terminée en activité .fit.
date: 2026-12-03
order: 1
kind: guide
image: zwo
---
[Spindro](/fr/) est un lecteur .zwo gratuit. Il ouvre un fichier `.zwo`, le format d'entraînement que lit Zwift, et le lance en mode ERG sur ton home trainer connecté, sans compte Zwift et sans abonnement. Il convertit aussi le .zwo en .fit : tout entraînement sort en fichier d'entraînement Garmin, et une sortie terminée sort en activité `.fit`. Cette page dit comment faire, et ce que l'import garde ou laisse de côté.

![La liste des entraînements après un import : l'entraînement .zwo est en haut, avec ses liens d'export.](shot:zwo)

## Importer un fichier .zwo en quatre étapes

1. Ouvre [l'application web](/app/) dans Chrome ou Edge, ou l'application Android.
2. Appuie sur **Séances**. La fenêtre **Entraînements et parcours** s'ouvre.
3. Appuie sur **Importer un .zwo** et choisis le fichier. Dans l'application Android, le sélecteur montre tous les fichiers, car Android ne connaît pas le type `.zwo`.
4. L'application répond **Importé :** suivi du nom de l'entraînement, désormais premier de la liste. Appuie sur **Choisir**, puis pédale ou appuie sur **Démarrer**.

Pour le lancer, il faut un home trainer que l'application peut piloter : vois la [page de compatibilité](/fr/compatibility/) et [les entraînements ERG gratuits dans le navigateur](/fr/blog/free-erg-workouts-in-the-browser/). Le fichier est lu sur ton appareil. L'application garde tes 30 entraînements les plus récents, importés ou créés dans l'éditeur.

## Ce que l'import lit

Un fichier `.zwo` écrit la puissance en fraction de la FTP : l'entraînement s'adapte donc à la FTP réglée dans Spindro. Si tu ne connais pas la tienne, [le test en rampe](/fr/blog/free-ftp-ramp-test-at-home/) l'estime. L'import lit ces éléments :

- `Warmup`, `Cooldown` et `Ramp` : une rampe de `PowerLow` à `PowerHigh`.
- `SteadyState` : une seule puissance pour tout le palier.
- `IntervalsT` : les blocs d'effort et de récupération, répétés jusqu'à 100 fois.
- `FreeRide` : devient un palier à 65 % de la FTP, car l'entraînement tourne en ERG.
- `MaxEffort` : devient un palier à 150 % de la FTP.

Tout le reste est ignoré : les cibles de cadence, les messages texte et les paliers sans durée. Le nom vient du fichier (60 caractères au plus) ou, à défaut, du nom du fichier.

Les cibles sont arrondies à 5 W. Pendant que tu roules, + et − changent l'intensité de 5 %, entre 50 % et 150 %. Un entraînement importé se comporte comme ceux déjà fournis : tu peux appuyer sur **Modifier**, **Supprimer** ou **Jouer**.

## Convertir un .zwo en entraînement .fit pour Garmin

Sous chaque entraînement, sauf le test en rampe, il y a deux liens : **Garmin (.FIT)** et **.zwo**.

**Garmin (.FIT)** écrit un fichier d'entraînement au format FIT : un entraînement de cyclisme avec une étape par palier, chacune avec sa durée et une cible de puissance en watts. Les watts viennent de la FTP réglée dans Spindro au moment de l'export, avec 5 W de marge de chaque côté. Une rampe devient une seule étape, dont la plage va de sa puissance la plus basse à la plus haute. Le fichier contient des watts : si ta FTP change, exporte-le de nouveau.

Sur un ordinateur, le fichier est téléchargé. Là où le navigateur sait partager des fichiers, le menu de partage s'ouvre. L'application dit ensuite : « Copie-le sur ta montre dans GARMIN/NewFiles (USB) ou importe-le dans intervals.icu ». Le fichier suit le format public FIT, mais aucun appareil Garmin n'est indiqué comme vérifié sur notre page de compatibilité : si le tien refuse le fichier, dis-le-nous.

**.zwo** fait le chemin inverse : il exporte n'importe quel entraînement, même modifié par toi, en fichier `.zwo`. Les rampes restent des rampes, tout le reste devient des paliers constants.

## Exporter une sortie terminée en activité .fit

Appuie sur **Terminer** quand tu as fini. Le résumé contient les boutons d'export :

- **Enregistrer le fichier .FIT** enregistre la sortie sous le nom `spindro-`, la date et l'heure, `.fit`.
- **Enregistrer et ouvrir Garmin Connect** enregistre le même fichier et ouvre la page d'import de Garmin Connect. Spindro ne l'envoie pas : c'est toi qui y choisis le fichier.
- **Partager le .FIT** apparaît là où les fichiers peuvent être partagés, **Ouvrir le .FIT avec…** seulement dans l'application Android, **Envoyer sur Strava** seulement si tu as relié Strava.

Le fichier contient un enregistrement par seconde : puissance, cadence, fréquence cardiaque, vitesse et distance. Avec un parcours GPX, il contient aussi la position et l'altitude.

## Limites

- L'import ne lit que le `.zwo`. Les autres formats d'entraînement ne sont pas lus.
- Rien ne se synchronise tout seul : il n'y a pas de compte, c'est toi qui déplaces les fichiers.
- Pas d'iPhone ni d'iPad : leurs navigateurs n'ont pas le Web Bluetooth.

Zwift et Rouvy importent aussi les fichiers `.zwo`. Ce qu'ils font d'autre avec les fichiers, et ce qu'ils coûtent, est dans le [comparatif](/fr/compare/).

## Questions

### Puis-je ouvrir un fichier .zwo sans Zwift ?

Oui. Spindro lit le fichier lui-même et le lance en ERG sur ton home trainer. Il ne faut ni compte ni application Zwift.

### Comment convertir un .zwo en .fit pour Garmin ?

Importe le fichier .zwo, puis appuie sur Garmin (.FIT) sous l'entraînement. Tu obtiens un entraînement FIT avec des cibles de puissance en watts, calculées d'après ta FTP.

### L'import garde-t-il les cibles de cadence et les messages texte ?

Non. Il garde les durées et la puissance. Les cibles de cadence et les messages à l'écran contenus dans le fichier sont ignorés.
