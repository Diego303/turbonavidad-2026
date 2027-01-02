# Plan de implementación

Qué está hecho, qué falta y en qué orden. El qué y el porqué de cada cosa están en [`DISENO-TECNICO.md`](DISENO-TECNICO.md).

## Estado

- [x] Motor: paso fijo, colisiones, caídas, partículas y sonido sintetizado
- [x] Bastón, patada, finta, sigilo y tiempo lento de 3 s
- [x] Gancho de cuerda con regla de pesos
- [x] 4 objetos y 24 mejoras
- [x] 8 tipos de enemigo y 15 misiones
- [x] Campaña de 15 niveles en 4 actos, con historia y dificultad creciente
- [x] Aspecto de tebeo
- [ ] Segunda vuelta del pulido visual, a medias: hechos la fluidez, los cuerpos y la animación; faltan mapas y efectos. Por dónde seguir, en [`PULIDO-VISUAL.md`](PULIDO-VISUAL.md)
- [x] Teclado y ratón, mando y táctil
- [x] Pruebas automáticas y despliegue a GitHub Pages
- [ ] Probado por personas y medido en equipos reales
- [x] Misión propia en cada nivel
- [x] Krampus
- [x] Final
- [x] Ruleta de habilidades locas en la historia y laboratorio para probarlas
- [x] Riesgo de Nieve: partida larga, con vida, 40 objetos, diez jefes y tres dificultades
- [x] Repaso completo, anterior a la ruleta: un bot que juega con los controles, sin trampas, gana los 15 niveles. En el navegador se ha recorrido el paso de un nivel a otro hasta los créditos, por tramos y dando cada nivel por ganado

## Fase 0. Ponerlo en línea

1. Crea en GitHub el repositorio vacío `turbonavidad-2026`, público (en cuentas gratuitas, Pages lo exige).
2. En la carpeta del proyecto, que ya trae las ramas `main` y `develop`:
   ```bash
   git remote add origin git@github.com:TU_USUARIO/turbonavidad-2026.git
   git push -u origin main develop
   ```
3. En _Settings → Pages → Build and deployment_, elige _Source: GitHub Actions_. Deja `main` como rama por defecto: el entorno `github-pages` solo admite despliegues desde ella.
4. Si el primer despliegue falló porque Pages aún no estaba activo, relánzalo en _Actions → Producción → Run workflow_.

**Hecho cuando** `https://TU_USUARIO.github.io/turbonavidad-2026/` carga el juego.

## Fase 1. Afinar el tacto

Antes de añadir nada. Es la fase que decide si el juego es bueno.

- [x] Medir fotogramas por segundo en un portátil con gráfica integrada: 60 o más jugando (apartado 17 del diseño)
- [ ] Medirlos en un sobremesa y en un móvil
- [ ] Sesión con 3 a 5 personas, sin explicarles nada. Apuntar dónde caen, si usan Q y E, y si patean cosas
- [ ] Mirar sobre todo a Krampus: es lo más duro con diferencia. A un bot con reflejos de persona le cuesta entre 1 y más de 15 intentos
- [ ] Ajustar `JUG`, `COMBATE`, `GANCHO` e `IA` con lo observado
- [x] Botón de agacharse en el móvil y pausa con el mando
- [x] Guardar la partida en curso para seguir otro día
- [x] Contador de fotogramas con `?prueba`, para poder medir

**Hecho cuando** va a 60 fps en el equipo de referencia y quien prueba usa el gancho y el tiempo lento sin que se lo digan.

## Fase 2. Que cada partida sea distinta

- [x] Mejoras con contrapartida: más de una cosa a cambio de menos de otra
- [x] Combinaciones que se noten, por ejemplo cinturón de plomo con botas de herrero
- [x] Elegir entre dos caminos al nivel siguiente, con premio distinto
- [x] Galletas: moneda permanente para desbloquear objetos iniciales y gorros
- [x] Reto diario con la semilla de la fecha

**Hecho cuando** dos partidas seguidas piden jugar de otra manera.

## Fase 3. Los 15 niveles con su propia misión

Cada misión es una entrada de `MISION` en `misiones.js`; si pide un mapa a mano, va en `mundo/planos.js`. Hechas todas las tandas:

