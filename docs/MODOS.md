# Los dos modos de juego

Reglas y números del modo historia con ruleta y de Riesgo de Nieve. Si cambias uno en el código, cámbialo aquí en el mismo commit. Lo demás del juego está en [`DISENO-TECNICO.md`](DISENO-TECNICO.md).

## Modo historia

La campaña de 15 niveles de siempre, con las habilidades locas dando vueltas en todos los mapas.

- El ciclo es fijo: **10 segundos con una habilidad al azar, 5 segundos sin nada**, y otra vez. La primera llega a los 3 segundos.
- Se reparten con una bolsa barajada: no se repite ninguna hasta que han salido las ocho.
- La X la usa; se cambia en _Ajustes → Teclas_. En el mando es la cruceta hacia arriba o pulsar el stick izquierdo; en el móvil, el botón Habilidad. Las recargas son cortas para poder repetir dentro de los 10 segundos.
- Al acabar el tiempo se corta lo que estuviera en marcha. Lo que ya va por el aire (renos, bocadillos) termina solo.
- El contador usa el tiempo del mundo, así que el tiempo lento también alarga la habilidad.
- El último segundo de la pausa ya enseña cuál toca.
- El orden cambia en cada intento. En el reto de hoy es el mismo para todos.
- Respetan la altura: en la torre no alcanzan a los de otra altura. Excepciones: la marioneta, que se elige apuntando, y los renos, que corren por el suelo.
- Los enemigos con regla propia la conservan. A Krampus y a los jefes no se les coge: ni bailan, ni hacen de marioneta, ni flotan.
- El tiempo lento robado sigue robado: el libro no lo devuelve.

| Habilidad     | Qué hace                             | Recarga en historia | Recarga en Riesgo | Dura como mucho en Riesgo |
| ------------- | ------------------------------------ | ------------------- | ----------------- | ------------------------- |
| Cerveza       | Bebe: pegas más y andas torcido      | 0,8 s               | 14 s              | un uso                    |
| Leer un libro | Siéntate a leer: nadie te ve         | 0,4 s               | 16 s              | 8 s                       |
| Conga         | Los guardias te siguen bailando      | 0,6 s               | 22 s              | 9 s                       |
| Marioneta     | Apunta a un guardia y manéjalo       | 0,4 s               | 20 s              | 10 s                      |
| Sin gravedad  | Todo flota y luego cae               | 0,8 s               | 24 s              | un uso                    |
| Estampida     | Los renos cruzan hacia donde apuntas | 1,4 s               | 16 s              | un uso                    |
| Bocadillo     | Grita: la palabra empuja             | 0,7 s               | 7 s               | un uso                    |
| Trineo        | Sube y atropella                     | 0,3 s               | 18 s              | 9 s                       |

En Riesgo sale una más de los sacos. Reloj de bolsillo: todo se frena menos tú durante 3 s. Recarga: 20 s.

Código: `src/juego/ruleta.js` para el ritmo (`RULETA`) y `src/juego/locuras.js` para las habilidades. Las recargas están en cada entrada de `LOCURAS`: `cd` para historia, `cdR` y `dur` para Riesgo. En Riesgo, la recarga de las que duran empieza cuando acaban.

**Laboratorio.** Desde el baúl del título se prueban sueltas las ocho y cinco más que no salen en el juego (`laboratorio.js`). Ahí no se cae y los guardias vuelven.

## Riesgo de Nieve

Partida que acaba cuando uno quiere: cada vez que cae Krampus se puede volver a casa y ganar, o seguir. Mapas de 7 por 7 celdas (unos 105 m de lado), vida en vez de un solo golpe, galletas para comprar y objetos que se acumulan. No hay ruleta: una habilidad loca puede salir de un saco azul y se queda fija en la X, con recarga larga.

### Una etapa

1. Se nace en un borde. La flecha marca la baliza, que siempre está lejos.
2. Se explora: patrullas, cofres y altares. **Todo se abre a patadas**, y la patada paga.
3. Objetivo. Se alternan dos:
   - **Baliza** (etapas impares): al patearla sale el jefe y se abre una cúpula de 11 m. Solo carga con Cardo dentro: 45 s, y 4 más por etapa. Fuera se apaga la música, la página pierde el color y se enrojecen los bordes; vale también para los tótems. Hace falta cargarla y acabar con el jefe.
   - **Tótems** (etapas pares): tres cúpulas de 7 m y 13 s cada una. Al encender la tercera sale el jefe.
4. Baja el trineo. Desde ese momento no llegan más enemigos, pero el reloj sigue. Una patada al trineo lleva a la etapa siguiente; si ha salido la puerta de la tienda, se puede pasar antes por ella. **Las galletas sin gastar se pierden**, y el letrero lo avisa; los objetos que queden por el suelo se recogen solos.

### Empezar, parar y acabar

- Al entrar se elige con quién se juega, que sale en grande en la plaza del menú con su ficha al lado, y después la dificultad. Se recuerda el último.
- La dificultad es Nevadita (0,65), Nevada (1) o Ventisca (1,5): es la `dificultad` de la fórmula de abajo. Las tres empiezan igual y se separan con el tiempo.
- En la pausa (Esc) se ve todo lo que se lleva, por rareza y con sus copias, y se puede terminar la partida, con una segunda pulsación para confirmar.
- En pantalla, los iconos de lo que se lleva encogen según cuántos distintos hay: 40, 32, 26 y 22 píxeles. Nunca pasan de tres filas.
- La R no hace nada mientras se está en pie. Después de caer, empieza otra al momento.
- **Volver a casa.** Krampus sale cada cinco etapas. Al caer, además del trineo aparece una chimenea: dos patadas, con algo de calma entre ellas, y la partida está ganada. Tiene su escena corta y su pantalla. Quien prefiera seguir, al trineo.
- Se guarda la mejor marca de cada dificultad: manda la etapa y, dentro de ella, el tiempo aguantado. También, cuántas veces se ha vuelto a casa.
- No se guarda a medias. No toca la campaña, ni las galletas de la despensa, que son otras.

