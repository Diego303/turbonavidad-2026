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
- **Compilar no es estrenar.** La gráfica acaba cada programa al dibujarlo por primera vez. Partir la tinta en dos pases metió un tirón de más de 200 ms en el primer golpe, y ni las medias ni el recuento de programas lo enseñaban.
- **Ojo con el medidor.** Comparar variantes dividiendo por otro pase dio conclusiones del revés durante un rato: los tiempos se miran en crudo y por turnos.

## Estado

La primera vuelta, los bloques 1 a 9, está hecha. La segunda va a por el techo de lo que se puede por código: fluidez, cuerpos, animación, mapas y efectos.

| Bloque                                                                                      | Commit                          |
| ------------------------------------------------------------------------------------------- | ------------------------------- |
| 1. Luz, tonos, tinta, suavizado, suelos y tejados                                           | `ab96196`                       |
| 2. Combate legible: humo, chispas y avisos                                                  | `95a063f`                       |
| 3. Cuerpos que pesan y respiran; Cardo en la portada                                        | `c83bf2b`                       |
| 4. Lo que se usa: cofres, puestos, altares, trineo                                          | `5512275`                       |
| 5. Una hora del día para cada nivel y cada mapa de nieve                                    | `ccf6eeb`                       |
| 6. Tres niveles de calidad                                                                  | `8e0a289`                       |
| 7. Patada de cuerpo entero, mallas cerradas, rótulos, castillo, rocas y cajas               | `4b78deb`                       |
| 8. Pasada final: jefes, avisos en trama, golpes a tiempo, Cardo a la vista, tejados         | `febb399`, `0364a11`, `0a999e8` |
| 9. Sin tirones: cada programa se estrena durante la carga                                   | `3a9c7a3`                       |
| 10. La imagen se ajusta sola y sin tirones; la gráfica, en Ajustes                          | `1015826`                       |
| 11. Cada personaje, una sola malla con huesos                                               | `5477ebb`                       |
| 12. Andar, parar y pegar con posturas clave, cada uno a su manera                           | `05d30b0`                       |
| 13. Zancada de los protagonistas, frenada, lanzamiento, brazos y botas                      | `a9bf72e`                       |
| 14. El regulador no abandona los 144 por el procesador                                      | `d01d997`                       |
| 15. Ropa con aberturas, nadie se atraviesa, caídos apagados y jugador a la vista            | `ecb1410`                       |
| 16. Mapas con vida: escenas, huellas viejas y suelo que no se repite                        | `9d4a743`                       |
| 17. Efectos de viñeta: estallidos, golpes con cuñas, humo claro y textos que se hacen sitio | `d7a3a36`                       |
| 18. Proyectiles con llama y línea de tinta; chispas de color plano                          | `e615953`                       |
| 19. Objetos iguales y sombra del mapa, dibujados juntos                                     | `c8951c1`                       |
| 20. Ni lo que no se ve ni las sombras que caen fuera                                        | `491bdcc`                       |
| 21. El regulador no regala nitidez ni espera de más                                         | `0cfa67e`                       |

## Cómo se mide

Las fotos y los datos están en `TMP/pulido/`, que git ignora: `antes/` es la referencia y no se borra. Semilla, cámara y reloj fijos; 1920×1080 con la gráfica de verdad, sin ventana, y la resolución clavada al 100 %. Los guiones están en `TMP/pulido/banco/`: `navegador/` se lanza con el Node de Windows (`escenas.mjs` hace las fotos; `real.mjs`, la medida en ventana) y `wsl/` tiene lo demás (`segura.sh` lo pasa todo en una copia aparte). Los mapas se comparan con una huella de 78 mapas (colisionadores, enemigos, objetivos y alturas): tiene que salir la misma.

## Rendimiento, antes y ahora

Intel UHD (i7-11800H), Chrome sin ventana a 1920×1080, resolución fija al 100 %. Milisegundos por fotograma: la mediana de tres vueltas, alternando la versión de antes y la de ahora. Triángulos, en miles.

