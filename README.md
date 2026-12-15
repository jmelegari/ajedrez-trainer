# Ajedrez Trainer

App para jugar al ajedrez contra un bot, analizar las partidas y sumar puntos por buenas jugadas.
El plan completo está en [PLAN.md](PLAN.md).

**Jugala online:** https://jmelegari.github.io/ajedrez-trainer/

## Publicación

Cada cambio que se sube a la rama `main` se publica solo en GitHub Pages
(ver [.github/workflows/deploy.yml](.github/workflows/deploy.yml)). Tarda uno o dos minutos.

## Cómo correrla

```bash
npm install     # solo la primera vez
npm run dev
```

Después abrí http://localhost:5173 en el navegador.

## Atajos de teclado

- `←` / `→`: jugada anterior / siguiente
- `Inicio` / `Fin`: posición inicial / posición actual
- `F`: girar el tablero

## Licencias

El motor de ajedrez es [Stockfish](https://github.com/official-stockfish/Stockfish) 19, en su versión web
[stockfish.js](https://github.com/nmrugg/stockfish.js), software libre bajo licencia GPL-3.0.
`npm install` copia el motor y su licencia a `public/stockfish/`.
