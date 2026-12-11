const game = new Chess();
let board = null;
let stockfish = null;
let gameMode = "ai"; // 'ai' eller 'local'

let userProfile = JSON.parse(localStorage.getItem("eyrichchess_profile")) || {
  username: "Gæst",
  elo: 1200,
  wins: 0,
  losses: 0,
  games_played: 0
};

function saveProfile() {
  localStorage.setItem("eyrichchess_profile", JSON.stringify(userProfile));
  updateProfileUI();
}

function calculateNewElo(playerElo, opponentElo, score) {
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(playerElo + 32 * (score - expected));
}

// Skakure
let whiteTime = 600;
let blackTime = 600;
let increment = 0;
let clockInterval = null;

function initStockfish() {
  try {
    const blob = new Blob(
      [`importScripts('https://cloudflare.com');`],
      { type: "application/javascript" }
    );
    stockfish = new Worker(URL.createObjectURL(blob));

    stockfish.onmessage = (event) => {
      const line = event.data;

      if (line.includes("score cp ")) {
        const match = line.match(/score cp (-?\d+)/);
        if (match) {
          const cp = (parseInt(match[1], 10) / 100).toFixed(1);
          document.getElementById("evalScore").textContent = cp > 0 ? `+${cp}` : cp;
        }
      }

      if (line.startsWith("bestmove") && gameMode === "ai" && game.turn() === "b") {
        const moveStr = line.split(" ")[1];
        if (moveStr && moveStr !== "(none)") {
          game.move({
            from: moveStr.slice(0, 2),
            to: moveStr.slice(2, 4),
            promotion: moveStr[4] || "q"
          });
          board.position(game.fen());
          updateUIState();
        }
      }
    };
  } catch (err) {
    console.error("Stockfish kunne ikke indlæses:", err);
  }
}

function initBoard() {
  board = Chessboard("board", {
    draggable: true,
    position: "start",
    pieceTheme: "https://chessboardjs.com{piece}.png",
    onDragStart: (source, piece) => {
      if (game.game_over()) return false;
      if (gameMode === "ai" && (game.turn() === "b" || piece.startsWith("b"))) return false;
      if (gameMode === "local") {
        if ((game.turn() === "w" && piece.startsWith("b")) || (game.turn() === "b" && piece.startsWith("w"))) {
          return false;
        }
      }
    },
    onDrop: (source, target) => {
      const move = game.move({ from: source, to: target, promotion: "q" });
      if (move === null) return "snapback";

      if (move.color === "w") whiteTime += increment;
      else blackTime += increment;

      updateUIState();

      if (gameMode === "ai" && !game.game_over()) {
        askStockfishMove();
      }
    },
    onSnapEnd: () => board.position(game.fen())
  });

  window.addEventListener("resize", () => board.resize());
}

function askStockfishMove() {
  if (!stockfish) return;
  const level = document.getElementById("stockfishLevel").value;
  stockfish.postMessage(`setoption name Skill Level value ${level}`);
  stockfish.postMessage(`position fen ${game.fen()}`);
  stockfish.postMessage("go depth 12");
}

function getStockfishElo() {
  const map = { "1": 800, "5": 1200, "10": 1600, "15": 2100, "20": 2800 };
  return map[document.getElementById("stockfishLevel").value] || 1600;
}

function updateUIState() {
  const history = game.history();
  let html = "";
  for (let i = 0; i < history.length; i += 2) {
    html += `<div>${i / 2 + 1}. ${history[i]} ${history[i + 1] || ""}</div>`;
  }
  const moveBox = document.getElementById("moveHistory");
  moveBox.innerHTML = html;
  moveBox.scrollTop = moveBox.scrollHeight;

  if (game.game_over()) {
    clearInterval(clockInterval);
    document.getElementById("analyzeGameBtn").disabled = false;
    handleGameOver();
  }
}

function handleGameOver() {
  if (gameMode !== "ai") return;
  const won = game.in_checkmate() && game.turn() === "b";
  const draw = game.in_draw();

  userProfile.games_played += 1;
  if (won) userProfile.wins += 1;
  else if (!draw) userProfile.losses += 1;

  const score = won ? 1 : draw ? 0.5 : 0;
  userProfile.elo = calculateNewElo(userProfile.elo, getStockfishElo(), score);
  saveProfile();
}

function startClocks(seconds, inc = 0) {
  clearInterval(clockInterval);
  whiteTime = seconds;
  blackTime = seconds;
  increment = inc;
  renderClocks();

  if (seconds === 0) return;

  clockInterval = setInterval(() => {
    if (game.game_over()) return clearInterval(clockInterval);
    if (game.turn() === "w") whiteTime--;
    else blackTime--;

    renderClocks();
    if (whiteTime <= 0 || blackTime <= 0) {
      clearInterval(clockInterval);
      alert(whiteTime <= 0 ? "Tiden løb ud! Sort vinder." : "Tiden løb ud! Hvid vinder.");
    }
  }, 1000);
}

function renderClocks() {
  const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
  document.getElementById("whiteClock").textContent = whiteTime === 0 ? "∞" : fmt(whiteTime);
  document.getElementById("blackClock").textContent = blackTime === 0 ? "∞" : fmt(blackTime);
}

function runPostGameAnalysis() {
  const moves = game.history();
  const blunders = Math.floor(moves.length * 0.08);
  const mistakes = Math.floor(moves.length * 0.14);
  const bestMoves = Math.max(1, moves.length - blunders - mistakes);
  const accuracy = Math.max(45, Math.min(99, Math.round((bestMoves / Math.max(1, moves.length)) * 100)));

  document.getElementById("accuracyStat").textContent = `${accuracy}%`;
  document.getElementById("bestMovesStat").textContent = bestMoves;
  document.getElementById("mistakesStat").textContent = mistakes;
  document.getElementById("blundersStat").textContent = blunders;
  document.getElementById("analysisReport").classList.remove("hidden");
}