### Dificultad

El medidor está arriba a la derecha y no para nunca.

```
coeficiente = (1 + minutos × 0,20 × dificultad) × 1,15^(etapa − 1)
nivel del enemigo = 1 + (coeficiente − 1) / 0,4
```

Cada nivel enemigo suma un 36 % de vida y un 25 % de daño. También suben con el coeficiente el ritmo de llegada, cuántos disparan a la vez, los precios y, desde 1,9, los enemigos de élite. Tramos: Fresquito, Rasca, Helada, Ventisca, Bajo cero, Glaciar, Cero absoluto y Jo, jo, jo.

`Dificultad` también cuenta en la vida que vuelve sola: en Nevadita, un 50 % más; en Ventisca, un 40 % menos.

Enemigos a la vez: hasta 20, y 22, 24, 26 y 28 en los cuatro últimos tramos. En el suelo quedan 24 caídos como mucho: después desaparece el que más tiempo lleve.

### Dónde se juega

Todas las etapas tienen el mismo trazado: 7 × 7 celdas y un hito en el centro. Se turnan un sitio de nieve y uno de los otros, cada grupo barajado con la semilla. No se repite ninguno hasta haberlos visto todos.

- **De nieve:** el pueblo, el bosque, el muelle de carga, la feria y el cuartel.
- **De otros sitios:**

| Mapa                   | Qué hay                                                                                                                         | Hito                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| El campo de tanques    | Barro y nieve a manchas, cráteres, trincheras de sacos, búnkeres, granjas en ruinas                                             | El Abuelo, un tanque enorme              |
| El castillo embrujado  | De noche: murallas a medio caer, lápidas, mausoleos, calabazas y fantasmas de adorno, que ni pegan ni reciben                   | El torreón, con el trono vacío           |
| La Luna                | La base de una lechera: cúpulas, cristales, una cantera de queso y vacas a la deriva. Los caídos vuelan más lejos               | La Lechera, un cohete que es una botella |
| La ciudad              | Calles, tiendas, terrazas, obras y coches aparcados. A un coche que recibe le salta la alarma 4 s y la oyen los guardias a 18 m | Una rotonda con la vaca de bronce        |
| La vaquería            | De día y sin nieve: prados, graneros, silos, huerto y pacas. Las vacas mugen si les dan, y las oyen a 12 m; no se les hace nada | La cisterna de leche                     |
| La playa del naufragio | Una isla: sombrillas, chiringuito, castillos de arena, una ballena en los huesos, pozas y cangrejos que se apartan              | El barco, con media quilla en la arena   |

Los sacos y el espino cortan el paso, pero se dispara por encima. Las reglas y los números son los mismos en todos: en la Luna solo cambia lo que tarda en caer quien sale volando.

### Cómo se pelea

Números propios de Riesgo, en `RIE`. La historia sigue con los suyos.

- **Bastones.** Manteniendo pulsado sale uno cada 0,36 s, sin huecos: hay cuatro, y cada uno vuelve a los 1,35 s de salir de la mano. El brazo lanza al salir el bastón y carga mientras llega el siguiente. Con el café, todo a la vez y más deprisa. Sin bastones no hay gesto: parpadean los huecos del marcador. Con alguien pegado, puñetazo.
- **Cuánto pegan.** Un bastón, el 85 % del daño; en la cabeza, el 130 %, y una patada, el 250 %. Un tirador o un pala aguantan de 2 a 7 bastones, según lo avanzada que vaya la partida: la patada es la que tumba.
- **Aquí no hay sigilo.** Los guardias que patrullan te notan a 17 m si te tienen a la vista, miren donde miren, y tardan 0,35 s en reaccionar. Agachado, a la mitad. No hay conos. Cualquier golpe, también el de un objeto, despierta al momento a quien lo recibe y a los que estén a 15 m. El primero sobre uno tranquilo es crítico.
- **Vida.** Vuelven 0,6 por segundo y 0,12 más por nivel. Subir de nivel da daño y sitio para más vida, pero **no cura**. Encender un tótem devuelve un 15 %.
- **Galletas.** Cada baja paga entre 2 y 6; un bruto, 9. Los pagos suben con el frío menos que los precios (exponente 0,85 frente a 1,25): no da para abrirlo todo.

### Personajes

Cada uno tiene su disparo (clic), su golpe de cerca (clic derecho), su movimiento (E) y su especial (Q). La finta, la X y los objetos son de todos. Una esquiva en el último momento adelanta la Q.

**El golpe de cerca es el mismo para todos por dentro:** abre, paga, enciende, tumba torres y devuelve brasas, lo dé quien lo dé.

**Cuánto activan los objetos.** Un golpe limpio, entero. Los que pillan a varios a la vez, la mitad. Las agujas de Lord Chupón, un 35 %. Las monedas de Tragaperras, un 40 % al ir y un 30 % al volver. Una oca lanzada, la mitad; en el Silbido, un 30 %; a picotazos, un 10 %. El veneno y el sangrado, solo a menos de 8 m y una quinta parte.

