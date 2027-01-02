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

| Zona                  | Valor     |
| --------------------- | --------- |
| Nieve, tono medio     | `#d6e8ff` |
| Nieve iluminada       | `#ffffff` |
| Sombra sobre la nieve | `#7092e2` |

Los colores del suelo se escriben tal como se ven (`suelo` en `comic.js`). La nieve ocupa la mayor parte de la pantalla: es casi blanca y su dibujo es bajo de contraste, para que cualquier cosa encima destaque.

En los mapas que no son de nieve, el suelo trae sus tres tonos (`amb.suelo`) y cumple lo mismo: claro y con poco color.

### Cada sitio, a su hora

El pueblo nevado es siempre el mismo; la luz, no. Cada nivel de la historia y cada mapa de nieve de Riesgo tiene su hora en `estilos/horas.js`: mañana, helada, oro, ocaso, violeta, noche, aurora, alba o plomo. Cambia el color de la nieve, de la sombra y del sol, de dónde viene la luz y cuánto pesan las farolas. La historia va de la mañana del corral a la Nochebuena. Dos reglas, con su prueba: la nieve es lo más claro de la viñeta también de noche, y nunca es amarilla ni naranja, que es el color de lo que ven los guardias.

### El suelo se dibuja

Un suelo liso parece una maqueta. Cada uno lleva tres cosas, todas flojas:

- **Lomas** que peina el viento, alargadas en horizontal de pantalla: luz en la cara que da al sol y trama en la otra. En un mapa sin viento, `um.loma` a 0.
- **Trazos** de tinta propios de su material (`amb.dibujo`): rizos en la nieve y la arena, briznas en la hierba, grietas en el asfalto, cráteres en la Luna, losas en el castillo. En la nieve, solo en las lomas en sombra.
- **Lo que se arrima** al pie de las cosas (`amb.arrimo`): nieve, arena o tierra. Nada sale del suelo en ángulo recto.

La lámina de trazos se lee de dos trozos distintos, a manchas: con uno solo se veía que se repite cada diez metros.

### Lo que hay por el suelo

Por cada sitio ha pasado alguien (`menudo.js`): huellas viejas que se van borrando y, cada veinte metros o más, **una escena que se entiende de un vistazo**: un muñeco derretido, un agujero de pescar con su caña, un plan de ataque con tanques de juguete, una tumba abierta. Reglas:

- **Propio del sitio o nada.** Tablas, montones y ramas sueltas valen para cualquier mapa, no cuentan nada y parecen cosas que se cogen. Se probaron y perdían contra el suelo vacío.
- **Bajo, apagado y quieto.** Nada pasa de la cintura ni brilla. Rojo, dorado y cian son de lo que se usa.
- **Más grande que en la realidad:** a su tamaño, desde la cámara solo se ve su tinta.
- **Lo pintado en el suelo no lleva tinta:** va con el material del suelo (`manto`, color `#fff`). Con línea, una rayuela parecía una reja.
- **No choca ni gasta azar del nivel,** y nada de la etapa le cae encima.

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
| Tú, tapado         | Rayas claras                         | Encima de quien te tapa, sin borrarlo                        |
| Quien ha caído     | Gris, sin filo de luz                | Pasa a ser escenario: no compite con los que siguen en pie   |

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

- **Grosor:** unos 1,5 píxeles a 900 de alto; crece con la pantalla. **Engorda y afina sola**, como la de un pincel.
- **Irregular:** el trazo tiembla un poco, como hecho a mano. Está fijo a la pantalla, no parpadea.
- **Fuera, negra; dentro, de color.** Lo que separa una cosa de otra va en tinta. Las aristas de dentro, en una versión oscura del color que pisan.
- **Sin dientes:** un último pase suaviza la tinta. Lo que no lleva tinta no se toca.
- **Personajes:** tinta al 100 %. El escenario, al 95 %, para que ellos pesen un poco más.

Los objetos muy pequeños con mucho detalle se llenan de tinta y salen negros. **Menos piezas y más grandes.**

## 4. Luz y sombra

Tres tonos con corte limpio: sombra, medio y luz. **Los pone cada material**, no el pase: así cada prenda y cada tabla conserva su color.

| Tono   | Cómo sale                                                           |
| ------ | ------------------------------------------------------------------- |
| Sombra | El color de la cosa por el del cielo: siempre tira a azul o violeta |
| Medio  | El color tal cual                                                   |
| Luz    | El color algo más claro y cálido                                    |

