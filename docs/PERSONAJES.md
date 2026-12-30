# Personajes y mapas: por dónde seguir

Lo que falta por hacer de esta tanda y cómo hacerlo. Lo que ya funciona está en [`MODOS.md`](MODOS.md#personajes); el orden, en [`PLAN.md`](PLAN.md#personajes-y-mapas). Cuando un personaje se termina, sus reglas pasan a `MODOS.md` y de aquí se borran.

**Siguiente paso: Lord Chupón.** Después, Tragaperras y los seis mapas. Un commit por cada uno, con pruebas, formato, compilación, vista en el navegador y fluidez medida.

## Qué piensa quien juega

| Personaje   | Pregunta                                   | Ritmo              | Estado    |
| ----------- | ------------------------------------------ | ------------------ | --------- |
| Cardo       | ¿A quién traigo y a quién pateo?           | Ráfagas            | Hecho     |
| Skup        | ¿Dónde preparo el terreno?                 | Siembra y espera   | Hecho     |
| Lord Chupón | ¿A quién me bebo ahora?                    | Caza de uno en uno | Por hacer |
| Tragaperras | ¿Dónde están mis monedas y por dónde paso? | Sin parar quieto   | Por hacer |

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

Para que los objetos sirvan a todos: `J.mis.lanza?.(J, f)` al disparar, `J.mis.engancha?.(J, m)` al llegar a alguien con la E, `J.kGan` multiplica la recarga de la E, `J.rie.kQ` la de la Q y `J.rie.ef.q()` avisa de que se ha usado. Con `J.lanza > 0`, el disparo lo hace la clase base.

Aros, discos y gotas sobre la cabeza ya están en `heroes/pinceles.js`: valen para los cortes de Chupón y las monedas de Tragaperras.

### Cuánto activan los objetos

| Golpe                  | Parte                                       |
| ---------------------- | ------------------------------------------- |
| Directo                | Entera                                      |
| En área                | 0,5                                         |
| Agujas de Chupón       | 0,35                                        |
| Monedas de Tragaperras | 0,4 al ir y 0,3 al volver                   |
| Veneno y sangrado      | 0,2, y solo a menos de 8 m. Más lejos, nada |

## Lord Chupón

_Aristócrata biomecánico con un depósito de cristal en el pecho. Si no bebe, no se cura._

**Ciclo, de 2 a 4 segundos:** pinchar, arrastrar, morder y al siguiente.

| Dato             | Valor                             |
| ---------------- | --------------------------------- |
| Vida             | 130, más 32 por nivel             |
| Daño base        | 20, más 4,2 por nivel, como Cardo |
| Curación natural | Ninguna                           |
| Dificultad       | Media-alta                        |

**Pasiva: Motor de sangre**

- Beber primero cura y lo que sobra llena el depósito, de 0 a 100. Cada punto de sangre cura un 0,6 % de la vida máxima.
- **Marcapasos:** si un golpe te mata con 50 o más en el depósito, lo vacía y sigues con un 25 % de vida. Una vez cada 45 s.
- El depósito es a la vez el seguro de vida y el ataque más fuerte: si lo gastas, juegas sin red.

**Sangrado**

- De 1 a 5 cortes, que duran 6 s. Cada uno hace 0,15 × base por segundo.
- **Desgarro:** al arrastrar a un enemigo con cortes, sufre 0,35 × base por corte, de golpe.
- No se contagia. Eso es de Skup.

| Tecla  | Habilidad    | Qué hace                                                                                           | Recarga                      |
| ------ | ------------ | -------------------------------------------------------------------------------------------------- | ---------------------------- |
| Clic   | **Agujas**   | 0,5 × base y 1 corte cada una. Alcance 12 m                                                        | 0,25 s                       |
| E      | **Arpón**    | La cuerda de Cardo, con las mismas reglas de peso. Provoca el desgarro                             | 4 s en enemigo, 1 s en pared |
| Patada | **Mordisco** | 1,6 × base, más 0,7 por corte. Gasta los cortes. Da 6 de sangre, más 3 por corte. Intocable 0,25 s | 0,6 s                        |
| Q      | **Banquete** | Transformación. Necesita 50 de sangre                                                              | Ninguna: se paga con sangre  |

- **Mordisco al vuelo:** morder a quien llega arrastrado cuenta como 2 cortes más.
- **Matar de un mordisco recarga el arpón.** Es lo que deja encadenar.
- El mordisco hereda lo que hace la patada: abrir, pagar y devolver balas.

**Banquete**

- Se abre el pecho y salen dos brazos con sierras. Al activarlo, intocable 0,5 s y empuja a los de cerca.
- Gasta 10 de sangre por segundo: de 5 a 10 s según el depósito.
- El clic pasa a ser un barrido de 3,5 m que da a todos: 0,9 × base y 1 corte cada 0,3 s.
- Corre un 20 % más y el arpón recarga en 1 s.
- No se cura. Cada mordisco devuelve 10 al depósito y lo alarga, hasta 14 s en total.
- Otra Q lo corta y se guarda lo que quede.

**Frenos necesarios**

1. Los jefes dan la mitad de sangre.
2. Las agujas activan objetos a un 35 %.
3. Curarse con objetos no llena el depósito. Solo lo llena beber.

**Que se entienda jugando:** de 1 a 5 gotas sobre la cabeza, que parpadean cuando un mordisco lo mata. El depósito se ve en el pecho y en el marcador. Con 50 de sangre suena un latido.

**Si falla algo, toca esto primero:** si muere demasiado, sube la curación por punto de sangre; si nunca llega al Banquete, baja el mínimo de 50 a 40; si solo usa el clic, baja las agujas a 0,4.

**Aspecto** (`TMP/Personaje_Lord_Chupón.png`): robot esbelto de placas blanco hueso sobre músculo negro. Casco redondo con dos aletas puntiagudas y visera negra con una línea roja encendida. Pectoral y hombreras de cristal rojo, con sangre y manómetros. Tubos rojos, mochila de latón que echa humo, correas marrones y cartucheras. Brazo derecho, un cañón blanco largo con luz roja; mano izquierda robótica. Piernas de animal, con pies de tres garras.

## Tragaperras

_Se crió en los recreativos y vaciaba las máquinas a patadas. Le llaman así porque dinero que ve, dinero que se traga._

Es la regla de peso de Cardo al revés: Cardo tira y Tragaperras empuja.

**Ciclo, unos 5 segundos:** disparar, rebotar entre monedas, rodear al enemigo y cobrárselas todas.

| Dato       | Valor                                |
| ---------- | ------------------------------------ |
| Vida       | 90, más 26 por nivel (el más frágil) |
| Daño base  | 20, más 4,2 por nivel                |
| Velocidad  | Un 10 % más que Cardo                |
| Bolsa      | 12 monedas                           |
| Dificultad | Alta                                 |

**Pasiva: Carrerilla.** Cada empujón y cada rebote suman 1 carga, hasta 5, que duran 2,5 s. Cada carga da un 4 % de velocidad y un 8 % de daño. Si le pegan, pierde 2.

**Las monedas.** Lo que dispara se queda en el suelo. Cada moneda es munición, trampolín, proyectil de vuelta y peso en el calcetín. Se recogen al pasar por encima y nunca desaparecen; si una cae donde no se llega, vuelve sola a los 8 s.

| Tecla  | Habilidad           | Qué hace                                                                    | Recarga                |
| ------ | ------------------- | --------------------------------------------------------------------------- | ---------------------- |
| Clic   | **Calderilla**      | 0,6 × base. Alcance 14 m. La moneda cae junto a lo que golpea               | 0,15 s                 |
| E      | **Empujón**         | Suelta una moneda y sale disparado 9 m hacia donde se mueve                 | 2 cargas, 3 s cada una |
| Patada | **Calcetinazo**     | 1,2 × base, más 0,12 por cada moneda en la bolsa                            | 0,5 s                  |
| Q      | **¡Lo mío es mío!** | Atrae todas las monedas a la vez, atravesando enemigos: 0,8 × base cada una | 4,5 s                  |

**Empujón.** A los ligeros que tenga detrás los lanza en dirección contraria; si chocan con una pared, se hacen daño. Con una pared o un enemigo pesado detrás, llega a 14 m. **Rebote:** si acaba sobre una moneda suya, la recoge y recupera la carga.

**Calcetinazo.** Con la bolsa llena hace 2,6 × base y manda lejos. Vacía, apenas empuja. Hereda lo que hace la patada.

**Jugadas que tienen que salir bien**

- **Cobro:** vaciar la bolsa contra un bruto, pasarle por detrás y tirar de la Q.
- **Pinball:** sembrar cuatro monedas en círculo y rebotar entre ellas.
- **Desahucio:** apoyarse en un guardia para salir volando y que él acabe contra la pared.

**Frenos necesarios**

1. Cada moneda activa objetos al 40 % y, al volver, al 30 %.
2. El rebote gasta la moneda del suelo.
3. Las monedas no son las galletas.

**Que se lea en pantalla:** las monedas del suelo brillan y las que tiene al alcance del Empujón llevan un aro. Con la Q lista, una línea fina une cada moneda con él. El calcetín se ve gordo o flaco según la bolsa. Cada moneda recogida suena un tono más aguda.

**Si falla algo:** si resulta caótico, bolsa de 8 y más daño por moneda; si nadie rebota, agranda la zona de «encima»; si mata jefes demasiado rápido, baja Carrerilla del 8 al 5 %. **Lo primero que hay que vigilar** es el jefe con Carrerilla al máximo. Y el Empujón tiene que responder al instante.

**Aspecto** (`TMP/Personaje_Tragaperras.png`): humano con capucha y capa gris oscura a jirones largos que ondean, pelo negro, bigote, barba de días y sonrisa. Broche marrón, cazadora oscura con ribetes verde azulado y morado, camiseta marrón y bandolera de monedas doradas. Guantes sin dedos con vendas, pantalón gris ajustado al tobillo y zapatillas altas blancas, sucias. En una mano, un calcetín negro lleno de monedas; con la otra lanza una.

## Balance previsto y medido

Previsto en el diseño, sin fallos ni esquivas:

| Enemigo      | Cardo          | Chupón | Tragaperras |
| ------------ | -------------- | ------ | ----------- |
| Guardia (42) | 0,2 s          | 0,5 s  | 0,5 s       |
| Bruto (170)  | 0,6 s          | 1,2 s  | 1,3 s       |
| Jefe (760)   | De 5,2 a 7,7 s | 6,7 s  | 6,6 s       |

Medido con las reglas del juego: enemigos quietos, sin objetos, nivel 1. «Lejos» es a 8 m y solo con el clic; «cerca», pegado y con todo:

| Enemigo            | Cardo, lejos | Skup, lejos | Cardo, cerca | Skup, cerca |
| ------------------ | ------------ | ----------- | ------------ | ----------- |
| Uno de 42 de vida  | 0,9 s        | 1,5 s       | Al instante  | 0,3 s       |
| Uno de 170         | 3,5 s        | 4,0 s       | 0,6 s        | 1,0 s       |
| Uno de 760         | 16,3 s       | 16,4 s      | 3,3 s        | 3,3 s       |
| Ocho juntos de 120 | Más de 40 s  | 9,9 s       | 1,8 s        | 2,6 s       |

El dato de Cardo contra ocho de lejos no es de fiar: el simulador no se mueve y, seguramente, se quedaba sin bastones que recoger. Falta mirarlo y repetirlo con los cuatro.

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
