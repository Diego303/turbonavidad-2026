# TurboLeche

Roguelite de acción y sigilo en 3D para navegador. Cardo, un duende mercenario jubilado, contra Krampus. Dos modos: la historia, 15 niveles en 4 actos, y Riesgo de Nieve, que sigue hasta que uno vuelve a casa. Aspecto de tebeo.

**Antes de diseñar algo nuevo, lee `docs/DISENO-TECNICO.md`** (qué es el juego y por qué), `docs/MODOS.md` (la ruleta de la historia y Riesgo de Nieve), `docs/PERSONAJES.md` (los que faltan, los mapas y la receta para uno nuevo) y `docs/PLAN.md` (qué toca ahora). Si cambias una regla o un número que aparece ahí, actualízalo en el mismo commit. `tests/modos.test.js` compara las tablas de `MODOS.md` con el código.

Three.js + JavaScript (módulos ES) + Vite. Sin framework, sin backend, sin archivos de modelos ni de audio: todo es procedural. La única excepción son los retratos de los diálogos (`src/ui/retratos/`).

## Comandos

**Siempre pnpm.** Nunca `npm`, `npx` ni `yarn`: el único archivo de bloqueo es `pnpm-lock.yaml`. Para ejecutar una herramienta suelta, `pnpm exec`.

- `pnpm dev`: desarrollo en http://localhost:5173
- `pnpm test`: pruebas de generador, física y combate en Node, sin navegador
- `node tests/jugador.js <personaje> [semillas] [etapas] [dificultad] [mapa] [jefe]`: partidas enteras de Riesgo con un jugador automático, para comparar personajes o buscar atascos
- `pnpm verifica`: formato + pruebas + compilación. **Tiene que pasar antes de cada commit.** Es lo mismo que ejecuta CI
- `pnpm formato`: aplica Prettier

Después de cada cambio, y no solo al final: todas las pruebas, verlo en el navegador y comprobar que sigue yendo fluido.

## Ramas y despliegue

- Se trabaja en `develop` (o en ramas `feat/…`, `fix/…` que salen de ella). CI comprueba, no publica.
- **Los commits van a `develop`**, uno por cada punto terminado y con `pnpm verifica` en verde.
- `main` es producción: cada push se publica solo en GitHub Pages (`.github/workflows/deploy.yml`).
- No hagas push a `main` ni fusiones `develop` en `main` sin que te lo pidan.
- `base: './'` en `vite.config.js` es a propósito: funciona en `usuario.github.io/<repo>/`. No uses rutas que empiecen por `/`.

## Mapa del código

