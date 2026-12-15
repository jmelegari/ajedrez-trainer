# Ajedrez Trainer — Plan del proyecto

App para jugar al ajedrez contra un bot con dificultad ajustable, analizar las partidas
movimiento por movimiento y ganar puntos por las buenas jugadas.

---

## 1. ¿Es posible? Sí.

Todo lo difícil ya existe como software libre:

| Problema | Solución | Por qué |
|---|---|---|
| Reglas del ajedrez (movimientos legales, jaque, mate, tablas, enroque, al paso, coronación) | **chess.js** | Librería estándar, probada, gratuita |
| Tablero visual con arrastrar y soltar | **react-chessboard** | Tablero listo, personalizable |
| El bot (oponente) | **Stockfish** (versión WebAssembly) | El motor más fuerte del mundo, corre dentro del navegador, sin servidor y gratis |
| Análisis de jugadas | **Stockfish** también | Evalúa cada posición y dice cuál era la mejor jugada |

No hace falta servidor, base de datos externa ni cuenta en ningún lado: todo corre en tu
computadora, en el navegador.

---

## 2. Stack técnico propuesto

- **Vite + React + TypeScript** — app web moderna, rápida de desarrollar.
- **chess.js** — lógica del juego.
- **react-chessboard** — tablero.
- **stockfish (WASM)** — corriendo en un *Web Worker* para no congelar la pantalla.
- **Tailwind CSS** — estilos.
- **IndexedDB** (vía `idb` o `Dexie`) — guardar partidas, puntajes y progreso en tu compu.

Se usa con `npm run dev` y se abre en el navegador. Más adelante se puede publicar online
o empaquetar como app de escritorio (Tauri/Electron) si querés.

---

## 3. Funcionalidades

### 3.1 Jugar contra el bot
- Elegir color (blancas / negras / al azar).
- Mover arrastrando o haciendo clic.
- Resaltar último movimiento, jugadas legales, jaque.
- Reloj opcional (sin tiempo, 10+0, 5+3…).
- Botones: rendirse, ofrecer tablas, deshacer (opcional, penaliza puntaje), girar tablero.

### 3.2 Dificultad ajustable
Escala de **niveles 1 a 10** (o deslizador por ELO aproximado):

| Nivel | ELO aprox. | Cómo se logra |
|---|---|---|
| 1–3 | 400–800 | Stockfish mira varias jugadas candidatas a poca profundidad y elige al azar, favoreciendo las mejores; a veces juega una jugada cualquiera |
| 4–5 | 1000–1200 | `Skill Level` bajo de Stockfish + poco tiempo de pensamiento |
| 6–9 | 1400–2400 | `UCI_LimitStrength` + `UCI_Elo` (Stockfish limita su fuerza a un ELO) |
| 10 | máximo | Stockfish sin límites, 1 segundo por jugada |

Implementado en `src/engine/difficulty.ts` (los ELO son aproximados, para orientarse).

Extra: **modo adaptativo** — el bot sube o baja de nivel solo según tus resultados.

### 3.3 Análisis post-partida
Al terminar, Stockfish revisa cada posición de la partida:
- **Barra de evaluación** (quién va ganando y por cuánto).
- **Gráfico de ventaja** a lo largo de la partida (clic en un punto → salta a ese movimiento).
- Para cada jugada tuya: cuál era la mejor, cuánto perdiste ("pérdida en centipeones").
- **Clasificación de cada jugada**:

| Categoría | Criterio (pérdida de evaluación) |
|---|---|
| ⭐ Brillante | Mejor jugada + sacrificio de material que funciona |
| ✅ Mejor | Coincide con la jugada del motor |
| 👍 Buena | Pierde < 50 centipeones |
| ⚠️ Imprecisión | 50–100 |
| ❌ Error | 100–300 |
| 💀 Error grave | > 300, o deja escapar un mate / una victoria |

- **Precisión %** de la partida (cuánto se acercaron tus jugadas a las del motor).
- Navegar la partida hacia adelante/atrás y probar líneas alternativas ("¿qué pasaba si…?").
- Exportar/importar **PGN** (para analizar también partidas jugadas en otros lados).

### 3.4 Sistema de puntaje
Tres capas que se complementan:

