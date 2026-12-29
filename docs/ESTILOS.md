# Estilos visuales

Mismo juego, siete aspectos. **El elegido es Tebeo.** Los demás se pueden probar desde la pausa.

| Nº  | Id          | Aspecto                                | Técnica                                                                                | Coste de GPU |
| --- | ----------- | -------------------------------------- | -------------------------------------------------------------------------------------- | ------------ |
| 1   | `hora`      | Noche azul y luces de feria. El base   | Oclusión, resplandor, etalonaje                                                        | Bajo         |
| 2   | `cine`      | Casi a oscuras, haces de farola, grano | Desenfoque de objetivo de 29 muestras, luz sobre el jugador                            | Medio        |
| 3   | `comic`     | Tebeo: tinta, trama, colores planos    | Bandas de luz, contornos por profundidad, normal e identidad, líneas de velocidad      | Bajo         |
| 4   | `miniatura` | Plastilina en estudio                  | Relieve de dedos, sombras blandas, objetivo macro, animación a 12 imágenes por segundo | Medio        |
| 5   | `oleo`      | Pintura con pasta                      | Filtro de Kuwahara orientado + relieve de pincelada                                    | Alto         |
| 6   | `neon`      | Hielo negro y tubos                    | Reflejos en espacio de pantalla, contornos por bando                                   | Alto         |
| 7   | `grabado`   | Plumilla a dos tintas                  | Rayado pegado a las superficies, plancha roja, papel                                   | Medio        |

El coste es una estimación por número de lecturas de textura, no una medición en equipos reales.

## Cómo funciona

La escena se dibuja una vez en tres buffers: color, normales con la **identidad** de cada píxel (nieve, objeto, enemigo, jugador, luz) y profundidad. Con eso se calculan oclusión y resplandor, y después van los pases del estilo.

## Añadir uno

1. Crea `src/estilos/mio.js` exportando un objeto con:
   - `luz`: cielo, niebla, sol, ambiente, halos, haces, copos, tinte de los conos (`vista`)
   - `um`: material (color de nieve, relieve, borde de luz, saturación, hielo)
   - `pases`: uno o dos `main()` en GLSL. Tienes `C(p)` color, `N(p)`, `I(p)`, `Z(p)`, `W(p)` posición, `ao(p)`, `borde(p, px)`, `tB` resplandor y, en el segundo pase, `tP`
   - opcional: `fps` para animar a saltos, `gordo` y `cabeza` para las proporciones de los personajes (solo el dibujo, no las colisiones), `silu` para el color de las siluetas
2. Añádelo a `ESTILOS` en `lista.js`.
3. Define sus variables en `estilos.css` bajo `[data-estilo='mio']`.

Todo pase termina en `fin(color, sangre)`, que añade el golpe recibido y el fundido.

## Quedarse con uno

Si al final eliges uno solo: deja su archivo en `ESTILOS`, borra los demás y sus bloques de CSS, quita el selector de la pausa en `ui.js`. Nada más depende de ellos.