- **El sol viene de delante y de la izquierda.** Lo que se ve tiene que estar iluminado: con el sol detrás, todo queda a la sombra y el mapa se vuelve azul. Las sombras se van hacia el fondo a la derecha, largas y duras.
- **Los personajes llevan un filo de luz** por el lado del sol y otro azulado por el contrario. Los despega del fondo.
- **Donde dos cosas se tocan, la sombra se cierra:** primero puntos, luego mancha.
- **Farolas y fuego** dejan en el suelo un charco de luz crema que se acaba en puntos de imprenta (`GLSL_PUNTO`), nunca en un corte: con borde duro parecía un cartón. Aclaran y templan; no pintan la nieve de naranja ni borran la sombra de nadie. Al sol casi no se notan, y lo blanco sigue blanco. En un cuerpo solo lo sacan de la sombra: no le cambian el color.
- **Quien se juega lleva un filo claro** por fuera de la tinta. Es el único: se le encuentra sobre hierba, sangre o un aviso rojo, y a través del humo. Lo pone el pase.

### Trama

Puntos a 45° en la media sombra, con celdas de unos 4,6 píxeles. Los puntos crecen cuanto más oscuro. En la nieve son azules; en lo demás, violáceos. No va en las zonas de luz plena ni en las bombillas.

## 5. Formas y proporciones

- **Caricatura:** cabezas un 32 % más grandes, manos un 26 % y pies un 14 %, y brazos y piernas un 12 % más gruesos que el modelo base. Es lo que se reconoce desde lejos. Solo es dibujo: no cambia los choques.
- **Los cuerpos se modelan por secciones** (`masa` en `modelo.js`): hombro, bíceps, codo, muñeca. Nada de tubos rectos ni de cortes planos en las articulaciones: cada miembro pasa un poco de sus extremos para que al doblarse no haga escalón. Las manos tienen dedos y siguen al antebrazo; las botas pisan planas.
- **Cada personaje tiene sus proporciones** en `FORMAS`: hombros, cadera, piernas, espalda y grosor de cada miembro. También es solo dibujo.
- **Siluetas simples.** Desde la cámara un personaje mide pocos centímetros. Se reconoce por gorro, casco, arma y tamaño.
- **Lo blando llega tarde:** faldones, barba y gorro van con un muelle detrás del cuerpo (`MUELLE` en `rig.js`), y el cuerpo se estira al saltar y se aplasta al caer. Un casco no se dobla.
- **Construcción artesana:** madera torcida, nieve gruesa en los tejados con el borde comido, tejuelas que asoman. Nada a escuadra: `pulso` (`acabado.js`) tuerce unos centímetros todo lo construido.
- **Nieve con canto.** La de las ramas del árbol grande nace debajo del piso de arriba, se dobla en el alero y tiene el borde azulado. Pegada encima parecía papel.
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

**Límite:** si caen cinco a la vez, sale una, y la misma no se repite seguida. Nunca hay más de una grande y tres de las demás, y ni ellas ni los números se escriben encima de Cardo: lo que caería ahí se aparta (`ap`). El código ya deja un hueco entre onomatopeyas normales.

### Líneas de impacto

Radios de tinta y crema alrededor del golpe, con el centro libre para que se vea a quién le has dado. Se apagan en poco más de una décima de segundo.

### Donde choca un proyectil

Estrella de tinta, amarilla y crema, que mira a la cámara, y un aro pegado a la superficie. Si es una patada o un puño, salen además siete cuñas hacia fuera: el contacto se ve aunque el enemigo no caiga. Con bastón, amarilla; con fuego, naranja. Salen esquirlas del color de lo golpeado y, en el suelo, queda la marca en la nieve. Dura 0,2 s y no hay más de 24 a la vez: `Golpes` en `particulas.js`, `choque` en `partida.js`.

### Cuerpos

Un golpe dobla a quien lo recibe hacia donde va, lo deja en blanco tres fotogramas y el cuerpo vuelve pasándose una vez de largo. Con muchos golpes seguidos no parpadea: como mucho, un fogonazo cada 0,16 s, y ninguno con «menos movimiento». Quietos, respiran y cambian el peso de pierna. Al correr, hombros y cadera suben al contrario. Al encajar, además, ceden las rodillas, la cabeza da el latigazo y los brazos se quedan atrás. Al lanzar y al dar un mazazo, el tronco va adelante.