| Escena                | Gráfica, media | Gráfica, p95 | Procesador, media | Procesador, p95 | Llamadas  | Triángulos | Geometrías | Texturas |
| --------------------- | -------------- | ------------ | ----------------- | --------------- | --------- | ---------- | ---------- | -------- |
| Menú                  | 21,0 → 14,0    | 28,0 → 16,9  | 5,3 → 4,2         | 10,0 → 6,4      | 176 → 142 | 559 → 604  | 124 → 205  | 21 → 27  |
| Elegir personaje      | 23,9 → 14,8    | 31,0 → 16,9  | 5,0 → 4,3         | 8,1 → 6,6       | 155 → 135 | 508 → 575  | 156 → 207  | 21 → 27  |
| El pueblo             | 17,2 → 13,1    | 20,3 → 14,9  | 4,7 → 6,3         | 7,8 → 12,4      | 249 → 235 | 390 → 570  | 248 → 312  | 20 → 27  |
| El bosque             | 18,5 → 14,5    | 21,1 → 17,4  | 5,4 → 6,4         | 9,1 → 10,0      | 266 → 259 | 425 → 498  | 249 → 323  | 20 → 27  |
| El muelle             | 15,8 → 14,8    | 18,2 → 16,3  | 5,2 → 7,3         | 8,2 → 10,9      | 335 → 323 | 348 → 415  | 277 → 351  | 20 → 27  |
| La feria              | 21,0 → 13,2    | 25,9 → 16,1  | 5,8 → 6,0         | 9,7 → 9,9       | 298 → 323 | 321 → 459  | 245 → 335  | 20 → 27  |
| El cuartel            | 18,4 → 14,4    | 20,2 → 17,1  | 6,2 → 6,1         | 9,4 → 9,5       | 288 → 265 | 323 → 392  | 258 → 341  | 23 → 30  |
| El campo de tanques   | 19,7 → 14,4    | 21,1 → 16,3  | 5,6 → 5,0         | 9,0 → 9,3       | 256 → 242 | 422 → 534  | 250 → 315  | 25 → 33  |
| El castillo           | 19,2 → 13,8    | 21,5 → 15,0  | 6,4 → 5,7         | 11,4 → 9,2      | 258 → 243 | 410 → 504  | 246 → 319  | 25 → 34  |
| La Luna               | 18,4 → 13,5    | 21,2 → 15,8  | 6,4 → 5,4         | 9,8 → 9,3       | 305 → 273 | 354 → 432  | 236 → 312  | 25 → 35  |
| La ciudad             | 23,8 → 16,0    | 27,3 → 17,1  | 5,5 → 4,5         | 10,4 → 7,4      | 231 → 212 | 422 → 512  | 253 → 328  | 25 → 36  |
| La vaquería           | 19,5 → 13,3    | 21,1 → 15,0  | 6,0 → 4,9         | 9,1 → 8,3       | 289 → 253 | 418 → 488  | 223 → 285  | 25 → 37  |
| La playa              | 15,9 → 12,4    | 17,3 → 13,6  | 5,1 → 4,6         | 8,0 → 7,6       | 258 → 228 | 388 → 450  | 204 → 269  | 20 → 28  |
| Combate en el pueblo  | 20,6 → 16,7    | 23,7 → 19,9  | 7,9 → 7,3         | 11,8 → 11,6     | 335 → 325 | 738 → 946  | 323 → 392  | 20 → 28  |
| Combate en la ciudad  | 22,6 → 19,9    | 26,5 → 21,4  | 7,8 → 7,3         | 12,1 → 15,7     | 317 → 301 | 800 → 910  | 298 → 365  | 20 → 29  |
| Jefe en el castillo   | 17,8 → 14,1    | 20,1 → 16,3  | 4,7 → 4,2         | 8,2 → 5,7       | 197 → 197 | 393 → 406  | 282 → 368  | 23 → 33  |
| Jefe en la Luna       | 18,5 → 15,3    | 21,6 → 16,6  | 6,0 → 5,0         | 9,1 → 8,4       | 286 → 253 | 400 → 461  | 238 → 316  | 23 → 34  |
| Nivel 5, tiempo lento | 18,3 → 13,9    | 20,8 → 14,7  | 3,7 → 4,3         | 6,9 → 7,1       | 102 → 106 | 298 → 289  | 166 → 232  | 23 → 34  |
| Nivel 12, ventisca    | 21,8 → 18,1    | 24,5 → 19,1  | 4,3 → 4,9         | 7,3 → 8,1       | 126 → 115 | 418 → 503  | 177 → 234  | 23 → 34  |

- **La gráfica va mejor en las 19 escenas:** una cuarta parte menos de media.
- **El objetivo, p95 por debajo de 16,6 ms, se cumple en 10 de 19.** Antes, en ninguna. Faltan el menú, elegir personaje, el bosque, el cuartel, la ciudad, los dos combates, el jefe de la Luna (por una décima) y el nivel 12. Ahí actúa la calidad automática: quita la sombra de contacto y luego baja la resolución.
- **El procesador no mejora en todas.** Sube en el pueblo, el bosque, el muelle y los niveles 5 y 12, y el percentil 95, en el combate de la ciudad. Visto función por función en ese combate, el código propio gasta 0,5 ms más; el resto es esperar a la gráfica.
- **La carga del menú sube una décima,** de 2,67 a 2,78 s (ocho cargas de cada, navegador nuevo). Casi todo es compilar en segundo plano, con el menú ya en pantalla.
- **En ventana, que es como se juega, todo va más lento, antes y ahora:** la gráfica también pinta el escritorio. Dos vueltas de tres escenas, percentil 95: menú, de 32 a 21 ms; castillo, de 27-31 a 18-29; combate en el pueblo, de 38 a 23-33. La mejora se mantiene, pero ahí el objetivo de 16,6 no se cumple en ninguna de las tres al 100 %.
- **Tirones.** En nueve segundos de combate el peor fotograma era de 92 a 102 ms y ahora es de 60 a 75. Los de más de 30 ms no bajan con claridad: cambian mucho de una vuelta a otra, de 32 a 94 ahora y de 40 a 50 antes.
- **Entrar a la primera partida tarda unas tres décimas más,** de 1,05 a 1,35 s, con la cartela delante: ahí se estrenan los programas. Repetir baja de 0,53 a 0,39 s.
- **La memoria no crece** al pasar de mapa: 378 mallas, 30 texturas, 53 programas y 120 MB en las tres vueltas por cuatro mapas y dos niveles.
- **Calidad.** En el combate del pueblo, sobre 15 ms: Ligera sin bajar la resolución ahorra 1,2; al 75 %, 6,2, y al 50 %, 9,4.
- **Se probó y no sirvió:** ordenar los pinos de cerca a lejos.

### La segunda vuelta

En ventana, jugando de verdad a 1920×913 en una pantalla de 144 Hz, con la calidad automática. Antes es la versión de la que parte la segunda vuelta. Con la Intel, dos tandas de 6 s antes y una de 14 s ahora; con la RTX, una de 4 s de cada.

| Escena                            | Gráfica   | Por segundo   | Percentil 95, ms | Imagen        |
| --------------------------------- | --------- | ------------- | ---------------- | ------------- |
| Combate en el pueblo              | Intel UHD | 68,6 → 71,6   | 18,1 → 15,9      | 100 % → 88 %  |
| Pueblo, 28 vivos y 24 caídos      | Intel UHD | 65,1 → 70,9   | 18,9 → 16,9      | 100 % → 59 %  |
| Ciudad, 28 vivos y 24 caídos      | Intel UHD | 61,5 → 71,9   | 20,5 → 16,1      | 100 % → 66 %  |
| Pueblo, 21 a 27 vivos y 24 caídos | RTX 3060  | 133,3 → 137,0 | 10,3 → 9,6       | 100 % → 150 % |