| Tanda | Niveles                                        | Qué hay que construir                                                       | Se reutiliza                  |
| ----- | ---------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------- |
| A     | 3 Vecinos, 9 Cazador                           | Oleadas con entradas marcadas y una casa con aguante                        | Sirve para el jefe            |
| B     | 4 Correo perdido, 11 Pueblo sin luces          | Objetivos que se cogen o encienden, con cuenta atrás visible                | Variantes de las jaulas       |
| C     | 6 Pan de jengibre, 12 Ventisca                 | Visión reducida: luz solo alrededor de Cardo y ruidos dibujados en pantalla | Una sola técnica para los dos |
| D     | 5 La aduana, 7 El afinador                     | Dos formas de ganar; enemigo que hay que traer vivo con el gancho           | Estados nuevos de `Malo`      |
| E     | 8 Quién habla, 10 Lo que se llevó, 14 La jaula | Escenarios a mano: torre, cámara del reloj y montaña                        | Nueva cuadrícula fija         |
| F     | 13 El convoy                                   | Escenario que se mueve; pasar de camión en camión                           | Lo más caro: al final         |

**Hecho cuando** ningún nivel se confunde con otro si te quitan el título.

## Fase 4. Krampus y el final

- [x] **Krampus**, nivel 15, en tres fases y una mecánica en cada una:
  1. Lanza carbón ardiendo: devolverlo a patadas
  2. Se blinda: traer el escenario contra él con el gancho y los petardos
  3. Roba el tiempo lento: hay que ganárselo con esquivas justas
- [x] Aparece antes: su sombra en el 9 y su voz sobre el escenario desde el 8
- [x] 3 enemigos nuevos, uno por acto desde el segundo: escudo, cencerro y perro de nieve
- [x] Escena final y créditos

**Hecho cuando** se puede empezar, acabar y entender la historia sin leer nada fuera del juego.

## Ampliación. Dos modos

Reglas y números en [`MODOS.md`](MODOS.md).

- [x] Ocho habilidades locas con la X, y el laboratorio con trece mecánicas
- [x] Ruleta en la historia: 10 s con habilidad y 5 sin ella. Gancho a 0,65 s
- [x] Riesgo de Nieve: mapas, vida, director, jefes, baliza y tótems, objetos y tienda
- [x] Menú de dos modos, pausa con inventario y marca por dificultad
- [ ] Jugar Riesgo con personas y ajustar la curva: `RIE` y `DIFICIL`
- [ ] Ver si la ruleta hace demasiado fácil algún nivel de la historia
- [x] Medir fotogramas en Riesgo con hasta 27 enemigos vivos: unos 60 en gráfica integrada
- [ ] Medirlos en una partida larga de Riesgo
- [x] Banda sonora: seis villancicos en techno duro, al azar en los dos modos y al paso de la partida
- [ ] Escucharla jugando y ajustar volúmenes: `MEZCLA` en `audio.js` y los decibelios de cada pista en `canciones.js`

**Hecho cuando** quien prueba Riesgo quiere otra partida al caer.

## Ampliación. Riesgo de Nieve, más hondo

Cinco tandas, un commit cada una. Cada tanda se mide contra `592c422` antes de cerrarla.

- [x] **1.** Cadenas de objetos, altar de la montaña, seis enemigos más y quién ha hecho el daño
- [x] **2.** 40 objetos, caldero, tienda fuera del tiempo y pantalla despejada
- [x] **3.** Seis jefes más, Krampus que roba objetos y cuatro élites más
- [x] **4.** Cuaderno, travesuras, ocho noches y un final
- [x] **5.** Pactos con Krampus en la tienda
- [x] Repaso de fluidez de todo lo nuevo: va igual que antes en una etapa normal y algo mejor en una cargada

**Repaso con lo que dijo quien la jugó.** Trece puntos, medidos contra `b59e059` con 16 partidas automáticas antes y después:

- [x] Bastón más flojo y con su propio ritmo; brazo y disparo van a la vez
- [x] Menos galletas y menos vida gratis; subir de nivel ya no cura; la hucha va por suerte
- [x] Guardias que se enteran por cercanía y avisan al primer golpe, sin conos
- [x] Remates con premio y racha, y su sección en el cuaderno
- [x] Aviso al salir de la cúpula, flecha que ya no señala al revés, siluetas solo de los vivos y marcador con fondo
- [x] El Tren: la patada le da una vez y los vagones no se atraviesan
- [x] Repaso de textos de Riesgo
- [ ] Volver a jugarla con personas

### Un juego para todo el año

- [x] Nombre nuevo, TurboLeche, sin perder lo guardado
- [x] Ediciones por época: etiqueta con el año y plaza propia en el menú. De momento, Navidad y la normal
- [x] Menú con cinco botones y un baúl para lo demás; ventanas que nunca se cortan
- [x] A la torre y al convoy se sube andando, con rampas y pasarelas en vez de argollas
- [x] Cuatro personajes para Riesgo de Nieve, abiertos desde el principio
- [ ] Que se desbloqueen en la historia, y que se pueda jugar con ellos allí
- [x] Seis mapas más para Riesgo de Nieve
- [ ] Usar alguno de los mapas nuevos en la historia
- [ ] Más épocas, empezando por Halloween

