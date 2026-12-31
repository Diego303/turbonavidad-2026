# Diseño y estilo: Tebeo

Guía del aspecto de TurboLeche. Sirve para decidir cómo se dibuja cualquier cosa nueva: un enemigo, un objeto, un menú o un golpe.

Las reglas del juego están en [`DISENO-TECNICO.md`](DISENO-TECNICO.md).

## 1. La idea

**Una página de tebeo impresa que se puede jugar.**

La nieve es el papel. Encima, tinta. El color se reserva para lo que importa. Cuando algo golpea, la página lo grita.

| Es                                     | No es                          |
| -------------------------------------- | ------------------------------ |
| Tinta gruesa e irregular               | Línea fina y perfecta          |
| Tres tonos planos                      | Degradados y brillos realistas |
| Trama de imprenta                      | Texturas fotográficas          |
| Navidad seca y adulta                  | Navidad adorable               |
| Un golpe de rojo en la nieve           | Rojo y verde por todas partes  |
| Exagerado al pegar, tranquilo al andar | Efectos constantes             |

### Cinco reglas

1. **Primero se lee, luego se admira.** Si un efecto tapa a un enemigo, sobra el efecto.
2. **Todo lleva contorno.** Si algo no tiene tinta alrededor, no parece de este mundo.
3. **El rojo señala.** Cardo, regalos, peligro y golpes. Nada más compite con él.
4. **La sombra es azul, nunca gris ni negra.** El negro es solo para la tinta.
5. **El ruido se gana.** Onomatopeyas y líneas, solo cuando el jugador hace algo que lo merece.

## 2. Color

### Tinta y papel

| Nombre         | Valor     | Uso                                               |
| -------------- | --------- | ------------------------------------------------- |
| Tinta          | `#14101f` | Contornos, bordes, texto y sombras de la interfaz |
| Papel          | `#fffdf4` | Paneles, bocadillos y botones secundarios         |
| Amarillo       | `#ffd21f` | Cartelas, títulos, botón principal y onomatopeyas |
| Rojo de golpe  | `#e2323a` | Letra de las onomatopeyas                         |
| Rojo de aviso  | `#c4161f` | Mira, teclas y datos destacados                   |
| Rojo de alerta | `#ff3b2f` | El «!» cuando te descubren                        |

En la interfaz no hay más colores que estos. Si hace falta otro, casi siempre es que hace falta quitar algo.

### Escenario, tal como se ve en pantalla

Medidos en una captura; cambian algo con la luz de cada zona.

| Zona                  | Valor aproximado |
| --------------------- | ---------------- |
| Nieve, tono medio     | `#d9e8fb`        |
| Nieve iluminada       | `#f9f1ee`        |
| Sombra sobre la nieve | `#7092e1`        |
| Tejado al sol         | `#eed6bc`        |

La nieve ocupa la mayor parte de la pantalla. Por eso es casi blanca y sin detalle: cualquier cosa encima destaca.

En los mapas que no son de nieve, el suelo trae sus tres tonos (`amb.suelo`) y cumple lo mismo: claro, liso y con poco color.

### Un color por bando

Los diseños salen de las láminas de [`personajes.jpg`](personajes.jpg). Si el código y la lámina no se parecen, manda la lámina.

| Quién              | Color base                           | Se reconoce por                                              |
| ------------------ | ------------------------------------ | ------------------------------------------------------------ |
| **Cardo**          | Piel verde `#6f8f45`, chaqueta negra | Gorro y fajín rojos, barba blanca, hombros enormes           |
| Tirador y vigía    | Azul pizarra `#4d6079`               | Abrigo largo, cuello de borrego, cuernos altos, trompa       |
| Pala               | Azul oscuro `#3f5068`                | Flaco y encorvado, abrigo hecho jirones, cuernos cortos      |
| Mortero            | Ocre `#b9782a`                       | Bajo y ancho, casco crema sin cuernos, bombas a la espalda   |
| Bruto              | Granate `#7c2433`                    | El más grande: hombreras con pinchos, cuernos enormes y maza |
| Quien queda tapado | Silueta `#ff5a3c`                    | Mancha roja sobre la pared                                   |

Los visores de los guardias brillan: ámbar de ronda, rojo vivo cuando te persiguen.