- **En la Intel, en pleno caos, la fluidez se paga con nitidez.** Quien prefiera lo contrario tiene la calidad Alta.
- **Cuánto puede ocupar la gráfica depende del equipo.** Al 79 % del compás se escapaba uno de cada diez fotogramas y al 65 %, ninguno: el resto se lo lleva el escritorio. Ahora el juego lo aprende solo, sin culpar a la gráfica de lo que es del procesador (`Ritmo.aprende`).
- **Las llamadas de dibujo bajan de unas 325 a unas 245** y los triángulos, de 1,4 a 1 millón: la sombra y la silueta usan una malla basta.
- **Quitar triángulos ahorra poco:** 430.000 menos son 0,4 ms. La Intel baja de marcha si va desahogada, así que los tiempos sueltos engañan; hay que mirar los fotogramas que llegan tarde.

**Con los bloques 12 a 14,** con el portátil enchufado. RTX, tres tandas de 4 s de cada, por turnos; Intel, una de 6 s:

| Escena                       | Gráfica   | Por segundo       | Percentil 95, ms   | Percentil 99, ms  | Imagen        |
| ---------------------------- | --------- | ----------------- | ------------------ | ----------------- | ------------- |
| Pueblo, 28 vivos y 24 caídos | RTX 3060  | 117-123 → 118-126 | 11-12 → 10-11,2    | 12,5-17,7 → 13-15 | 100 % → 150 % |
| Ciudad, 28 vivos y 24 caídos | RTX 3060  | 125-126 → 122-128 | 10-10,5 → 9,6-11,1 | 11,8-13,9 → 12-16 | 100 % → 150 % |
| Combate en el pueblo         | Intel UHD | 70,9 → 64,1       | 17,4 → 17,6        | 35,9 → 18,9       | 100 %         |
| Pueblo, 28 vivos y 24 caídos | Intel UHD | 67,5 → 64,0       | 18,4 → 18,1        | 23,9 → 20,4       | 100 % → 94 %  |
| Ciudad, 28 vivos y 24 caídos | Intel UHD | 65,2 → 64,2       | 19,9 → 18,1        | 25,1 → 19,8       | 100 % → 94 %  |

- **En la Intel hay algo menos de media y muchos menos tropiezos:** se dibuja siempre uno de cada dos refrescos, a compás. Antes llegaban más, pero a destiempo.
- **Enchufado o a batería no es lo mismo.** A batería la Intel bajaba la imagen al 50 % para llegar.
- **El procesador justo no es motivo para ir a la mitad.** El regulador miraba la media: con 6,6 ms de 6,9 abandonaba los 144 y no volvía hasta bajar de 4,9, que en un combate lleno no pasa. Así la RTX se quedaba en 71 por segundo a ratos. Ahora manda cuántos fotogramas llegan tarde de verdad (`RITMO.pierde`).

**Con el bloque 15,** por turnos, una tanda de 6 o 7 s de cada. Aquí se mira además de cada cuántos refrescos sale cada fotograma, que es donde se ven los trompicones:

| Escena                       | Gráfica   | A compás     | Por segundo   | Percentil 95, ms | Procesador, media |
| ---------------------------- | --------- | ------------ | ------------- | ---------------- | ----------------- |
| Pueblo, 28 vivos y 24 caídos | Intel UHD | 80 % → 100 % | 69,6 → 64,3   | 18,3 → 18,3      | 7,4 → 6,3         |
| Ciudad, 28 vivos y 24 caídos | Intel UHD | 82 % → 99 %  | 65,6 → 63,7   | 19,7 → 18,4      | 7,4 → 6,2         |
| Pueblo, 28 vivos y 24 caídos | RTX 3060  | 98 % → 99 %  | 126,1 → 127,2 | 10,1 → 9,9       | 4,8 → 5,4         |

- **La media y los percentiles engañan en una pantalla rápida.** Paseando sin enemigos, la Intel daba antes 100 por segundo y ahora 64: antes mezclaba fotogramas de un refresco y de dos, y ahora van todos de dos. Se ve con `compas.mjs`.
- **Bajar la nitidez al 74 % para llegar a los 144 con la Intel no sirve:** en combate tampoco llega, y fuera de él cambiaría de ritmo cada vez que empieza una pelea.
- **Este Chrome, abierto por el banco, recibe un refresco cada 7,7 ms** aunque la pantalla vaya a 144 Hz. Por eso el tope sale en unos 130 por segundo, y la mitad, en 64.

**Con el bloque 16,** contra el commit anterior, por turnos y con el portátil enchufado: dos tandas de 4 s de cada en la Intel.

| Escena                         | A compás       | Por segundo | Gráfica, ms | Procesador, ms |
| ------------------------------ | -------------- | ----------- | ----------- | -------------- |
| Pueblo, 28 vivos y 24 caídos   | 100 % → 100 %  | 64,3 → 64,3 | 11,9 → 11,8 | 5,8 → 6        |
| Vaquería, 28 vivos y 24 caídos | 100 % → 99,5 % | 64,1 → 64   | 12 → 12,2   | 6,6 → 6,6      |
| Ciudad, 28 vivos y 24 caídos   | 99 % → 100 %   | 64 → 64,1   | 12,6 → 12,3 | 5,9 → 6        |

- **Lo menudo no cuesta una llamada más:** va en los mismos lotes que el resto del mapa. Son entre 10.000 y 30.000 triángulos de unos 850.000, y 3 ms al cargar.

**Con el bloque 17,** contra la versión del bloque 15 y a batería, así que solo vale la comparación, no la cifra suelta. Tandas de 4 s por turnos: cuatro de cada en la RTX, cambiando cuál va primero, y dos en la Intel.