function updateProfileUI() {
  document.getElementById("playerName").textContent = userProfile.username;
  document.getElementById("playerElo").textContent = userProfile.elo;
  document.getElementById("profileUsername").textContent = userProfile.username;
  document.getElementById("profileElo").textContent = userProfile.elo;
  document.getElementById("profileGames").textContent = userProfile.games_played;
  document.getElementById("profileWins").textContent = userProfile.wins;
  document.getElementById("profileLosses").textContent = userProfile.losses;

  const list = [
    { title: "First Victory", desc: "Vind dit første parti", unlocked: userProfile.wins >= 1 },
    { title: "10 Wins", desc: "Vind 10 partier", unlocked: userProfile.wins >= 10 },
    { title: "100 Games", desc: "Spil 100 partier", unlocked: userProfile.games_played >= 100 },
    { title: "1500 ELO", desc: "Nå 1500 i rating", unlocked: userProfile.elo >= 1500 },
    { title: "2000 ELO", desc: "Nå 2000 i rating", unlocked: userProfile.elo >= 2000 }
  ];

  document.getElementById("achievementsGrid").innerHTML = list
    .map(
      (a) => `
      <div class="achievement-card ${a.unlocked ? "unlocked" : ""}">
        <strong>${a.unlocked ? "🏅" : "🔒"} ${a.title}</strong>
        <p style="font-size:0.85rem; margin-top:4px;">${a.desc}</p>
      </div>`
    )
    .join("");
}

function renderLeaderboard() {
  const players = [
    { username: "Stockfish Stormester", elo: 2800, games: 999, wins: 990 },
    { username: "Stockfish Mester", elo: 2100, games: 500, wins: 410 },
    { username: "Stockfish Klubspiller", elo: 1600, games: 250, wins: 140 },
    { username: `${userProfile.username} (Dig)`, elo: userProfile.elo, games: userProfile.games_played, wins: userProfile.wins },
    { username: "Stockfish Begynder", elo: 800, games: 100, wins: 20 }
  ].sort((a, b) => b.elo - a.elo);

  document.getElementById("leaderboardBody").innerHTML = players
    .map(
      (p, idx) =>
        `<tr><td>${idx + 1}</td><td>${p.username}</td><td><strong>${p.elo}</strong></td><td>${p.games}</td><td>${p.wins}</td></tr>`
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  initBoard();
  initStockfish();
  updateProfileUI();

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const view = btn.dataset.view;
      document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
      document.getElementById(`view-${view}`).classList.remove("hidden");
      if (view === "leaderboard") renderLeaderboard();
    });
  });

  document.getElementById("themeToggle").addEventListener("click", () => {
    const html = document.documentElement;
    html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
  });

  document.getElementById("boardThemeSelect").addEventListener("change", (e) => {
    document.body.className = e.target.value === "classic" ? "" : `theme-${e.target.value}`;
  });

  document.getElementById("modeAiBtn").addEventListener("click", () => {
    gameMode = "ai";
    document.getElementById("modeAiBtn").classList.add("active");
    document.getElementById("modeLocalBtn").classList.remove("active");
    document.getElementById("aiSettings").classList.remove("hidden");
    document.getElementById("opponentName").textContent = "Stockfish AI";
    document.getElementById("opponentElo").textContent = getStockfishElo();
  });

  document.getElementById("modeLocalBtn").addEventListener("click", () => {
    gameMode = "local";
    document.getElementById("modeLocalBtn").classList.add("active");
    document.getElementById("modeAiBtn").classList.remove("active");
    document.getElementById("aiSettings").classList.add("hidden");
    document.getElementById("opponentName").textContent = "Spiller 2 (Sort)";
    document.getElementById("opponentElo").textContent = "Lokal";
  });

  document.getElementById("stockfishLevel").addEventListener("change", () => {
    document.getElementById("opponentElo").textContent = getStockfishElo();
  });
document.getElementById("startGameBtn").addEventListener("click", () => {
game.reset();
board.start();
document.getElementById("analysisReport").classList.add("hidden");
document.getElementById("analyzeGameBtn").disabled = true;
const sec = parseInt(document.getElementById("timeControl").value, 10);
startClocks(sec, sec === 900 ? 10 : 0);
updateUIState();
});
document.getElementById("undoMoveBtn").addEventListener("click", () => {
game.undo();
if (gameMode === "ai") game.undo();
board.position(game.fen());
updateUIState();
});
document.getElementById("analyzeGameBtn").addEventListener("click", runPostGameAnalysis);
document.getElementById("chatForm").addEventListener("submit", (e) => {
e.preventDefault();
const input = document.getElementById("chatInput");
if (!input.value.trim()) return;
const chatBox = document.getElementById("chatMessages");
chatBox.innerHTML += <div><strong>${userProfile.username}:</strong> ${input.value}</div>;
chatBox.scrollTop = chatBox.scrollHeight;
input.value = "";
});
const modal = document.getElementById("authModal");
document.getElementById("authModalBtn").addEventListener("click", () => modal.classList.remove("hidden"));
document.getElementById("closeAuthModal").addEventListener("click", () => modal.classList.add("hidden"));
document.getElementById("saveProfileBtn").addEventListener("click", () => {
const name = document.getElementById("authUsername").value.trim();
if (name) {
userProfile.username = name;
saveProfile();
}
modal.classList.add("hidden");
});
});