Ideas apuntadas, sin fecha: altar de sangre, jefe que da a elegir, las cinco habilidades del laboratorio en Riesgo, imprenta, trapero, retos que desbloquean, guardar entre etapas, riesgo del día, ayudantes que se compran, etapas con sorpresa, la plaza (oleadas) y otro personaje.

### Personajes y mapas

Cada personaje de Riesgo de Nieve tiene su disparo, su golpe de cerca, su E y su Q. Lo demás (finta, X y objetos) es de todos.

**Por dónde seguir:** [`PERSONAJES.md`](PERSONAJES.md) tiene el diseño completo de lo que falta, la receta para un personaje o un mapa nuevos y los flecos de Skup. Está todo hecho menos probarlo con mando y en un móvil de verdad.

- [x] Base: datos en `personajes.js`, reglas en `heroes/`, cuerpo en `trajes-heroes.js`
- [x] Elegir historia en el Modo historia y personaje en Riesgo de Nieve
- [x] Cardo: Chapuza en la Q, y el tiempo lento pasa a la X
- [x] Skup, el sapo de los venenos
- [x] Flecos de Skup: aros grandes pegados al suelo, rótulo del croac a un lado y zarpazo más visible
- [x] Lord Chupón, el que vive de la sangre
- [x] Tragaperras, el de las monedas
- [x] El cabr*n de las ocas, el que no pega: manda
- [x] Seis mapas para las etapas de Riesgo: tanques, castillo, Luna, ciudad, vaquería y playa
- [x] Balance de los cinco con un jugador automático, fichas en el cuaderno y repaso de documentos
- [x] Tragaperras y Skup, reajustados: las monedas botan hacia él y el veneno pega más
- [x] Los enemigos rodean los muretes en vez de quedarse empujándolos
- [x] Fps en ventana real con los cinco, después de los cambios
- [x] Subirse a un coche, un tanque o un tejado ya no deja a los enemigos sin venir
- [ ] Probar los personajes nuevos con mando y en un móvil de verdad

## Fase 5. Lanzamiento

- [x] Aprendizaje con carteles en la nieve: cuatro en el nivel 1, dos en el 2 y uno en el 3
- [x] Personajes modelados de nuevo, impacto de los proyectiles donde chocan y golpe de cámara cuerpo a cuerpo
- [x] Teclas configurables, modo para zurdos, conos con trama para daltonismo y opción de dos golpes
- [x] Un solo aspecto: tebeo. Los otros seis se borraron (están en el historial, hasta `fb70fdb`)
- [x] Imagen para compartir (`public/compartir.jpg`) y textos de la ficha ([`FICHA.md`](FICHA.md))
- [ ] Poner la dirección completa en `og:image` de `index.html` cuando se sepa la definitiva: casi ninguna red admite rutas relativas
- [ ] Subir la ficha a itch.io (vale la misma carpeta `dist`)
- [x] Descarga inicial por debajo de 1 MB comprimido: unos 0,4 MB en la primera pantalla

**Hecho cuando** alguien que no conoces llega al nivel 5 en su móvil o portátil.

## Trabajo diario

```bash
git switch develop
# cambios
pnpm verifica
git commit -am "feat: lo que sea" && git push      # GitHub comprueba, no publica

# para publicar
git switch main && git merge --no-ff develop
git tag v0.3.0 && git push --tags origin main     # se despliega solo
git switch develop
```

Si algo sale mal en producción: `git revert -m 1 <fusión>` en `main` y push. Vuelve la versión anterior en cuanto acaba el despliegue.

## Riesgos

| Riesgo                           | Qué hacer                                                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Va lento en gráficas integradas  | La imagen se ajusta sola y sin tirones, hay una calidad Ligera y Ajustes explica cómo usar la dedicada. Si no basta: sombras a 1024 |
| Demasiados verbos para empezar   | Presentarlos de uno en uno: nivel 1 patada y gancho, 2 tiempo lento, 3 objetos                                                      |
| El gancho lo resuelve todo       | Subir la recarga antes que bajar el alcance. El escudo y el bruto lo limitan                                                        |
| Los pueblos se sienten repetidos | La tanda E da tres escenarios a mano; después, celdas nuevas antes que reglas nuevas                                                |
