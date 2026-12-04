---
title: Usar un Zwift Click (o Play, Ride) sin Zwift, gratis
description: Cómo usar un Zwift Click, Play o Ride como cambio virtual y mando a distancia gratis en tu rodillo inteligente, sin la app de Zwift: qué funciona, qué hemos probado en un Click real, cómo comprobar las teclas y los límites.
date: 2026-11-18
order: 5
kind: guide
image: keycheck
---
Un Zwift Click es un pequeño mando Bluetooth con teclas + y −. Puedes usarlo sin Zwift, como cambio y mando a distancia de Spindro, una app de ciclismo indoor gratis y de código abierto. Funciona sin cuenta de Zwift, sin la app de Zwift y sin conexión alguna con los servidores de Zwift. Lo mismo vale, en teoría, para el Zwift Play y el Zwift Ride. Esta página dice qué hemos probado de verdad, que es menos que el mando entero.

![La comprobación de teclas: muestra qué tecla recibe la app de un Zwift Click.](shot:keycheck)

## Qué hemos probado en hardware real

Solo las **teclas + y − de un Click v2** se han usado en un dispositivo real, un Click que venía con un Van Rysel D100. Funcionan. Las flechas y las teclas A, B, Y y Z se han asignado a partir de tablas de código abierto y no están confirmadas. El Zwift Play y el Zwift Ride se escribieron a partir de proyectos de código abierto y solo se han probado con dispositivos simulados.

Así que usa las teclas + y − con confianza y trata todo lo demás como «debería funcionar, compruébalo».

## Qué hacen las teclas

- En el modo de **cambio virtual**, + sube una marcha y − baja una.
- En el modo **ERG**, + y − cambian el objetivo de potencia en 5 W.
- Durante un **entrenamiento**, suben o bajan la intensidad un 5 %.
- **En los menús**, las flechas mueven la selección, A elige y B vuelve atrás, así no tienes que tocar el teléfono en el manillar. Esas teclas están entre las no confirmadas.
- Pulsar + y − a la vez abre el menú del mando.

## Conéctalo

Usa el mismo botón **Añadir un dispositivo** que para el rodillo. Un solo botón conecta todos los modelos: Spindro busca un dispositivo Bluetooth llamado Zwift o que ofrezca el servicio de los mandos Zwift. Pulsa una tecla una vez para que la app sepa qué modelo es.

Un rodillo que también expone el servicio Zwift, como el D100, se trata como rodillo y nunca como mando. El Click es un dispositivo aparte.

## La comprobación de teclas

Como la mayoría de las teclas están sin confirmar, Spindro incluye una **comprobación de teclas**. Abre **Dispositivos** y toca **Comprueba tu mando**, o búscala en el menú del mando. Pulsa cualquier tecla y se ilumina en pantalla, así ves lo que recibe la app. Puedes asignar una tecla a una función (+, −, arriba, abajo, elegir, atrás, ninguna) y la app genera un informe breve que puedes enviarnos. Así es como una tecla sin confirmar pasa a estar confirmada.

## Límites y qué puede fallar

- **Firmware cifrado.** Algunas versiones de firmware del Play y del Ride cifran los mensajes de las teclas. No hemos implementado el intercambio cifrado, así que en esas versiones puede que las teclas no hagan nada. Si te pasa, usa los botones en pantalla.
- **Play izquierdo y derecho.** Los dos mandos Play envían los mismos campos, así que la app no puede distinguirlos y da a los dos las mismas funciones.
- **Click v1.** No lo hemos probado.
- **La app para Android y dos mandos a la vez** no se han probado en hardware real.
- **Los nombres son de Zwift.** Zwift, Click, Play y Ride son marcas de sus propietarios. Spindro no está afiliado a Zwift, no usa código de Zwift y solo habla con el mando por Bluetooth.

La compatibilidad con estos mandos viene de trabajo de código abierto sobre el protocolo Bluetooth, usado para que un hardware que es tuyo funcione con una app gratis.

## Preguntas

### ¿Puedo usar un Zwift Click sin Zwift?

Sí, en Spindro. No necesita cuenta de Zwift ni la app de Zwift. Hemos probado las teclas + y − de un Click v2 en un dispositivo real.

### ¿Funcionan un Zwift Play o un Zwift Ride?

Están implementados, pero solo probados con dispositivos simulados. Algunos firmware cifran los botones, y Spindro no lo admite.

### ¿Qué teclas están confirmadas?

Solo + y − en un Click v2. Usa la comprobación de teclas de la app para ver qué envían las demás.