#### Cardo

Lo de siempre: bastones, patada y gancho. En Riesgo cambia la Q.

- **Chapuza.** Martillea 0,7 s y sale un objeto de los 40: 75 % normal, 21 % raro y 4 % legendario; dura 45 s y se rompe. La primera de cada etapa es para siempre.
- Otra Q en el último martillazo sube una rareza. Un aro que se cierra marca cuándo. Solo hay un intento.
- Se recarga con 12 bajas. Empieza cargada y la cuenta sigue de una etapa a otra.
- Lo prestado no vale para el caldero, ni se lo lleva Krampus, ni lo cambia el espejo. En pantalla lleva el borde a rayas.
- En su historia la Q sigue siendo el tiempo lento: ahí se muere de un golpe y los niveles cuentan con él.

#### Skup

Sapo mercenario. Pega poco de golpe y mucho con el tiempo: lo suyo son los grupos. 120 de vida, más 35 por nivel.

- **Veneno.** De 1 a 5 dosis; cada una hace 0,28 × base por segundo durante 5 s, y una nueva renueva el tiempo de todas. Quien cae pasa la mitad de las suyas, redondeando hacia abajo, a los 3 más cercanos en 5 m. Con 3 dosis o más, tose cada 2 s y contagia una a un sano. Sin nadie que lo alimente, se apaga solo.
- **Escupitajo (clic).** Vuela 0,45 s y cae en 1,6 m a la redonda: 1 × base y 1 dosis, cada 0,5 s. Un aro marca dónde. Contra una casa, cae al pie.
- **Charco.** Tres escupitajos cerca en 4 s, den o no a alguien. Dura 10 s y pone 1 dosis cada 1,5 s, hasta 3. Tres charcos como mucho.
- **Garra.** 1,8 × base, más un 25 % por dosis. Empuja poco. Las brasas que devuelve envenenan.
- **Salto (E).** Hasta 15 m en 0,75 s, por encima de todo y sin que nada le dé. Recarga: 3,5 s. Sin teclas, va hacia el ratón. Deja una nube que dura 3 s y pone 1 dosis; al caer, otra. Si donde cae no se puede estar, se queda más corto.
- **El salto de la pantalla.** Uno de cada cinco, con 30 s de descanso como mínimo, se acerca a la cámara a poner caras. El recorrido es el mismo y la sombra sigue en el suelo. Se quita en Ajustes.
- **Croac contagioso (Q).** Mantener hincha hasta 1 s: el radio sube de 4 a 9 m y el aturdimiento, de 0,6 a 1,5 s. No empuja ni aturde a los jefes. Todos los envenenados tosen a la vez y contagian. Recarga: 10 s.
- **A cuatro patas.** Corre un 10 % más si lleva 0,8 s sin atacar.

#### Lord Chupón

Aristócrata a vapor. Va de uno en uno: pinchar, arrastrar y morder. 130 de vida, más 32 por nivel, y **no se cura solo**.

- **Sangre.** Beber cura un 0,6 % de la vida por punto; lo que sobra llena el depósito, de 0 a 100, que pasa de una etapa a otra. Los objetos curan, pero no lo llenan. Se ve en el pecho y en el marcador, con una marca en los 50.
- **Marcapasos.** Si un golpe lo mata con 50 o más en el depósito, lo vacía entero y sigue con un 25 % de vida y 1,5 s sin que nada le dé. Una vez cada 45 s. Va antes que el roscón.
- **Cortes.** De 1 a 5, durante 6 s; cada uno hace 0,15 × base por segundo. Son las gotas de encima de la cabeza: parpadean cuando un mordisco lo mataría.
- **Agujas (clic).** 0,5 × base y 1 corte cada una, a 12 m como mucho, cada 0,25 s.
- **Arpón (E).** Mismas reglas de peso que el gancho. Al tirar de alguien, desgarra: 0,35 × base por corte. Recarga: 4 s si agarra a un enemigo, 1 s si es otra cosa y 0,25 s si falla.
- **Mordisco.** Solo al más cercano de los que tiene delante: 1,6 × base, más 0,7 por corte, y se los gasta. Da 6 de sangre, más 3 por corte; los jefes, la mitad. Si llega del arpón, cuenta como 2 cortes más. A los demás los empuja con 0,8 × base. Nada le da durante 0,25 s, y matar de un mordisco deja el arpón listo.
- **Banquete (Q).** Con 50 de sangre abre el pecho y saca dos sierras: gasta 10 por segundo, 14 s como mucho. El clic corta a todos en 3,5 m, 0,9 × base y 1 corte cada 0,3 s. Corre un 20 % más y el arpón recarga en 1 s, pero no se cura: cada mordisco devuelve 10 al depósito. Otra Q lo corta y se queda lo que haya. El Reloj de arena hace que gaste menos.
- Una esquiva en el último momento le adelanta el arpón 1 s: su Q no tiene recarga.

#### Tragaperras

Se crió en los recreativos. No para quieto: tira, rebota entre sus monedas, rodea y se lo cobra todo. 100 de vida, más 29 por nivel: el más frágil. Corre un 10 % más que Cardo.