| Escena                       | Gráfica   | Por segundo   | Percentil 95, ms | Gráfica, ms |
| ---------------------------- | --------- | ------------- | ---------------- | ----------- |
| Pueblo, 28 vivos y 24 caídos | RTX 3060  | 119,7 → 120,8 | 11,4 → 11,2      | 5 → 5,2     |
| Ciudad, 28 vivos y 24 caídos | RTX 3060  | 120,8 → 127,3 | 11,6 → 10,7      | 5,3 → 5,4   |
| Pueblo, 28 vivos y 24 caídos | Intel UHD | 63,9 → 63,3   | 22,9 → 24        | 10,5 → 10,4 |
| Playa, 28 vivos y 24 caídos  | Intel UHD | 64,7 → 66     | 22,8 → 21,8      | 10 → 9,9    |

- **Quien corre primero sale ganando.** Con la versión anterior siempre delante, la nueva parecía un 4 % más lenta; alternando el orden, no. El perfil ya lo decía: el código cuesta lo mismo.
- **Sombras al doble de detalle para gráficas dedicadas: probado y descartado.** Solo se notaba en las vallas y los cuernos, y la RTX pasaba de unos 6 a unos 7 ms a escala 1,5: el regulador lo pagaba bajando la nitidez de toda la imagen.
- **Queda un pico suelto de 80 a 100 ms** de vez en cuando, en las dos versiones.

**Con el bloque 18,** contra el 17, enchufado, dos tandas de 4 s de cada y cambiando cuál va primero:

| Escena                       | Gráfica   | Por segundo   | Percentil 95, ms | Gráfica, ms |
| ---------------------------- | --------- | ------------- | ---------------- | ----------- |
| Pueblo, 28 vivos y 24 caídos | Intel UHD | 65,6 → 66     | 22,4 → 22,3      | 10,4 → 10,7 |
| Playa, 28 vivos y 24 caídos  | Intel UHD | 66,8 → 66,8   | 21,8 → 21,8      | 10,1 → 10,4 |
| Pueblo, 28 vivos y 24 caídos | RTX 3060  | 127,9 → 124   | 10,8 → 11,1      | 2,2 → 2,2   |
| Ciudad, 28 vivos y 24 caídos | RTX 3060  | 130,3 → 130,8 | 10,8 → 10,7      | 2,2 → 2,2   |

**Con el bloque 19,** contra el 18 y enchufado. Jugando sale igual (RTX, 132,7 → 134,6 en el pueblo y 139,7 → 138,8 en la ciudad; Intel, 67,8 → 67 y 67,9 → 66,7), porque a ese ritmo ya no manda el procesador. Lo que cambia es el margen. Con el perfilador, pueblo con 28 vivos y 24 caídos, tres tandas de 6 s de cada:

| Por fotograma         | Antes | Ahora |
| --------------------- | ----- | ----- |
| Llamadas de dibujo    | 248   | 182   |
| Todo el código, ms    | 5,84  | 5,36  |
| Dibujar la escena, ms | 2,83  | 2,45  |
| De eso, la sombra, ms | 0,79  | 0,45  |

- **La imagen es la misma.** Comparado el mismo fotograma con y sin juntar, en ocho escenarios y seis sitios de cada uno: como mucho cambian unos puntos sueltos donde dos caras coinciden (`iguales.mjs`).
- **Dos tandas de fotos no se pueden comparar punto por punto:** la misma versión contra sí misma ya daba un 60 % de puntos distintos en cuanto la cámara se mueve.
- **Los picos sueltos de 80 a 100 ms solo se han visto a batería.** Enchufado, el peor fotograma del caos en la RTX ha quedado entre 13 y 37 ms.

**Con los bloques 20 y 21,** contra la versión de la que parte la segunda vuelta, enchufado y cambiando cuál va primero. Pueblo y ciudad con 28 vivos y 24 caídos, tandas de 5 o 6 s:

| Gráfica y calidad     | Escena | Por segundo                   | Percentil 99, ms  | Imagen            |
| --------------------- | ------ | ----------------------------- | ----------------- | ----------------- |
| Intel UHD, al 100 %   | Pueblo | 60,8 y 59,6 → 60,9 y 59,1     | 29 y 32 → 28 y 30 | 100 %             |
| Intel UHD, al 100 %   | Ciudad | 59,6 y 58,3 → 58,3 y 56,9     | 25 y 42 → 33 y 32 | 100 %             |
| Intel UHD, automática | Pueblo | 58,8 → 62,9 y 64,6            | 32 → 28 y 26      | 100 % → 72 a 78 % |
| Intel UHD, automática | Ciudad | 57 → 64,1 y 67,4              | 42 → 30 y 25      | 100 % → 72 a 78 % |
| RTX 3060, automática  | Pueblo | 108,7 y 121,9 → 123 y 122,3   | 15 y 13 → 13 y 13 | 100 % → 150 %     |
| RTX 3060, automática  | Ciudad | 132,9 y 126,4 → 130,6 y 132,1 | 12 y 12 → 13 y 12 | 100 % → 150 %     |

- **Con la imagen clavada al 100 %, la Intel iba peor que al empezar** (de 60 a 56) y las medidas en automático no lo enseñaban, porque bajaban la escala. Había dos causas: unas décimas de gráfica de los mapas vividos y, sobre todo, esperar al refresco que tocaba cuando ya se había perdido.
- **Lo que se descarta se mide por su sombra, no a ojo.** Antes, cualquier cosa contaba con dos veces y media su tamaño; ahora, con la caja que va de ella a donde cae su sombra. Las llamadas bajan de unas 180 a unas 160 en pleno combate y de 265 a 132 en calma, contando desde la partida. Comparado el mismo fotograma con todo dibujado, en 14 escenarios y seis sitios de cada uno, no cambia ni un punto (`todo.mjs`).
- **Bajar del 75 al 50 % no aceleraba la Intel:** 66,8 contra 67,2 por segundo. Ahora el juego lo comprueba y se queda donde estaba.
- **En la ciudad al 100 % queda un 2 % por debajo de la partida,** dentro de lo que varía una tanda de otra.

## Lista del encargo

