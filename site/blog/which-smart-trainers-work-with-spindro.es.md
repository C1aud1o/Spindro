---
title: FTMS, Tacx FE-C y Wahoo: protocolos Bluetooth de los rodillos
description: Qué son FTMS, Tacx FE-C por Bluetooth, Wahoo legacy y el servicio Cycling Power de solo lectura, cómo fija cada uno el ERG y la pendiente en un rodillo inteligente, en qué orden los prueba Spindro y cómo saber qué protocolo usa el tuyo.
date: 2026-11-18
updated: 2026-12-03
order: 7
kind: guide
image: devices
---
Spindro controla un rodillo inteligente por Bluetooth con uno de tres protocolos: FTMS, Tacx FE-C o Wahoo legacy. Un cuarto grupo de dispositivos solo envía datos. Esta guía explica qué es cada uno, cómo fija el ERG y la pendiente, en qué orden los elige Spindro y cómo saber cuál usa tu rodillo. Los modelos están solo en la [página de compatibilidad](/es/compatibility/), que indica además la certeza de cada uno.

![El panel Dispositivos con un rodillo conectado. El protocolo está en Opciones avanzadas.](shot:devices)

## Los protocolos, cara a cara

|Protocolo|Servicio Bluetooth|ERG|Pendiente|
|---|---|---|---|
|FTMS|`0x1826`|Opcode `0x05`|Opcode `0x11`|
|Tacx FE-C|`6e40fec1-b5a3-f393-e0a9-e50e24dcca9e`|Página `0x31`|Página `0x33`|
|Wahoo legacy|`0x1818` + característica `a026e005-0a7d-4ab3-97fa-f1500f9feb8b`|Opcode `0x42`|Opcodes `0x43`, `0x46`|
|Solo lectura|`0x1818` o `0x1816`|Ninguno|Ninguno|

## FTMS

FTMS (Fitness Machine Service) es el estándar Bluetooth para máquinas de fitness. El rodillo envía velocidad, cadencia y potencia como notificaciones Indoor Bike Data (`0x2AD2`) y recibe órdenes en el Control Point (`0x2AD9`). La app pide el control con el opcode `0x00` y escribe las órdenes de una en una. El rodillo responde a cada una en la misma característica: `0x80`, el opcode y un código de resultado (1 es éxito).

El [ERG](/es/blog/virtual-gears-and-erg/) es el opcode `0x05` más los vatios en un entero de 16 bits. La pendiente es el opcode `0x11` con velocidad del viento, pendiente en unidades de 0,01 %, resistencia a la rodadura y coeficiente de viento. La característica Feature (`0x2ACC`) dice si el rodillo los admite.

Rarezas conocidas: algunos rodillos no responden a todas las órdenes, así que Spindro espera 1,5 segundos y sigue. Otros, como el [Van Rysel D100](/es/blog/van-rysel-d100-without-zwift/), no envían la cadencia en los datos FTMS; por eso Spindro escucha también el servicio Cycling Power.

## Tacx FE-C por Bluetooth

FE-C es el perfil ANT+ para equipos de fitness. Los Tacx Flux, Neo y Vortex Smart llevan sus mensajes en un servicio Bluetooth de tipo serie: el rodillo notifica en `6e40fec2-…` y la app escribe en `6e40fec3-…`.

El ERG es la página de datos `0x31`, en unidades de 0,25 W. La pendiente es la página `0x33`, en unidades de 0,01 % con un desplazamiento de −200 %, tras el peso del ciclista (página `0x37`) y el viento (página `0x32`). Potencia y cadencia vuelven en la página `0x19`; la velocidad, en la `0x10`. A diferencia de FTMS, una orden no recibe respuesta directa: el resultado se pide como página `0x47`.

## Wahoo legacy

Los KICKR, KICKR SNAP y KICKR CORE con firmware anterior a FTMS (aproximadamente, antes de 2020) reciben órdenes en una característica propietaria dentro del servicio estándar Cycling Power. Potencia y cadencia llegan como Cycling Power Measurement normal (`0x2A63`). No hay documentación pública oficial: los formatos vienen de proyectos de terceros.

La app desbloquea el control con `0x20 0xEE 0xFC`. El ERG es `0x42` más los vatios. La pendiente es `0x43` (peso, resistencia a la rodadura, coeficiente de viento) y después `0x46` con la pendiente. El rodillo responde `0x01` más el opcode; algunos firmware no responden.

## Solo lectura: Cycling Power y Speed & Cadence

Un dispositivo con solo Cycling Power (`0x1818`) o Cycling Speed and Cadence (`0x1816`) envía vatios, o vueltas de rueda y de biela que dan velocidad y cadencia. No hay canal de control: la resistencia la ajustas en el propio rodillo.

## El orden de Spindro, y por qué

Al conectar, Spindro lee los servicios del rodillo y toma la primera coincidencia: FTMS, luego Tacx FE-C, luego Wahoo legacy, luego solo lectura. FTMS va primero incluso en los Tacx, cuyo firmware reciente ofrece los dos. Es el camino que la app más ejercita, y ningún defecto del FTMS de Tacx documentado públicamente y reproducible justifica una lista de excepciones.

## Cómo saber qué protocolo usa tu rodillo

1. Cierra cualquier otra app conectada al rodillo, abre Spindro y toca **Conecta tu rodillo**.
2. Mira la fila de estado, arriba en la pantalla de inicio. Junto a **Rodillo** aparecen el nombre del dispositivo y el protocolo: FTMS, FE-C o Wahoo. Uno de solo lectura muestra solo su nombre.
3. Toca esa fila para abrir **Dispositivos** y luego abre **Opciones avanzadas**.
4. Lee la entrada del rodillo: «Rodillo · FTMS» y, debajo, «Protocolo: FTMS». Los valores son FTMS, FE-C, Wahoo y CP/CSC (solo lectura).

## Compruébalo con un escáner Bluetooth

Una app de escáner Bluetooth que muestre los servicios de un dispositivo da la misma respuesta sin Spindro. Conéctate al rodillo y compara sus servicios con la tabla. La característica de Wahoo está dentro del servicio Cycling Power. Desconecta el escáner antes de abrir Spindro: un rodillo habla con una sola app a la vez.

Si Spindro no puede usar un dispositivo, su mensaje enumera los servicios Bluetooth que ofrece.

## iPhone y iPad

El protocolo es media conexión; la otra media es Web Bluetooth. Todos los navegadores de iOS usan el motor de Apple, que no lo tiene, y no hay app de Spindro para iOS. Usa un teléfono Android o un ordenador con Chrome o Edge.

## Preguntas

### ¿Qué protocolo usa Spindro si mi rodillo tiene FTMS y FE-C?

FTMS. En la app web se puede forzar la elección, para depurar, desde la consola del navegador con `localStorage.setItem('trainerProtocol', 'fec')` (o `'ftms'`, `'wahoo'`); borra la clave para volver al automático.

### ¿Mi rodillo admite el modo ERG?

Si Spindro muestra FTMS, FE-C o Wahoo, el rodillo acepta órdenes, y los FTMS y FE-C declaran además si el ERG está entre ellas. Un dispositivo que aparece como CP/CSC es de solo lectura: sin ERG.

### ¿Qué rodillos usan cada protocolo?

La [página de compatibilidad](/es/compatibility/) enumera cada rodillo con su protocolo y con qué certeza funciona.