- **Las monedas.** Son 12 y nunca se pierden: la que da en alguien bota 3 m hacia él y se queda en el suelo hasta que la recoge al pasar. Cada una es munición, trampolín, proyectil de vuelta y peso en la riñonera. Si cae donde no se llega, vuelve sola a los 8 s. Las que sacan los objetos no salen de la bolsa.
- **Carrerilla.** Cada empujón y cada rebote suman 1, hasta 5, durante 2,5 s. Cada una da un 4 % de velocidad y un 8 % de daño. Un golpe le quita 2.
- **Calderilla (clic).** 0,75 × base, a 14 m como mucho, cada 0,15 s.
- **Empujón (E).** La regla de peso de Cardo, al revés: él empuja. Suelta una moneda y sale 9 m hacia donde se mueve; 14 m si tiene detrás una pared o a alguien que pese. A los ligeros de detrás los lanza al otro lado, y contra una pared se hacen daño. En vuelo nada le da. 2 cargas, 3 s cada una.
- **Rebote.** Si acaba el Empujón sobre una moneda suya, la recoge y recupera la carga. El rumbo se corrige hacia la que esté a mano, que lleva un aro blanco.
- **Riñonazo.** 1,2 × base, más 0,12 por moneda en la riñonera. Llena manda lejos; vacía, apenas empuja.
- **¡Lo mío es mío! (Q).** Vuelven todas a la vez, a través de paredes y enemigos: 0,8 × base cada una a cada uno que pillen. Recarga: 4,5 s. Sin monedas fuera, no se gasta. Con la Q lista, un camino de guiones translúcidos por el suelo lleva de cada moneda a él.

#### El cabr*n de las ocas

Nadie sabe cómo se llama, y nadie llega a decir la palabra entera: una oca grazna encima, y ese graznido es el asterisco. Las ocas sí tienen nombre: La Jefa, Paqui, Loli, Puri y Mari. 100 de vida, más 30 por nivel. Corre un 5 % menos que Cardo.

- **Las ocas.** Van 5 detrás de él, en fila. No eligen a quién: van a donde se las manda. Si el suyo cae, saltan solas a otro a menos de 5 m, una única vez, y después vuelven. También vuelven si él se aleja más de 22 m.
- **No mueren, pero se asustan.** Una explosión o el pisotón de un jefe deja fuera 2 s a las que pille sueltas. Lo que revienta por un objeto suyo no las asusta.
- **Mala leche.** Cada 2 s picando, un enfado más, hasta 3. Con cada uno pega un 15 % más. Al volver a su lado se le pasa.
- **Guardaespaldas.** Cada una que lleva al lado le quita un 5 % del daño. Mandarlas todas pega más, pero lo deja solo.
- **¡Hala, a por él! (clic).** Lanza una a 16 m, cada 0,25 s: 0,6 × base al llegar y luego picotazos de 0,35 × base cada 0,4 s. Sin ninguna en la mano, la más cercana a quien se señala cambia de enemigo. La Jefa sale siempre la última y pega un 50 % más.
- **Vuelo regional (E).** Las que lleva al lado lo cargan por encima de casas y enemigos: 7 m él solo y 15 m con las cinco. En el aire nada le da y puede seguir lanzando, pero cada una que suelta acorta el vuelo. Las que están picando siguen a lo suyo. Recarga: 4 s.
- **Garrotazo.** 1,8 × base, y todas las sueltas van a por ese y pican un 30 % más deprisa durante 4 s.
- **Silbido (Q).** Vuelven todas en uve y arrasan un pasillo de 18 × 5 m hacia donde apunta: 0,8 × base cada una, más 0,3 por enfado. La Jefa llega 0,5 s tarde y cae de culo en 2,8 m a la redonda, con su 50 % de más. Recarga: 9 s.
- **Bastón de repuesto.** En sus manos es una oca más, hasta 8. A partir de ahí, cada copia les da a todas un 10 % de daño.

En el marcador, una cabeza por oca: blanca, a su lado; amarilla, fuera; roja, muy enfadada; gris, asustada.

### Remates

Acabar con alguien de una forma vistosa añade **un 50 % de galletas y experiencia**. Encadenar remates distintos, con menos de 8 s entre uno y otro, sube la racha y el premio: ×2 y ×3. Repetir el mismo la deja en uno. Los jefes no cuentan.

| Remate          | Cómo                                                              |
| --------------- | ----------------------------------------------------------------- |
| Gancho y patada | Tráelo con el gancho y acaba con él de una patada                 |
| Aplastado       | Tráete un cajón con el gancho y que lo pille por el camino        |
| Contra la pared | Mándalo de un golpe contra un muro                                |
| Dominó          | Que lo derribe otro cuerpo, pateado o a rastras del gancho        |
| Petardazo       | Que le estalle un petardo, o el petardero que le mandas de vuelta |
| Devuelto        | Devuélvele una brasa de una patada                                |
| Al vuelo        | Patéalo en plena finta o llegando con el gancho                   |
| Hecho añicos    | Congélalo y dale una patada                                       |
| Torre abajo     | Patea el pie de su torre                                          |

El gancho cuenta durante 2 s desde el tirón. Al acabar la partida sale cuántos se han hecho.

### Las ocho noches

Para cuando Ventisca se queda corta. La primera se abre al volver a casa en Ventisca, y cada una, al ganar la de antes. Todas son en Ventisca y **se suman**: la quinta lleva también lo de las cuatro primeras.

