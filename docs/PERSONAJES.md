# Personajes y mapas: por dónde seguir

Lo que falta por hacer de esta tanda y cómo hacerlo. Lo que ya funciona está en [`MODOS.md`](MODOS.md#personajes); el orden, en [`PLAN.md`](PLAN.md#personajes-y-mapas). Cuando un personaje se termina, sus reglas pasan a `MODOS.md` y de aquí se borran.

Los cinco personajes y los seis mapas están hechos. Lo que venga después, igual: un commit por cada cosa, con pruebas, formato, compilación, vista en el navegador y fluidez medida.

## Qué piensa quien juega

| Personaje      | Pregunta                                      | Ritmo                   | Estado |
| -------------- | --------------------------------------------- | ----------------------- | ------ |
| Cardo          | ¿A quién traigo y a quién pateo?              | Ráfagas                 | Hecho  |
| Skup           | ¿Dónde preparo el terreno?                    | Siembra y espera        | Hecho  |
| Lord Chupón    | ¿A quién me bebo ahora?                       | Caza de uno en uno      | Hecho  |
| Tragaperras    | ¿Dónde están mis monedas y por dónde paso?    | Sin parar quieto        | Hecho  |
| El de las ocas | ¿A quién le echo cada oca y cuándo las llamo? | Reparte, espera y silba | Hecho  |

## Receta para un personaje nuevo

1. **Ficha** en `PERSONAJES` (`juego/personajes.js`): textos, números que cambien respecto a Cardo, golpe de cerca, cuatro habilidades (`b0`, `pata`, `gancho`, `lento`), pasiva e iconos. `b` tiene 9 letras como mucho y `d`, 140. Si un objeto hace otra cosa en sus manos, `botin`: `{ objeto: [qué hace, qué suma cada copia] }`.
2. **Reglas** en `juego/heroes/<clave>.js`, una clase que extiende `Heroe`, dada de alta en `CLASES` (`heroes/indice.js`). `skup.js` sirve de modelo.
3. **Cuerpo** en `actores/<clave>.js`, registrado en `trajes-heroes.js`: `juego` (miembros), `torso`, `cabeza`, `forma`, `posa` si no anda como una persona y `extra` para las piezas sueltas. Cada miembro, menos de 1.500 triángulos. Las piezas se cosen solas en una malla (`piel.js`): tienen que solaparse en codos, rodillas y cuello. Si sus huesos no miden como los de una persona, `forma.reposo` dice cuánto. Su manera de andar va en `ANDAR` (`poses.js`). Si trae su `posa` pero anda sobre dos piernas, con `medio` se dibuja con las piernas de todos y su propio tronco encima (de 0 a 1: cuánto se inclina y gira al andar); si sus patas no doblan como las de una persona, `patas` las coloca.
4. **Gesto** en `actores/gestos.js`, lo que hace en el escaparate.
5. **Retrato** en `ui/retratos/<clave>.webp`, 420 × 420 y unos 45 KB, recortado del dibujo, y su línea en `ui/retratos.js` con el nombre de la ficha.
6. **Cuenta** en `juego/cuenta.js`: de dónde sale cada daño (`FUENTE` y `GOLPE`), incluido `golpe.de`.
7. **Sonidos** en `S` (`nucleo/audio.js`). Si se repiten mucho, con su límite en `JUNTOS`.
8. **Pruebas** en `tests/<clave>.test.js`. `tests/personajes.test.js` ya recorre todas las fichas y comprueba que el golpe de cerca abre, enciende y devuelve.

### Lo que `Partida` le pide a un héroe

| Gancho                                              | Para qué                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `dispara(o, f)`, `movil(o, f, x, z)`, `especial(f)` | Clic, E y Q                                                                                 |
| `golpea(f)`                                         | Se acaba de dar un golpe de cerca, acierte o no                                             |
| `mando(x, z, f, dt, dj)`                            | Si devuelve `true`, el movimiento lo lleva él                                               |
| `paso(dt, dj)`                                      | Sus relojes. `dt`, el del mundo; `dj`, el suyo                                              |
| `fuerza(m, como)`                                   | Daño del golpe, en múltiplos del base                                                       |
| `acierta(m, como, d)`, `baja(m, como)`              | Ha dado; ha caído                                                                           |
| `devuelve(b)`                                       | Ha devuelto una brasa                                                                       |
| `repite(d)`, `rebote(o, d, e)`                      | Repuesto y caramelo: otro disparo. `e.va` es a quién va                                     |
| `justa()`                                           | Esquiva en el último momento                                                                |
| `vel`, `alcance`, `lejos`, `aSalvo`                 | Velocidad, alcance del golpe, cuánto empuja y si es intocable                               |
| `pose(c, dt)`, `dibuja(dt)`, `centro()`, `alza`     | Lo que se ve, a dónde mira la cámara y cuánto sube                                          |
| `verE()`, `verQ()`, `verB()`                        | El marcador                                                                                 |
| `recarga(cd, q)`, `tensa(m)`, `punta`, `soga`       | Si usa el gancho: cuánto tarda, a quién agarra y cómo se ve                                 |
| `aguanta()`                                         | Un golpe lo mataría: `true` si sigue en pie por su cuenta                                   |
| `herido()`, `coraza`                                | Le acaban de hacer daño; por cuánto se multiplica el que recibe                             |
| `asusta(p, r)`                                      | Ha reventado algo o un jefe ha golpeado el suelo                                            |
| `sitio(dx, dz, L, min)`                             | No se reescribe: el punto más lejano al que se llega en esa dirección, para saltos y vuelos |

Para que los objetos sirvan a todos: `J.mis.lanza?.(J, f)` al disparar, `J.mis.engancha?.(J, m)` al llegar a alguien con la E, `J.kGan` multiplica la recarga de la E, `J.rie.kQ` la de la Q y `J.rie.ef.q()` avisa de que se ha usado. Con `J.lanza > 0`, el disparo lo hace la clase base.

Aros, discos, hilos y gotas sobre la cabeza están en `heroes/pinceles.js` y los comparten todos. Los caminos de guiones (`camino`) llevan un material aparte: se piden con `new Pinceles(J, { guiones: true })`.

### Cuánto activan los objetos

| Golpe                  | Parte                                             |
| ---------------------- | ------------------------------------------------- |
| Directo                | Entera                                            |
| En área                | 0,5                                               |
| Agujas de Chupón       | 0,35                                              |
| Monedas de Tragaperras | 0,4 al ir y 0,3 al volver                         |
| Ocas                   | 0,5 lanzadas, 0,3 en el Silbido y 0,1 a picotazos |
| Veneno y sangrado      | 0,2, y solo a menos de 8 m. Más lejos, nada       |

## Balance previsto y medido

Previsto en el diseño, sin fallos ni esquivas:

| Enemigo      | Cardo          | Chupón | Tragaperras | Ocas  |
| ------------ | -------------- | ------ | ----------- | ----- |
| Guardia (42) | 0,2 s          | 0,5 s  | 0,5 s       | 0,8 s |
| Bruto (170)  | 0,6 s          | 1,2 s  | 1,3 s       | 1,8 s |
| Jefe (760)   | De 5,2 a 7,7 s | 6,7 s  | 6,6 s       | 5,9 s |

Medido con las reglas del juego: enemigos quietos, sin objetos, nivel 1. «Lejos» es a 8 m y solo con el clic; «cerca», pegado y con el clic y el golpe:

| Enemigo            | Cardo           | Skup         | Chupón          | Tragaperras     | Ocas            |
| ------------------ | --------------- | ------------ | --------------- | --------------- | --------------- |
| Uno de 42 de vida  | 0,9 s / al acto | 1,0 / 0,3 s  | 0,9 s / al acto | 0,5 s / al acto | 0,7 s / al acto |
| Uno de 170         | 3,5 / 0,6 s     | 3,4 / 1,0 s  | 3,5 / 1,4 s     | 1,8 / 0,7 s     | 2,1 / 1,2 s     |
| Uno de 760         | 16,3 / 3,3 s    | 12,0 / 3,3 s | 14,2 / 5,7 s    | 15,9 / 3,7 s    | 7,8 / 4,9 s     |
| Ocho juntos de 120 | 17,1 / 1,8 s    | 7,4 / 3,0 s  | 17,5 / 5,7 s    | 17,3 / 3,2 s    | 7,5 / 4,3 s     |

Cada casilla, de lejos y de cerca. Chupón, sin Banquete y mordiendo solo con 4 cortes o para rematar. Tragaperras, quieto, sin Carrerilla ni recoger monedas a pie, y con la Q al quedarse sin ninguna: es su peor caso, y moviéndose sube hasta un 40 %. Las ocas, silbando en cuanto una lleva dos enfados.

**Si Tragaperras falla en algo:** si resulta caótico, bolsa de 8 y más daño por moneda; si nadie rebota, más ancho en `blanco` y `detras.cae`; si mata jefes demasiado rápido, Carrerilla del 8 al 5 %.

**Si las ocas fallan en algo:** si parece que juegan ellas, picotazo a 0,25 y más Silbido; si cuesta seguirlas, empezar con 3 más fuertes; si nadie silba, que se enfaden cada 1,5 s.

### Con partidas enteras

`tests/jugador.js` juega solo, con las mismas reglas y las mismas semillas para los cinco. En Ventisca, partidas de hasta seis etapas: qué parte de las etapas acaba en caída, cuántas de las que traen a Krampus y cuánto dura el jefe.

| Personaje   | Ventisca | Con Krampus | Segundos con el jefe |
| ----------- | -------- | ----------- | -------------------- |
| Lord Chupón | 3 %      | 8 %         | 8                    |
| Cardo       | 4 %      | 6 %         | 9                    |
| Skup        | 5 %      | 17 %        | 14                   |
| Ocas        | 7 %      | 19 %        | 13                   |
| Tragaperras | 9 %      | 16 %        | 13                   |

Unas 600 etapas por personaje: el margen es de 1 punto. Con Krampus son unas 95 por personaje y el margen sube a 3 o 4. Lo que se saca:

- **Tragaperras es el que más cae,** y su ficha avisa: dificultad alta. Caía un 13 %. Lo que ha funcionado es la recogida: la moneda que da en alguien bota 3 m hacia él y pega 0,75 en vez de 0,6. Subirle la vida no lo cambia.
- **Skup caía un 9 % y tardaba 18 s con los jefes.** Con la baba a 1 y el veneno a 0,28 se acerca a los demás; lo que le queda es sobre todo Krampus.
- **A las ocas las frena Krampus:** sus pisotones las asustan, y es su punto débil a propósito. Con el resto caen un 5 %.
- **Lord Chupón aguanta** gracias a lo que se cura.
- **Etapas sin acabar:** 3 de unas 5.200, y ninguna en las últimas 1.100. Dos eran un murete y un contenedor de los que el jugador automático no sabía salir, y destaparon dos fallos de verdad en cómo persiguen los enemigos, ya arreglados. La otra no se repite en 52 intentos.

El jugador automático no juega como alguien que sabe. Sirve para comparar, no para decir si el juego es fácil.

## Seis mapas para Riesgo de Nieve

Pedidos: campo de tanques de la Segunda Guerra Mundial, castillo en ruinas embrujado, la Luna o un planeta alienígena y una ciudad normal. Los otros dos, a elegir: la vaquería, por el nombre del juego, y la playa del naufragio, para que haya un sitio con calor. Primero en Riesgo; en la historia, ya se verá.

- [x] El campo de tanques
- [x] El castillo embrujado
- [x] La Luna
- [x] La ciudad
- [x] La vaquería
- [x] La playa del naufragio

### Receta para un mapa nuevo

1. Un archivo en `mundo/mapas/`, dado de alta en `OTROS` (`mapaRiesgo.js`). `tanques.js` sirve de modelo. Lo que puede traer está escrito encima de `NEVADOS`: además de lo de abajo, `alto` (relieve propio, como la isla), `peso` (la gravedad de los caídos), `lumbre` (en vez de bidones) y `fuera` (cuántos árboles pasado el borde).
2. **Suelo:** `amb.suelo` son los colores que se ven en sombra, media luz y luz; con seis, hay un segundo suelo donde diga `mancha`. No lo pinta el material, sino el pase de tebeo, y por eso no se compila nada. Claro y con poco color: encima se tiene que distinguir todo.
3. **Luz, partículas y sonido de los pasos:** el resto de `amb`. `ponEstilo` lo pone entero en cada nivel, así que no mancha al siguiente.
4. **Construcciones:** con `Obra`, que coloca por su centro y su giro, y los lotes de siempre. Dentro de ±5 m, para que los pasillos queden libres. Nada de más de unos 6 m: la cámara tiene que ver detrás.
5. **Árboles:** tres formas en `flora.js`; `COPA` sirve para casi cualquier árbol de hoja. **Borde:** `cerca`, con `alLargo`, que ya cierra el paso.
6. Al menos 12 cajones y algo que tape a media altura. `cajones` en casi todas las celdas: es lo que se lanza. Sus colores, en `amb.cajon`.
7. `tests/mapas.test.js` recorre todos los de `OTROS`: que se llegue a todo, no falte nada y no haya huecos sin refuerzos. Unos 350 000 triángulos fijos, como el pueblo.
8. Para verlo: `__t.riesgo('media', 12, false, { mapa: 'El campo de tanques' })`.

## Flecos de Skup

- [x] Los aros grandes siguen el terreno: `Pinceles.aro`, a tramos. Los pequeños y los discos se inclinan con la cuesta (`Pinceles.suelo`)
- [x] El rótulo del croac sale a su derecha, no encima
- [x] El zarpazo deja tres uñas que barren el aire
- [x] Partidas enteras con jefes y con la cúpula llena, con el jugador automático
- [x] Fichas de personajes en el cuaderno, y qué es el veneno

## Al acabar los cinco

- [x] Repaso de balance de todos con el mismo simulador y con jefes de verdad
- [x] Poner al día `DISENO-TECNICO.md`, `FICHA.md` y `README.md`
- [ ] Probarlo en móvil y con mando: no se ha hecho con ninguno
- [ ] Jugarlo gente de verdad: el balance de arriba es de un jugador automático
