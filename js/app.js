const $ = (s) => document.querySelector(s);
const PUZZLES = [
  {
    id: "friend",
    name: "Mi amigo",
    src: "assets/puzzles/friend.png",
    alt: "Foto del amigo",
    ratio: 0.8453,
  },
  {
    id: "cat-quiet",
    name: "Gato misterioso",
    src: "assets/puzzles/cat-quiet.png",
    alt: "Gato con una mano amarilla",
    ratio: 0.8005,
  },
  {
    id: "cat-silly",
    name: "Gato divertido",
    src: "assets/puzzles/cat-silly.png",
    alt: "Gato haciendo una mueca",
    ratio: 1.4237,
  },
];
let puzzleState = {
  activeId: PUZZLES[0].id,
  placed: { friend: [], "cat-quiet": [], "cat-silly": [] },
  pending: null,
  status: "",
};
let jigsawDrag = null;
      let xp = 0,
        best = 0,
        cur = "learn",
        stats = { attempts: 0, correct: 0 },
        g = { id: 0 };
      try {
        xp = +localStorage.getItem("xp") || 0;
        best = +localStorage.getItem("best") || 0;
        const savedStats = JSON.parse(localStorage.getItem("stats") || "null");
        if (
          savedStats &&
          Number.isFinite(savedStats.attempts) &&
          Number.isFinite(savedStats.correct) &&
          savedStats.attempts >= 0 &&
          savedStats.correct >= 0 &&
          savedStats.correct <= savedStats.attempts
        ) {
          stats = savedStats;
        }
        const savedPuzzle = JSON.parse(
          localStorage.getItem("jigsawProgress") || "null",
        );
        if (savedPuzzle && typeof savedPuzzle === "object") {
          if (PUZZLES.some((puzzle) => puzzle.id === savedPuzzle.activeId))
            puzzleState.activeId = savedPuzzle.activeId;
          PUZZLES.forEach((puzzle) => {
            const pieces = savedPuzzle.placed?.[puzzle.id];
            if (Array.isArray(pieces)) {
              puzzleState.placed[puzzle.id] = [
                ...new Set(
                  pieces.filter(
                    (piece) =>
                      Number.isInteger(piece) && piece >= 0 && piece < 4,
                  ),
                ),
              ];
            }
          });
          const pending = savedPuzzle.pending;
          if (
            pending &&
            PUZZLES.some((puzzle) => puzzle.id === pending.puzzleId) &&
            Number.isInteger(pending.piece) &&
            pending.piece >= 0 &&
            pending.piece < 4 &&
            !puzzleState.placed[pending.puzzleId].includes(pending.piece)
          ) {
            puzzleState.pending = pending;
            puzzleState.activeId = pending.puzzleId;
          }
        }
      } catch (e) {}
      const save = () => {
        try {
          localStorage.setItem("xp", xp);
          localStorage.setItem("best", best);
          localStorage.setItem("stats", JSON.stringify(stats));
          localStorage.setItem("jigsawProgress", JSON.stringify(puzzleState));
        } catch (e) {}
      };
      const lvl = () => 1 + Math.floor(xp / 40);
      const xpb = () => {
        $("#lv").textContent = "Nivel " + lvl() + " · " + xp + " XP";
        $("#xb").style.width = ((xp % 40) / 40) * 100 + "%";
      };
      const addXP = (n) => {
        xp += n;
        save();
        xpb();
      };
      const recordAttempt = (correct) => {
        stats.attempts++;
        if (correct) stats.correct++;
        save();
      };
      const m = (v) => (v < 0 ? "−" + -v : "" + v);
      const pv = (v) =>
        parseFloat(String(v).replace("−", "-").replace(",", "."));
      function term(k, v, f) {
        if (!k) return "";
        const a = Math.abs(k),
          c = (a === 1 ? "" : a) + v;
        return f ? (k < 0 ? "−" : "") + c : (k < 0 ? " − " : " + ") + c;
      }
      const eq = (a, b, c) => {
        let s = term(a, "x", 1);
        s += term(b, "y", !s);
        return (s || "0") + " = " + m(c);
      };
      const R = (k) => {
        let n = 0;
        while (!n) n = Math.floor(Math.random() * (2 * k + 1)) - k;
        return n;
      };
      function gen(lv) {
        const k = lv < 2 ? 3 : lv < 4 ? 5 : 7;
        for (;;) {
          const x = R(8),
            y = R(8);
          let a1 = R(k),
            b1 = R(k),
            a2 = R(k),
            b2 = R(k);
          if (lv < 2) a1 = 1;
          if (a1 * b2 - a2 * b1 === 0) continue;
          return {
            x,
            y,
            a1,
            b1,
            c1: a1 * x + b1 * y,
            a2,
            b2,
            c2: a2 * x + b2 * y,
          };
        }
      }
      function steps(S) {
        const { a1, b1, c1, a2, b2, c2 } = S,
          D = a1 * b2 - a2 * b1;
        return [
          `Elimina y: multiplica (1) por ${m(b2)} y (2) por ${m(b1)} → ${eq(a1 * b2, b1 * b2, c1 * b2)} ; ${eq(a2 * b1, b2 * b1, c2 * b1)}`,
          `Resta (1) − (2): ${term(D, "x", 1)} = ${m(c1 * b2 - c2 * b1)}`,
          `Despeja: x = ${m(S.x)}`,
          `Sustituye x en (1) y despeja: y = ${m(S.y)}. Comprueba en (2).`,
        ];
      }
      function graph(S) {
        const P = (x, y) => `${120 + 12 * x},${120 - 12 * y}`;
        let h =
          '<svg viewBox="0 0 240 240" class="gr" role="img" aria-label="Gráfica de las dos rectas"><path d="M0 120H240M120 0V240" stroke="var(--mut)"/>';
        for (let i = -9; i <= 9; i++)
          if (i)
            h += `<path d="M${120 + 12 * i} 0V240M0 ${120 + 12 * i}H240" stroke="var(--bd)" stroke-width=".5"/>`;
        [
          [S.a1, S.b1, S.c1, "var(--ac)"],
          [S.a2, S.b2, S.c2, "var(--bad)"],
        ].forEach(([a, b, c, col]) => {
          const p = b
            ? [-10, 10].map((x) => P(x, (c - a * x) / b))
            : [P(c / a, -10), P(c / a, 10)];
          h += `<polyline points="${p.join(" ")}" stroke="${col}" stroke-width="2" fill="none"/>`;
        });
        return (
          h +
          `<circle cx="${120 + 12 * S.x}" cy="${120 - 12 * S.y}" r="4.5" fill="var(--ok)"/></svg><div class="tip">Las rectas se cruzan en (${m(S.x)}, ${m(S.y)}): esa es la solución.</div>`
        );
      }
      function go(t) {
        clearInterval(g.id);
        cur = t;
        document
          .querySelectorAll("nav button")
          .forEach((b) => b.classList.toggle("on", b.dataset.t === t));
        ({
          learn: rL,
          prac: newP,
          game: rG0,
          puzzle: rPuzzle,
          prob: () => {
            pb.i = 0;
            rB();
          },
          stats: rStats,
        })[t]();
        xpb();
      }

      /* APRENDE */
      const MT = {
        red: "Reducción",
        sus: "Sustitución",
        igu: "Igualación",
        gra: "Gráfico",
      };
      const MS = {
        red: [
          "Multiplica (2) por 3 para igualar los coeficientes de y: 12x − 3y = 15",
          "Suma esa ecuación con (1): 14x + 0y = 28 → 14x = 28",
          "Despeja: x = 28 ÷ 14 = 2",
          "Sustituye x = 2 en (1): 4 + 3y = 13 → 3y = 9 → y = 3",
          "Comprueba: 2(2) + 3(3) = 13 ✔ y 4(2) − 3 = 5 ✔",
        ],
        sus: [
          "Despeja y en (2): y = 4x − 5",
          "Sustituye en (1): 2x + 3(4x − 5) = 13",
          "Resuelve: 2x + 12x − 15 = 13 → 14x = 28 → x = 2",
          "Con x = 2: y = 4(2) − 5 = 3",
          "Comprueba en las dos ecuaciones ✔",
        ],
        igu: [
          "Despeja x en ambas: de (1) x = (13 − 3y)/2 y de (2) x = (5 + y)/4",
          "Iguala los dos resultados: (13 − 3y)/2 = (5 + y)/4",
          "Multiplica por 4: 2(13 − 3y) = 5 + y → 26 − 6y = 5 + y",
          "Resuelve: 21 = 7y → y = 3",
          "Sustituye: x = (5 + 3)/4 = 2. Comprueba ✔",
        ],
        gra: [
          "Despeja y: (1) y = (13 − 2x)/3 y (2) y = 4x − 5",
          "Tabula dos puntos por recta: (2, 3) y (5, 1) para (1); (1, −1) y (2, 3) para (2)",
          "Traza ambas rectas en el plano",
          "Se cruzan en (2, 3): x = 2, y = 3",
        ],
      };
      let L = { k: "red", n: 1 };
      function rL() {
        const S0 = { a1: 2, b1: 3, c1: 13, a2: 4, b2: -1, c2: 5, x: 2, y: 3 },
          st = MS[L.k];
        $("#app").innerHTML =
          `<div class="card"><h2>Ejemplo guiado</h2><div class="eqs">(1) 2x + 3y = 13<br>(2) 4x − y = 5</div>
<div class="row">${Object.keys(MT)
            .map(
              (k) =>
                `<button class="${k === L.k ? "" : "s"}" onclick="L={k:'${k}',n:1};rL()">${MT[k]}</button>`,
            )
            .join("")}</div>
${st
  .slice(0, L.n)
  .map((t, i) => `<div class="step"><b>Paso ${i + 1}.</b> ${t}</div>`)
  .join("")}
<div class="row"><button onclick="L.n=L.n<${st.length}?L.n+1:1;rL()">${L.n < st.length ? "Siguiente paso" : "Reiniciar"}</button></div>
${L.k === "gra" && L.n === st.length ? graph(S0) : ""}</div>
<div class="tip">📖 <b>Con tu Baldor:</b> busca el capítulo de ecuaciones simultáneas de primer grado con dos incógnitas (el número de capítulo y de página cambia según la edición). Lee cómo explica cada método, copia un ejemplo resuelto y haz primero los ejercicios propuestos; revisa las respuestas al final del libro y luego practica aquí.</div>
<div class="tip"><b>¿Cuántas soluciones?</b> Rectas que se cruzan → una solución. Rectas paralelas → ninguna (sistema incompatible). Rectas que coinciden → infinitas (sistema indeterminado).</div>`;
      }

      /* PRACTICA */
      let pr = {};
      let practiceDifficulty = "facil";
      const DIFFICULTY_LEVEL = { facil: 1, medio: 3, dificil: 5 };
      function newP(difficulty = practiceDifficulty) {
        practiceDifficulty = difficulty;
        pr = {
          S: gen(DIFFICULTY_LEVEL[practiceDifficulty]),
          h: 0,
          t: 0,
        };
        const S = pr.S;
        $("#app").innerHTML =
          `<div class="card"><div class="practice-heading"><div><span class="section-kicker">PRÁCTICA GUIADA</span><h2>Resuelve el sistema</h2></div><label class="difficulty-control" for="difficulty">Dificultad<select id="difficulty" onchange="newP(this.value)"><option value="facil" ${practiceDifficulty === "facil" ? "selected" : ""}>Fácil</option><option value="medio" ${practiceDifficulty === "medio" ? "selected" : ""}>Media</option><option value="dificil" ${practiceDifficulty === "dificil" ? "selected" : ""}>Difícil</option></select></label></div><div class="eqs">(1) ${eq(S.a1, S.b1, S.c1)}<br>(2) ${eq(S.a2, S.b2, S.c2)}</div>
<div class="row">x = <input id="ax" inputmode="decimal"> y = <input id="ay" inputmode="decimal"></div>
<div class="row"><button id="go" onclick="chk()">Comprobar</button><button class="s" onclick="hint()">Pista</button><button class="s" onclick="hint(1)">Ver solución</button><button class="s" onclick="newP()">Otro</button></div>
<div id="fb"></div><div id="sol"></div></div><div class="tip">Usa el método que prefieras (reducción, sustitución o igualación). Las pistas muestran el camino por reducción. Sin pistas ganas más XP.</div>`;
      }
      const fb = (t, c) => {
        $("#fb").innerHTML = `<p class="${c ? "ok" : "no"}">${t}</p>`;
      };
      function hint(all) {
        const st = steps(pr.S);
        pr.h = all ? st.length : Math.min(pr.h + 1, st.length);
        $("#sol").innerHTML =
          st
            .slice(0, pr.h)
            .map((t) => `<div class="step">${t}</div>`)
            .join("") + (all ? graph(pr.S) : "");
      }
      function chk() {
        const S = pr.S,
          x = pv($("#ax").value),
          y = pv($("#ay").value);
        if (isNaN(x) || isNaN(y))
          return fb("Escribe un número en x y otro en y.", 0);
        pr.t++;
        recordAttempt(x === S.x && y === S.y);
        if (x === S.x && y === S.y) {
          const n = pr.h ? 5 : pr.t === 1 ? 15 : 10;
          addXP(n);
          const pieceReward = unlockJigsawPiece();
          fb(
            `¡Correcto! +${n} XP. Comprobación: ${m(S.a1)}(${m(x)}) + ${m(S.b1)}(${m(y)}) = ${m(S.c1)} ✔`,
            1,
          );
          if (pieceReward) {
            const rewardText = pieceReward.allComplete
              ? "¡Ya completaste todos los rompecabezas!"
              : pieceReward.pendingAlready
                ? "Ya tienes una pieza pendiente; colócala para desbloquear otra."
                : `Desbloqueaste una pieza de «${pieceReward.puzzle.name}».`;
            const puzzleButton = pieceReward.allComplete
                ? ""
                : `<button class="s" onclick="go('puzzle')">Ir al rompecabezas</button>`;
            $("#fb").innerHTML += `<div class="puzzle-unlock"><span>🧩 ${rewardText}</span>${puzzleButton}</div>`;
          }
          $("#sol").innerHTML = graph(S);
          return;
        }
        const e1 = S.a1 * x + S.b1 * y,
          e2 = S.a2 * x + S.b2 * y;
        fb(
          `Todavía no. Con tus valores, (1) da ${m(e1)} (debe ser ${m(S.c1)}) y (2) da ${m(e2)} (debe ser ${m(S.c2)}). ${x === S.x ? "Tu x está bien: revisa y." : y === S.y ? "Tu y está bien: revisa x." : "Revisa los signos al operar."}`,
          0,
        );
      }

      /* RETO */
      const BOBI_ART = `<svg class="bobi-art" viewBox="0 0 280 230" role="img" aria-label="Bobi, un galgo dálmata blanco con manchas negras">
<ellipse cx="145" cy="210" rx="88" ry="9" fill="#07110c" opacity=".55"/>
<path d="M70 121C48 124 39 104 31 88" fill="none" stroke="#101b15" stroke-width="12" stroke-linecap="round"/>
<path d="M70 121C48 124 39 104 31 88" fill="none" stroke="#f8fbf8" stroke-width="7" stroke-linecap="round"/>
<path d="M91 132C89 154 76 168 78 198Q79 204 91 203L108 161 124 143Z" fill="#f8fbf8" stroke="#263b30" stroke-width="4" stroke-linejoin="round"/>
<path d="M75 127C70 148 55 166 57 196Q59 203 71 201L91 160 99 137Z" fill="#f8fbf8" stroke="#263b30" stroke-width="4" stroke-linejoin="round"/>
<path d="M151 132C151 155 160 177 155 202Q156 208 168 207L180 171 179 135Z" fill="#f8fbf8" stroke="#263b30" stroke-width="4" stroke-linejoin="round"/>
<path d="M177 126C184 148 178 175 184 202Q186 208 198 205L203 166 194 127Z" fill="#f8fbf8" stroke="#263b30" stroke-width="4" stroke-linejoin="round"/>
<path d="M69 111C81 91 111 82 155 85 177 86 193 100 195 117 197 136 181 149 155 152L96 149C76 147 61 133 69 111Z" fill="#fff" stroke="#263b30" stroke-width="4"/>
<path d="M151 111C163 91 164 68 178 48L198 53 198 93 187 121Z" fill="#fff" stroke="#263b30" stroke-width="4" stroke-linejoin="round"/>
<path d="M184 48C179 39 181 28 190 23 195 31 201 37 204 44Z" fill="#202820" stroke="#263b30" stroke-width="3"/>
<path d="M190 45C188 32 198 24 211 29 224 31 235 41 253 43 265 44 265 51 253 56L231 61C222 63 217 69 205 70L190 64Z" fill="#fff" stroke="#263b30" stroke-width="4" stroke-linejoin="round"/>
<path d="M205 50C216 47 230 49 243 51" fill="none" stroke="#d6e0d9" stroke-width="2" stroke-linecap="round"/>
<circle cx="221" cy="41" r="3.5" fill="#18251e"/>
<ellipse cx="258" cy="49" rx="4" ry="3" fill="#263b30"/>
<path d="M159 93Q168 98 179 96" fill="none" stroke="#50d394" stroke-width="7" stroke-linecap="round"/>
<path d="M87 105Q94 98 101 105L100 113Q94 118 88 113ZM119 91Q126 86 132 92L131 99Q125 103 119 99ZM144 119Q151 112 157 118L156 126Q150 131 144 126ZM83 131Q89 126 95 131L94 137Q89 141 84 137Z" fill="#1e2922"/>
<path d="M181 76Q187 71 192 76L190 82 184 84Z" fill="#1e2922"/>
</svg>`;

      function rG0() {
        $("#app").innerHTML =
          `<div class="card"><h2>🎮 Reto contrarreloj</h2><p>Tienes 3 vidas y 40 segundos por sistema. Cada acierto suma puntos; las rachas y la rapidez dan bonus. Los sistemas se vuelven más difíciles.</p><p>Mejor puntaje: <b>${best}</b></p><button id="go" onclick="gStart()">Comenzar</button></div>`;
      }
      function gStart() {
        g = { id: 0, lives: 3, score: 0, streak: 0, round: 0, solved: 0 };
        gNext();
      }
      function gNext() {
        clearInterval(g.id);
        g.round++;
        g.S = gen(Math.min(5, 1 + Math.floor(g.round / 3)));
        g.t = 40;
        gR();
        g.id = setInterval(() => {
          g.t--;
          const e = $("#tm");
          if (e) e.textContent = g.t;
          if (g.t <= 0) gLose("¡Se acabó el tiempo!");
        }, 1000);
      }
      function gR() {
        const S = g.S;
        $("#app").innerHTML =
          `<div class="card"><div class="row"><span>${"❤️".repeat(g.lives)}</span><span>⏱ <b id="tm">${g.t}</b> s</span><span>⭐ ${g.score}</span><span>🔥 ${g.streak}</span></div>
<div class="eqs">(1) ${eq(S.a1, S.b1, S.c1)}<br>(2) ${eq(S.a2, S.b2, S.c2)}</div>
<div class="row">x = <input id="ax" inputmode="decimal"> y = <input id="ay" inputmode="decimal"><button id="go" onclick="gSend()">Enviar</button></div></div>`;
        $("#ax").focus();
      }
      function gSend() {
        const S = g.S,
          x = pv($("#ax").value),
          y = pv($("#ay").value);
        if (isNaN(x) || isNaN(y)) return;
        if (x === S.x && y === S.y) {
          g.score += 10 + g.streak * 2 + Math.floor(g.t / 4);
          g.streak++;
          g.solved++;
          if (g.solved === 2) return gBobi();
          gNext();
        } else gLose("Incorrecto.");
      }
      function gBobi() {
        clearInterval(g.id);
        $("#app").innerHTML =
          `<div class="card bobi-card"><span class="section-kicker">SECRETO DESBLOQUEADO</span><h2>¡Conociste a Bobi!</h2><p class="bobi-intro">Un galgo dálmata de estatura media, blanco y lleno de manchas.</p><div class="bobi-portrait">${BOBI_ART}<span class="bobi-name">Bobi <span aria-hidden="true">🐾</span></span></div><p class="bobi-message">Bobi te manda un saludo, Alonos. 🐾</p><p class="bobi-score">Puntaje de la partida: <strong>${g.score}</strong></p><button id="go" onclick="gNext()">Seguir con el reto</button></div>`;
      }
      function gLose(msg) {
        clearInterval(g.id);
        g.lives--;
        g.streak = 0;
        const S = g.S;
        if (g.lives <= 0) return gEnd();
        $("#app").innerHTML =
          `<div class="card"><p class="no big">${msg}</p><p>La solución era x = ${m(S.x)}, y = ${m(S.y)}.</p>${steps(
            S,
          )
            .map((t) => `<div class="step">${t}</div>`)
            .join(
              "",
            )}<p>Vidas: ${"❤️".repeat(g.lives)}</p><button id="go" onclick="gNext()">Siguiente</button></div>`;
      }
      function gEnd() {
        const nb = g.score > best;
        if (nb) best = g.score;
        addXP(Math.floor(g.score / 10));
        save();
        $("#app").innerHTML =
          `<div class="card"><h2>Fin del juego</h2><p class="big">${g.score} puntos</p><p>${nb ? "🏆 ¡Nuevo récord!" : "Récord: " + best}. Ganaste ${Math.floor(g.score / 10)} XP.</p><button id="go" onclick="gStart()">Jugar otra vez</button></div>`;
      }

      function rStats() {
        const accuracy = stats.attempts
          ? Math.round((stats.correct / stats.attempts) * 100)
          : 0;
        $("#app").innerHTML =
          `<div class="card"><span class="section-kicker">TU AVANCE</span><h2>Tu progreso</h2><p class="stats-intro">Cada ejercicio cuenta. Sigue practicando para mejorar tu precisión.</p><div class="stat-grid"><div class="stat-card"><span class="stat-value">${stats.attempts}</span><span class="stat-label">Intentos</span></div><div class="stat-card"><span class="stat-value">${stats.correct}</span><span class="stat-label">Respuestas correctas</span></div><div class="stat-card stat-card-accent"><span class="stat-value">${accuracy}%</span><span class="stat-label">Precisión</span></div><div class="stat-card"><span class="stat-value">${best}</span><span class="stat-label">Mejor puntaje</span></div></div><div class="progress-summary"><span>Nivel ${lvl()}</span><strong>${xp} XP</strong></div><div class="xp"><i style="width:${((xp % 40) / 40) * 100}%"></i></div><button class="stats-cta" onclick="go('prac')">Practicar ahora</button></div>`;
      }

      /* ROMPECABEZAS */
      const puzzleFor = (id) => PUZZLES.find((puzzle) => puzzle.id === id);
      function puzzlePieceStyle(puzzle, piece) {
        const x = piece % 2 === 0 ? 0 : 100;
        const y = piece < 2 ? 0 : 100;
        return `--puzzle-ratio:${puzzle.ratio};background-image:url("${puzzle.src}");background-position:${x}% ${y}%`;
      }
      function unlockJigsawPiece() {
        if (puzzleState.pending) {
          return {
            pendingAlready: true,
            puzzle: puzzleFor(puzzleState.pending.puzzleId),
          };
        }
        let puzzle = puzzleFor(puzzleState.activeId);
        if (puzzleState.placed[puzzle.id].length === 4) {
          puzzle = PUZZLES.find(
            (item) => puzzleState.placed[item.id].length < 4,
          );
        }
        if (!puzzle) return { allComplete: true };
        const remaining = [0, 1, 2, 3].filter(
          (piece) => !puzzleState.placed[puzzle.id].includes(piece),
        );
        const piece = remaining[Math.floor(Math.random() * remaining.length)];
        puzzleState.activeId = puzzle.id;
        puzzleState.pending = { puzzleId: puzzle.id, piece };
        puzzleState.status = "";
        save();
        return { puzzle, piece };
      }
      function rPuzzle() {
        const puzzle = puzzleFor(puzzleState.activeId);
        const placed = puzzleState.placed[puzzle.id];
        const pending = puzzleState.pending;
        const activePending = pending && pending.puzzleId === puzzle.id;
        const completed = placed.length === 4;
        const slots = [0, 1, 2, 3]
          .map((piece) => {
            if (placed.includes(piece)) {
              return               `<div class="jigsaw-slot placed" role="img" aria-label="Pieza ${piece + 1} colocada" style="${puzzlePieceStyle(puzzle, piece)}"></div>`;
            }
            if (activePending) {
              return `<div class="jigsaw-slot drop-zone ${pending.piece === piece ? "expected-piece" : ""}" data-drop-index="${piece}" aria-label="Lugar para la pieza ${piece + 1}"><span>${piece + 1}</span></div>`;
            }
            return `<div class="jigsaw-slot empty" aria-label="Pieza ${piece + 1} pendiente"><span>${piece + 1}</span></div>`;
          })
          .join("");
        const gallery = PUZZLES.map((item) => {
          const progress = puzzleState.placed[item.id].length;
          const locked = pending && pending.puzzleId !== item.id;
          return `<button class="jigsaw-choice ${item.id === puzzle.id ? "active" : ""}" onclick="selectPuzzleImage('${item.id}')" ${locked ? "disabled" : ""} aria-pressed="${item.id === puzzle.id}"><img src="${item.src}" alt="" loading="lazy"><span>${item.name}</span><small>${progress}/4 piezas</small></button>`;
        }).join("");
        const pieceTray = activePending
          ? `<p class="piece-instruction">Arrastra la pieza hasta su lugar. Encajará automáticamente al pasar por el hueco correcto.</p><button class="jigsaw-piece" style="${puzzlePieceStyle(puzzle, pending.piece)}" onpointerdown="startPuzzleDrag(event)" aria-label="Arrastra la pieza ${pending.piece + 1} de ${puzzle.name}"><span class="sr-only">Pieza ${pending.piece + 1}. Mantén y arrastra al hueco correspondiente.</span></button>`
          : puzzleState.status
            ? ""
            : completed
              ? '<p class="jigsaw-status ok">¡Imagen completada! Resuelve otro sistema para avanzar con la siguiente.</p>'
              : '<p class="jigsaw-status">Resuelve un sistema en Práctica para desbloquear una pieza.</p>';
        const status = puzzleState.status
          ? `<p class="jigsaw-status ${puzzleState.statusKind || ""}" aria-live="polite">${puzzleState.status}</p>`
          : "";
        $("#app").innerHTML =
          `<div class="card jigsaw-card"><span class="section-kicker">ROMPECABEZAS · 4 PIEZAS</span><h2>Completa las fotos</h2><p class="puzzle-intro">Resuelve un sistema en Práctica para ganar una pieza. Elige la imagen y arrástrala al hueco: encajará sola cuando llegue a su sitio.</p><div class="jigsaw-gallery">${gallery}</div><div class="jigsaw-workspace"><div class="jigsaw-board" style="--puzzle-ratio:${puzzle.ratio}" role="group" aria-label="Rompecabezas ${puzzle.name}">${slots}</div><div class="jigsaw-piece-area"><span class="jigsaw-progress">${placed.length} de 4 piezas</span>${pieceTray}${status}<button class="s jigsaw-practice" onclick="go('prac')">Ir a Práctica</button></div></div></div>`;
      }
      function selectPuzzleImage(id) {
        if (puzzleState.pending || !puzzleFor(id)) return;
        puzzleState.activeId = id;
        puzzleState.status = "";
        puzzleState.statusKind = "";
        save();
        rPuzzle();
      }
      function startPuzzleDrag(event) {
        if (!puzzleState.pending || event.button > 0 || jigsawDrag) return;
        event.preventDefault();
        const pending = puzzleState.pending;
        const puzzle = puzzleFor(pending.puzzleId);
        const source = event.currentTarget.getBoundingClientRect();
        const ghost = document.createElement("div");
        ghost.className = "jigsaw-drag-preview";
        ghost.style.cssText = puzzlePieceStyle(puzzle, pending.piece);
        ghost.style.left = `${event.clientX - source.width / 2}px`;
        ghost.style.top = `${event.clientY - source.height / 2}px`;
        document.body.appendChild(ghost);
        jigsawDrag = {
          pointerId: event.pointerId,
          piece: pending.piece,
          ghost,
          offsetX: source.width / 2,
          offsetY: source.height / 2,
          hovered: null,
        };
        document.addEventListener("pointermove", movePuzzlePiece);
        document.addEventListener("pointerup", releasePuzzlePiece);
        document.addEventListener("pointercancel", cancelPuzzlePiece);
      }
      function movePuzzlePiece(event) {
        if (!jigsawDrag || event.pointerId !== jigsawDrag.pointerId) return;
        jigsawDrag.ghost.style.left = `${event.clientX - jigsawDrag.offsetX}px`;
        jigsawDrag.ghost.style.top = `${event.clientY - jigsawDrag.offsetY}px`;
        const element = document.elementFromPoint(event.clientX, event.clientY);
        const slot = element && element.closest("[data-drop-index]");
        if (jigsawDrag.hovered && jigsawDrag.hovered !== slot)
          jigsawDrag.hovered.classList.remove("drag-over");
        jigsawDrag.hovered = slot;
        if (slot) slot.classList.add("drag-over");
        if (slot && Number(slot.dataset.dropIndex) === jigsawDrag.piece)
          finishPuzzleDrag(true);
      }
      function releasePuzzlePiece(event) {
        if (!jigsawDrag || event.pointerId !== jigsawDrag.pointerId) return;
        const element = document.elementFromPoint(event.clientX, event.clientY);
        const slot = element && element.closest("[data-drop-index]");
        finishPuzzleDrag(
          !!slot && Number(slot.dataset.dropIndex) === jigsawDrag.piece,
        );
      }
      function cancelPuzzlePiece(event) {
        if (!jigsawDrag || event.pointerId !== jigsawDrag.pointerId) return;
        finishPuzzleDrag(false);
      }
      function finishPuzzleDrag(correct) {
        if (!jigsawDrag) return;
        document.removeEventListener("pointermove", movePuzzlePiece);
        document.removeEventListener("pointerup", releasePuzzlePiece);
        document.removeEventListener("pointercancel", cancelPuzzlePiece);
        if (jigsawDrag.hovered)
          jigsawDrag.hovered.classList.remove("drag-over");
        jigsawDrag.ghost.remove();
        jigsawDrag = null;
        if (correct) {
          const pending = puzzleState.pending;
          const puzzle = puzzleFor(pending.puzzleId);
          const pieces = puzzleState.placed[puzzle.id];
          if (!pieces.includes(pending.piece)) pieces.push(pending.piece);
          puzzleState.pending = null;
          const completed = pieces.length === 4;
          puzzleState.status = completed
            ? `¡Completaste «${puzzle.name}»! Bonus: +10 XP.`
            : "¡Encajó! Resuelve otro sistema para ganar la siguiente pieza.";
          puzzleState.statusKind = "ok";
          save();
          if (completed) addXP(10);
        } else {
          puzzleState.status = "Sigue la pieza hasta el hueco que coincide.";
          puzzleState.statusKind = "no";
        }
        rPuzzle();
      }

      /* PROBLEMAS */
      const PB = [
        {
          t: "La suma de dos números es 25 y su diferencia es 7. ¿Cuáles son?",
          v: "x = número mayor, y = número menor",
          o: [
            "x + y = 25 ; y − x = 7",
            "x + y = 25 ; x − y = 7",
            "x · y = 25 ; x − y = 7",
          ],
          ok: 1,
          s: [16, 9],
          ex: "“Suma” y “diferencia” se traducen directo.",
        },
        {
          t: "2 lápices y 3 cuadernos cuestan $39; 3 lápices y 1 cuaderno cuestan $20. ¿Cuánto cuesta cada uno?",
          v: "x = precio del lápiz, y = precio del cuaderno",
          o: [
            "3x + 2y = 39 ; x + 3y = 20",
            "2x + 3y = 20 ; 3x + y = 39",
            "2x + 3y = 39 ; 3x + y = 20",
          ],
          ok: 2,
          s: [3, 11],
          ex: "Cada compra es una ecuación: cantidad × precio.",
        },
        {
          t: "Un padre tiene 4 veces la edad de su hijo y juntos suman 50 años. ¿Qué edad tiene cada uno?",
          v: "x = edad del padre, y = edad del hijo",
          o: [
            "x + y = 50 ; x − 4y = 0",
            "x − y = 50 ; x = 4y",
            "x + y = 50 ; 4x = y",
          ],
          ok: 0,
          s: [40, 10],
          ex: "“4 veces” multiplica a la edad del hijo: x = 4y.",
        },
        {
          t: "Se vendieron 120 boletos: adultos a $50 y niños a $30. Se recaudaron $5200. ¿Cuántos boletos de cada tipo se vendieron?",
          v: "x = boletos de adulto, y = boletos de niño",
          o: [
            "x + y = 120 ; 30x + 50y = 5200",
            "x + y = 120 ; 50x + 30y = 5200",
            "x + y = 5200 ; 50x + 30y = 120",
          ],
          ok: 1,
          s: [80, 40],
          ex: "Una ecuación cuenta boletos y otra cuenta dinero.",
        },
        {
          t: "El perímetro de un rectángulo mide 36 cm y su largo es 6 cm mayor que su ancho. Halla las medidas.",
          v: "x = largo, y = ancho",
          o: [
            "x + y = 36 ; x − y = 6",
            "x + y = 6 ; 2x + 2y = 36",
            "2x + 2y = 36 ; x − y = 6",
          ],
          ok: 2,
          s: [12, 6],
          ex: "El perímetro suma los cuatro lados: 2x + 2y.",
        },
      ];
      let pb = { i: 0 };
      function rB() {
        const p = PB[pb.i];
        $("#app").innerHTML =
          `<div class="card"><b>Problema ${pb.i + 1} de ${PB.length}</b><p>${p.t}</p><div class="tip">${p.v}</div><b>1. Elige el sistema que plantea el problema</b>${p.o.map((s, j) => `<button class="s" style="display:block;margin:6px 0;width:100%;text-align:left" onclick="pick(${j})">${"ABC"[j]}) ${s}</button>`).join("")}<div id="pf"></div></div>`;
      }
      function pick(j) {
        const p = PB[pb.i];
        if (j !== p.ok) {
          $("#pf").innerHTML =
            '<p class="no">Todavía no. Traduce cada frase del enunciado a una ecuación y revisa qué representa cada incógnita.</p>';
          return;
        }
        $("#pf").innerHTML =
          `<p class="ok">✔ ¡Buen planteamiento! ${p.ex}</p><b>2. Resuelve con el método que prefieras</b><div class="row">x = <input id="bx" inputmode="decimal"> y = <input id="by" inputmode="decimal"><button id="go" onclick="bchk()">Comprobar</button></div><div id="bf"></div>`;
      }
      function bchk() {
        const p = PB[pb.i],
          x = pv($("#bx").value),
          y = pv($("#by").value);
        if (isNaN(x) || isNaN(y)) {
          $("#bf").innerHTML =
            '<p class="no">Escribe un número en x y otro en y.</p>';
          return;
        }
        recordAttempt(x === p.s[0] && y === p.s[1]);
        if (x === p.s[0] && y === p.s[1]) {
          addXP(20);
          $("#bf").innerHTML =
            `<p class="ok">¡Correcto! +20 XP</p><button id="go" onclick="pb.i=(pb.i+1)%PB.length;rB()">${pb.i < PB.length - 1 ? "Siguiente problema" : "Volver al primero"}</button>`;
        } else
          $("#bf").innerHTML =
            '<p class="no">Esos valores no cumplen el sistema. Resuelve de nuevo y comprueba en las dos ecuaciones.</p>';
      }

      document.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const b = $("#go");
          b && b.click();
        }
      });
      go("learn");