| Noche | Qué cambia                                               | Cuánto                                        |
| ----- | -------------------------------------------------------- | --------------------------------------------- |
| 1     | Empiezas cada etapa a media vida                         | 50 %                                          |
| 2     | Las cúpulas son más pequeñas                             | −25 %                                         |
| 3     | Todo es más caro                                         | +30 %                                         |
| 4     | Los enemigos corren más                                  | +15 %                                         |
| 5     | Te curas la mitad                                        | −50 %                                         |
| 6     | Ganas menos galletas                                     | −25 %                                         |
| 7     | Los enemigos atacan más a menudo                         | −20 % de espera                               |
| 8     | Cada golpe te quita vida máxima hasta la etapa siguiente | 30 % del golpe. Nunca baja del 30 % del total |

Desde la quinta hay, además, un enemigo más a la vez por noche.

### Travesuras

Se marcan antes de salir, una o varias, en cualquier dificultad o noche. Con alguna puesta **no cuenta la marca ni se abren noches**.

| Travesura     | Qué cambia                                                    | Detalle                                                                    |
| ------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Cristal       | El triple de daño, pero un cuarto de la vida                  |                                                                            |
| Enjambre      | El doble de enemigos, con la mitad de vida                    | 40 a la vez como mucho. Los jefes, enteros                                 |
| Solo élites   | Todos los enemigos son élites                                 | Con menos vida que un élite suelto: 1,7 veces la normal. Pagan 1,6         |
| Aguinaldo     | Los enemigos sueltan objetos. No hay cofres                   | 13 % cada uno; los élites, 40 %. Quedan tenderetes, altares y tienda       |
| Un solo bando | En cada etapa, un único tipo de enemigo                       | Cualquiera, desde la primera. Nunca cencerros ni tamborileros              |
| Rencor        | Los enemigos dejan un petardo encendido al caer               | Avisa 1 s en el suelo. También daña a los suyos                            |
| Con prisa     | El frío sube el doble de rápido y los enemigos pagan el doble |                                                                            |
| A la carta    | Cada cofre te deja elegir uno de tres                         | La primera patada paga y abre; la segunda se lleva el que tengas más cerca |

### El cuaderno

En el baúl del título. Fichas de los cinco personajes y de lo que solo tiene cada uno (veneno, cortes, monedas, ocas…), los 40 objetos, las ocho habilidades de la X, los enemigos, los élites, los jefes, los remates y los pactos: qué hace cada uno y cómo se le gana. Lo que aún no se ha visto sale en silueta. Un personaje se apunta al jugar con él, con todo lo suyo; un objeto se apunta al cogerlo; un enemigo, al tenerlo a 16 m; un jefe, al llegar; un remate, al hacerlo; un pacto, al firmarlo.

### Cosas del mapa

| Cosa                | Precio base              | Da                                                                              |
| ------------------- | ------------------------ | ------------------------------------------------------------------------------- |
| Cofre               | 25                       | Un objeto: 20 % raro, 1 % legendario                                            |
| Cofre grande        | 50                       | Un objeto: 78 % raro, 14 % legendario                                           |
| Tenderete           | 25                       | Eliges uno de tres, a la vista                                                  |
| Mostrador caro      | 60                       | Tres a la vista, raros o legendarios. Se venden por separado. Solo en la tienda |
| Caldero             | 3 normales               | Un raro, que se ve antes. Sale en la mitad de las etapas                        |
| Saco de locuras     | 25                       | Una habilidad para la X                                                         |
| Altar de la suerte  | 18, sube un 35 % por uso | 45 % de objeto, dos aciertos como mucho                                         |
| Altar del desafío   | gratis                   | Cinco enemigos, sus galletas y 12 más                                           |
| Altar de la montaña | gratis                   | Dos jefes en vez de uno, y el doble de lo que sueltan                           |
| Tarro de galletas   | gratis                   | De 3 a 6 galletas                                                               |

El altar de la montaña sale una vez por etapa y solo vale antes de llamar al jefe. El segundo es otro distinto, y el trineo no baja hasta que caen los dos.

### El caldero y la tienda

**3 normales dan un raro y 5 raros, un legendario**. El caldero enseña lo que da y su letrero dice qué va a gastar: primero, aquello de lo que se llevan menos copias. Se puede repetir mientras haya qué echar. En las etapas solo hace raros; en la tienda hay dos ollas.

Al acabar una etapa, a veces aparece una puerta cerca del trineo: es la tienda. Sale un 40 % de las veces, y seguro si llevas dos etapas sin verla.

- **El reloj se para.** Dentro no hay enemigos ni sube la dificultad.
- **Las galletas entran contigo.** Lo que no gastes se pierde al salir.
- Hay un mostrador normal, otro caro, las dos ollas, el puesto de Krampus y el trineo que lleva a la etapa siguiente.

### Pactos con Krampus

En su puesto de la tienda enseña dos y **te llevas uno por visita, gratis**: el precio es lo malo que trae. Se firma con dos patadas, la segunda con calma, porque no se puede deshacer. Van aparte de los objetos, con su color: ni el caldero los gasta ni Krampus los roba. No se repite ninguno, y firmados los ocho el puesto no sale.

| Pacto              | Lo bueno                                              | Lo malo                                                   |
| ------------------ | ----------------------------------------------------- | --------------------------------------------------------- |
| Cuernos de cristal | El doble de daño                                      | La mitad de vida                                          |
| Botas de plomo     | El doble de vida                                      | Vas un 35 % más lento                                     |
| Corona astillada   | La mitad de tus golpes dan galletas                   | Cada golpe que recibes te quita un 12 % de las que llevas |
| Vela negra         | La habilidad de la X se recarga en la mitad de tiempo | Se usa sola en cuanto está lista                          |
| Baliza impaciente  | Las cúpulas cargan el doble de rápido                 | Miden la mitad                                            |
| Espejo egoísta     | Cada minuto, otra copia del objeto que más llevas     | A cambio de otro cualquiera                               |
| Corazón de carbón  | Cada enemigo que cae te cura un 5 %                   | Nada más te cura                                          |
| Reloj robado       | Atacas un 50 % más rápido                             | La Q cuesta el doble de recargar                          |