| Carpeta        | Qué hay                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/main.js`  | Arranque, bucle, paso entre pantallas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/nucleo/`  | `util` (mates, azar, guardado), `entrada`, `audio`, `render` (G-buffer, oclusión, resplandor, pase), `ritmo` (a qué escala y cada cuántos refrescos se dibuja), `grafica` (cuál usa el navegador y cómo cambiarla)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/musica/`  | `canciones` (las seis partituras y su mezcla), `sinte` (instrumentos), `estudio` (las graba en un hilo aparte), `cabina` (las mezcla en el hilo del sonido según la partida), `musica` (cuál suena en cada mapa)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/mundo/`   | `mundo` (terreno, colisionadores, rutas), `fisica`, `piezas` (catálogo), `generador` (pueblo), `planos` (mapas a mano), `materiales`, `geo`, `acabado` (nieve arrimada, tejados y pulso), `menudo` (lo que hay por el suelo: escenas y huellas viejas), `juntos` (objetos iguales y sombra del mapa en pocas llamadas), `celdas` (qué cabe en cada celda), `mapaRiesgo`, `mapas/` (los que no son de nieve, uno por archivo; `obra`, `flora` y `vaca` son piezas que comparten), `mapaTienda`, `piezas-riesgo`, `senales` (avisos del suelo y cúpulas), `cromos` (iconos en 3D)                                                                                                                                                                                                                                                                                                                                    |
| `src/actores/` | `jugador`, `enemigo`, `especiales` (enemigos con reglas propias), `krampus`, `cuerpo` (animación y muñeco de trapo), `rig` (dibujo), `piel` (cose las piezas de cada uno en una malla con huesos), `poses` (cómo anda, para y pega cada uno al dibujarse, y el galope del perro), `peso` (encajar golpes y patada, encima de la postura), `roce` (que manos, codos y armas no atraviesen el propio cuerpo), `gestos` (lo que hace cada uno al elegirlo), `turnos` (copias de lo que cambia en cada fotograma), `modelo` (cómo se modela un cuerpo), `miembros` (brazos, piernas, manos y botas), `trajes`, `trajes-especiales`, `trajes-riesgo`, `trajes-jefes`, `trajes-heroes`, `skup`, `chupon`, `tragaperras` y `ocas` (forma y color de cada personaje), `particulas`; de Riesgo: `jefes` (la base y los comunes), `jefazos` (los de reglas propias), `bultos` (los que son mallas), `revoltosos` y `aliados` |
| `src/juego/`   | `partida` (reglas y simulación), `misiones` (objetivo y ganchos de cada nivel), `gancho`, `objetos`, `niveles`, `mejoras`, `rutas` (caminos y reto), `epocas` (edición y plaza del menú según la fecha), `despensa` (galletas), `cine`, `guion`, `guardado` (partida en curso); `locuras`, `ruleta` y `laboratorio` (habilidades locas); `riesgo`, `cosas`, `botin`, `efectos`, `remates`, `cuenta`, `marcas`, `travesuras` (y noches), `pactos` y `cuaderno` (Riesgo de Nieve); `personajes` (quién es cada uno y sus números) y `heroes/` (lo que hace cada uno: `heroe` es la base; `veneno`, el de Skup; `pinceles`, aros y gotas de todos)                                                                                                                                                                                                                                                                    |
| `src/estilos/` | `comic` (luz, material y pase de tebeo), `horas` (la luz de cada nivel y de cada mapa de nieve), `trazos` (láminas de tinta de cada material y cada suelo) y `pon`, que lo aplica                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/ui/`      | HTML de menús y CSS, `marcador` (el de Riesgo), `fichas` (las del cuaderno), `rotulos` (dónde cabe cada texto que flota), `escaparate` (el personaje en grande al elegirlo, y Cardo en el menú)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Aspecto en `docs/ESTILO-TEBEO.md`, diseño completo en `docs/DISENO-TECNICO.md`, los dos modos en `docs/MODOS.md`, fases en `docs/PLAN.md`.

## Reglas que no se rompen

1. **La mecánica no sabe cómo se dibuja.** Nada en `juego/`, `actores/` o `mundo/fisica.js` decide según el aspecto. Lo visual vive en `src/estilos/` y el CSS.
2. **Paso fijo.** La simulación avanza a 1/120 s en `Partida.paso`. Nada de reglas en `frame`: ahí solo se dibuja e interpola. Todo lo que se mueve se dibuja con `interpola` o `entrePasos`: si no, va a saltos con el tiempo lento.
3. **Dos relojes.** `dt` del mundo se frena con el tiempo lento; `Jugador.reloj` usa tiempo real. Lo que hace Cardo se multiplica por `JUG.lentoJug`.
4. **Azar con semilla** (`J.r`, `rng`) para todo lo que forme parte del nivel. `rnd`/`Math.random` solo para efectos. Misma semilla, mismo mapa: hay una prueba.
5. **Todo objetivo tiene que ser alcanzable.** Si tocas `generador.js` o `piezas.js`, ejecuta las pruebas: recorren los 15 niveles con 4 semillas.
6. **Nunca se queda uno sin forma de ganar.** Los bastones vuelven solos a los 9 s y los vigías caen de una patada a la torre. Mantén esa garantía con enemigos nuevos.
7. **Leer antes que lucir.** Siempre tienen que distinguirse jugador, enemigos, conos y proyectiles. Si no, se baja el efecto.
8. **El gancho tiene una sola regla:** lo ligero viene, a lo pesado va Cardo. Todo enemigo u objeto nuevo declara de qué lado está (`pesa` en `Gancho.busca`) y las flechas lo avisan antes de lanzar. La cuerda (`Soga`) es solo dibujo.
9. **A todo lo que está en alto se sube andando,** con `rampa`, `tarima` y `baranda` (`piezas.js`). El gancho puede acortar, nunca ser el único camino. Hay una prueba que sube la torre y cruza el convoy solo con la palanca, siguiendo la flecha.
10. **Repetir es inmediato.** Morir → R → jugando, sin pantallas de carga. En Riesgo la R solo vale después de caer.
11. **Los modos no se mezclan.** `J.rul` solo existe en historia y `J.rie`, solo en Riesgo. Lo de un modo va detrás de esa comprobación o en los ganchos de su misión.

## Aspecto

**Solo hay un aspecto: tebeo.** Antes de dibujar algo nuevo, lee `docs/ESTILO-TEBEO.md` y pasa su lista de comprobación. Onomatopeyas con `J.ono`, líneas de golpe con `J.impacto`, impactos de proyectil con `J.choque` y golpe de cámara con `J.tumbo`.

## Trampas conocidas

- **El prefijo de guardado sigue siendo `turbonavidad26-`** aunque el juego se llame TurboLeche. Cambiarlo borra las partidas de todo el mundo.
- **Los tonos van en el material** (`FS_COSA` y `matNieve`, en `materiales.js`) y se guardan tal como se ven. El pase no cambia el color: pone tinta, trama y efectos.
- **`gN` lleva cuatro cosas:** normal en x e y, trama en z e identidad en w. La z de la normal la saca `Nd`.
- **Un cuerpo es una malla con huesos** (`piel.js`): quien escriba un sombreador para él usa `GLSL_PIEL` (`enPiel()`), y para las piezas instanciadas de los que no la tienen (`SUELTOS`, en `rig.js`), `GLSL_TELA`: la última fila de su matriz no es 0, 0, 0, 1, lleva lo que se ha quedado atrás la ropa.
- **Los pesos de un vértice suman justo 255.** Los huesos llevan dentro el sitio en el mapa, y una milésima de menos son diez centímetros. Hay una prueba.
- **Lo que un nivel reserve por su cuenta en la gráfica** (texturas, búferes) se apunta en `w.sueltan` y tiene `fin()`: `Mundo.fin` lo llama.
- **Lo decorativo no gasta azar del nivel:** saca el suyo con `suerte(x, z)` (`acabado.js`). Una sola llamada de más a `J.r` o `w.r` cambia todos los mapas.
- **Lo estático se convierte en malla en `Mundo.funde`,** al final de `Partida.monta` y no en `cierra`: los cofres y los altares se colocan con el mapa ya cerrado, y a lo menudo no le puede caer uno encima. Lo que se levanta del suelo sin chocar (las aceras) se apunta en `w.aceras`.
- **Un objeto suelto que comparte forma lo dibuja `Juntos`** (`juntos.js`): su malla sigue en la escena, se mueve, se esconde y se quita como siempre, pero no está en ninguna capa (`layers`) y su matriz se calcula ahí. Para que se dibuje él, cámbiale el material o cuélgale algo. La sombra de lo fijo es otra malla (`sombraJunta`): las del mapa no llevan `castShadow`.
- **Un material, un tipo de malla.** Compartir material entre `InstancedMesh` y `Mesh` normales las dejó en negro. Objetos sueltos con `MAT.objeto`.
- **Geometría sin color de vértices sale negra.** Pásala por `pinta(geo, () => '#fff')` antes de meterla en una `Tanda`.
- **Dos destinos de color.** La escena se dibuja en color + normales. Todo `ShaderMaterial` propio dentro de la escena debe declarar y escribir `gN`: si es transparente, empieza con `SIN_N` y acaba con `gN=vec4(0.);`. Si falta, WebGL falla o salen basuras.
- **`pow` con base negativa da NaN** y el resplandor lo extiende en forma de anillo negro. `clamp` antes de `pow`.
- **Una tira fina en el lote `luz` sale negra:** el contorno de tinta se la come. Lo blanco y plano pegado al suelo (la espuma de la playa) va con `MAT.nieve`, que no lleva contorno contra él.
- **La rejilla de rutas va a metros** y da por cerrados huecos donde cabe Cardo. Sin ruta hasta él no llegan refuerzos: por eso `campo` sale de `Mundo.salida`, que también vale subido a un coche o a un tejado. Lo que busque camino desde Cardo usa `campo`, no `mapa` a pelo. Lo que no se sube andando (`PASO`, en `fisica.js`) cuenta como pared: con otra medida, los enemigos se quedaban empujando un murete.
- **Lo que solo es dibujo de un cuerpo va en `poses.js` y `peso.js`,** no en `posa`: las reglas leen `c.j` (a la cabeza, al ahorcar, al colgarse). Lo que se ve no es `c.j`: la última postura dibujada de quien se juega está en `c.visto`. Quien cambia `c.posa` trae su propia postura y no pasa por el andar de persona, salvo con `c.gente` (la Befana al bajar de la escoba) o `medio` en su ficha de `trajes-heroes.js` (solo las piernas). Lo que lleva suelto un cuerpo se cuelga de `c.jd`, las articulaciones que se están dibujando. Hay una prueba.
- **Un halo que no cambia se pide con `w.corona`:** van todos en una malla. `w.halo` es para el que se enciende, se apaga o se mueve.
- **Lo que no se mueve no calcula su matriz** (`quieta`, en `mundo.js`), y solo echa sombra lo que la tiene a la vista (`Mundo.sombrea`). Quien cambie `castShadow` a mano se pelea con eso, y quien mueva algo marcado como quieto tiene que borrarlo de `w.cajas`. En una tanda van delante los que se ven y detrás los que solo echan sombra (`copias`, en `juntos.js`): `count` cuenta los primeros.
- **Geometría compartida.** Lo que reutilizan varios niveles lleva `mesh.userData.comun = true`; si no, `Mundo.fin()` lo destruye.
- **Romper algo** = `w.saca(col)`; ponerlo a media partida, `w.rehaz(col)`. Los dos ponen al día solo sus casillas del mapa de rutas: rehacerlo entero (`w.cg = null`) da un tirón.
- **`CAJA`, `CIL` y `ESF` devuelven siempre la misma pieza** para las mismas medidas. Antes de girarla, moverla o pintarla, `.clone()`: hay una prueba.
- **Compilar es lo que más tarda al abrir el juego.** Todos los materiales del mundo salen de cuatro programas (`OBRA`, `FIGURA`, `MANTO` y `FIGURA` con `PIEL`, en `matG`): lo propio de cada uno va en uniforms, nunca en otro `define`. Hay una prueba.
- **Un sombreador largo cuesta aunque no se ejecute:** pasado cierto tamaño, la gráfica integrada va a la mitad. Una rama nueva en `OBRA` la paga media pantalla; mídela.
- **Compilar no es estrenar.** La gráfica acaba cada programa la primera vez que lo dibuja, y otra vez si cambian los datos de sus vértices: paraba hasta medio segundo. `estrena` (`render.js`) dibuja uno de cada durante la carga. Para verlo no basta con contar programas: hay que mirar el peor fotograma de un combate.
- **Nada se compila a media partida.** `render.calienta(escena, mas, listo)` prepara en segundo plano todo lo que hay en la escena, aunque esté oculto, y llama a `listo` al acabar. Hasta entonces no se dibuja. También pide ya los datos de cada programa (`getUniforms`): si no, el primer dibujo de cada uno para el juego unos 40 ms. Lo que se crea después con un material nuevo va también en `muestras()` (`materiales.js`), y los materiales se sueltan con `render.suelta`, no con `dispose`: así repetir no recompila.
- **Un colisionador con `inc` está inclinado:** su altura no es `y1` a secas, sino `tapa(c, lx, lz)` y `base(c, lz)` (`fisica.js`). `w.plats` son los suelos en alto y las rampas; `J.tramos`, solo los que hay que vaciar.
- **El color del suelo no está en su material:** lo pone el pase (`FX.suelo`), y cada mapa trae el suyo en `amb.suelo`. Lo propio de un mapa va en `w.amb`, nunca suelto en `UM` o `FX`: `ponEstilo` lo repone todo en cada nivel. Hay una prueba.
- **Muros altos cerca de cámara** se recortan alrededor de Cardo (`GLSL_CORTA`). Un material nuevo del escenario tiene que incluirlo (`matG` ya lo hace). Lo que no le llega a la rodilla no se recorta.
- **Los avisos rojos del suelo van opacos y marcados como luz** (`gN=vec4(.5,.5,1.,1.)`). Transparentes, el pase de tebeo los vuelve rosas o azules sobre la nieve.
- **Una habilidad loca se puede cortar a la mitad.** `quitaLoc` tiene que dejar a Cardo y a los guardias como estaban: hay una prueba para las ocho.
- **En las pruebas no se dibuja,** así que los cuerpos caídos no avanzan. Uno tumbado con `'boom'` o `'patada'` se queda en el aire derribando a quien pase: usa `'fuego'`.
- **Al añadir luces**, `w.luzP`, nunca `PointLight`: una de Three obliga a compilar todo otra vez. Van en una tabla de `LUCES` (16) y solo las que se ven. Cada una encarece todos los píxeles: pocas y puntuales. Farolas sin luz real: `farola(w, x, z, color, 0)`.
- **Lo que se golpea (`J.vivos`) recibe una vez por patada,** aunque la patada dure varios pasos. Si `golpe` devuelve `false`, no cuenta como acierto: ni frena ni sacude.
- **`project` da la vuelta a lo que queda detrás de la cámara** (`z > 1`). Para la flecha, `rumboEn`; lo demás, no se dibuja.
- **La silueta a través de paredes es de los que se dibujan antes de `Tropa.corta()`:** los vivos. Los caídos y los aliados van después. La de quien se juega sale también detrás de los enemigos y se pinta antes que él (`DELANTE`, en `materiales.js`): lo que sea suyo y se dibuje aparte puede salir rayado.
- **Lo que aparta un brazo del cuerpo (`roce.js`) no puede elegir entre dos salidas casi iguales:** temblaba hasta quien estaba quieto. Nada cambia de golpe, y entra y sale suavizado. Hay una prueba.
- **Las imágenes del pase se reservan enteras y se usa solo una parte.** Quien lea una lo hace con `lee(t, p, k)`, nunca con `texture` a secas: cogería lo que sobra. `re` es el tamaño que se dibuja, no el reservado.
- **Chrome en Windows no hace caso de `powerPreference`:** da la gráfica que diga el sistema. Para medir con la dedicada, `--force_high_performance_gpu`.
- **Lo que cambia en cada fotograma va por turnos** (`Turnos`, `Tanda`). Escribir en un búfer que la gráfica aún está leyendo para todo el juego hasta que acaba. Quien crea uno lo suelta con `fin()`.
- **`musica.js` solo lo importa `main.js`.** Pide un hilo y un módulo de sonido con rutas de Vite, y en Node no existen. El juego le habla por `MUS` (`ten`, `k`, `vivo`), en `audio.js`.
- **Las muestras de `sinte.js` se comparten.** El mismo golpe con las mismas medidas es la misma muestra: nadie la modifica después de recibirla.
- **Un aviso nuevo tiene que oírse con la música puesta:** llama a `aparta` en `audio.js`.
- **Todo daño de un objeto va por `Riesgo.sec`,** con quién lo ha hecho y la cadena. Por ahí pasa el tope de rebotes por paso; restar vida a mano se lo salta.
- **Un jefe que no es persona es un `Bulto`** (`bultos.js`): sus mallas se montan escondidas al empezar la etapa y él las mueve en `c.pon`. Si a ratos no le duele nada, `cubre()`; si algo pasa al recibir, `duele(d)`; si marca una franja en el suelo, `franja`.
- **Un enemigo, objeto o jefe nuevo lleva su ficha** en `ui/fichas.js`: hay una prueba.
- **Los efectos de sonido repetidos se recortan** (`JUNTOS` en `audio.js`): dos iguales a la vez como mucho. Cada uno crea sus nodos, y veinte a la vez se comían medio fotograma. Además se recortan las voces flojas a partir de unas 200 por segundo (`VOZ`): los golpes fuertes y lo que llama a `aparta` o a `sitio` siempre pasan. Lo que suena por cada enemigo o cada rebote va en `S`, no con `ton` suelto.
- **Un lienzo 2D pequeño lleva `willReadFrequently`.** Sin eso lo pinta la gráfica, y la primera vez que salía un icono se paraba unos 50 ms.
- **Los textos flotantes se reparten sin medirlos:** `LETRA` (`rotulos.js`) repite los tamaños del CSS. Si cambia uno, cambia el otro: hay una prueba.
- **A media partida no se mide la página** (`offsetWidth`, `getBoundingClientRect`): obliga a recolocarla entera. Una animación se reinicia con `getAnimations()`.
- **Lo que solo sale al final de la etapa se moldea al empezar** (`moldea` en `locuras.js`): trineo, puerta y la casa de Krampus.
- **Quien se juega es `J.per`** (`heroes/`): su disparo, su E, su Q y su marcador. `Partida` no pregunta nunca quién es. El golpe de cerca de todos pasa por `Partida.patea` y pega con `como` `'patada'`: así abre, paga, enciende y devuelve brasas con cualquiera. Hay una prueba.
- **Un golpe que no es limpio activa menos objetos:** `cad.a`, o `RIE.activa` si es un `como` de los de siempre.
- **Quien pueda llegar a media etapa tiene que estar en `def.vienen`:** si no, su cuerpo se hace en ese momento. Hay una prueba.
- **Una ventana nueva se hace con `hoja`** (`ui.js`), nunca con HTML suelto en `capa`: es lo que evita que se corte en pantallas bajas. Con `data-esc` en el botón que sale. Hay una prueba.
- **En el marcador se escribe con `pon`,** que no toca la página si el valor es el mismo.
- **Una gráfica integrada baja de marcha si va desahogada:** con menos puntos puede tardar lo mismo. Por eso `Ritmo.juzga` deshace lo que no ha servido, y por eso sus milisegundos sueltos no valen para comparar.
- **El rendimiento se mide con la gráfica real y en ventana,** no solo con el cálculo. La primera carga, con un perfil de navegador nuevo: el de siempre ya lo tiene todo compilado.

## Cómo se afina

- Movimiento, finta y tiempo lento: `JUG` en `jugador.js`
- Armas y patada: `COMBATE` en `partida.js`; cámara: `CAM`
- Gancho: `GANCHO` en `gancho.js`; objetos: `OBJETOS` y `Objetos` en `objetos.js`
- Habilidades locas: `LOCURAS` en `locuras.js`; ritmo de la ruleta: `RULETA` en `ruleta.js`
- Riesgo de Nieve: `RIE` y `DIFICIL` en `riesgo.js`; objetos: `BOTIN` en `botin.js` y `EFE` en `efectos.js` (cadenas, en `EFE.cadena`); enemigos propios: `REV` en `revoltosos.js`; aliados: `ALI` en `aliados.js`; cofres, altares, mostradores y caldero: `COSAS` y `OLLA` en `cosas.js`; jefes: `JEFES` y `ATA` en `jefes.js`, y `JZO` en `jefazos.js`; remates: `REMATE` en `remates.js`; cómo se dan cuenta los guardias: `RIE.vig`; ritmo de los bastones: `RIE.cad` y `RIE.vuelve`; élites: `RIE.elite` y `ELITE` en `riesgo.js`; travesuras y noches: `REG` en `travesuras.js`; pactos: `PAC` en `pactos.js`; mapas: `TEMAS` en `mapaRiesgo.js` y `mapas/`
- Personajes: `CHAPU` en `heroes/chapucero.js`, `SKUP` en `heroes/skup.js`, `VEN` en `heroes/veneno.js`, `CHUPON` en `heroes/chupon.js`, `TRAGA` en `heroes/tragaperras.js` y `OCAS` en `heroes/ocas.js`; vida y daño, `num` en `personajes.js`
- Vista, oído y puntería enemiga: `IA` en `enemigo.js`
- Cómo anda cada uno, `ANDAR`, y cómo lleva y descarga el arma, `PORTE`, en `poses.js`; encajar golpes y patada, `GOLPE` y `PATADA` en `peso.js`
- Música: notas, forma y volumen de cada pista en `canciones.js`; cuándo cambia de estado, `CABINA` en `cabina.js`; cuánto pesa frente a los efectos, `MEZCLA` en `audio.js`
- Ritmo de los diálogos: `LEE` en `cine.js`
- Krampus: `JEFE` en `krampus.js`; lo que dice por los altavoces: `VOCES` en `guion.js`
- Niveles, actos y diálogos: `NIVELES` en `niveles.js` (son 15: el final depende de `NIVELES.length`)
- Épocas del año: `EPOCAS` en `epocas.js`; cómo se viste la plaza del menú, `PLAZAS` en `generador.js`. Solo cambian el menú
- Dificultad por nivel: `nivel()` en `niveles.js`. En ningún otro sitio. La de Riesgo, `Riesgo.coef`

## Estilo de código y de texto

- Nombres cortos en español, como los que hay. Comentarios solo para lo que el código no dice.
- Textos del juego en español de España, frases cortas y secas. Cardo habla poco. Nada de mayúsculas sostenidas ni signos de exclamación de más.
- Personajes propios o de folclore de dominio público (Krampus, el Tió, la Befana). No uses personajes, música ni marcas de otros: los villancicos de la banda sonora son todos de dominio público.

## Probar a mano

`http://localhost:5173/?prueba` expone `window.__t` (partida, entrada, `cuadro(dt)`, `juega(nivel)`, `riesgo(dificultad, semilla)`, `cancion(clave)`) y enseña el contador de fotogramas. `?epoca=navidad` o `?epoca=normal` enseña el menú de esa época.
