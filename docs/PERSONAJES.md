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
3. **Cuerpo** en `actores/<clave>.js`, registrado en `trajes-heroes.js`: `juego` (miembros), `torso`, `cabeza`, `forma`, `posa` si no anda como una persona y `extra` para las piezas sueltas. Cada miembro, menos de 1.500 triángulos.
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

| Enemigo      | Cardo          | Chupón | Tragaperras |
| ------------ | -------------- | ------ | ----------- |
| Guardia (42) | 0,2 s          | 0,5 s  | 0,5 s       |
| Bruto (170)  | 0,6 s          | 1,2 s  | 1,3 s       |
| Jefe (760)   | De 5,2 a 7,7 s | 6,7 s  | 6,6 s       |

Medido con las reglas del juego: enemigos quietos, sin objetos, nivel 1. «Lejos» es a 8 m y solo con el clic; «cerca», pegado y con el clic y el golpe:

| Enemigo            | Cardo           | Skup         | Chupón          | Tragaperras     |
| ------------------ | --------------- | ------------ | --------------- | --------------- |
| Uno de 42 de vida  | 0,9 s / al acto | 1,5 / 0,3 s  | 0,9 s / al acto | 0,6 s / al acto |
| Uno de 170         | 3,5 / 0,6 s     | 4,4 / 1,0 s  | 3,5 / 1,4 s     | 2,4 / 0,8 s     |
| Uno de 760         | 16,3 / 3,3 s    | 16,5 / 3,3 s | 14,2 / 5,7 s    | 20,6 / 4,1 s    |
| Ocho juntos de 120 | 17,1 / 1,8 s    | 9,9 / 3,0 s  | 17,5 / 5,7 s    | 25,0 / 3,8 s    |

Cada casilla, de lejos y de cerca. Chupón, sin Banquete y mordiendo solo con 4 cortes o para rematar. Tragaperras, quieto, sin Carrerilla ni recoger monedas a pie, y con la Q al quedarse sin ninguna: es su peor caso, y moviéndose sube hasta un 40 %.

**Si Tragaperras falla en algo:** si resulta caótico, bolsa de 8 y más daño por moneda; si nadie rebota, más ancho en `blanco` y `detras.cae`; si mata jefes demasiado rápido, Carrerilla del 8 al 5 %.

### Con partidas enteras

`tests/jugador.js` juega solo, con las mismas reglas y las mismas semillas para los cuatro. En Ventisca, partidas de hasta seis etapas: qué parte de las etapas acaba en caída, y cuántas si los enemigos pegan un 60 % más.

| Personaje   | Ventisca | Pegando un 60 % más | Segundos con el jefe |
| ----------- | -------- | ------------------- | -------------------- |
| Cardo       | 3 %      | 16 %                | 10                   |
| Lord Chupón | 4 %      | 9 %                 | 8                    |
| Skup        | 8 %      | 20 %                | 19                   |
| Tragaperras | 15 %     | 23 %                | 13                   |

Unas 90 etapas por casilla: el margen es de 2 a 4 puntos, así que Cardo y Lord Chupón están empatados. Lo que se saca:

- **Tragaperras es el que más cae.** Tiene que ir a por sus monedas, y la vida lo cambia poco: 18 % con 90, 15 % con 100 y 13 % con 110. Se queda en 100, más 29 por nivel. Si jugando se ve injusto, lo que hay que tocar es la recogida, no la vida.
- **Skup tarda el doble con los jefes,** porque el veneno va despacio. Subirle la baba a 0,85 acorta la pelea unos 5 s, pero no hace que caiga menos: se queda como está.
- **Lord Chupón aguanta bien cuando aprietan,** gracias a lo que se cura. Con 120 de vida y curándose menos sale lo mismo: se queda como está.
- **Cada jefe en cada mapa nuevo,** con Skup, Lord Chupón y Tragaperras: 180 peleas y ninguna se queda atascada. El que más dura es el tren, de 10 a 70 s.
- **Sin atascos:** unas 320 etapas seguidas con los cuatro, sin que los golpes tumben, y todas se acaban.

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