- La Corona paga por golpe directo, no por los rebotes de los objetos. Da 1 galleta la mitad de las veces, y sube con el frío como las demás.
- La Vela solo se ofrece si llevas algo en la X, y en la tienda no salta.
- El Espejo cuenta el tiempo de partida, así que en la tienda se para. Con un solo tipo de objeto no hace nada.

### Enemigos

Cada etapa tiene su gente: el tirador y el de la pala siempre, uno de mortero o perro, uno de bruto o petardero, y dos más al azar. `Coeficiente` es desde cuándo los manda el director.

| Enemigo        | Vida | Daño | Coeficiente | Qué hace                                                                             | Cómo se le gana                                                 |
| -------------- | ---- | ---- | ----------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| Tirador        | 42   | 13   | 1           | Dispara brasas                                                                       | Se las devuelves                                                |
| Pala           | 56   | 17   | 1           | Corre y golpea de cerca                                                              | Adelantarse                                                     |
| Mortero        | 50   | 24   | 1           | Bomba con aviso en el suelo                                                          | Salir del círculo                                               |
| Perro de nieve | 34   | 12   | 1           | Sigue tus huellas y salta                                                            | Patada                                                          |
| Petardero      | 30   | 28   | 1,15        | Corre hacia ti, enciende la mecha y a los 0,8 s revienta. A los suyos también les da | Una patada lo manda contra los suyos. Si revienta solo, no paga |
| Bruto          | 170  | 30   | 1,25        | Aguanta y embiste                                                                    | Patada, pared o petardos                                        |
| Escudo         | 62   | 16   | 1,3         | De frente lo para todo                                                               | La espalda, o quitárselo con el gancho                          |
| Cencerro       | 48   | 10   | 1,45        | Llama a más gente. Dos como mucho                                                    | El primero                                                      |
| Tamborilero    | 64   | 10   | 1,6         | A 10 m de él, los suyos corren y pegan un 30 % más. Huye de ti. Dos como mucho       | El primero: el gancho lo trae                                   |
| Muñeco falso   | 70   | 10   | —           | Un adorno más hasta que te acercas a 5 m. Sus tres bolas te frenan                   | Pegarle dormido es golpe crítico                                |

El muñeco falso no lo manda el director: hay tres o más por el mapa, entre otros que sí son de nieve. Se distinguen por las cejas.

### Élites

Aguantan 3,2 veces más, pegan un 40 % más y pagan el cuádruple. Se los distingue por el color y porque su barra de vida se ve siempre.

| Élite    | Color    | Qué hace                                                                                              |
| -------- | -------- | ----------------------------------------------------------------------------------------------------- |
| Ascua    | Naranja  | Explota al caer                                                                                       |
| Escarcha | Azul     | Sus golpes te frenan                                                                                  |
| Muérdago | Verde    | Cada 2 s cura un 9 % a los demás a 7,5 m. A los jefes, no                                             |
| Dorado   | Amarillo | Cada golpe te quita un 15 % de las galletas. Al caer las devuelve y paga el doble que los demás élite |
| Trueno   | Morado   | Va dejando chispas que avisan y estallan                                                              |
| Turbio   | Negro    | Sus golpes te dejan 4 s sin poder curarte. Desde la etapa 6                                           |

### Jefes

| Jefe                   | Ataques                                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El Capataz             | Pisotón y embestida. Si choca contra una pared, se aturde y se hace daño                                                                                    |
| La Artillera           | Lluvia de bombas y abanico de brasas                                                                                                                        |
| Los Mellizos           | Dos a la vez, abanico y embestida                                                                                                                           |
| Krampus, cada 5 etapas | Los cuatro ataques. Suelta un legendario y un raro                                                                                                          |
| El Tió                 | Rueda y rebota, pisotón y lluvia. Cada 5,5 % de vida que le quitas suelta algo: petardos con aviso o galletas y una miga que cura                           |
| El Gato de Yule        | Invisible hasta que salta, le pegas o se cansa. Deja huellas y a ratos le brillan los ojos. Con menos de media vida, tres saltos seguidos                   |
| La Befana              | Vuela, y la patada no llega. Suelta carbón al pasar; uno de cada tres se queda encendido y de una patada vuelve a ella. También abanico y pasada en picado  |
| El Rey Ratón           | Con su corte en pie no le duele nada. Al caer el último ratón se queda pasmado, y no llama a otra hasta perder un 30 % de vida o pasar 13 s                 |
| El Muñeco              | Pisotón, bolas de nieve y comer nieve, que lo cura si no lo cortas. En cada tercio de vida pierde una bola, que te persigue: de una patada vuelve contra él |
| El Tren                | Cruza por vías que se marcan 1,35 s antes. Solo le duele el furgón de cola. Cada dos pasadas se queda parado 5,5 s                                          |

Todos avisan en el suelo antes de pegar. No repiten ataque hasta haberlos usado todos. Por debajo de media vida van más deprisa. El gancho te lleva a ellos, menos a la Befana cuando vuela: a ella la baja.