| Qué había que revisar                           | Cómo queda                                                                                                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personajes: jugables, enemigos, élites, jefes   | Vistos todos, de cerca y a distancia de juego. Cabeza, manos y pies mandan en la silueta; cada prenda conserva su color; ropa y pelo llegan tarde                                     |
| Animación                                       | Segunda vuelta: andar, correr, frenar, lanzar, patear y pegar, rehechos con posturas clave y una manera propia para cada tipo. Las habilidades de cada uno siguen siendo las de antes |
| Tinta, tonos y trama                            | Línea que engorda y afina, suavizada. Tonos en el material. La trama vive en la escena y marca dónde acaba una luz o una sombra                                                       |
| Suelo, edificios, vegetación, objetos y límites | Suelo con relieve, trazo y nieve arrimada. Casas, pinos, rocas, cajas, farolas y todo lo que se usa, rehecho                                                                          |
| Luz, sombras, niebla y color de cada ambiente   | Nueve horas del día. El sol entra de lado y lo que se ve está a la luz                                                                                                                |
| Efectos                                         | Estallidos en tres tiempos, golpes con estrella y cuñas, humo claro con rizo de tinta, esquirlas, textos que no se pisan, proyectiles con llama y tinta; ningún aviso difuminado      |
| Cámara, encuadre, sacudidas y transiciones      | Revisado y sin tocar: el encuadre es parte de cómo se juega. Solo cambian la portada y la elección de personaje                                                                       |
| Interfaz                                        | Aviso grande a un lado, nombres sin repetir, tildes enteras, pausa y finales revisados                                                                                                |

## Lo que dijo el crítico

Tres rondas, cada una con un crítico nuevo que veía parejas sin saber cuál era la nueva. No fue del todo a ciegas: los títulos de los commits le llegaban en el contexto, y las dos versiones se distinguen por estilo.

| Aspecto    | Ronda 1 | Ronda 2 | Ronda 3 | Por qué no llega a 8                                                                                                        |
| ---------- | ------- | ------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| Silueta    | 6       | 6,5     | 7       | Cuando se amontonan seis, los cuerpos se funden. Separarlos de verdad es cambiar cómo atacan                                |
| Personajes | 6       | 6,5     | 7       | Eran piezas sobre 15 articulaciones: cuellos y hombros se notaban de cerca. Resuelto en el bloque 11                        |
| Tinta      | 7       | 7       | 7       | Sale de la pantalla. Una línea con intención pide líneas dibujadas en cada modelo                                           |
| Luz        | 5,5     | 6       | 7       | Pide focos que dirijan la mirada, y cada luz encarece toda la pantalla                                                      |
| Escenario  | 6,5     | 6,5     | 7       | Faltan sitios únicos. El reparto lo manda la semilla y no se podía tocar                                                    |
| Suelo      | 6,5     | 5,5     | 6       | La lámina se repite y hay explanadas: son sitio para pelear. Mejorado en el bloque 16                                       |
| Efectos    | 4,5     | 6       | 6       | Muchos golpes a la vez compiten. Después de la nota se ha bajado el humo que se acumula                                     |
| Animación  | —       | 4       | 5       | No hay anticipación en los golpes: tienen que responder al instante. Después de la nota, la bota sale a la vez que el golpe |
| Interfaz   | 7       | 7       | 7       | En el móvil ocupa mucho                                                                                                     |
| Coherencia | 6       | 6,5     | 8       |                                                                                                                             |

Entre la nueva y la de antes, eligió la nueva en 11 de 12 parejas, 16 de 16 y 15 de 15. La que perdió, Skup al elegirlo, se rehízo. Los errores que señaló en la tercera están arreglados después de esa nota: Cardo tapado por el árbol, farola cortada, golpe antes que la bota, sombra que se acababa, tejados con parches, alas de tabla y nieve de papel en el árbol.

### Segunda vuelta, ronda 4

Un crítico nuevo y a ciegas, sin acceso al repo ni a los commits, comparó el bloque 12 con la versión anterior a él. Eligió la nueva con un 75 % de seguridad.

| Aspecto                 | Antes | Con el bloque 12 |
| ----------------------- | ----- | ---------------- |
| Silueta                 | 6     | 6                |
| Construcción del cuerpo | 5     | 6                |
| Animación               | 4     | 6                |
| Ropa                    | 3     | 6                |
| Tinta                   | 7     | 7                |
| Luz                     | 7     | 7                |
| Coherencia              | 5     | 6                |

Arreglado después de la nota, en el bloque 13: el de la pala corría tumbado y con la hoja en la cara, los talonazos subían hasta el cinturón, la frenada no derrapaba, el lanzamiento se congelaba, los brazos de Cardo eran tubos, el pulgar era un huevo, y la suela sobresalía y era lisa.

Y en el 15: el abrigo de campana de los soldados, el faldón del bruto, los caídos que brillaban, Cardo tapado en el combate lleno y las cifras pequeñas.

### Segunda vuelta, ronda 5

Otro crítico nuevo y a ciegas, con ocho parejas: los bloques 12 a 15 contra la versión anterior a ellos. Eligió la nueva en las ocho, con entre un 62 y un 90 % de seguridad.

| Aspecto             | Antes | Con los bloques 12 a 15 |
| ------------------- | ----- | ----------------------- |
| Silueta             | 5,5   | 7,5                     |
| Construcción        | 5     | 7                       |
| Ropa                | 4     | 7,5                     |
| Animación           | 4,5   | 6,5                     |
| Tinta               | 6,5   | 7                       |
| Luz                 | 7     | 7                       |
| Lectura del combate | 5,5   | 6                       |
| Coherencia          | 6     | 7                       |

Arreglado después de la nota: el rayado de quien queda tapado se pintaba también encima de él, la patada se quedaba diez fotogramas quieta, el fusil no se veía y el abrigo no tenía pliegues.

Señalado y **sin hacer**:

