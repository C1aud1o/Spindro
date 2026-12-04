---
title: Abrir entrenamientos .zwo gratis y exportarlos a .fit de Garmin
description: Abre y haz entrenamientos .zwo gratis en el navegador, sin Zwift y sin suscripción. Exporta un entrenamiento como .fit de Garmin y una salida terminada como actividad .fit.
date: 2026-12-03
order: 1
kind: guide
image: zwo
---
[Spindro](/es/) es un reproductor gratis de entrenamientos .zwo. Abre un archivo `.zwo`, el formato de entrenamiento que lee Zwift, y lo reproduce en ERG en tu rodillo inteligente, sin cuenta de Zwift y sin suscripción. También convierte .zwo a .fit: cualquier entrenamiento sale como archivo de entrenamiento de Garmin, y una salida terminada sale como actividad `.fit`. Esta página explica cómo, y qué conserva y qué descarta la importación.

![La lista de entrenamientos tras una importación: el entrenamiento .zwo está arriba, con sus enlaces de exportación.](shot:zwo)

## Importa un archivo .zwo en cuatro pasos

1. Abre [la app web](/app/) en Chrome o Edge, o la app para Android.
2. Toca **Entrenos**. Se abre el panel **Entrenamientos y rutas**.
3. Toca **Importar .zwo** y elige el archivo. En la app para Android el selector muestra todos los archivos, porque Android no conoce el tipo `.zwo`.
4. La app responde **Importado:** con el nombre del entrenamiento, que ahora es el primero de la lista. Toca **Elegir** y después pedalea o toca **Iniciar**.

Para hacerlo necesitas un rodillo que la app pueda controlar: consulta la [página de compatibilidad](/es/compatibility/) y [entrenamientos ERG gratis en el navegador](/es/blog/free-erg-workouts-in-the-browser/). El archivo se lee en tu dispositivo. La app conserva tus 30 entrenamientos más recientes, importados o creados en el editor.

## Qué lee la importación

Un archivo `.zwo` escribe la potencia como fracción del FTP, así que el entrenamiento se adapta al FTP configurado en Spindro. Si no conoces el tuyo, [el test de rampa](/es/blog/free-ftp-ramp-test-at-home/) lo estima. La importación lee estos elementos:

- `Warmup`, `Cooldown` y `Ramp`: una rampa de `PowerLow` a `PowerHigh`.
- `SteadyState`: una sola potencia durante todo el tramo.
- `IntervalsT`: los bloques de esfuerzo y de recuperación, repetidos hasta 100 veces.
- `FreeRide`: pasa a ser un tramo al 65 % del FTP, porque el entrenamiento va en ERG.
- `MaxEffort`: pasa a ser un tramo al 150 % del FTP.

Ignora todo lo demás: los objetivos de cadencia, los mensajes de texto y cualquier tramo sin duración. El nombre sale del archivo (60 caracteres como máximo) o, si no lo trae, del nombre del archivo.

Los objetivos se redondean a 5 W. Mientras pedaleas, + y − cambian la intensidad un 5 %, entre el 50 % y el 150 %. Un entrenamiento importado se comporta como los incluidos: puedes **Editar**, **Eliminar** o tocar **Jugar** para hacerlo dentro de un juego.

## Convierte .zwo a un entrenamiento .fit de Garmin

Debajo de cada entrenamiento, salvo el test de rampa, hay dos enlaces: **Garmin (.FIT)** y **.zwo**.

**Garmin (.FIT)** escribe un archivo de entrenamiento en formato FIT: un entrenamiento de ciclismo con un paso por cada tramo, cada uno con una duración y un objetivo de potencia en vatios. Los vatios salen del FTP configurado en Spindro en el momento de exportar, con 5 W de margen por arriba y por abajo. Una rampa pasa a ser un solo paso cuyo rango va de su potencia más baja a la más alta. Como el archivo contiene vatios, vuelve a exportar cuando cambie tu FTP.

En un ordenador, el archivo se descarga. Donde el navegador puede compartir archivos, se abre el panel de compartir. La app dice entonces: «Cópialo a tu reloj en GARMIN/NewFiles (USB) o impórtalo en intervals.icu». El archivo sigue el formato FIT público, pero ningún dispositivo Garmin figura como verificado en nuestra página de compatibilidad: si el tuyo rechaza el archivo, cuéntanoslo.

**.zwo** hace el camino inverso: exporta cualquier entrenamiento, también uno que hayas editado, como archivo `.zwo`. Las rampas siguen siendo rampas; todo lo demás pasa a ser tramos constantes.

## Exporta una salida terminada como actividad .fit

Toca **Terminar** cuando acabes. El resumen tiene los botones de exportación:

- **Guardar archivo .FIT** guarda la salida como `spindro-`, la fecha y la hora, `.fit`.
- **Guardar y abrir Garmin Connect** guarda el mismo archivo y abre la página de importación de Garmin Connect. Spindro no lo sube: el archivo lo eliges tú allí.
- **Compartir .FIT** aparece donde se pueden compartir archivos, **Abrir .FIT con…** solo en la app para Android y **Subir a Strava** solo si has conectado Strava.

El archivo tiene un registro por segundo: potencia, cadencia, frecuencia cardiaca, velocidad y distancia. Con una ruta GPX lleva también la posición y la altitud.

## Límites

- La importación es solo de `.zwo`. No se leen otros formatos de entrenamiento.
- Nada se sincroniza solo: no hay cuenta, así que los archivos los mueves tú.
- Sin iPhone ni iPad: sus navegadores no tienen Web Bluetooth.

Zwift y Rouvy también importan archivos `.zwo`. Qué más hacen con los archivos, y cuánto cuestan, está en la [comparativa](/es/compare/).

## Preguntas

### ¿Puedo abrir un archivo .zwo sin Zwift?

Sí. Spindro lee el archivo por sí mismo y lo reproduce en ERG en tu rodillo. No interviene ninguna cuenta ni app de Zwift.

### ¿Cómo convierto .zwo a .fit para un Garmin?

Importa el archivo .zwo y toca Garmin (.FIT) debajo del entrenamiento. Obtienes un entrenamiento FIT con objetivos de potencia en vatios, calculados a partir de tu FTP.

### ¿La importación conserva los objetivos de cadencia y los mensajes de texto?

No. Conserva las duraciones y la potencia. Los objetivos de cadencia y los mensajes en pantalla del archivo se ignoran.
