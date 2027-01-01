# Pulido visual

Documento de trabajo para subir el acabado sin perder el tebeo ni la fluidez. Sirve para retomarlo: qué se vio, qué se hace y por dónde va.

## Qué se vio al empezar

| Sospecha                                 | ¿Es así?                                                                                                                                                                                      |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cuerpos de piezas sueltas, manos de bola | A medias. Ya se modelan por secciones y las manos tienen dedos. Lo que falla es que el pase de tebeo volvía a repartir la luz y se perdía el color y el volumen de cada prenda                |
| Cara y silueta pobres                    | La silueta está bien. De lejos no se lee: cabeza y manos pequeñas                                                                                                                             |
| Tinta uniforme y dentada                 | Sí. Salía de la pantalla, del mismo grueso en todas partes y sin suavizar                                                                                                                     |
| Sombras donde tocan, no donde se dibujan | Sí, y peor: el sol venía de detrás y todo lo que se ve estaba a la sombra. Por eso el azul era igual en todas partes                                                                          |
| Suelo vacío                              | Sí. Es lo que más ocupa y no tenía ni relieve ni trazo, ni nada que lo uniera a lo que se apoya en él                                                                                         |
| Escenario de cajas lisas                 | Sí. Tejados de una losa blanca, paredes sin veta y todo a escuadra                                                                                                                            |
| Animación que sale solo de la velocidad  | Sí. Nada blando: ni faldones, ni barba, ni gorro llegaban tarde                                                                                                                               |
| Humo y polvo                             | No estaba en la lista: eran manchas borrosas, lo menos tebeo de la pantalla                                                                                                                   |
| ¿Iba sobrado?                            | No. A 1920×1080 y resolución al 100 %, entre 19 y 23 ms de gráfica por fotograma en todas las escenas, con el percentil 95 entre 21 y 27 (Intel UHD). El objetivo de 16,6 no se cumplía antes |

## Cómo se resuelve

**El tono, en el material; la tinta, en el pase; el suavizado, al final.** Cada material calcula ya sus tres tonos con corte limpio, su trazo y su nieve posada. El pase solo pone lo que es de la página: tinta, trama, sombra de contacto y efectos. Un último pase suaviza los bordes, y solo donde hay tinta.

Con eso cada prenda conserva su color y además cuesta menos: se quitó el material de Three, que hacía cuentas que el tebeo tira.

## Qué se ha aprendido midiendo

- **El tamaño del sombreador manda.** Con un solo material para todo, cada pared cargaba con las cuentas de las caras aunque no las ejecutase, y la gráfica iba a medio gas. Con tres programas a medida, la ciudad bajó 2,5 ms.
- **Lo que no cambia no se calcula dos veces.** El relieve del suelo se dibuja una vez por mapa, visto desde arriba (`planta`), y cada fotograma solo lo lee: 1,2 ms.
- **Las luces, por casillas.** Cada trozo de 3 m sabe qué farolas le llegan (`reparte`), en vez de recorrer las 16 en cada píxel.
- **Vértices compartidos y suelo en baldosas.** Los pinos movían 475.000 vértices por fotograma, y del suelo se procesaba todo para ver una esquina.
- **De cerca a lejos.** Lo opaco se ordena por tramos de 8 m: lo tapado no se calcula.
- **Ojo con el medidor.** Comparar variantes dividiendo por otro pase dio conclusiones del revés durante un rato: los tiempos se miran en crudo y por turnos.

## Estado

| Bloque                                                          | Estado    |
| --------------------------------------------------------------- | --------- |
| 1. Luz, tonos, tinta, suavizado, suelos y tejados               | Hecho     |
| 2. Cuerpos: caricatura, ropa que llega tarde, estirar y encoger | En marcha |
| 3. Efectos: humo, polvo, chispas                                | En marcha |
| 4. Construcciones del resto de mapas                            | Por hacer |
| 5. Animación: anticipación, reposo y habilidades                | Por hacer |
| 6. Interfaz y cámara                                            | Por hacer |
| 7. Niveles de calidad y pasada final                            | Por hacer |

## Cómo se mide

Las fotos y los datos están en `TMP/pulido/`, que git ignora: `antes/` es la referencia y no se borra. Semilla, cámara y reloj fijos; ventana a 1920×1080 con la gráfica de verdad y la resolución clavada al 100 %. Los mapas se comparan con una huella de 78 mapas (colisionadores, enemigos, objetivos y alturas): tiene que salir la misma.