**La patada es de cuerpo entero** (`patea`): sale a la vez que el golpe, con la cadera por delante y el tronco atrás, aguanta con la bota un tercio más grande y recoge. Hombros y cadera giran al contrario y los brazos hacen de contrapeso. Una pierna que gira sobre un cuerpo quieto es un muñeco de piezas. El golpe de las reglas sale en el acto: lo que se anima es lo de después. Todo en `peso.js`, que solo dibuja.

**A quien tapa una pared** se le ve como una figura a rayas rojas y vino, con su contorno. De un solo rojo parecía pintura. Solo sale con algo a más de 2 m por delante, y en un jefe a bastante más: si no, se tapa a sí mismo.

**A quien se juega se le ve entero.** Lo que lo tapa se abre a su alrededor (`GLSL_CORTA`) y lo que tiene pegado delante, a su medida: metido en las ramas de un pino solo se le veía el gorro. Lo fino, como una farola, no se abre: iba por ahí un palo sin cabeza (`MAT.poste`).

**Ningún aviso va difuminado.** El foco de la torre, la marca del mortero y el marco de «fuera de la cúpula» son trama y borde de tinta. Hasta dónde se ve en los niveles de oscuridad y de ventisca también acaba en puntos. Un degradado suave encima del dibujo parece aerógrafo.

### Objetos que se usan

Cofres, puestos, altares, ollas, tótems, trineo, chimenea y baliza (`piezas-riesgo.js`) se dibujan con tres cosas: **tablas o piedras sueltas** de tono algo distinto, con rendijas y un fondo oscuro detrás; **una curva** que mande en la silueta, como la tapa del cofre, la panza de la olla o el morro del trineo; y **un detalle que diga para qué sirve**: cerradura, contrato, calavera, galletas pegadas al cristal. Encima, nieve con el borde a mordiscos (`nieve`). Una caja lisa de un solo color no vale. Las juntas de sillar, solo en vertical: lo plano lleva cuatro rayas sueltas.

### Rocas, cajas y paños

Una roca es una bola cortada por quince planos de tamaños distintos (`ROCA`): pocas caras, grandes y con arista de tinta. Muchos triangulitos iguales parecen de paquete gratuito. Los montones de cajas mezclan tres cajones, un barril y una caja de botellas de leche, todos del mismo tamaño porque chocan igual; cuál toca lo dice el sitio. Los paños cuelgan con pliegues y acaban en pico, de una pieza (`pendon`). El dibujo del suelo sale de un trozo distinto en cada nivel (`Mundo.mar`).

### Humo, polvo y chispas

Nubes con borde de bultos, dos tonos y tinta alrededor. Al irse no se vuelven transparentes: encogen hasta nada. Vaciarlas por un lado dejaba medias lunas que parecían cuernos. El humo es gris violeta, nunca negro, y el que caería entre Cardo y la cámara se encoge. La sombra del humo es azulada y la del fuego, naranja: en azul salía caqui. Las nubes grandes llevan dentro un rizo de tinta a medio cerrar. Las chispas son destellos de cuatro puntas, sin halo. Nada borroso. `Motas` en `particulas.js`. Si ya hay mucho en pantalla, el que se añade es menor y dura menos: un golpe manda y los demás acompañan.

### Proyectiles

Una brasa es una bola de fuego dibujada (`ascua`, en `rig.js`): núcleo amarillo, llama naranja plana que se va hacia atrás, dos gotas que se quedan por el camino y **línea de tinta alrededor**. Así se ve de dónde viene y a dónde va. Naranja, la de un enemigo; azul, la que has devuelto; rosa, la del muñeco de nieve. Quieta, arde hacia arriba. Un disparo de arma recogida es la misma, casi todo cola.

La llama y la tinta son cáscaras vueltas del revés, todo en una malla: no cuesta ni una llamada más. Detrás deja nubecillas de su color.

**Nada se suma a lo que hay debajo.** Las chispas van encima, de un color plano: sumadas a la nieve se quemaban en blanco y no se veían.

### Explosiones

Tres tiempos, como en una viñeta (`Golpes.bum`): **una estrella** de tinta, naranja, amarillo y crema que se llena de golpe; a la décima **se rompe en picos sueltos**, y entonces salen el fuego y el humo. Hueca por dentro parecía un relámpago. La onomatopeya va encima, nunca delante, y las líneas de impacto no pasan de un tercio de la pantalla. Con menos movimiento pedido al sistema, la estrella es un tercio más pequeña.

