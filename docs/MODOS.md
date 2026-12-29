# Los dos modos de juego

Reglas y números del modo historia con ruleta y de Riesgo de Nieve. Si cambias uno en el código, cámbialo aquí en el mismo commit. Lo demás del juego está en [`DISENO-TECNICO.md`](DISENO-TECNICO.md).

## Modo historia

La campaña de 15 niveles de siempre, con las habilidades locas dando vueltas en todos los mapas.

- El ciclo es fijo: **10 segundos con una habilidad al azar, 5 segundos sin nada**, y otra vez. La primera llega a los 3 segundos.
- Se reparten con una bolsa barajada: no se repite ninguna hasta que han salido las ocho.
- La X la usa; se cambia en _Pausa → Teclas_. En el mando es la cruceta hacia arriba o pulsar el stick izquierdo; en el móvil, el botón Habilidad. Las recargas son cortas para poder repetir dentro de los 10 segundos.
- Al acabar el tiempo se corta lo que estuviera en marcha. Lo que ya va por el aire (renos, bocadillos) termina solo.
- El contador usa el tiempo del mundo, así que el tiempo lento también alarga la habilidad.
- El último segundo de la pausa ya enseña cuál toca.
- El orden cambia en cada intento. En el reto de hoy es el mismo para todos.
- Respetan la altura: en la torre no alcanzan a los de otra plataforma. Excepciones: la marioneta, que se elige apuntando, y los renos, que corren por el suelo.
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

Código: `src/juego/ruleta.js` para el ritmo (`RULETA`) y `src/juego/locuras.js` para las habilidades. Las recargas están en cada entrada de `LOCURAS`: `cd` para historia, `cdR` y `dur` para Riesgo. En Riesgo, la recarga de las que duran empieza cuando acaban.

**Laboratorio.** Desde el título se prueban sueltas las ocho y cinco más que no salen en el juego (`laboratorio.js`). Ahí no se cae y los guardias vuelven.

## Riesgo de Nieve

Partida sin final. Mapas de 7 por 7 celdas (unos 105 m de lado), vida en vez de un solo golpe, galletas para comprar y objetos que se acumulan. No hay ruleta: una habilidad loca puede salir de un saco azul y se queda fija en la X, con recarga larga.

### Una etapa

1. Se nace en un borde. La flecha marca la baliza, que siempre está lejos.
2. Se explora: patrullas, cofres y altares. **Todo se abre a patadas**, y la patada paga.
3. Objetivo. Se alternan dos:
   - **Baliza** (etapas impares): al patearla sale el jefe y se abre una cúpula de 11 m. Solo carga con Cardo dentro: 45 s, y 4 más por etapa. Hace falta cargarla y acabar con el jefe.
   - **Tótems** (etapas pares): tres cúpulas de 7 m y 13 s cada una. Al encender la tercera sale el jefe.
4. Baja el trineo. Desde ese momento no llegan más enemigos, pero el reloj sigue. Una patada al trineo lleva a la etapa siguiente. **Las galletas sin gastar se pierden**, y el letrero lo avisa; los objetos que queden por el suelo se recogen solos.

### Empezar, parar y acabar

- Al entrar se elige Nevadita (0,65), Nevada (1) o Ventisca (1,5): es la `dificultad` de la fórmula de abajo. Las tres empiezan igual y se separan con el tiempo.
- En la pausa se ve todo lo que se lleva y se puede terminar la partida, con una segunda pulsación para confirmar.
- La R no hace nada mientras se está en pie. Después de caer, empieza otra al momento.
- Se guarda la mejor marca de cada dificultad: manda la etapa y, dentro de ella, el tiempo aguantado.
- No se guarda a medias. No toca la campaña, ni las galletas de la despensa, que son otras.

### Dificultad

El medidor está arriba a la derecha y no para nunca.

```
coeficiente = (1 + minutos × 0,20 × dificultad) × 1,15^(etapa − 1)
nivel del enemigo = 1 + (coeficiente − 1) / 0,4
```

Cada nivel enemigo suma un 36 % de vida y un 25 % de daño. También suben con el coeficiente el ritmo de llegada, cuántos disparan a la vez, los precios y, desde 1,9, los enemigos de élite: ascua (explota al caer) y escarcha (te frena). Tramos: Fresquito, Rasca, Helada, Ventisca, Bajo cero, Glaciar, Cero absoluto y Jo, jo, jo.

### Cosas del mapa

| Cosa               | Precio base              | Da                                      |
| ------------------ | ------------------------ | --------------------------------------- |
| Cofre              | 25                       | Un objeto: 20 % raro, 1 % legendario    |
| Cofre grande       | 50                       | Un objeto: 78 % raro, 14 % legendario   |
| Tenderete          | 25                       | Eliges uno de tres, a la vista          |
| Saco de locuras    | 25                       | Una habilidad para la X                 |
| Altar de la suerte | 18, sube un 35 % por uso | 45 % de objeto, dos aciertos como mucho |
| Altar del desafío  | gratis                   | Cinco enemigos y sus galletas           |
| Tarro de galletas  | gratis                   | De 5 a 10 galletas                      |

### Jefes

| Jefe                   | Ataques                                                                  |
| ---------------------- | ------------------------------------------------------------------------ |
| El Capataz             | Pisotón y embestida. Si choca contra una pared, se aturde y se hace daño |
| La Artillera           | Lluvia de bombas y abanico de brasas                                     |
| Los Mellizos           | Dos a la vez, abanico y embestida                                        |
| Krampus, cada 5 etapas | Los cuatro ataques. Suelta un legendario y un raro                       |

Todos avisan en el suelo antes de pegar. No repiten ataque hasta haberlos usado todos. Por debajo de media vida van más deprisa. El gancho te lleva a ellos.

