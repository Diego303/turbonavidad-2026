# TurboNavidad 2026

Roguelike de acción y sigilo en 3D para el navegador. Un duende mercenario jubilado contra Krampus: 15 niveles cortos, todo a un golpe, un gancho de cuerda y tres segundos de tiempo lento para salir de los líos.

![El gancho de cuerda trae a un guardia](docs/gancho.jpg)

El aspecto es el de un tebeo impreso: [guía de estilo](docs/ESTILO-TEBEO.md).

## Jugar en local

```bash
pnpm install
pnpm dev
```

## Controles

| Tecla            | Acción                                                                              |
| ---------------- | ----------------------------------------------------------------------------------- |
| WASD             | Moverte                                                                             |
| Ratón            | Apuntar                                                                             |
| Clic             | Lanzar bastón, o disparar el arma que lleves                                        |
| E                | Gancho. Lo que pesa menos que tú viene; a lo que pesa más, vas tú                   |
| C                | Usar el objeto que lleves                                                           |
| Clic derecho o F | Patada. Devuelve brasas, abre jaulas, lanza cajas de petardos, tira torres          |
| Espacio          | Finta. Atraviesas los disparos                                                      |
| Q o rueda        | Tiempo lento, 3 segundos. Se corta con la misma tecla y se recarga; cada baja ayuda |
| Mayús            | Agacharte                                                                           |
| R                | Repetir al momento                                                                  |
| Esc, M           | Pausa, sonido                                                                       |

También con mando y en móvil.

## Ramas

`develop` para trabajar; `main` publica en GitHub Pages con cada push. Primera vez: _Settings → Pages → Source: GitHub Actions_.

```bash
pnpm verifica                      # formato, pruebas y compilación
git switch main && git merge --no-ff develop && git push
git switch develop
```

Más en [`docs/PLAN.md`](docs/PLAN.md), [`docs/DISENO-TECNICO.md`](docs/DISENO-TECNICO.md) y [`docs/ESTILO-TEBEO.md`](docs/ESTILO-TEBEO.md).
