# TurboLeche. Documento de diseño técnico

Describe el juego entero: qué es, qué cuenta, cómo se juega, cómo se ve y cómo está hecho. Los números son los del código en esta versión. Lo que aún no existe lleva la marca **(plan)** y su sitio en [`PLAN.md`](PLAN.md).

1. [Resumen](#1-resumen)
2. [En qué se basa](#2-en-qué-se-basa)
3. [Historia](#3-historia)
4. [Estructura de una partida](#4-estructura-de-una-partida)
5. [Mecánicas](#5-mecánicas)
6. [Enemigos](#6-enemigos)
7. [Niveles](#7-niveles)
8. [Progresión](#8-progresión)
9. [Estilo visual](#9-estilo-visual)
10. [Sonido](#10-sonido)
11. [Interfaz y controles](#11-interfaz-y-controles)
12. [Arquitectura](#12-arquitectura)
13. [Simulación y física](#13-simulación-y-física)
14. [Inteligencia de los enemigos](#14-inteligencia-de-los-enemigos)
15. [Generador de pueblos](#15-generador-de-pueblos)
16. [Render](#16-render)
17. [Rendimiento](#17-rendimiento)
18. [Datos guardados](#18-datos-guardados)
19. [Pruebas y despliegue](#19-pruebas-y-despliegue)
20. [Límites conocidos](#20-límites-conocidos)

## 1. Resumen

|            |                                                                                      |
| ---------- | ------------------------------------------------------------------------------------ |
| Género     | Acción y sigilo con vista isométrica, estructura de roguelite                        |
| Premisa    | Un duende mercenario, jubilado, contra Krampus                                       |
| Plataforma | Navegador, en ordenador y móvil. GitHub Pages                                        |
| Modos      | Historia, con final, y Riesgo de Nieve, sin él ([`MODOS.md`](MODOS.md))              |
| Duración   | Historia: 15 niveles de entre medio minuto y dos minutos                             |
| Tono       | Seco, adulto, con humor negro. Navidad vista por alguien que ha trabajado demasiadas |
| Aspecto    | Tebeo impreso: tinta, trama y onomatopeyas, en 3D                                    |
| Tecnología | JavaScript, Three.js y Vite. Sin servidor y sin archivos de modelos ni de audio      |

**En una frase:** entras, lees la plaza, haces un plan, sale mal, pulsas Q y lo arreglas en tres segundos.

### Pilares

Cuando haya dudas sobre una función nueva, se decide con esto:

1. **Un golpe para cada uno.** Cardo cae de un golpe y casi todos los demás también. La tensión sale de ahí. En Riesgo de Nieve hay vida y la tensión la pone el reloj.
2. **Todo se puede patear o enganchar.** El escenario es el arma.
3. **Se lee de un vistazo.** Antes de actuar sabes qué te ve, qué va a explotar y qué hará el gancho.
4. **Repetir no cuesta nada.** Morir, R, jugando.
5. **Frases cortas.** Ni la historia ni la interfaz frenan al jugador.

## 2. En qué se basa

- **La referencia de partida** es _I Am Your Beast_: niveles muy cortos, ritmo alto, un agente retirado al que no dejan en paz. Se toma la sensación, no sus personajes, niveles ni textos.
- **Las maquetas previas de este proyecto.** De «Desde arriba» vienen el sigilo, los conos y el golpe único. De «Hora helada», la cámara isométrica, el pueblo iluminado y jugar con el tiempo.
- **El folclore alpino.** Krampus es una figura tradicional de dominio público. Su diseño, su voz y su ejército son propios.
- **Los jefes de Riesgo.** El Tió (Cataluña y Aragón), el Gato de Yule (Islandia), la Befana (Italia) y el Rey Ratón (el cuento de Hoffmann) también son de dominio público. El diseño es propio.
- **El tebeo impreso:** contorno de tinta, trama de puntos, onomatopeyas y cartelas amarillas.

## 3. Historia

### Personajes

| Personaje            | Quién es                                                                                                                   | Cómo habla                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| **Cardo**            | Duende. Fue la mano derecha de Papá Noel cuando repartir era peligroso. Jubilado hace once inviernos                       | Poco, y sin levantar la voz  |
| **La Voz / Krampus** | El demonio que castigaba a los niños malos. Lleva siglos siendo el segundo plato de la Navidad y este año la quiere entera | Educado y condescendiente    |
| **Pipa**             | Duende mecánica. Planos y arreglos por radio                                                                               | Rápida y práctica            |
| **Lumbre**           | Reno. Viene a buscar a Cardo a su cabaña                                                                                   | Tranquila, dice las verdades |
| **Papá Noel**        | Preso. No es una víctima: es el cebo                                                                                       | Paciente                     |
| **Los carboneros**   | El ejército de Krampus: abrigo, máscara de gas y lanzabrasas                                                               | No hablan                    |

### Argumento

Papá Noel desaparece en vísperas de Nochebuena. Cardo solo iba a mirar. Encuentra renos en jaulas, un pueblo ocupado y una voz en la radio que conoce sus rutinas.

1. **La casa vacía** (niveles 1 a 4). Cardo libera a los renos, corta las primeras antenas y defiende a sus vecinos. La Voz se divierte.
2. **La voz** (5 a 8). Desmonta la red de escucha. En el nivel 8, a mitad del juego, la Voz dice quién es: Krampus.
3. **Krampus** (9 a 12). El tiempo lento viene del reloj de Papá Noel, con el que reparte el mundo en una noche. Se lo dejó a Cardo el día que se fue. Krampus no quería a Papá Noel: quería el reloj, y Cardo se lo está llevando a casa.
4. **Nochebuena** (13 a 15). Papá Noel podía haber salido cuando quisiera. Se quedó porque, mientras él esté en la jaula, Krampus está vigilándola y no en las casas. Sabía que Cardo vendría. Queda la última pelea.

**Cierre:** «Feliz Navidad. Y ahora, a la cama.»

### Cómo se cuenta

Con conversaciones de radio de dos a siete frases antes de cada nivel y al terminar el 14 y el 15, palabra a palabra sobre planos lentos del nivel. Van al paso de quien lee sin prisa, unas dos palabras por segundo contando lo que aguanta la frase (`LEE` en `cine.js`). Un clic o el espacio adelantan y un botón se las salta. Cada frase lleva la viñeta de quien habla. Cada nivel termina con su propia frase (`CIERRE`). Desde el nivel 8, Krampus habla además por los altavoces mientras juegas (`VOCES`), y en el 9 su sombra cruza el pueblo con cada oleada. Al final hay créditos. No hay textos largos ni vídeos.

Los textos están en `src/juego/niveles.js` y `src/juego/guion.js`.

## 4. Estructura de una partida

```
Título ─► Cartela del nivel ─► (radio) ─► NIVEL ─┬─ caes ──► R: mismo nivel, al momento
                                   ▲             │
                                   │             └─ ganas ─► repetición ─► nota ─► mejora y camino ─┐
                                   └───────────────────── siguiente nivel ◄────────────────┘
```

- **Caer no borra la partida.** Se repite el nivel con las mismas mejoras y el mismo mapa.
- **La partida se guarda sola** al empezar cada nivel y al ganarlo. Desde el título se continúa por ahí, aunque se cierre el navegador: el nivel empieza de nuevo y, si ya estaba ganado, se elige la mejora (salen las mismas). Solo la borra terminar el nivel 15 o empezar otra.
- **Cada partida tiene su semilla**, así que los pueblos cambian de una partida a otra. La primera partida de un jugador usa siempre la misma, elegida porque presenta bien las mecánicas.
- **Nota por tiempo** (S, A, B o C). El margen crece con el nivel: para la S, 45 s en el 1 y 77 s en el 15.

**Riesgo de Nieve** es otra partida, aparte de esta: se acaba cuando uno quiere volver a casa, sin guardar y sin tocar la campaña. Etapas, dificultad y objetos en [`MODOS.md`](MODOS.md).

## 5. Mecánicas

### 5.1 Movimiento

| Qué           | Valor                                                                 |
| ------------- | --------------------------------------------------------------------- |
| Correr        | 7,9 m/s; arranca y frena en torno a una décima de segundo             |
| Agacharse     | 42 % de velocidad. No hace ruido y te detectan a la mitad de ritmo    |
| Finta         | 22 m/s durante 0,17 s, intocable. Recarga 0,75 s                      |
| Esquiva justa | Fintar a través de un golpe o un disparo devuelve 1 s de tiempo lento |

### 5.2 Bastón de caramelo

Afilado. Se llevan 3, tumban de un golpe a 46 m/s y se quedan clavados. Se recogen al pasar a 2,1 m, con el gancho, o vuelven solos a los 9 s. Sin bastones, el clic da un puñetazo.

Una ayuda de puntería corrige el tiro unos grados y lo adelanta si el blanco se mueve. Se regula o se quita en la pausa. Si el puntero toca a un enemigo en pantalla, se le apunta a él, también si está en una torre.

### 5.3 Patada

Es el centro del juego. Está activa 0,09 s con 2,6 m de alcance, y da un pasito automático hacia el enemigo que queda justo fuera.

| Pateas…                        | Pasa…                                         |
| ------------------------------ | --------------------------------------------- |
| Un guardia                     | Sale volando y derriba a quien pille          |
| Una brasa o una bomba en vuelo | Vuelve a quien la lanzó                       |
| Una caja de petardos           | Resbala encendida hasta el primer obstáculo   |
| Un cajón                       | Se rompe en tablones; a veces lleva un bastón |
| Una jaula o una antena         | Se abre o se tumba                            |
| El pie de una torre            | El vigía cae                                  |
| Un bruto                       | Retrocede. Si da contra una pared, cae        |
| La bola de nieve               | Cambia de dirección                           |

### 5.4 Gancho de cuerda

Una cuerda con un bastón atado a la punta. Alcance 13 m, recarga 0,65 s; si falla, 0,25 s. **Una sola regla:**

> Lo que pesa menos que Cardo viene. A lo que pesa más, va él.

| Viene a ti                                       | Vas tú                                        |
| ------------------------------------------------ | --------------------------------------------- |
| Tirador, pala y mortero: llegan aturdidos 0,95 s | Bruto                                         |
| Vigía: se cae de la torre                        | Casas, muros, contenedores, farolas y árboles |
| Petardos: llegan encendidos, hay que devolverlos | Jaulas y antenas                              |
| Cajones, regalos, armas, bastones y la carta     |                                               |

- **Aviso previo.** Unas flechas junto al objetivo dicen qué va a pasar: verdes si viene, naranjas si vas tú.
- **Arrolla.** Un guardia o un cajón que viene tumba a quien esté en medio.
- **Llegar volando.** Durante 0,4 s tras llegar a algo pesado, la patada rompe blindajes.
- **En tiempo lento** la cuerda se mueve al ritmo de Cardo, no al del mundo.

La cuerda se simula para que cuelgue al volar, se tense al tirar y se recoja al soltar. Es solo dibujo: no cambia el resultado.

### 5.5 Tiempo lento

3 s. El mundo va al 20 % y Cardo a casi el 60 %. Se corta con la misma tecla para guardar lo que queda. Se recarga entero en 7,5 s y cada baja suma 0,6 s. El sonido se ahoga y un anillo a los pies marca lo que queda.

### 5.6 Armas al vuelo

Al tumbar a un guardia con lanzabrasas, el arma salta por el aire. Trae 4 tiros, y 5 si se coge antes de que toque el suelo. Hace mucho ruido.

### 5.7 Objetos

Hay cuatro regalos por nivel y siempre uno cerca de la entrada. Se lleva un objeto y se gasta con C. Lo que no uses pasa al nivel siguiente.

| Objeto        | Efecto                                                                       |
| ------------- | ---------------------------------------------------------------------------- |
| Bola de nieve | Rueda, crece de 0,45 a 1,3 m de radio y arrolla. Revienta contra las paredes |
| Turrón duro   | Para el próximo golpe                                                        |
| Cascabel      | Suena cuatro veces y atrae, en 14 m, a quien no te haya visto                |
| Caja sorpresa | Trampa. Salta cuando alguien se acerca y lanza a todos por el aire           |

### 5.8 Sigilo

- **Vista:** conos de 15,5 m y unos 73°, recortados por las paredes. Pasan de amarillo a rojo mientras te detectan.
- **Oído:** los pasos se oyen a 4,6 m, un bastón al clavarse a 7, un disparo a 20 y una explosión a 26.
- **Cuerpos:** quien ve un compañero en el suelo va a mirar.
- **Aviso:** al descubrirte, un guardia alerta a los que tenga a 11 m.

El sigilo ayuda pero no obliga: que te vean no hace perder.

### 5.9 Habilidades locas

Ocho habilidades con la X: cerveza, libro, conga, marioneta, sin gravedad, estampida, grito y trineo. En la historia las reparte una ruleta, 10 s con una y 5 s sin nada; en Riesgo se compran y se quedan fijas. Tabla y reglas en [`MODOS.md`](MODOS.md).

Cada una es una entrada de `LOCURAS` con su `crea(J)`, que devuelve lo que hace al usarla, en cada paso y al cortarse. Cortarla en cualquier momento deja todo como estaba.

## 6. Enemigos

| Tipo        | Comportamiento                                   | Aparece | Respuesta                                       |
| ----------- | ------------------------------------------------ | ------- | ----------------------------------------------- |
| **Tirador** | Guarda distancia. Avisa 0,46 s antes de disparar | 1       | Devolver la brasa, o traerlo con el gancho      |
| **Pala**    | Corre y golpea de cerca                          | 1       | Adelantarse                                     |
| **Vigía**   | Foco desde una torre, ve a 34 m                  | 2       | Bastón, gancho o patada a la torre              |
| **Mortero** | Marca un círculo y cae una bomba 1,15 s después  | 2       | Salir, o atraerla sobre los suyos               |
| **Bruto**   | Blindado: aguanta un golpe                       | 2       | Finta o gancho y patada, pared, bola o petardos |

**Reparto de turnos.** Solo unos pocos pueden disparar a la vez: 2 en el nivel 1 y hasta 5 en el 15. Así la dificultad sube sin que el fuego sea injusto.

Desde el segundo acto se suman tres con reglas propias (`especiales.js`):

- **Escudo** (nivel 5): de frente no le entra ni el bastón ni la patada. Cae por detrás, con una explosión o la bola, o después de que el gancho le arranque el escudo.
- **Cencerro** (nivel 9): no pelea. Huye, despierta a todos a 26 m cada 4 s y pide dos refuerzos como mucho.
- **Perro de nieve** (nivel 13): sigue las huellas de los últimos 16 s. Agachado no las dejas.

### Krampus (nivel 15)

Nueve golpes, tres por fase, y en cada una solo le duele una cosa. Si se le pega con otra, lo dice (`krampus.js`, números en `JEFE`).

| Fase | Qué hace                                                                               | Cómo se le hace daño                                                         |
| ---- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1    | Lanza carbón a 15 m/s; con dos golpes menos o uno, tres a la vez                       | Devolvérselo de una patada                                                   |
| 2    | Se blinda y embiste. Contra una pared, se aturde 1,3 s; si le esquivas, tropieza 1,2 s | Petardos, bola, trastos y otros guardias                                     |
| 3    | Te quita el tiempo lento: no se recarga solo                                           | Esquivarle por los pelos devuelve 1,6 s; mientras dura, vale cualquier golpe |

- Todo ataque avisa al menos 0,6 s antes con «!». De cerca, barre con el báculo a 3,4 m.
- **Siempre hay con qué:** en la fase 2 caen petardos cada 6 s si hay menos de cuatro a mano, y en la 3 no deja de atacar.
- **Esquivar por los pelos** a Krampus es fintar con él, su báculo o su carbón encima. Tiene 0,32 s de margen, algo más que la finta.
- Si se queda encajado o pasa 2 s sin verte, salta a tu lado con 1 s de aviso.
- **Cada fase se empieza entero**, y al caer se repite desde la fase a la que se había llegado. Se guarda con la partida.
- Entra con 8 guardias y pide dos más en cada cambio de fase.
- Pesa: el gancho lleva a Cardo hasta él.

## 7. Niveles

Cada misión es un objeto de `src/juego/misiones.js` con su objetivo y sus ganchos; `Partida` los llama sin saber cuál es. Las que hay:

| Misión       | Cómo se gana                                                                                                          | Cómo se pierde, además de caer |
| ------------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| **Corral**   | Abrir tres jaulas y salir                                                                                             |                                |
| **Antenas**  | Tumbar tres antenas y salir                                                                                           |                                |
| **Vecinos**  | Que tu casa aguante 60 s o acabar con las cuatro oleadas                                                              | La casa recibe 12 golpes       |
| **Correo**   | Coger tres sacas en 90 s y salir. Pesan poco: vienen con el gancho                                                    | Se acaba el tiempo             |
| **Cantina**  | Vaciar un barracón de cuatro salas, a oscuras                                                                         |                                |
| **Cazador**  | Acabar con tres oleadas que ya saben dónde estás                                                                      |                                |
| **Farolas**  | Tener cinco farolas encendidas a la vez y salir. Cada una dura 60 s                                                   |                                |
| **Ventisca** | No dejar a nadie en pie sin ver a más de 8,5 m. Los pasos ajenos se dibujan                                           |                                |
| **Aduana**   | Cruzar de sur a norte sin que te vean. Si te ven, la salida se cierra y hay que tumbar a todos                        |                                |
| **Afinador** | Atarlo con el gancho y llevarlo a la salida. Los golpes solo lo aturden                                               |                                |
| **Torre**    | Subir andando por la rampa que rodea la torre y romper los tres repetidores y la voz. Cada altura se abre al vaciarla |                                |
| **Reloj**    | Recuperar el reloj sin tiempo lento y salir con todos avisados                                                        |                                |
| **Convoy**   | Pasar andando cinco remolques y soltar el enganche. Cada pasarela cae al vaciar el suyo. El suelo arrastra a 11 m/s   | Quedarse atrás                 |
| **Jaula**    | Romper tres candados monte arriba y llegar hasta Papá Noel                                                            |                                |
| **Jefe**     | Acabar con Krampus                                                                                                    |                                |

- **Oleadas:** entran por tres puertas con banderas rojas. El suelo avisa 1,5 s antes. Si queda uno en pie, la siguiente se adelanta.
- **Asedio:** quien ataca la casa no hace caso a los gritos de los demás: hay que dejarse ver para llevárselo.
- **Se sube andando.** Lo que está en alto tiene rampa: nada obliga a usar el gancho para subir. En la torre, una de 3,2 m de ancho da dos vueltas y para en descansillos, con barandillas que frenan a quien anda pero no a los disparos. En el convoy se pasa por pasarelas, y quien cae a la carretera vuelve por la rampa del último remolque. La flecha sigue el camino, no la línea recta.
- **Tramos** (torre y convoy, `J.tramos`): la barrera o la pasarela siguiente está cerrada, roja y con un aspa, hasta que no queda nadie en la plataforma. Al caer la primera tanda saltan otros dos, con 1 s de aviso (`releva`, en `misiones.js`). Los golpes y las explosiones no pasan de una altura a otra (`Mundo.separa`). A quien cae a la carretera se lo lleva, sea quien sea.
- **Oscuridad y ventisca** usan el mismo velo (`FX.velo`), en el último pase. A oscuras, cada guardia lleva linterna y ve al 70-75 %; en la ventisca, al 50 %.

| Nº  | Acto          | Nombre           | Misión hoy | Misión propia                | Enemigos |
| --- | ------------- | ---------------- | ---------- | ---------------------------- | -------- |
| 1   | La casa vacía | El corral        | Corral     | La actual                    | 8        |
| 2   | La casa vacía | Antenas          | Antenas    | La actual, junto a tu cabaña | 9        |
| 3   | La casa vacía | Vecinos          | Vecinos    | Hecha                        | 12       |
| 4   | La casa vacía | Correo perdido   | Correo     | Hecha                        | 11       |
| 5   | La voz        | La aduana        | Aduana     | Hecha                        | 13       |
| 6   | La voz        | Pan de jengibre  | Cantina    | Hecha                        | 16       |
| 7   | La voz        | El afinador      | Afinador   | Hecha                        | 15       |
| 8   | La voz        | Quién habla      | Torre      | Hecha                        | 16       |
| 9   | Krampus       | Cazador          | Cazador    | Hecha                        | 19       |
| 10  | Krampus       | Lo que se llevó  | Reloj      | Hecha                        | 18       |
| 11  | Krampus       | Pueblo sin luces | Farolas    | Hecha                        | 20       |
| 12  | Krampus       | Ventisca         | Ventisca   | Hecha                        | 23       |
| 13  | Nochebuena    | El convoy        | Convoy     | Hecha                        | 14       |
| 14  | Nochebuena    | La jaula         | Jaula      | Hecha                        | 23       |
| 15  | Nochebuena    | Nochebuena       | Jefe       | Hecha                        | 9        |

**Curva.** De nivel a nivel sube el número de enemigos, bajan sus pausas entre disparos (del 115 % al 72 %) y crecen los turnos. Todo sale de `nivel()` en `niveles.js`.

## 8. Progresión

Tras cada nivel se elige una mejora entre tres. En cada pueblo hay una **carta sin abrir** escondida: quien la encuentra elige dos.

| Grupo    | Mejoras                                                                                                                                                                                                                                                                                               |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bastón   | Cartuchera (+2), Punta de acero (atraviesa), Caramelo duro (rebota y busca)                                                                                                                                                                                                                           |
| Cuerpo   | Chaleco de lana (+1 golpe), Botas de herrero, Piernas de reno, Aliento frío (finta), Suelas de fieltro (ruido)                                                                                                                                                                                        |
| Fuego    | Doble carga, Brasa viva (explotan), Orejeras (las explosiones no te hieren)                                                                                                                                                                                                                           |
| Tiempo   | Reloj de cuco (+1 s), Muelle nuevo (recarga), Segundero (bajas)                                                                                                                                                                                                                                       |
| Gancho   | Cuerda larga (+4 m), Carrete engrasado (recarga), **Cinturón de plomo** (pesas más que un bruto: vienen ellos)                                                                                                                                                                                        |
| Objetos  | Bolsillo hondo (+1 hueco)                                                                                                                                                                                                                                                                             |
| A cambio | Caramelo de cristal (atraviesa a dos más, un bastón menos), Café de madrugada (+18 % de velocidad, −1 s lento), Abrigo de oso (+2 golpes, −12 % de velocidad), Cascabel en el gorro (finta al doble, ruido ×1,8), Soga de barco (+6 m, recarga ×1,6), Mecha corta (explosiones ×1,4, también para ti) |

Son 24 y algunas se acumulan.

**Parejas.** Dos mejoras concretas juntas hacen algo más, y la tarjeta lo avisa al ofrecer la que falta (`PAREJAS` en `mejoras.js`):

| Pareja        | Con                                  | Qué hace                                            |
| ------------- | ------------------------------------ | --------------------------------------------------- |
| Yunque        | Cinturón de plomo y Botas de herrero | Patear a uno aturdido tumba a los que estén a 3 m   |
| Billar        | Caramelo duro y Punta de acero       | Dos rebotes más                                     |
| Horas extra   | Reloj de cuco y Segundero            | Cada baja en tiempo lento devuelve 0,9 s            |
| Traca         | Brasa viva y Orejeras                | Las brasas explotan a 6,8 m                         |
| Pesca furtiva | Cuerda larga y Suelas de fieltro     | A quien traes por sorpresa no le da tiempo a avisar |

**Caminos.** Después de la mejora se elige por dónde ir al nivel siguiente: uno tranquilo o uno que paga mejor (`RUTAS` en `rutas.js`). El orden de la historia no cambia. El camino altera el número de guardias, su cadencia, el oído o los bastones, siempre a través de `nivel()`, y paga galletas, una segunda mejora o un objeto.

**Galletas y despensa.** Ganar un nivel da una galleta, una o dos más por la nota y otra si nadie te ha visto. Repetir un nivel ya cobrado no da más. Se gastan en la despensa, dentro del baúl: un objeto para empezar cada partida y gorros, que no cambian nada.

**Reto de hoy.** Un solo nivel con semilla, camino y mejoras sacados de la fecha: el mismo para todos. No toca la partida guardada. La primera victoria del día da 3 galletas.

## 9. Estilo visual

### Tebeo

| Regla                               | Cómo                                             |
| ----------------------------------- | ------------------------------------------------ |
| Tinta en todo contorno              | Trazo irregular, casi negro violáceo (`#14101f`) |
| Tres tonos por color                | Sombra, medio y luz, con corte limpio            |
| Trama en la media sombra            | Puntos a 45°                                     |
| Nieve blanca, sombra azul           | El suelo es el papel: todo destaca encima        |
| Rojo y amarillo, para lo importante | Gorro, regalos, peligro, cartelas                |
| Los golpes suenan en la página      | Onomatopeyas y líneas de impacto                 |

- **Proporciones:** cabeza, manos y pies de caricatura, para que las siluetas se lean desde lejos.
- **Personajes:** según las láminas de [`personajes.jpg`](personajes.jpg). Cardo, piel verde, chaqueta negra y gorro rojo; los guardias, azul pizarra; los morteros, ocre; los brutos, granate. Cada tipo tiene cuerpo y arma propios.
- **Tiempo lento:** líneas de velocidad desde los bordes y color de papel viejo.
- **Quien queda tapado** por una casa se ve como silueta roja; lo que tapa a Cardo se recorta. Si lo tapa un enemigo, se le ve a rayas claras por encima.
- **Quien ha caído** se apaga en un segundo y medio: gris, sin filo de luz y con la línea de las cosas.
- **Nadie se atraviesa:** manos, codos y armas se apartan del propio cuerpo al dibujarse (`roce.js`). Las reglas no se enteran.
- **Letra:** Bangers para títulos y golpes, Barlow Condensed para leer.

## 10. Sonido

Todo se sintetiza: no hay archivos. Los efectos, en el momento con Web Audio; la música, con un sintetizador propio que la graba mientras se juega.

- **Tiempo lento:** un filtro ahoga la mezcla, la música gira más despacio (baja también de tono, como un disco) y un tictac cuenta lo que queda. Al caer, el disco se frena.
- **Los avisos mandan:** la música va fuera del compresor de los efectos y se agacha un instante cuando te apuntan, te descubren o algo explota.
- **Volumen:** en la pausa hay uno general y otro solo de la música, con el nombre de la que suena. La M quita todo. Con la pestaña oculta no suena nada.
- **Voces:** un tono distinto por personaje, sin palabras.
- **Información:** el aviso de disparo, la bomba que cae y la recarga del reloj tienen sonido propio.

### La banda sonora

Seis villancicos de dominio público pasados a modo menor y a techno duro. Van en los dos modos.

| Clave      | Canción           | De dónde sale                                     | Género                      | Pulsos |
| ---------- | ----------------- | ------------------------------------------------- | --------------------------- | ------ |
| `acero`    | Cascabel de acero | Jingle Bells, Pierpont, 1857                      | Techno duro con retumbo     | 150    |
| `carillon` | Carillón          | Shchedryk, Leontóvich, 1916                       | Drum and bass               | 174    |
| `carbon`   | Carbón            | God Rest Ye Merry, Gentlemen, tradicional inglesa | Hardcore industrial         | 165    |
| `fum`      | Fum, fum, fum     | Fum, fum, fum, tradicional catalana               | Ácido con voz de robot      | 145    |
| `azucar`   | Azúcar            | Danza del hada de azúcar, Chaikovski, 1892        | Break con un bajo que habla | 160    |
| `reyes`    | Tres reyes        | We Three Kings, Hopkins, 1857                     | Galope a doce por ocho      | 152    |

- **Cuál suena.** Al azar, de una bolsa: no se repite ninguna hasta que han salido las seis, ni la última de una vuelta con la primera de la siguiente. Mapa nuevo (nivel o etapa de Riesgo), canción nueva. Repetir el mapa no la cambia: vuelve a entrar desde el golpe.
- **Va con la partida.** Tres estados: `espera` (se habla o se ha terminado), `ronda` (nadie te ha visto) y `caza` (te persiguen). Subir de tensión entra en medio compás; bajar espera a cerrar la frase de cuatro.
- **Cómo se hace.** `estudio` graba la canción por pistas en un hilo aparte y `cabina` las mezcla en el hilo del sonido. Por eso no se corta al cargar un mapa ni le quita tiempo al dibujo. Siempre hay una grabada de más. Primero llega lo justo para empezar y después las pistas de persecución. Si el navegador no puede, se juega sin música.

## 11. Interfaz y controles

| Acción            | Teclado y ratón   | Mando           | Táctil         |
| ----------------- | ----------------- | --------------- | -------------- |
| Moverse           | WASD o flechas    | Stick izquierdo | Dedo izquierdo |
| Apuntar           | Ratón             | Stick derecho   | Automático     |
| Lanzar o disparar | Clic              | RT              | Lanzar         |
| Patada            | Clic derecho o F  | X o B           | Patada         |
| Gancho            | E                 | RB              | Gancho         |
| Objeto            | C                 | Y               | Objeto         |
| Habilidad loca    | X                 | Cruceta arriba  | Habilidad      |
| Finta             | Espacio           | A               | Finta          |
| Tiempo lento      | Q o botón central | LB              | Lento          |
| Agacharse         | Mayús             | LT              | Agachar        |
| Repetir           | R                 | Select          | Menú           |
| Pausa, sonido     | Esc, M            | Start           | Botón          |

- **Zurdos:** el ratón en la izquierda y las teclas en espejo bajo la derecha: IJKL, U gancho, H patada, B objeto, N habilidad, O tiempo lento, Mayús derecho y la Y para repetir (`ZURDA` en `entrada.js`). De serie, diestro. Cada mano guarda sus teclas. Los botones del ratón se dan la vuelta aparte, porque muchos zurdos ya los llevan cambiados en el sistema. En táctil, los botones pasan al otro lado.
- **Pulsaciones guardadas:** cada tecla se recuerda unos 170 ms, así que pulsar un poco antes de tiempo también cuenta.
- **Agachar, en táctil,** se queda puesto hasta que se vuelve a tocar: el dedo hace falta para lo demás.
- **Menús con el mando:** cruceta o stick para moverse, A acepta, B sigue o salta el diálogo.
- **Título:** cinco botones. Modo historia, Riesgo de Nieve, reto de hoy, baúl (despensa, cuaderno y laboratorio) y ajustes. Con una historia a medias, el primero pregunta si se sigue o se empieza otra.
- **Ventanas:** todas salen de `hoja` (`ui.js`) y nunca pasan del alto de la pantalla. El título y los botones se quedan a la vista y se desliza lo de en medio, con la rueda, el dedo, las flechas o AvPág. Esc y la B del mando vuelven a la anterior. Con una abierta, el marcador se esconde.
- **Marcador:** objetivo arriba a la izquierda, tiempo a la derecha, y reloj, gancho, objeto y bastones abajo. Una flecha en el borde señala el objetivo más cercano.
- **Carteles:** en los tres primeros niveles, clavados junto a la entrada, con la tecla que tenga puesta cada uno (`lecciones` en `guion.js`).
- **Consejos:** uno por mecánica (gancho, objeto y tiempo lento). Desaparecen para siempre al usarla.
- **Accesibilidad:** se respeta la preferencia de menos movimiento, se puede quitar el temblor y regular la ayuda al apuntar. En los ajustes, que se abren desde el título y desde la pausa, se elige mano, se cambian las teclas (si chocan dos, se intercambian), se rayan las zonas que ven los guardias, con rayas cruzadas cuando sospechan, y se puede aguantar un golpe más. El golpe extra no cuenta en el reto.

### Elegir historia y personaje

- **Modo historia** abre las portadas de `historias.js`. Solo está escrita la de Cardo; las demás se ven en gris. Con una partida a medias, pregunta si se sigue o se empieza.
- **Riesgo de Nieve** abre el escaparate (`ui/escaparate.js`): el personaje cae en una peana de la misma plaza que hay detrás del menú, se le puede girar arrastrando y las flechas pasan de uno a otro. No carga otra escena. Lo que hace mientras espera está en `actores/gestos.js`. Quiénes son y qué falta, en [`PERSONAJES.md`](PERSONAJES.md).
- La cámara se mueve de lado, no gira: el personaje se ve de frente aunque la ficha ocupe media pantalla.

### Épocas del año

El juego se llama TurboLeche todo el año. En cada época, el menú de inicio cambia de plaza y lleva una etiqueta con la edición. Solo cambia el menú: todo se puede jugar siempre.

| Época          | Fechas                           | Etiqueta             | Plaza del menú                                                         |
| -------------- | -------------------------------- | -------------------- | ---------------------------------------------------------------------- |
| Navidad        | Del 1 de diciembre al 6 de enero | Edición Navidad 2026 | El pueblo de siempre, con árbol y guirnaldas                           |
| Fuera de época | El resto                         | Ninguna              | El mismo pueblo al atardecer, con la fuente en el centro y sin adornos |

El año es el del día en que empezó la época: el 3 de enero de 2027 sigue siendo la Navidad de 2026. La fecha es la del dispositivo. Con `?epoca=navidad` o `?epoca=normal` en la dirección se ve cualquiera.

Para añadir una: su entrada en `EPOCAS` (`src/juego/epocas.js`) y, si su plaza es nueva, otra en `PLAZAS` (`src/mundo/generador.js`).

## 12. Arquitectura

```
src/
├─ main.js        arranque, bucle, paso entre pantallas
├─ nucleo/        util · entrada · audio · render
├─ musica/        canciones · sinte (instrumentos) · estudio (las graba) · cabina (las mezcla) · musica (cuál toca)
├─ mundo/         mundo (terreno, colisionadores, rutas) · fisica · piezas · celdas · generador · planos (mapas a mano) · materiales · geo · acabado (nieve, tejados) · menudo (lo que hay por el suelo)
│                 Riesgo: mapaRiesgo · mapaTienda · piezas-riesgo · senales · cromos · mapas/ (los que no son de nieve)
├─ actores/       jugador · enemigo · cuerpo (animación y caídas) · rig (dibujo) · piel (una malla por personaje) · modelo · miembros · trajes · particulas
│                 Riesgo: jefes · jefazos · bultos · revoltosos · aliados · trajes-riesgo · trajes-jefes
│                 personajes: trajes-heroes · skup · chupon · tragaperras · ocas · gestos
├─ juego/         partida (reglas) · misiones · gancho · objetos · niveles · mejoras · cine · guion
│                 habilidades: locuras · ruleta · laboratorio
│                 Riesgo: riesgo · cosas · botin · efectos · remates · cuenta · marcas · travesuras · pactos · cuaderno
│                 personajes: personajes (datos) · heroes/ (reglas de cada uno)
├─ estilos/       comic (luz, material y pase) · trazos (láminas de tinta) · pon (lo aplica)
└─ ui/            menús, escaparate, cuaderno, marcador de Riesgo y CSS
```

**Quién depende de quién.** `Partida` crea el `Mundo` con el generador y contiene a `Jugador`, `Malo`, `Gancho` y `Objetos`. Cada uno recibe la partida (`J`) y habla con el resto a través de ella. El único estado global es `G`: la partida en curso y el estilo activo.

**Reglas de separación**

- La mecánica no sabe cómo se dibuja.
- `Partida` no pregunta quién se juega: todo lo propio de un personaje está en `J.per`.
- Las reglas van en `Partida.paso`; el dibujo, en `Partida.frame`.
- Todo lo que forma parte del nivel usa azar con semilla. El azar libre es solo para efectos.

**Un fotograma**

```
entrada ─► nº de pasos fijos según el tiempo del mundo
             └─ paso(1/120): jugador, gancho, objetos, IA (a 60 Hz), balas, sueltos, derribos
        ─► frame(dt): reloj, poses, partículas, cámara, marcador
        ─► render: escena ─► oclusión ─► resplandor ─► estilo ─► suavizado
```

## 13. Simulación y física

| Tema           | Solución                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Paso           | Fijo a 1/120 s. Cuerpos, caídas, proyectiles y gancho se dibujan entre un paso y el siguiente                                 |
| Dos relojes    | El mundo usa tiempo escalado; el medidor del tiempo lento, tiempo real. Lo que hace Cardo se multiplica por 2,9 mientras dura |
| Colisionadores | Cilindros y cajas giradas, en una rejilla de 4 m                                                                              |
| Movimiento     | El desplazamiento se trocea para no atravesar paredes ni con la finta                                                         |
| Rampas         | Un colisionador con `inc` tiene la tapa y la base inclinadas: se anda por encima, de lado es pared y por debajo se pasa       |
| Rayos          | Contra colisionadores y terreno. Sirven para vista, balas, gancho y puntería                                                  |
| Caídas         | 15 articulaciones con integración de Verlet y 24 uniones. Chocan con suelo y paredes, y las explosiones los vuelven a mover   |
| Animación      | Sin clips: piernas y brazos se calculan con cinemática inversa a partir de la velocidad                                       |
| Cuerda         | Verlet de 16 puntos, solo visual                                                                                              |
| Huellas        | Se estampan en una textura de 2048 px que lee el suelo                                                                        |

**Garantías que hay que mantener**

- Nunca te quedas sin forma de ganar: los bastones vuelven y los vigías caen también a patadas y con el gancho.
- El gancho siempre termina: si algo se interpone o pasa 1 s, se suelta.

## 14. Inteligencia de los enemigos

```
ronda ──ve u oye──► sospecha ──te ve──► caza
  ▲                    │
  └──── no hay nada ───┘
```

- **Detección gradual:** más rápida cuanto más cerca; en torno a un segundo a 9 m.
- **Vista:** cada 0,11 s se lanza un rayo a Cardo, desfasado entre enemigos para repartir el trabajo.
- **Rutas:** cada medio segundo se calcula la distancia desde Cardo a todas las casillas de 1 m del mapa. Quien le persigue solo baja por ese mapa: rodea paredes sin buscar caminos uno a uno. Si Cardo se mete en un hueco que la rejilla da por cerrado, se cuenta desde la salida del hueco.
- **Disparo:** adelanta el tiro según tu velocidad, con un pequeño error que crece con la distancia.
- **Separación:** se empujan suavemente para no amontonarse.

## 15. Generador de pueblos

1. Semilla del nivel, a partir de la de la partida.
2. Cuadrícula de 5×5 celdas de 14,5 m dentro de una empalizada de 77 m de lado.
3. Fijos: el gran árbol en el centro, la torre del reloj detrás y la fuente a un lado.
4. Tres celdas alejadas entre sí para los objetivos.
5. El resto: torres, al menos seis casas, y al azar contenedores, puestos, tiendas, cajones o árboles.
6. Farolas, bidones, guirnaldas, surcos y pisadas viejas.
7. Enemigos: primero cerca de los objetivos, después repartidos; los que van a pie, nunca a menos de 15 m de la entrada.
8. Petardos, regalos y la carta.

Misma semilla, mismo pueblo. Una prueba recorre los 15 niveles con 4 semillas y comprueba que se llega a cada objetivo, enemigo, carta y a la salida.

Riesgo de Nieve tiene su propio generador (`mapaRiesgo.js`): el mismo reparto por celdas para los once mapas, y cada uno trae sus construcciones, su suelo, su luz y su relieve. Cómo se hace uno nuevo, en [`PERSONAJES.md`](PERSONAJES.md).

## 16. Render

La escena se dibuja una vez en tres imágenes: color, orientación de la superficie con la trama y la **identidad** de cada píxel (suelo, nieve, objeto, enemigo, jugador, luz) y profundidad. Los materiales son propios (`matG` y `matNieve`) y calculan ya los tres tonos, los trazos y la nieve posada. Después:

1. **Oclusión:** dónde se cierra la sombra, a un cuarto de tamaño y con 8 muestras.
2. **Resplandor:** cinco niveles de desenfoque.
3. **Tebeo:** un pase propio. Añade trama y sombra de contacto, busca contornos con profundidad, orientación e identidad, y encima dibuja líneas de impacto y de velocidad.
4. **Suavizado:** quita los dientes de la tinta. Donde no hay tinta, copia.

Los modelos, texturas y pinos se generan por código al cargar. Al abrir solo se moldea a quien sale; los demás, en ratos libres (`adelanta` en `rig.js`).

**Cada personaje es una sola malla que se dobla sobre sus huesos** (`piel.js`). Sus piezas se modelan sueltas y se cosen una vez, de pie y con los brazos colgando: cada vértice dice a qué huesos sigue y cuánto, hasta cuatro. El codo va a medias entre brazo y antebrazo; los faldones llevan cuatro huesos propios que la pierna empuja y que vuelven con un muelle. Los huesos de todos viajan en una textura, una fila por cuerpo, y todos los de un tipo son **una** llamada de dibujo, más la de su sombra y la de su silueta tras las paredes. Antes eran ocho. La misma malla lleva otras dos más sencillas: la de jugar cuando la imagen va reducida y una basta para la sombra y la silueta (`DETALLE`). Quedan por piezas Lord Chupón, el Tragaperras y el de las ocas, que no tienen forma de persona.

**Cómo se mueven** (`poses.js`). La postura que se ve no es la que leen las reglas (`c.j`): se calcula aparte a partir de posturas clave. El pie que pisa no patina, entre zancadas hay un momento en el aire, las caderas miran hacia donde se corre aunque el pecho apunte a otro lado, y al parar los pies se recolocan de uno en uno. Cada tipo tiene su manera de andar. Los golpes de dos manos cargan, caen y recogen, y llegan abajo cuando la regla hace daño. Lo que hace quien se juega sale en el primer fotograma: sin anticipación, que se notaría en los controles. Al frenar en seco se clava un talón y el cuerpo se pasa y vuelve. Lord Chupón, el Tragaperras y el de las ocas ponen de suyo el tronco y los brazos, y de cintura para abajo andan como todos (`medio`); Skup y los perros van a cuatro patas con su propia zancada. Todos acusan los golpes.

A quien queda fuera de la vista, contando su sombra, no se le dibuja.

## 17. Rendimiento

| Tema       | Valor                                                                                                                                                                                                                                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Objetivo   | 60 fotogramas por segundo en un portátil con gráfica integrada                                                                                                                                                                                                                                                                                  |
| Resolución | Hasta 1,5 píxeles por píxel CSS. Las imágenes se reservan una vez y se dibuja en la parte que haga falta, así que cambiar de tamaño no da tirón: se ajusta sola y de forma continua con lo que tarda de verdad la gráfica (`ritmo.js`). Con una dedicada se dibuja hasta un 50 % más grande que la pantalla y se encoge: la línea sale más fina |
| Calidad    | En Ajustes: Automática, que es lo de arriba; Máxima, que no baja nunca; y Ligera, al 75 % como mucho y sin sombra de contacto, para móviles y gráficas flojas. La tinta, la trama y el resplandor no se quitan en ninguna: sin resplandor se apagan los visores de los guardias                                                                 |
| Compás     | Se mide cada cuánto se refresca la pantalla y se dibuja uno de cada tantos refrescos, siempre los mismos. En una de 144 Hz, 72 por segundo con la integrada y 144 si sobra equipo. Mejor 72 clavados que 80 a trompicones                                                                                                                       |
| Gráfica    | En Ajustes se pide la potente o la de ahorro y se ve cuál está en uso. En Windows la página no puede elegirla: manda el sistema, que suele dar la integrada. Por eso la ventana «Cómo activarla» explica los pasos (`grafica.js`)                                                                                                               |
| Carga      | El menú sale al instante y la plaza se monta detrás. Los programas de la gráfica se compilan en segundo plano                                                                                                                                                                                                                                   |
| Luces      | Las 16 más importantes de las que se ven, contando el fogonazo. Cada casilla de 3 m sabe cuáles le llegan, cuatro como mucho                                                                                                                                                                                                                    |
| Sombras    | Un mapa de 2048 px que sigue a la cámara                                                                                                                                                                                                                                                                                                        |
| Escenario  | De una pieza en la historia; en Riesgo, en trozos de 30 m para no dibujar lo que queda fuera de cuadro. De los pinos, solo los que se ven o dan sombra a la vista                                                                                                                                                                               |
| Caídos     | En Riesgo, 24 en el suelo como mucho: cada uno cuesta lo mismo que uno en pie                                                                                                                                                                                                                                                                   |
| Sonido     | A partir de unas 200 voces nuevas por segundo se callan las flojas. Los golpes fuertes y los avisos pasan siempre                                                                                                                                                                                                                               |
| Partículas | 1800 como máximo, más 160 trozos                                                                                                                                                                                                                                                                                                                |
| Descarga   | Unos 0,4 MB comprimidos de código y 0,3 MB de tipografías, que se bajan según hacen falta. Los retratos, unos 0,15 MB, solo con el primer diálogo                                                                                                                                                                                               |

Medido en un portátil con Intel UHD (i7-11800H), Chrome en ventana maximizada, pantalla de 1920×1080 al 125 %:

| Qué                                                      | Valor                                                                               |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Menú en pantalla, primera vez                            | 0,6 s                                                                               |
| Plaza en 3D detrás del menú, primera vez                 | 2 a 3 s                                                                             |
| Niveles 1, 3 y 8                                         | 63 a 81 fotogramas por segundo, resolución al 75-87 %                               |
| Riesgo de Nieve, con 11 a 27 enemigos vivos              | 58 a 74, al 87-100 %                                                                |
| Pueblo y los seis mapas nuevos, 26 enemigos y 20 objetos | 48 a 57, al 100 %. El que más pesa, la ciudad                                       |
| Plaza del título                                         | 55, al 75 %                                                                         |
| Al entrar en un nivel                                    | Uno o dos fotogramas sueltos de 80 a 300 ms. Repetir en Riesgo, hasta medio segundo |

Esas cifras son de antes del pulido visual. Después, con la resolución fija al 100 % y sin ventana, la gráfica tarda una cuarta parte menos: de 12 a 15 ms por fotograma en casi todos los mapas y de 17 a 20 en los combates. Escena por escena, en `docs/PULIDO-VISUAL.md`.

Jugando de verdad, en ventana, con 28 enemigos atacando a la vez y 24 caídos en el suelo, pantalla de 144 Hz:

| Escena               | Intel UHD, antes         | Intel UHD, ahora         | RTX 3060, ahora   |
| -------------------- | ------------------------ | ------------------------ | ----------------- |
| Plaza del título     | 72 fps, variación 1,9 ms | 72 fps, variación 0,3 ms | 144 fps, al 150 % |
| Combate en el pueblo | 69 fps, p95 17,3 ms      | 72 fps, p95 15,8 ms      | 144 fps, al 150 % |
| Caos en el pueblo    | 66 fps, el peor de 40 ms | 67 fps, el peor de 27 ms | 134 fps, al 150 % |
| Caos en la ciudad    | 61 fps, el peor de 39 ms | 67 fps, el peor de 27 ms | 141 fps, al 150 % |

Falta medirlo en un móvil, en un sobremesa y en una partida larga de Riesgo. Con `?prueba` en la dirección sale un contador con fotogramas por segundo, peor fotograma, resolución y llamadas de dibujo.

## 18. Datos guardados

En `localStorage`, con el prefijo `turbonavidad26-`: es el nombre antiguo del juego y no se cambia, porque se perdería lo guardado. Sin cuentas, sin servidor y sin datos personales. Si el navegador no deja guardar, se juega igual.

| Clave      | Contenido                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `op2`      | Volumen general y de la música, ayuda al apuntar, temblor, rayas, golpe extra, mano, botones del ratón, teclas de cada mano y gorro |
| `mudo`     | Sonido quitado                                                                                                                      |
| `rec-N`    | Mejor tiempo del nivel N                                                                                                            |
| `max`      | Nivel más alto alcanzado                                                                                                            |
| `sabe`     | Consejos ya aprendidos                                                                                                              |
| `jugado`   | Si ya ha jugado alguna vez                                                                                                          |
| `curso`    | Partida en curso: nivel, semilla, mejoras, objetos, camino, fase de Krampus y lo que falte por elegir. Se revisa al leerla          |
| `riesgo`   | Última dificultad, mejor marca y vueltas a casa de cada una, y noches abiertas en Riesgo de Nieve. Se revisa al leerla              |
| `cuaderno` | Qué objetos, enemigos y jefes se han visto. Solo claves                                                                             |
| `desp`     | Galletas, lo comprado, lo puesto y la marca del reto del día. Se revisa al leerla                                                   |

## 19. Pruebas y despliegue

- **`pnpm test`** monta partidas reales en Node, sin navegador: generador, física, combate, gancho, objetos, tiempo lento, habilidades locas y etapas enteras de Riesgo.
- **`tests/jugador.js`** es un jugador automático. La prueba `partidas` acaba con él dos etapas seguidas con cada personaje; suelto, sirve para comparar el balance.
- **`pnpm verifica`** añade formato y compilación. Es lo que ejecuta GitHub en cada push.
- **`develop`** comprueba. **`main`** comprueba y publica en GitHub Pages.

## 20. Límites conocidos

- La dificultad la han probado bots, no personas. La curva de Riesgo de Nieve, tampoco.
- Una partida de Riesgo no se guarda: si se cierra, se pierde. La marca queda.
- Al continuar una partida se vuelve al principio del nivel, no al punto exacto.