### Los 25 objetos

**Normales**

| Objeto              | Qué hace uno                                           | Cada copia     |
| ------------------- | ------------------------------------------------------ | -------------- |
| Galleta de jengibre | +25 de vida máxima                                     | +25            |
| Polvorón            | +10 % de daño                                          | +10 %          |
| Café con leche      | Atacas un 15 % más rápido                              | +15 %          |
| Zapatillas de lana  | +12 % de velocidad                                     | +12 %          |
| Ojo de botón        | 10 % de golpe crítico, el doble de daño                | +10 %          |
| Cerilla             | 15 % de prender al golpear                             | +15 %          |
| Caldo de la abuela  | Si no te pegan en 5 s, recuperas 4 de vida por segundo | +4             |
| Tirita con dibujos  | 12 % de que un golpe no cuente                         | cada vez menos |
| Bastón de repuesto  | Llevas un bastón más                                   | +1             |
| Cazuela de sombrero | Cada golpe te quita 4 menos                            | -4             |
| Hucha               | +15 % de galletas                                      | +15 %          |
| Espumillón          | 10 % de aturdir al golpear                             | +10 %          |

**Raros**

| Objeto              | Qué hace uno                                         | Cada copia         |
| ------------------- | ---------------------------------------------------- | ------------------ |
| Villancico pegadizo | 25 % de que el golpe salte a 3 enemigos cercanos     | +2 enemigos        |
| Cohete de feria     | 12 % de lanzar un cohete buscador (300 %)            | +150 %             |
| Ponche casero       | Cada golpe te cura 2                                 | +2                 |
| Carbón al rojo      | Al caer un enemigo, explota (250 %)                  | +150 % y más radio |
| Pluma de ganso      | Una finta más seguida                                | +1                 |
| Cuerda elástica     | El gancho recarga un 25 % antes y hace 200 % de daño | +150 %             |
| Reloj de arena      | +1 s de tiempo lento y recarga antes                 | +1 s               |
| Subidón de azúcar   | Tras una baja, +30 % de velocidad y de ataque 4 s    | +2 s y +15 %       |

**Legendarios**

| Objeto              | Qué hace uno                                    | Cada copia  |
| ------------------- | ----------------------------------------------- | ----------- |
| Roscón de Reyes     | Si caes, vuelves con toda la vida. Se gasta     | otra vida   |
| Saco sin fondo      | El objeto de la X recarga en la mitad de tiempo | otra mitad  |
| Traca final         | Cada patada que acierta explota (300 %)         | +200 %      |
| Duende en prácticas | Un ayudante te sigue y dispara                  | +1 ayudante |
| Estrella fugaz      | Los críticos hacen caer una estrella (600 %)    | +400 %      |

Para añadir uno: una entrada en `BOTIN` (`src/juego/botin.js`) y su efecto, leyendo cuántos se llevan con `n('clave')`. Lo que cambia números fijos va en `Riesgo.stats`; lo que salta al golpear, en `Efectos.directo`; al caer un enemigo, en `Efectos.cae`.

### Cómo se engancha al juego base

Riesgo es una misión más: `MISION.riesgo`, con los mismos ganchos que las demás (`misiones.js`). `Partida` no sabe de objetos ni de cúpulas. El estado vive en `J.rie`, que en historia no existe; la ruleta, en `J.rul`, que en Riesgo no existe.

| Gancho          | Qué hace en Riesgo                                              |
| --------------- | --------------------------------------------------------------- |
| `paso`          | Reloj, director, cúpula, efectos y objetos                      |
| `pupa`          | El golpe resta vida en vez de acabar la partida                 |
| `patea`         | La patada también abre, compra y activa                         |
| `engancha`      | La cuerda elástica                                              |
| `baja`          | Galletas, experiencia y premio del jefe                         |
| `guia`, `frame` | A dónde lleva la flecha; señales del suelo y marcador           |
| `Riesgo.golpe`  | Lo pregunta `Malo.cae` antes que nada: si le queda vida, no cae |

| Archivo                      | Qué hay                                                                     |
| ---------------------------- | --------------------------------------------------------------------------- |
| `src/juego/riesgo.js`        | Vida, daño, dificultad, director, cúpulas y paso de etapa. Números en `RIE` |
| `src/juego/cosas.js`         | Lo que hay por el mapa y se patea: una entrada de `COSAS` por tipo          |
| `src/juego/botin.js`         | Los 25 objetos: nombre, icono y rareza                                      |
| `src/juego/efectos.js`       | Lo que hacen los objetos al pegar y al caer alguien. Números en `EFE`       |
| `src/juego/marcas.js`        | Lo más lejos que se ha llegado, por dificultad                              |
| `src/actores/jefes.js`       | Los cuatro jefes (`JEFES`) y sus ataques (`ATA`)                            |
| `src/mundo/mapaRiesgo.js`    | Mapas de 7 × 7 y ambientes (`TEMAS`)                                        |
| `src/mundo/piezas-riesgo.js` | Forma de cofres, altares, trineo y lo demás                                 |
| `src/mundo/senales.js`       | Avisos del suelo, cúpulas y barras de vida                                  |
| `src/ui/marcador.js`         | Marcador. Solo lee                                                          |

El estado que pasa de etapa en etapa es el objeto `run` de `nuevaRiesgo()`.

### Pendiente de afinar jugando

- La curva solo la ha probado un bot, que esquiva mejor que una persona. Empieza por `RIE` y `DIFICIL`.
- Aquí no salen el del escudo, el cencerro ni el perro de nieve.
- Quedan sin hacer: desbloqueos, más de un personaje, guardar a media partida y música propia del modo.