**Enemigo nuevo:** color propio, que no sea verde ni lleve gorro rojo, y una silueta distinta. Pruébalo en negro sobre blanco: si se confunde con otro, cambia la forma antes que el color.

### Colores que son información

| Color                          | Significa                              |
| ------------------------------ | -------------------------------------- |
| Flechas verdes `#12c85e`       | El gancho lo trae                      |
| Flechas naranjas `#ff6a10`     | El gancho te lleva                     |
| Cono amarillo a rojo           | Te están viendo                        |
| Círculo rojo en el suelo       | Va a caer una bomba                    |
| Rojo con lazo o cintas doradas | Se puede coger, abrir o hacer explotar |

No uses estos códigos para decorar.

**La mira** es roja y con tinta. Suelta, es un aro pequeño; fijada en un enemigo, se abre en cuatro arcos alrededor de él. Se dibuja por encima de todo.

## 3. Línea

- **Grosor:** unos 1,5 píxeles a 900 de alto; crece con la pantalla.
- **Irregular:** el trazo tiembla un poco, como hecho a mano. Está fijo a la pantalla, no parpadea.
- **Dónde aparece:** en el borde de cada objeto, en los pliegues marcados y donde se tocan dos cosas distintas (un guardia sobre la nieve).
- **Personajes:** tinta al 100 %. El escenario, al 92 %, para que ellos pesen un poco más.

Los objetos muy pequeños con mucho detalle se llenan de tinta y salen negros. **Menos piezas y más grandes.**

## 4. Luz y sombra

Tres tonos con corte limpio: sombra, medio y luz.

| Tono   | Nieve           | Objetos                         | Personajes                    |
| ------ | --------------- | ------------------------------- | ----------------------------- |
| Sombra | Azul            | Su color, muy oscuro y violáceo | Su color, oscuro pero legible |
| Medio  | Azul muy pálido | Su color a media fuerza         | Su color, claro               |
| Luz    | Blanco cálido   | Su color, luminoso              | Su color, luminoso            |

- **Sol bajo y lateral**, cálido (`#fff0d2`). Las sombras son largas, duras y ayudan a componer.
- **Los personajes reciben el doble de luz** que el escenario. No es realista: es para verlos siempre.
- **En los personajes, cada color guarda su valor:** la luz se corta en escalones, pero el negro sigue siendo negro y el blanco, papel. Así se distinguen chaqueta, camisa y barba.
- **Farolas y fuego** tiñen la nieve de crema. Poca intensidad: la nieve se quema enseguida.

### Trama

Puntos a 45° en la media sombra, con celdas de unos 4,6 píxeles. Los puntos crecen cuanto más oscuro. En la nieve son azules; en lo demás, violáceos. No va en las zonas de luz plena ni en las bombillas.

## 5. Formas y proporciones

- **Cabezas un 16 % más grandes** y brazos y piernas un 12 % más gruesos que el modelo base. Solo es dibujo: no cambia los choques.
- **Los cuerpos se modelan por secciones** (`masa` en `modelo.js`): hombro, bíceps, codo, muñeca. Nada de tubos rectos ni de cortes planos en las articulaciones: cada miembro pasa un poco de sus extremos para que al doblarse no haga escalón. Las manos tienen dedos y siguen al antebrazo; las botas pisan planas.
- **Cada personaje tiene sus proporciones** en `FORMAS`: hombros, cadera, piernas, espalda y grosor de cada miembro. También es solo dibujo.
- **Siluetas simples.** Desde la cámara un personaje mide pocos centímetros. Se reconoce por gorro, casco, arma y tamaño.
- **Construcción artesana:** madera torcida, nieve gruesa en los tejados, bordes biselados. Nada perfecto.
- **Objetos que se usan:** entre un 15 y un 25 % más grandes de lo lógico.

## 6. Golpes

Un golpe bueno junta cuatro cosas a la vez: **onomatopeya, líneas de impacto, un frenazo de centésimas y sonido**.

### Onomatopeyas

Letra roja con borde de tinta sobre una estrella amarilla. Entran creciendo de golpe en 0,16 s, giradas al azar hasta 14°, y duran 0,55 s.