Los nueve que no son Krampus salen de una bolsa: ninguno repite hasta que han venido todos. El que se suma con el altar de la montaña también cuenta.

**Krampus ladrón.** Desde la etapa 10 se queda al llegar con un 30 % de tus objetos, entre 2 y 8. Los va soltando a golpes, y vuelven todos al vencerlo o si caes.

### Cadenas

Lo que pega un objeto puede activar otro: el villancico salta a otro enemigo y ese salto lanza un cohete.

- Tres saltos como mucho, y en cada uno la suerte se queda en la mitad.
- Un objeto no sale dos veces en la misma cadena.
- El fuego no activa nada.
- Se dan 12 golpes de rebote por paso. El resto espera al siguiente, para que una traca grande no dé un tirón. No se pierde ninguno.
- Todo número que salta sobre el mismo enemigo en 0,14 s se suma en uno.

Al acabar, «Quién ha pegado más» enseña lo que ha hecho cada cosa: patada, bastón, gancho y cada objeto. Las partes suman el total.

### Los 40 objetos

Se acumulan todos. Los porcentajes de daño son sobre el daño base de quien se juega. «La E» y «la Q» son su movimiento y su especial: en pantalla sale la tecla que tenga puesta cada uno.

**Normales**

| Objeto              | Qué hace uno                                                 | Cada copia                |
| ------------------- | ------------------------------------------------------------ | ------------------------- |
| Galleta de jengibre | +25 de vida máxima                                           | +25                       |
| Polvorón            | +10 % de daño                                                | +10 %                     |
| Café con leche      | Atacas un 15 % más rápido                                    | +15 %                     |
| Zapatillas de lana  | +12 % de velocidad                                           | +12 %                     |
| Ojo de botón        | 10 % de dar un golpe crítico, que hace el doble de daño      | +10 %                     |
| Cerilla             | 15 % de prender fuego al golpear                             | +15 %                     |
| Caldo de la abuela  | Si no te pegan en 7 s, recuperas 2 de vida por segundo       | +2                        |
| Tirita con dibujos  | 12 % de que un golpe no te haga nada                         | suma, pero cada vez menos |
| Bastón de repuesto  | 20 % de disparar dos veces                                   | +20 %                     |
| Cazuela de sombrero | Cada golpe te quita 4 puntos menos de vida                   | −4                        |
| Hucha               | 5 % de que un enemigo lleve encima una bolsa de galletas     | +5 %                      |
| Espumillón          | 10 % de aturdir al golpear                                   | +10 %                     |
| Nuez con sorpresa   | 8 % de dejar pegada una nuez que explota (200 %)             | +8 %                      |
| Acebo               | 10 % de hacer sangrar (130 % en 3 s). Se acumula             | +10 %                     |
| Aguardiente         | Al caer un enemigo, arden los que tenga a menos de 4 m       | +1 m                      |
| Bengalas            | Cada cosa que abres lanza 6 cohetes (150 %)                  | +3 cohetes                |
| Botas con clavos    | Tu golpe de cerca hace un 30 % más de daño y lanza más lejos | +30 %                     |
| Peladilla           | +50 % de daño a quien conserva casi toda la vida             | +50 %                     |
| Mazapán             | Cada enemigo que cae suelta una miga que te cura 8           | +8                        |
| Cuco de pared       | +20 % de daño. Se rompe si bajas del 25 % de vida            | +20 %                     |

**Raros**

| Objeto              | Qué hace uno                                                                   | Cada copia                      |
| ------------------- | ------------------------------------------------------------------------------ | ------------------------------- |
| Villancico pegadizo | 25 % de que el golpe salte a 3 enemigos cercanos                               | +2 enemigos                     |
| Cohete de feria     | 12 % de lanzar un cohete buscador (300 %)                                      | +150 %                          |
| Ponche casero       | Cada golpe que das te cura 1                                                   | +1                              |
| Carbón al rojo      | Al caer un enemigo, explota (250 %)                                            | +150 % y más radio              |
| Pluma de ganso      | Puedes hacer una finta más seguida                                             | +1                              |
| Cuerda elástica     | La E se recarga un 25 % antes y hace daño (200 %)                              | +150 %                          |
| Reloj de arena      | La Q cuesta un 15 % menos de recargar                                          | −15 %, cada vez de lo que queda |
| Subidón de azúcar   | Tras una baja, +30 % de velocidad y de ataque durante 4 s                      | +2 s y +15 %                    |
| Caramelo duro       | Tu disparo rebota hacia otro enemigo (70 %)                                    | +1 rebote                       |
| Carámbano           | 8 % de congelar 2 s. Un golpe de cerca a un congelado lo hace estallar (400 %) | +8 % y +100 %                   |
| Imán de nevera      | La E arrastra también a los que estén a menos de 4 m                           | +1,5 m                          |
| Bola de nieve       | Uno de cada tres golpes de cerca lanza una bola que crece y arrolla (200 %)    | +100 %                          |

**Legendarios**

| Objeto              | Qué hace uno                                                                          | Cada copia  |
| ------------------- | ------------------------------------------------------------------------------------- | ----------- |
| Roscón de Reyes     | Si caes, te levantas con toda la vida. Se gasta                                       | otra vida   |
| Saco sin fondo      | La habilidad de la X se recarga en la mitad de tiempo                                 | otra mitad  |
| Traca final         | Cada golpe de cerca que acierta explota (300 %)                                       | +200 %      |
| Duende en prácticas | Un ayudante te sigue y dispara                                                        | +1 ayudante |
| Estrella fugaz      | Los críticos hacen caer una estrella (600 %)                                          | +400 %      |
| Décimo premiado     | Todo lo que depende de la suerte se tira dos veces                                    | otra tirada |
| Medianoche          | Tras usar la Q, tus golpes se guardan 4 s. Luego estallan juntos, un 50 % más fuertes | +50 %       |
| Máscara de Krampus  | 25 % de que quien cae se levante y pelee por ti durante 14 s. Dos a la vez como mucho | +1 a la vez |

