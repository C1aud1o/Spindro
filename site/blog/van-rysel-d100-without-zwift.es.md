---
title: Rodillo Van Rysel D100 (Decathlon) sin Zwift: app gratis
description: App gratis para el rodillo inteligente Van Rysel D100 de Decathlon: conéctalo por Bluetooth, pedalea en modo ERG o con cambio virtual y calibra la cadencia. Sin Zwift y sin suscripción.
date: 2026-11-18
order: 4
kind: guide
image: devices
---
El Van Rysel D100 es el rodillo inteligente que vende Decathlon, y muchos de quienes lo tienen buscan una app para usarlo sin Zwift y sin suscripción. Spindro es una app gratis y de código abierto pensada para este rodillo: es el que hemos probado en hardware real. Esta página cuenta qué hemos comprobado, cómo conectarlo y lo único que el D100 hace distinto.

![El panel Dispositivos con un Van Rysel D100 conectado.](shot:devices)

## Qué hemos probado

Hemos pedaleado en un D100 real con Spindro y hemos comprobado la conexión, el cambio virtual, el ERG y el modo pendiente. Funcionaron. Hasta ahí llega lo que afirmamos: un rodillo, el montaje de una persona. Si el tuyo se comporta de otra manera, cuéntanoslo.

El D100 habla FTMS, el protocolo Bluetooth estándar de las máquinas de fitness, así que no hay nada especial que instalar ni cuenta que crear.

## Conéctalo en cuatro pasos

1. Cierra cualquier otra app que use el rodillo (la de Decathlon, Zwift, otra pestaña del navegador). Un rodillo habla con una sola app a la vez.
2. Despierta el rodillo dando unas pedaladas, hasta que se encienda su luz.
3. Abre [la app web](/app/) en Chrome o Edge, o la app para Android, y toca **Conecta tu rodillo**. Android pide una vez el permiso «Dispositivos cercanos».
4. Elige la entrada cuyo nombre contiene Van Rysel o D100. Los vatios aparecen al instante.

Si la lista está vacía, mantén el teléfono a menos de dos metros y comprueba que no haya nada más conectado al rodillo. Los dispositivos conocidos se reconectan solos donde la plataforma lo permite.

## El D100 no envía la cadencia

A diferencia de muchos rodillos, el D100 no comunica la cadencia. Spindro la estima a partir de la velocidad del volante de inercia, con un factor obtenido de datos del D100. Ese factor depende del plato y del piñón, así que conviene calibrarlo una vez: en **Ajustes**, la calibración mantiene una resistencia ligera mientras pedaleas al ritmo de un pitido, y toma una medida. Si tienes un sensor de cadencia, o un potenciómetro que da la cadencia, se usa el valor real y no hace falta estimar nada.

## Por qué la app repite el objetivo de potencia

Parece que el D100 fija su resistencia, para la potencia pedida, a la velocidad de ese momento. Si aceleras, la resistencia se queda donde estaba hasta que llega una orden nueva. Por eso, en ERG la app reenvía el objetivo cada dos segundos más o menos, aunque no haya cambiado. El resultado: los vatios se mantienen cerca del objetivo cuando tu cadencia varía. El detalle técnico está en [nuestro artículo sobre el ERG y el cambio virtual](/es/blog/virtual-gears-and-erg/).

## Elige un modo

- **ERG:** el rodillo mantiene los vatios que fijas. Lo mejor para los entrenamientos. [Más sobre el ERG en el navegador](/es/blog/free-erg-workouts-in-the-browser/).
- **Cambio virtual:** 24 marchas que cambias tú.
- **Pendiente:** el rodillo imita una pendiente, para las rutas.

## Un Zwift Click con tu D100

El Zwift Click que probamos venía con un D100. Usamos sus teclas + y − en hardware real: en ERG cambian el objetivo en 5 W, y en el modo de marchas cambian de marcha. No hemos confirmado las demás teclas. [Usar un Zwift Click sin Zwift](/es/blog/zwift-click-without-zwift/).

## Límites

Hemos probado un solo D100. No hemos probado todas las versiones de firmware y no podemos prometer que la app se comporte igual en todas. Spindro no está afiliado a Decathlon ni a Van Rysel, y no tiene mundo en línea: no hay multijugador. Para otros rodillos, consulta la [página de compatibilidad](/es/compatibility/); para los protocolos que usan, [FTMS, Tacx FE-C y Wahoo](/es/blog/which-smart-trainers-work-with-spindro/).

## Preguntas

### ¿Funciona el Van Rysel D100 sin Zwift?

Sí. Es un rodillo FTMS estándar y Spindro lo controla directamente por Bluetooth. Hemos probado la conexión, el cambio virtual, el ERG y la pendiente en un D100 real.

### ¿Por qué mi cadencia sale mal o no aparece?

El D100 no envía la cadencia. Spindro la estima a partir de la velocidad del volante; calíbrala en Ajustes o conecta un sensor de cadencia.

### ¿Puedo usarlo en un iPhone?

En Safari no, porque no tiene Web Bluetooth. Usa un teléfono Android o un ordenador con Chrome o Edge.
