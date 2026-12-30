# Personajes y mapas: por dónde seguir

Lo que falta por hacer de esta tanda y cómo hacerlo. Lo que ya funciona está en [`MODOS.md`](MODOS.md#personajes); el orden, en [`PLAN.md`](PLAN.md#personajes-y-mapas). Cuando un personaje se termina, sus reglas pasan a `MODOS.md` y de aquí se borran.

Los cuatro personajes están hechos. **Siguiente paso: los seis mapas.** Un commit por cada uno, con pruebas, formato, compilación, vista en el navegador y fluidez medida.

## Qué piensa quien juega

| Personaje   | Pregunta                                   | Ritmo              | Estado |
| ----------- | ------------------------------------------ | ------------------ | ------ |
| Cardo       | ¿A quién traigo y a quién pateo?           | Ráfagas            | Hecho  |
| Skup        | ¿Dónde preparo el terreno?                 | Siembra y espera   | Hecho  |
| Lord Chupón | ¿A quién me bebo ahora?                    | Caza de uno en uno | Hecho  |
| Tragaperras | ¿Dónde están mis monedas y por dónde paso? | Sin parar quieto   | Hecho  |

## Receta para un personaje nuevo

1. **Ficha** en `PERSONAJES` (`juego/personajes.js`): textos, números que cambien respecto a Cardo, golpe de cerca, cuatro habilidades (`b0`, `pata`, `gancho`, `lento`), pasiva e iconos. `b` tiene 9 letras como mucho y `d`, 140.
2. **Reglas** en `juego/heroes/<clave>.js`, una clase que extiende `Heroe`, dada de alta en `CLASES` (`heroes/indice.js`). `skup.js` sirve de modelo.
3. **Cuerpo** en `actores/<clave>.js`, registrado en `trajes-heroes.js`: `juego` (miembros), `torso`, `cabeza`, `forma`, `posa` si no anda como una persona y `extra` para las piezas sueltas. Cada miembro, menos de 1.500 triángulos.
4. **Gesto** en `actores/gestos.js`, lo que hace en el escaparate.
5. **Retrato** en `ui/retratos/<clave>.webp`, 420 × 420 y unos 45 KB, recortado del dibujo, y su línea en `ui/retratos.js` con el nombre de la ficha.
6. **Cuenta** en `juego/cuenta.js`: de dónde sale cada daño (`FUENTE` y `GOLPE`), incluido `golpe.de`.
7. **Sonidos** en `S` (`nucleo/audio.js`). Si se repiten mucho, con su límite en `JUNTOS`.
8. **Pruebas** en `tests/<clave>.test.js`. `tests/personajes.test.js` ya recorre todas las fichas y comprueba que el golpe de cerca abre, enciende y devuelve.

### Lo que `Partida` le pide a un héroe

| Gancho                                              | Para qué                                                      |
| --------------------------------------------------- | ------------------------------------------------------------- |
| `dispara(o, f)`, `movil(o, f, x, z)`, `especial(f)` | Clic, E y Q                                                   |
| `golpea(f)`                                         | Se acaba de dar un golpe de cerca, acierte o no               |
| `mando(x, z, f, dt, dj)`                            | Si devuelve `true`, el movimiento lo lleva él                 |
| `paso(dt, dj)`                                      | Sus relojes. `dt`, el del mundo; `dj`, el suyo                |
| `fuerza(m, como)`                                   | Daño del golpe, en múltiplos del base                         |
| `acierta(m, como, d)`, `baja(m, como)`              | Ha dado; ha caído                                             |
| `devuelve(b)`                                       | Ha devuelto una brasa                                         |
| `repite(d)`, `rebote(o, d, e)`                      | Repuesto y caramelo: otro disparo. `e.va` es a quién va       |
| `justa()`                                           | Esquiva en el último momento                                  |
| `vel`, `alcance`, `lejos`, `aSalvo`                 | Velocidad, alcance del golpe, cuánto empuja y si es intocable |
| `pose(c, dt)`, `dibuja(dt)`, `centro()`             | Lo que se ve, y a dónde mira la cámara                        |
| `verE()`, `verQ()`, `verB()`                        | El marcador                                                   |
| `recarga(cd, q)`, `tensa(m)`, `punta`, `soga`       | Si usa el gancho: cuánto tarda, a quién agarra y cómo se ve   |
| `aguanta()`                                         | Un golpe lo mataría: `true` si sigue en pie por su cuenta     |
| `herido()`                                          | Le acaban de hacer daño                                       |

Para que los objetos sirvan a todos: `J.mis.lanza?.(J, f)` al disparar, `J.mis.engancha?.(J, m)` al llegar a alguien con la E, `J.kGan` multiplica la recarga de la E, `J.rie.kQ` la de la Q y `J.rie.ef.q()` avisa de que se ha usado. Con `J.lanza > 0`, el disparo lo hace la clase base.

Aros, discos, hilos y gotas sobre la cabeza están en `heroes/pinceles.js` y los comparten todos.

### Cuánto activan los objetos

| Golpe                  | Parte                                       |
| ---------------------- | ------------------------------------------- |
| Directo                | Entera                                      |
| En área                | 0,5                                         |
| Agujas de Chupón       | 0,35                                        |
| Monedas de Tragaperras | 0,4 al ir y 0,3 al volver                   |
| Veneno y sangrado      | 0,2, y solo a menos de 8 m. Más lejos, nada |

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

## Seis mapas para Riesgo de Nieve

Pedidos: campo de tanques abandonado de la Segunda Guerra Mundial, castillo en ruinas embrujado, la Luna o un planeta alienígena y una ciudad normal. Los otros dos, a elegir. Primero en Riesgo; en la historia, ya se verá.

- `mundo/mapaRiesgo.js`: 7 × 7 celdas de 14,5 m y `BORDE` a 53 m. `TEMAS` tiene los cinco de ahora, `{ n, mez, hito, tono }`, y la etapa coge el que toca según la semilla.
- `mundo/celdas.js`: qué cabe en cada celda. `mundo/mapaTienda.js`: ejemplo de luz propia con `w.noche` y `w.tono`.
- **Lo que falta por inventar es el suelo.** `ponEstilo` fija los colores por nivel, y `cielo`, `bosque` y `cierra` ponen siempre nieve, pinos y cordillera. Hace falta un dato por mapa para el suelo, el borde y el cielo, y devolverlo a su sitio al salir.
- Siguen valiendo las reglas de siempre: misma semilla, mismo mapa; todo objetivo alcanzable; a lo alto se sube andando; nada se compila a media partida.

## Flecos de Skup

- **Los aros grandes se cortan con el relieve de la nieve.** El del croac (hasta 9 m) es plano y desaparece donde el suelo sube. Se arregla pegándolo al terreno, como los charcos (`calco`, en `mundo/senales.js`).
- El rótulo del croac tapa a Skup mientras croa. Mejor a un lado.
- El rastro del zarpazo apenas se ve desde la cámara de juego.
- No se ha jugado una partida entera con él, ni con jefes ni con la cúpula llena. Lo primero que hay que vigilar ahí son los charcos.
- El cuaderno no tiene fichas de personajes ni explica el veneno.

## Al acabar los cuatro

- Repaso de balance de todos con el mismo simulador y con jefes de verdad.
- Poner al día `DISENO-TECNICO.md`, `FICHA.md` y `README.md`.
- Probarlo en móvil y con mando: no se ha hecho con ninguno.