| Tamaño          | Cuándo                   | Aspecto              |
| --------------- | ------------------------ | -------------------- |
| Pequeña (26 px) | Avisos: gancho, cascabel | Estrella color papel |
| Normal (38 px)  | Bajas                    | Estrella amarilla    |
| Grande (78 px)  | Explosiones              | Estrella amarilla    |

| Acción                                   | Suena         |
| ---------------------------------------- | ------------- |
| Patada                                   | ¡PATAPLAF!    |
| Bastón                                   | ¡ZAS!         |
| Bastón en la cabeza                      | ¡CLONC!       |
| Disparo con arma recogida                | ¡FUSS!        |
| Puñetazo                                 | ¡PAF!         |
| Un cuerpo derriba a otro                 | ¡PUMBA!       |
| Contra la pared, o el turrón al romperse | ¡CRAC!        |
| Vigía que cae                            | ¡AAAH!        |
| Cajón encima                             | ¡CHOF!        |
| Explosión                                | ¡BUUUM!       |
| Bola que revienta                        | ¡PLOF!        |
| Caja sorpresa                            | ¡BOING!       |
| Gancho: lo trae / te lleva               | ¡ZIP! / ¡TOC! |
| Cascabel                                 | tilín         |

**Para inventar otra:** en español, corta, que suene a lo que es y que no exista ya. En mayúsculas y con los dos signos. La única en minúsculas es «tilín», porque el cascabel no pega.

**Límite:** si caen cinco a la vez, sale una. El código ya deja un hueco entre onomatopeyas normales.

### Líneas de impacto

Radios de tinta y crema alrededor del golpe, con el centro libre para que se vea a quién le has dado. Se apagan en poco más de una décima de segundo.

### Donde choca un proyectil

Estrella de tinta, amarilla y crema, que mira a la cámara, y un aro pegado a la superficie. Con bastón, amarilla; con fuego, naranja. Salen esquirlas del color de lo golpeado y, en el suelo, queda la marca en la nieve. Dura 0,2 s y no hay más de 24 a la vez: `Golpes` en `particulas.js`, `choque` en `partida.js`.

### Comentarios

Texto pequeño, amarillo y sin exclamaciones, casi siempre: «Por los pelos», «Contra la pared», «Sin ruido». La onomatopeya grita; el comentario es seco. Ese contraste es el humor del juego.

## 7. Tiempo lento

- Líneas de velocidad de tinta desde los bordes. El centro queda limpio.
- El color se va hacia papel viejo.
- Una onda sale de Cardo al activarlo y deja siluetas azules a su paso.
- El anillo a sus pies pasa de azul a rojo cuando se acaba.

## 8. Letra

| Tipo                 | Dónde                                                 | Cómo                              |
| -------------------- | ----------------------------------------------------- | --------------------------------- |
| **Bangers**          | Títulos, cartelas, botones, golpes, tiempo y diálogos | Grande. Nunca por debajo de 23 px |
| **Barlow Condensed** | Objetivos, controles, consejos y descripciones        | 500 o 600, desde 17 px            |

- **Títulos y números sobre el juego:** amarillo, borde de tinta y sombra dura desplazada.
- **Sobre papel:** tinta, sin borde.
- **Textos sobre la nieve sin caja:** tinta con halo de papel.
- Bangers ya parece mayúscula. Escribe normal, con mayúscula solo al principio.

## 9. Interfaz

Todo parece recortado y pegado sobre la página.

| Pieza                      | Receta                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------- |
| Panel o bocadillo          | Papel, borde de 3 px, sombra dura de 6 px sin desenfocar, esquinas rectas           |
| Botón principal            | Igual, en amarillo. Solo uno por pantalla                                           |
| Cartela de nivel           | Amarilla, borde de 4 px, sombra de 8 px, girada −2°                                 |
| Título del juego           | Girado −4°                                                                          |
| Diálogo                    | Banda de papel abajo, borde superior de 4 px, nombre en rojo                        |
| Ranuras de gancho y objeto | Cuadradas, con la tecla en la esquina. El gancho se rellena de amarillo al recargar |