- **Los caídos quedan tiesos.** Doblarlos al caer es cambiar el muñeco de trapo, y de él leen las reglas quién derriba a quién.
- **Cabeza grande y manos de bloque.** Lo primero es a propósito (`ESTILO-TEBEO.md`). Lo segundo pide más malla en cada mano.
- **Golpes, cifras y rótulos a la vez** en el mismo sitio. Va con el punto de los efectos.

### Segunda vuelta, rondas 6 y 7: los mapas

Dos críticos nuevos y a ciegas, ocho parejas cada uno, con el bloque 16 contra la versión anterior.

La **ronda 6 quedó en empate, 4 a 4,** y cambió el bloque: ganaba el detalle propio del sitio (el muñeco derretido, el cráter, las conchas) y perdía el genérico (tablas, montones, ramas), que además parecía que se podía coger. Se quitó lo genérico y se hicieron más escenas.

En la **ronda 7 eligió la nueva en siete de ocho,** con entre un 65 y un 85 %. La otra, casi idéntica, al 55 %.

| Aspecto       | Antes | Con el bloque 16 |
| ------------- | ----- | ---------------- |
| Suelo         | 5,5   | 7                |
| Escenario     | 5,5   | 7                |
| Composición   | 6     | 6                |
| Lectura       | 7     | 6,5              |
| Tinta y trama | 7     | 7,5              |
| Coherencia    | 6     | 6,5              |

Arreglado después de la nota: la bufanda del muñeco era un tablón, el agujero de pescar parecía un plato, las rodadas se cortaban en seco, en la playa había dos hogueras juntas, y las bolas de nieve sueltas parecían munición. También los montones de nieve junto a una farola, que salían marrones en todo el juego.

Señalado y **sin hacer:** tríos de cajas y barriles iguales, y campamentos repetidos en la playa. Los reparte la semilla.

### Segunda vuelta, ronda 8: los efectos

Un crítico nuevo y a ciegas, ocho parejas: combates, un jefe y dos tiras de ocho fotogramas, una explosión y una patada. **Eligió la nueva en siete de ocho.** Las tiras, con un 90 y un 95 %; los combates, entre un 55 y un 80 %. La otra, el jefe, al 55 % y sin apenas efectos en pantalla.

| Aspecto          | Antes | Con el bloque 17 |
| ---------------- | ----- | ---------------- |
| Explosión        | 4     | 7,5              |
| Golpe            | 2,5   | 7                |
| Humo y trozos    | 4,5   | 6                |
| Cifras y rótulos | 3,5   | 6,5              |
| Lectura          | 5     | 6,5              |
| Tebeo            | 6     | 7,5              |

Arreglado después de la nota, y sin volver a puntuar: las líneas de impacto son más cortas y sin dientes, la estrella se rompe en picos sueltos en vez de ahuecarse, el humo blanco lleva gris para que no se pierda en la nieve, y los avisos salen encima de la cabeza y no delante.

Los proyectiles y las estelas, que se quemaban en blanco sobre la nieve, se rehicieron en el bloque 18.

Señalado y **sin hacer:** un bruto pegado delante de Cardo aún tapa medio cuerpo.

## Por dónde seguir

La segunda vuelta está acabada. La pasada final ha recorrido los 11 mapas, los 10 jefes, los 15 niveles, los cinco personajes con sus poderes, los menús, la pausa, los finales, el tiempo lento y el móvil simulado. De ahí salieron tres arreglos: elegir a Lord Chupón rompía el juego (`a2f66a1`), la Intel iba peor con la imagen clavada al 100 % (bloques 20 y 21) y el recorte alrededor de Cardo partía en dos el hielo de la fuente.

Lo que queda flojo:

- Un bruto pegado por delante tapa medio cuerpo a Cardo; se le ve por el rayado, no entero.
- Las habilidades y los gestos de los jefes siguen siendo los de antes de esta vuelta.
- Con la Intel y la imagen al 100 %, el caos en la ciudad se queda en 57 o 58 por segundo.
- Falta que lo juegue gente, con mando y en un móvil de verdad.

## Archivo por archivo

Todos los de `src/`. «No se toca» quiere decir que se ha leído o visto en marcha y que no hacía falta, no que se haya saltado.

### Arranque y núcleo

| Archivo                                                         | Qué pinta                                        | Qué le fallaba                                           | Qué se ha hecho                                                                               |
| --------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `main.js`                                                       | Bucle y paso entre pantallas                     | Nada que mirar; faltaba dónde elegir calidad             | Aplica la calidad elegida y quita la sombra de contacto antes que la resolución               |
| `nucleo/render.js`                                              | Destinos, oclusión, resplandor, pase y suavizado | La tinta se calculaba después de suavizar: salía dentada | Tinta primero y suavizado al final. Lo blanco no resplandece. Tinta proporcionada en vertical |
| `nucleo/ritmo.js`                                               | Baja la resolución si el equipo no llega         | Solo sabía emborronar                                    | Tres calidades, un compás fijo, y solo baja la imagen si así se gana algo                     |
| `nucleo/util.js`                                                | Mates y guardado                                 | —                                                        | Recibe los dos huesos de brazos y piernas (`ik`), que usan reglas y dibujo                    |
| `nucleo/entrada.js`                                             | Teclas, mando y botones táctiles                 | —                                                        | No se toca: no dibuja. Los botones están en el CSS                                            |
| `nucleo/audio.js`                                               | Efectos de sonido                                | —                                                        | No se toca: no dibuja                                                                         |
| `musica/` (`cabina`, `canciones`, `estudio`, `musica`, `sinte`) | Banda sonora                                     | —                                                        | No se toca: no dibuja, va en su hilo                                                          |

### Aspecto

| Archivo             | Qué pinta                | Qué le fallaba                                            | Qué se ha hecho                                                         |
| ------------------- | ------------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------- |
| `estilos/comic.js`  | Luz base y pase de tebeo | Repartía otra vez la luz y se comía el color y el volumen | Solo pone tinta, trama, filo claro y efectos. Línea que engorda y afina |
| `estilos/horas.js`  | La luz de cada nivel     | No existía: el mismo azul en todas partes                 | Nuevo. Nueve horas del día repartidas por niveles y mapas de nieve      |
| `estilos/trazos.js` | Láminas de tinta         | No existía: paredes lisas                                 | Nuevo. Vetas, sillares, chapa, nieve y piedra dibujadas, por código     |
| `estilos/pon.js`    | Aplica el estilo         | —                                                         | Reparte también la hora y los tonos del suelo                           |

