# TurboLeche

Roguelike de acción y sigilo en 3D para el navegador. Un duende mercenario jubilado contra Krampus: 15 niveles cortos, todo a un golpe, un gancho de cuerda y tres segundos de tiempo lento para salir de los líos.

- **Modo historia:** la campaña. Cada 15 segundos toca una habilidad loca distinta durante 10: hacer una conga, quitar la gravedad, soltar una estampida de renos.
- **Riesgo de Nieve:** partida larga con vida, 40 objetos que se acumulan y diez jefes. Cuatro personajes que se juegan distinto y once mapas, de un pueblo nevado a la Luna. Cuanto más tardas, más difícil. Se gana al volver a casa, con ocho noches y ocho travesuras para complicarlo.
- **Baúl:** la despensa, el cuaderno con todo lo que has visto y el laboratorio, para probar las habilidades sueltas.

Reglas y números de los dos modos: [`docs/MODOS.md`](docs/MODOS.md). Personajes y mapas: [`docs/PERSONAJES.md`](docs/PERSONAJES.md).

![El gancho de cuerda trae a un guardia](docs/gancho.jpg)

El aspecto es el de un tebeo impreso: [guía de estilo](docs/ESTILO-TEBEO.md).

## Jugar en local

```bash
pnpm install
pnpm dev
```

## Controles

| Diestro          | Zurdo            | Acción                                                                              |
| ---------------- | ---------------- | ----------------------------------------------------------------------------------- |
| WASD             | IJKL             | Moverte                                                                             |
| Ratón            | Ratón            | Apuntar                                                                             |
| Clic             | Clic             | Lanzar bastón, o disparar el arma que lleves                                        |
| E                | U                | Gancho. Lo que pesa menos que tú viene; a lo que pesa más, vas tú                   |
| C                | B                | Usar el objeto que lleves                                                           |
| Clic derecho o F | Clic derecho o H | Patada. Devuelve brasas, abre jaulas, lanza cajas de petardos, tira torres          |
| X                | N                | Usar la habilidad loca que toque                                                    |
| Espacio          | Espacio          | Finta. Atraviesas los disparos                                                      |
| Q o rueda        | O o rueda        | Tiempo lento, 3 segundos. Se corta con la misma tecla y se recarga; cada baja ayuda |
| Mayús            | Mayús derecho    | Agacharte                                                                           |
| R                | Y                | Repetir al momento. En Riesgo de Nieve, solo después de caer                        |
| Esc, M           | Esc, M           | Pausa, sonido                                                                       |

La mano se elige en _Ajustes_, desde el título o la pausa. Ahí mismo se cambian las teclas una a una y se dan la vuelta los botones del ratón.

La tabla es la de Cardo. En Riesgo de Nieve, con los demás cambian el clic, la patada, la E y la Q: lo explica la pantalla de elegir personaje.

También con mando y en móvil.

## Ramas

`develop` para trabajar; `main` publica en GitHub Pages con cada push. Primera vez: _Settings → Pages → Source: GitHub Actions_.

```bash
pnpm verifica                      # formato, pruebas y compilación
git switch main && git merge --no-ff develop && git push
git switch develop
```

Más en [`docs/PLAN.md`](docs/PLAN.md), [`docs/DISENO-TECNICO.md`](docs/DISENO-TECNICO.md), [`docs/MODOS.md`](docs/MODOS.md) y [`docs/ESTILO-TEBEO.md`](docs/ESTILO-TEBEO.md).