**a) Puntos por jugada** (dentro de cada partida)
- Brillante +50 · Mejor +20 · Excelente +15 · Buena +10 · Imprecisión 0 · Error −10 · Error grave −25
- **Rachas**: desde la 3.ª jugada buena seguida (Brillante/Mejor/Excelente/Buena), cada una vale ×1.5.
- Bonus por dificultad: los puntos ganados se multiplican por 0.5 + 0.15 × nivel (nivel 1 ×0.65, nivel 10 ×2). Cuenta el nivel más bajo usado en la partida.
- Bonus por resultado: ganar +100, tablas +40 (también escalado por nivel).
- Cada "Deshacer" resta 20 puntos. Una partida terminada contra el bot ya no se puede deshacer.

**b) Tu rating personal (ELO)**
- Empieza en 800. Sube o baja con cada partida según el resultado y el nivel del bot (fórmula Elo, K = 40 las primeras 10 partidas, después 24).
- Es la medida "real" de tu progreso.

**c) Logros / medallas**
- "Primer mate", "Partida sin errores graves", "Ganarle al nivel 5", "10 partidas seguidas
  con precisión > 80 %", etc.

### 3.5 Progreso e historial
- Lista de partidas jugadas (fecha, nivel, resultado, precisión, puntos).
- Gráfico de tu ELO y precisión en el tiempo.
- Estadísticas: aperturas que más jugás, en qué fase de la partida cometés más errores
  (apertura / medio juego / final).

### 3.6 (Futuro) Entrenamiento con tus propios errores
- La app guarda las posiciones donde cometiste errores graves y te las vuelve a presentar
  como **ejercicios**: "encontrá la mejor jugada". Es la forma más efectiva de mejorar.

---

## 4. Estructura de carpetas (prevista)

```
ajedrez-trainer/
├── PLAN.md
├── package.json
├── public/
│   └── stockfish/          # archivos WASM del motor
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── engine/             # comunicación con Stockfish (Web Worker, UCI)
    │   ├── stockfish.ts
    │   └── difficulty.ts
    ├── game/               # estado de la partida (chess.js), reloj
    ├── analysis/           # análisis, clasificación de jugadas, precisión
    ├── scoring/            # puntos, rachas, ELO, logros
    ├── storage/            # IndexedDB: partidas y progreso
    ├── components/         # Tablero, barra de evaluación, gráfico, lista de jugadas
    └── pages/              # Jugar, Análisis, Historial/Progreso
```

---

## 5. Fases de desarrollo

Cada fase termina en algo que se puede usar y probar.

| Fase | Objetivo | Resultado |
|---|---|---|
| ✅ **0. Setup** | Crear proyecto Vite + React + TS, instalar librerías | App vacía corriendo en el navegador |
| ✅ **1. Tablero jugable** | Tablero + chess.js, jugar ambos lados a mano | Se puede jugar una partida completa con reglas correctas |
| ✅ **2. Bot** | Integrar Stockfish en Web Worker + selector de nivel 1–10 | Jugás contra el bot y podés cambiar la dificultad |
| ✅ **3. Análisis** | Analizar partida terminada: evaluación, mejor jugada, clasificación, precisión, gráfico | Pantalla de análisis completa |
| ✅ **4. Puntaje** | Puntos por jugada, rachas, ELO personal | Ves tus puntos al final de cada partida |
| ✅ **5. Historial y progreso** | Guardar partidas, estadísticas, gráficos, logros | Seguís tu evolución en el tiempo |
| **6. Extras** | Ejercicios con tus errores, modo adaptativo, reloj, PGN, temas visuales | App de entrenamiento completa |

**Orden recomendado:** 0 → 1 → 2 (ya podés jugar) → 3 (ya podés aprender) → 4 → 5 → 6.

---

## 6. Lo que necesitás tener instalado

- **Node.js** (v20 o superior) — para correr el proyecto.
- Un navegador moderno (Chrome, Safari, Firefox).
- Nada más: todas las librerías se instalan con `npm install`.

---

## 7. Decisiones abiertas

- [ ] ¿Solo para vos en tu compu, o también publicarla online (por ejemplo en Netlify) para
      usarla desde el celular?
- [ ] ¿Reloj desde el principio o solo partidas sin tiempo?
- [ ] ¿Permitir "deshacer" jugadas? (sugerencia: sí, pero resta puntos)
- [ ] Estilo visual: clásico (madera), moderno/minimalista, oscuro…