### Mundo

| Archivo                                            | Qué pinta                                                      | Qué le fallaba                                                  | Qué se ha hecho                                                                                          |
| -------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `mundo/materiales.js`                              | Todos los materiales                                           | El de Three hacía cuentas que el tebeo tira; sombras azul plano | Material propio en tres programas: tres tonos, trazo, nieve posada y luz que acaba en puntos             |
| `mundo/mundo.js`                                   | Monta la escena                                                | Suelo entero aunque se viera una esquina; sombra corta          | Suelo en baldosas, luces por casillas y sombra hasta el borde de la pantalla                             |
| `mundo/acabado.js`                                 | Lo que remata                                                  | No existía: las cosas apoyadas sin más                          | Nuevo. Nieve arrimada, tejados con tejuelas, matojos y pulso                                             |
| `mundo/menudo.js`                                  | Lo que hay por el suelo                                        | No existía: explanadas vacías                                   | Nuevo. Escenas que cuentan algo, cosas de cada sitio y huellas viejas. No choca ni se coge               |
| `mundo/juntos.js`                                  | Nada: cómo se dibujan los objetos iguales y la sombra del mapa | Cada cajón y cada material, dos llamadas                        | Nuevo. La mitad de llamadas con la misma imagen                                                          |
| `mundo/geo.js`                                     | Formas básicas                                                 | Cajas de canto vivo, rocas de bola, pinos de cono               | Cantos comidos, rocas talladas por planos y pinos con ramas y nieve                                      |
| `mundo/piezas.js`                                  | Casas, farolas, cajas, árbol, torre                            | Cubos lisos y repetidos; piezas que se atravesaban              | Rehecho casi todo el pueblo: vigas, contraventanas, carámbanos, barriles, cajas de leche                 |
| `mundo/piezas-riesgo.js`                           | Cofres, puestos, altares, trineo, tótem                        | Primitivas pintadas                                             | Rehecho entero, tabla a tabla                                                                            |
| `mundo/mapas/castillo`                             | El castillo                                                    | Cubos grises y suelo plano                                      | Losas, sillares, hierba y estandartes que siguen la pared                                                |
| `mundo/mapas/ciudad`                               | La ciudad                                                      | Fachadas lisas                                                  | Ladrillo visto, grietas, aceras y nieve arrimada                                                         |
| `mundo/mapas/luna`, `playa`, `tanques`, `vaqueria` | Esos cuatro mapas                                              | Suelo de un color                                               | Suelo con relieve y trazo propios; luz repasada. Las formas ya eran buenas                               |
| `mundo/mapas/flora.js`                             | Árboles que comparten                                          | Copas de bola                                                   | Copas recortadas, con hojas al borde                                                                     |
| `mundo/mapas/vaca.js`                              | La vaca                                                        | Cuerpo de cápsulas y manchas de cartón                          | Modelada por secciones; manchas pegadas a la piel                                                        |
| `mundo/mapas/obra.js`                              | Ayudantes para construir                                       | —                                                               | No se toca: solo coloca piezas                                                                           |
| `mundo/senales.js`                                 | Avisos del suelo, cúpula, barras                               | Ya eran lo más claro del juego                                  | Solo el rojo de relleno, algo más claro para que se vea quién está dentro                                |
| `mundo/cromos.js`                                  | Iconos en 3D                                                   | —                                                               | No se toca: se ven bien y son tres líneas                                                                |
| `mundo/generador.js`, `mapaRiesgo.js`, `planos.js` | Qué va en cada sitio                                           | —                                                               | Solo la hora, el suelo y el alcance de la sombra. Ni una tirada de azar de más: los mapas son los mismos |
| `mundo/mapaTienda.js`                              | La tienda                                                      | —                                                               | No se toca: cambia sola con los puestos nuevos                                                           |
| `mundo/celdas.js`, `fisica.js`                     | Huecos y choques                                               | —                                                               | No se tocan: son reglas                                                                                  |

### Cuerpos