### Trozos

Lo que se rompe suelta esquirlas de cinco esquinas desiguales (`ESQUIRLA`). Con cajitas, todo lo roto era el mismo ladrillo.

### Cifras y rótulos

Cada texto se hace sitio al salir (`acomoda`, en `ui/rotulos.js`): si pisa a otro, sube; si arriba no cabe, baja. Entran grandes, se asientan en una décima y se van encogiendo. **Nunca transparentes:** el blanco a medias se ve gris y ensucia.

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

- **Un aviso repetido no sale dos veces:** el que ya está en pantalla se muda.
- **Títulos y números sobre el juego:** amarillo, borde de tinta y sombra dura desplazada.
- **Sobre papel:** tinta, sin borde.
- **Textos sobre la nieve sin caja:** tinta con halo de papel.
- Bangers ya parece mayúscula. Escribe normal, con mayúscula solo al principio.

## 9. Interfaz

Todo parece recortado y pegado sobre la página.

| Pieza                      | Receta                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel o bocadillo          | Papel, borde de 3 px, sombra dura de 6 px sin desenfocar, esquinas rectas                                                                    |
| Botón principal            | Igual, en amarillo. Solo uno por pantalla                                                                                                    |
| Cartela de nivel           | Amarilla, borde de 4 px, sombra de 8 px, girada −2°                                                                                          |
| Aviso grande en partida    | Cartela amarilla que entra por la izquierda y se va de golpe. Nunca en el centro: ahí se pelea. El nombre del jefe sale una vez, en su barra |
| Título del juego           | Girado −4°                                                                                                                                   |
| Diálogo                    | Banda de papel abajo, borde superior de 4 px, nombre en rojo                                                                                 |
| Ranuras de gancho y objeto | Cuadradas, con la tecla en la esquina. El gancho se rellena de amarillo al recargar                                                          |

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
| Luz, trama, grosor de tinta                             | `src/estilos/comic.js`                                               |
| Los tres tonos, la nieve posada, el filo de luz         | `FS_COSA` y `matNieve`, en `src/mundo/materiales.js`                 |
| Trazos de la madera, la piedra y cada suelo             | `src/estilos/trazos.js`                                              |
| Nieve arrimada, tejados, mantas de nieve, pulso         | `src/mundo/acabado.js`                                               |
| Lo que hay por el suelo: escenas, conchas, huellas      | `src/mundo/menudo.js`                                                |
| Proporciones de los personajes                          | `gordo`, `cabeza`, `mano` y `pie`, en `comic.js`                     |
| Colores y formas de la interfaz                         | `src/ui/estilos.css`, bloque `[data-estilo='comic']`                 |
| Trajes, armas, colores y proporciones de los personajes | `src/actores/trajes.js`, `trajes-especiales.js` y `trajes-riesgo.js` |
| Brazos, piernas, manos y botas                          | `src/actores/miembros.js`                                            |
| Cómo anda, para, lleva el arma y pega cada uno          | `ANDAR` y `PORTE`, en `src/actores/poses.js`                         |
| Cómo se cosen las piezas y cómo se doblan y cuelgan     | `src/actores/piel.js`                                                |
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

La escena se dibuja una vez en tres imágenes: color, ya con sus tonos; normal, **trama** e **identidad** de cada píxel (suelo, nieve, objeto, enemigo, jugador, luz); y profundidad. Con eso se calculan oclusión y resplandor, el pase de `src/estilos/comic.js` pone la tinta y los puntos, y otro suaviza. `src/estilos/pon.js` lo aplica al empezar cada nivel.

- `luz`: cielo, niebla, sol, ambiente, halos, copos y tinte de los conos (`vista`). `hc` da el color de la sombra; `som`, `claro` y `reb`, cuánto pesan sombra, luz y rebote
- `um`: material (color y cantidad de nieve posada, saturación, lomas, surcos)
- `gordo`, `cabeza`, `mano` y `pie`: proporciones de los personajes. Solo el dibujo, no las colisiones
- `pase`: GLSL con `C(p)` color, `N(p)`, `I(p)`, `Z(p)`, `W(p)` posición, `ao(p)`, `borde(p, n, w)` (silueta y aristas) y `tB` resplandor. Acaba en `fin(color, sangre)`, que añade el velo, el golpe recibido y el fundido. En el alfa deja dónde hay tinta: ahí se suaviza