- **Viñeta de quien habla:** cuadrada, borde de 4 px, sombra de 8 px y fondo plano con trama. Cardo a la izquierda, los demás a la derecha. Fondo amarillo; rojo para Krampus. La Voz son dos ojos en negro hasta que dice su nombre.
- **Nada redondeado**, salvo el reloj del tiempo lento, que es un reloj.
- **Nada transparente ni difuminado**, salvo el halo de los textos.
- **Girar es un acento:** título, cartela y golpes. Los menús van rectos.
- **Iconos:** formas planas, borde de tinta de 2,6 en un lienzo de 40, dos colores como mucho.

### Tono de los textos

Frases cortas, sin entusiasmo fingido. «Has caído», no «¡Oh, no!». «Bolsillo lleno», no «No puedes llevar más objetos».

## 10. Movimiento y cámara

- **Todo entra con golpe y para en seco.** Sin rebotes largos ni fundidos lentos.
- **Vista isométrica fija.** Gira solo en el título, los diálogos y la repetición.
- **Sacudida breve** con los golpes. Se puede quitar en los ajustes.
- **Golpe de cámara** al pegar cuerpo a cuerpo y al recibir: se va unos 30 cm hacia donde va el golpe, se acerca un poco y vuelve en dos décimas (`tumbo` en `partida.js`). Se quita con la misma casilla.
- Con «menos movimiento» activado en el sistema se quitan sacudidas y repetición.
- **Sin fogonazos a pantalla completa.**

## 11. Dónde se toca

| Quiero cambiar…                                         | Está en                                                              |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| Luz, sombra, trama, grosor de tinta                     | `src/estilos/comic.js`                                               |
| Proporciones de los personajes                          | `gordo` y `cabeza`, en el mismo archivo                              |
| Colores y formas de la interfaz                         | `src/ui/estilos.css`, bloque `[data-estilo='comic']`                 |
| Trajes, armas, colores y proporciones de los personajes | `src/actores/trajes.js`, `trajes-especiales.js` y `trajes-riesgo.js` |
| Brazos, piernas, manos y botas                          | `src/actores/miembros.js`                                            |
| Cómo se modela: secciones, tubos, correas, pelo         | `src/actores/modelo.js`                                              |
| Qué suena en cada golpe                                 | `Partida.baja`, en `src/juego/partida.js`                            |
| Iconos de objetos                                       | `ICONOS`, en `src/juego/objetos.js`                                  |

Para lanzar una onomatopeya: `J.ono('¡ZAS!', punto)`, con `'p'` si es pequeña o `'g'` si es grande. Para las líneas: `J.impacto(punto)`.

## 12. Antes de dar algo por bueno

- [ ] ¿Se distingue a Cardo, a los enemigos y los disparos en una captura en movimiento?
- [ ] ¿Se reconoce su silueta en negro sobre blanco?
- [ ] ¿Tiene contorno, sin convertirse en una mancha de tinta?
- [ ] ¿Funciona igual sobre nieve iluminada y en sombra?
- [ ] ¿El rojo sigue señalando solo lo importante?
- [ ] ¿Sigue leyéndose en un móvil y con el tiempo lento activado?
- [ ] ¿Podrías quitar algo?

## 13. Por mejorar

- **Entre viñetas:** los cambios de nivel podrían pasar como páginas.
- **Pipa y Lumbre** hablan sin retrato: falta su lámina.

## Cómo se pinta

La escena se dibuja una vez en tres imágenes: color, normales con la **identidad** de cada píxel (nieve, objeto, enemigo, jugador, luz) y profundidad. Con eso se calculan oclusión y resplandor, y el pase de `src/estilos/comic.js` pone tinta, tonos y trama. `src/estilos/pon.js` lo aplica al empezar cada nivel.

- `luz`: cielo, niebla, sol, ambiente, halos, copos y tinte de los conos (`vista`)
- `um`: material (color y brillo de la nieve, saturación, surcos, bombillas)
- `gordo` y `cabeza`: proporciones de los personajes. Solo el dibujo, no las colisiones
- `pase`: GLSL con `C(p)` color, `N(p)`, `I(p)`, `Z(p)`, `W(p)` posición, `ao(p)`, `borde(p, px)` y `tB` resplandor. Acaba en `fin(color, sangre)`, que añade el velo, el golpe recibido y el fundido