| Archivo                                                                                                                   | Qué pinta                                    | Qué le fallaba                                                  | Qué se ha hecho                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `actores/peso.js`                                                                                                         | Golpes que encaja y patada                   | No existía: todo salía de la velocidad                          | Nuevo. Encima de la postura, el golpe recibido y la patada de cuerpo entero                                                              |
| `actores/poses.js`                                                                                                        | Andar, parar, saltar, llevar el arma y pegar | Vaivén simétrico: los pies patinaban y todos andaban igual      | Nuevo. Pies clavados, vuelo entre zancadas, caderas a donde se corre, una manera de andar por tipo, armas a dos manos y galope del perro |
| `actores/rig.js`                                                                                                          | Junta las piezas del cuerpo                  | Cortes en las articulaciones                                    | Dibuja una malla por personaje; por piezas, solo tres                                                                                    |
| `actores/piel.js`                                                                                                         | Cose y dobla los cuerpos                     | No existía: codos, rodillas y cintura cortados                  | Nuevo. Una malla por personaje, normales repartidas en cada unión y faldones que empuja la pierna                                        |
| `actores/cuerpo.js`                                                                                                       | Postura y muñeco de trapo                    | —                                                               | Dice cuándo encaja y cuándo patea. Las articulaciones que leen las reglas no cambian                                                     |
| `actores/modelo.js`                                                                                                       | Cómo se modela                               | Extremos sin cerrar: se veía por dentro de botas y hocicos      | Cierre arreglado y manchas suaves                                                                                                        |
| `actores/miembros.js`                                                                                                     | Brazos, manos y botas                        | Los brazos eran tubos, el pulgar un huevo y la suela sobresalía | Hombro, bíceps y tríceps que la tinta separa; puño cerrado; bota con tacón y dibujo en la suela                                          |
| `actores/trajes.js`                                                                                                       | Guardias y Cardo                             | Caras poco expresivas de cerca                                  | Cejas, ojos y barba de Cardo a trazos; ropa con pliegues                                                                                 |
| `actores/trajes-riesgo.js`, `trajes-jefes.js`                                                                             | Enemigos de Riesgo y jefes                   | Algún hueco y piezas finas                                      | Retoques de forma                                                                                                                        |
| `actores/trajes-especiales.js`, `trajes-heroes.js`                                                                        | Escudo, cencerro, perro…                     | —                                                               | No se tocan: la silueta ya era distinta; mejoran con el material                                                                         |
| `actores/skup.js`, `ocas.js`                                                                                              | Skup; el de las ocas                         | Skup, oscuro al elegirlo; las alas eran tablas                  | Color repartido y plumas de verdad. Zancada nueva: las manos y los pies no patinan                                                       |
| `actores/chupon.js`, `tragaperras.js`                                                                                     | Esos dos                                     | Las piernas iban en tijera y no acusaban los golpes             | El modelo no se toca: son los mejor hechos. Andan y encajan como los demás                                                               |
| `actores/turnos.js`                                                                                                       | Copias para la gráfica                       | —                                                               | No se toca: rendimiento                                                                                                                  |
| `actores/gestos.js`                                                                                                       | El gesto al elegir                           | —                                                               | No se toca                                                                                                                               |
| `actores/particulas.js`                                                                                                   | Humo, chispas y trozos                       | Manchas borrosas, lo menos tebeo de la pantalla                 | Nubes con tinta que encogen y destellos de cuatro puntas. Estallidos, cuñas en cada golpe y esquirlas en vez de cajitas                  |
| `actores/enemigo.js`                                                                                                      | Guardias                                     | —                                                               | El culatazo al disparar; al caer, humo claro y menos                                                                                     |
| `actores/especiales.js`, `krampus.js`, `jefes.js`, `jefazos.js`, `bultos.js`, `revoltosos.js`, `aliados.js`, `jugador.js` | Reglas de cada uno                           | —                                                               | No se tocan: lo que pintan va por `ono`, `polvo` y `avisa`, que ya están al día                                                          |

### Juego

| Archivo                                                                                                                                                                                               | Qué pinta                                | Qué le fallaba                                       | Qué se ha hecho                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `juego/partida.js`                                                                                                                                                                                    | Foco de la torre, marcas, textos, cámara | Foco difuminado; textos iguales unos encima de otros | Foco y marca en trama; un aviso repetido se renueva en vez de apilarse; cada texto se busca sitio |
| `juego/riesgo.js`                                                                                                                                                                                     | Avisos de Riesgo                         | El nombre del jefe salía dos veces y el nivel, tres  | Una sola vez cada uno                                                                             |
| `juego/locuras.js`, `laboratorio.js`, `objetos.js`                                                                                                                                                    | Habilidades y objetos                    | Materiales que ya no existían                        | Pasados al material nuevo                                                                         |
| `juego/gancho.js`, `cosas.js`, `efectos.js`                                                                                                                                                           | Cuerda, cofres, chispas                  | —                                                    | No se tocan: cambian solos con piezas y partículas                                                |
| `juego/heroes/` (`heroe`, `indice`, `cardo`, `chapucero`, `chupon`, `ocas`, `skup`, `tragaperras`, `veneno`, `pinceles`)                                                                              | Aros, charcos, agujas, monedas, ocas     | —                                                    | No se tocan: charcos y aros ya van opacos y con borde de tinta                                    |
| `juego/cine.js`                                                                                                                                                                                       | Diálogos                                 | —                                                    | No se toca: encuadre y viñeta funcionan                                                           |
| `botin`, `cuaderno`, `cuenta`, `despensa`, `epocas`, `guardado`, `guion`, `historias`, `marcas`, `mejoras`, `misiones`, `niveles`, `pactos`, `personajes`, `remates`, `ruleta`, `rutas`, `travesuras` | Textos y números                         | —                                                    | No se tocan: no dibujan nada                                                                      |

### Interfaz

| Archivo                                       | Qué pinta                       | Qué le fallaba                                       | Qué se ha hecho                                                                 |
| --------------------------------------------- | ------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| `ui/estilos.css`                              | Menús y marcador                | El aviso grande tapaba la pelea; tildes cortadas     | Aviso en cartela a la izquierda; jefe que entra de golpe; sitio para las tildes |
| `ui/escaparate.js`                            | El personaje al elegirlo        | Plano lejano y portada sin protagonista              | Cardo en la portada, plano más cerca y luz que separa                           |
| `ui/ui.js`                                    | HTML de las pantallas           | —                                                    | Botones de calidad en Ajustes                                                   |
| `ui/rotulos.js`                               | Dónde cabe cada texto que flota | No existía: cifras encima de rótulos                 | Nuevo. Solo cuentas: no mide la página                                          |
| `ui/marcador.js`, `fichas.js`                 | Marcador y cuaderno             | —                                                    | No se tocan: dibujos de línea, ya del mismo idioma                              |
| `ui/retratos.js`, `retratos/*`, `fuentes.css` | Retratos y letra                | En la fila del selector se ven grises al lado del 3D | No se tocan: son imágenes. Va en propuestas                                     |

## Propuestas, sin hacer

- **Retratos del selector en tinta y color.** Los que no están elegidos salen en gris y al lado del 3D parecen de otro juego. Son imágenes: o se redibujan o se sacan del modelo.
- **Más resolución en móviles buenos.** Se dibuja a 1,5 píxeles por punto y las pantallas tienen 3. Hace falta un móvil de verdad para saber cuánto cuesta.
- **WebGPU** para tener más luces y más figuras por el mismo precio. Es cambiar de motor de dibujo.