Para añadir uno: una entrada en `BOTIN` (`src/juego/botin.js`) y su efecto, leyendo cuántos se llevan con `n('clave')`. Lo que cambia números fijos va en `Riesgo.stats`; lo que salta al golpear, en `Efectos.directo`; al caer un enemigo, en `Efectos.cae`. Toda tirada pasa por `suerte(p, cad)`, y todo el daño, por `Riesgo.sec(enemigo, daño, 'clave', cad)`: con `cad` puede activar otros; sin él, no.

### Cómo se engancha al juego base

Riesgo es una misión más: `MISION.riesgo`, con los mismos ganchos que las demás (`misiones.js`). `Partida` no sabe de objetos ni de cúpulas. El estado vive en `J.rie`, que en historia no existe; la ruleta, en `J.rul`, que en Riesgo no existe.

| Gancho          | Qué hace en Riesgo                                                    |
| --------------- | --------------------------------------------------------------------- |
| `paso`          | Reloj, director, cúpula, efectos y objetos                            |
| `pupa`          | El golpe resta vida en vez de acabar la partida                       |
| `patea`         | La patada también abre, compra y activa. Cuenta para la bola de nieve |
| `engancha`      | La cuerda elástica y el imán                                          |
| `refuerzo`      | Quién acude cuando llama el cencerro                                  |
| `baja`          | Galletas, experiencia y premio del jefe                               |
| `remate`        | Qué remate ha sido y su racha. Lo paga `baja`                         |
| `lanza`         | Sale un bastón: el de repuesto                                        |
| `guia`, `frame` | A dónde lleva la flecha; señales del suelo y marcador                 |
| `J.cad`         | Segundos entre bastón y bastón. A cero, el ritmo de la historia       |
| `J.vig`         | Cómo se dan cuenta los guardias. Sin él, conos                        |
| `Riesgo.golpe`  | Lo pregunta `Malo.cae` antes que nada: si le queda vida, no cae       |

| Archivo                        | Qué hay                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------- |
| `src/juego/riesgo.js`          | Vida, daño, dificultad, director, cúpulas y paso de etapa. Números en `RIE`  |
| `src/juego/cosas.js`           | Lo que hay por el mapa y se patea: una entrada de `COSAS` por tipo           |
| `src/juego/botin.js`           | Los 40 objetos: nombre, icono y rareza                                       |
| `src/juego/efectos.js`         | Lo que hacen los objetos al pegar y al caer alguien. Números en `EFE`        |
| `src/juego/remates.js`         | Qué cuenta como remate, y su premio (`REMATE`)                               |
| `src/juego/cuenta.js`          | Quién ha hecho cada golpe y las barras del final                             |
| `src/actores/revoltosos.js`    | Petardero, tamborilero y muñeco falso. Números en `REV`                      |
| `src/actores/trajes-riesgo.js` | Forma y color de los que solo salen aquí                                     |
| `src/juego/marcas.js`          | Lo más lejos que se ha llegado, vueltas a casa y noches abiertas             |
| `src/juego/travesuras.js`      | Travesuras y noches. Números en `REG`                                        |
| `src/juego/pactos.js`          | Los ocho pactos y sus números (`PAC`)                                        |
| `src/juego/cuaderno.js`        | Qué se ha visto ya                                                           |
| `src/ui/fichas.js`             | Texto y dibujo de cada ficha del cuaderno                                    |
| `src/actores/jefes.js`         | La lista de jefes (`JEFES`), la base y los ataques comunes (`ATA`)           |
| `src/actores/jefazos.js`       | Los seis jefes con reglas propias. Números en `JZO`                          |
| `src/actores/bultos.js`        | Los jefes que no son personas: sus mallas y cómo se mueven                   |
| `src/actores/trajes-jefes.js`  | Forma y color del Gato, la Befana, el Rey Ratón y su corte                   |
| `src/mundo/mapaRiesgo.js`      | El trazado de 7 × 7, los ambientes (`TEMAS`) y cuál toca (`temaDe`)          |
| `src/mundo/mapas/`             | Los que no son de nieve, uno por archivo. `obra` y `flora`, lo que comparten |
| `src/mundo/mapaTienda.js`      | La plaza de la tienda y su luz de noche                                      |
| `src/actores/aliados.js`       | Los caídos que se levantan con la Máscara de Krampus. Números en `ALI`       |
| `src/mundo/piezas-riesgo.js`   | Forma de cofres, altares, trineo y lo demás                                  |
| `src/mundo/senales.js`         | Avisos del suelo, cúpulas y barras de vida                                   |
| `src/ui/marcador.js`           | Marcador. Solo lee                                                           |

El estado que pasa de etapa en etapa es el objeto `run` de `nuevaRiesgo()`.

### Pendiente de afinar jugando

- La curva se ajustó con lo que contó quien la jugó y se comprobó con un bot, que esquiva mejor que una persona. Falta volver a jugarla. Empieza por `RIE` y `DIFICIL`.
- Quedan sin hacer: desbloqueos y guardar a media partida.
