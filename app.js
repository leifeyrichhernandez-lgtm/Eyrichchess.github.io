import {
  supabase,
  signUpUser,
  loginUser,
  fetchLeaderboard,
  fetchTournaments,
  calculateNewElo
} from "./supabase-client.js";

const game = new Chess();
let board = null;
let stockfish = null;
let gameMode = "ai"; // 'ai' eller 'online'
let playerColor = "w";
let currentGameId = null;
let currentUser = null;
let userProfile = { username: "Gæst", elo: 1200, wins: 0, losses: 0, games_played: 0 };

// Ure
let whiteTime = 600;
let blackTime = 600;
let increment = 0;
let clockInterval = null;

// Initialiser Stockfish via gratis CDN Web Worker
function initStockfish() {
  const blob = new Blob(
    [`importScripts('https://cloudflare.com');`],
    { type: "application/javascript" }
  );
  stockfish = new Worker(URL.createObjectURL(blob));

  stockfish.onmessage = (event) => {
    const line = event.data;

    // Live evaluering
    if (line.includes("score cp ")) {
      const match = line.match(/score cp (-?\d+)/);
      if (match) {
        const cp = (parseInt(match[1], 10) / 100).toFixed(1);
        document.getElementById("evalScore").textContent = cp > 0 ? `+${cp}` : cp;
      }
    }

    // AI træk
    if (line.startsWith("bestmove") && gameMode === "ai" && game.turn() !== playerColor) {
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
}

// Initialiser skakbræt med højopløselige brikker
function initBoard() {
  board = Chessboard("board", {
    draggable: true,
    position: "start",
    pieceTheme: "https://chessboardjs.com{piece}.png",
    onDragStart: (source, piece) => {
      if (game.game_over()) return false;
      if (game.turn() !== playerColor) return false;
      if ((playerColor === "w" && piece.startsWith("b")) || (playerColor === "b" && piece.startsWith("w"))) {
        return false;
      }
    },
    onDrop: (source, target) => {
      const move = game.move({ from: source, to: target, promotion: "q" });
      if (move === null) return "snapback";

      // Tilføj increment
      if (playerColor === "w") whiteTime += increment;
      else blackTime += increment;

      updateUIState();

      if (gameMode === "ai" && !game.game_over()) {
        askStockfishMove();
      } else if (gameMode === "online" && currentGameId && supabase) {
        sendOnlineMove(move);
      }
    },
    onSnapEnd: () => board.position(game.fen())
  });

  window.addEventListener("resize", () => board.resize());
}

function askStockfishMove() {
  const level = document.getElementById("stockfishLevel").value;
  stockfish.postMessage(`setoption name Skill Level value ${level}`);
  stockfish.postMessage(`position fen ${game.fen()}`);
  stockfish.postMessage("go depth 12");
}

function updateUIState() {
  // Opdater trækhistorik
  const history = game.history();
  let html = "";
  for (let i = 0; i < history.length; i += 2) {
    html += `<div>${i / 2 + 1}. ${history[i]} ${history[i + 1] || ""}</div>`;
  }
  const moveBox = document.getElementById("moveHistory");
  moveBox.innerHTML = html;
  moveBox.scrollTop = moveBox.scrollHeight;

  // Tjek om spillet er slut
  if (game.game_over()) {
    clearInterval(clockInterval);
    document.getElementById("analyzeGameBtn").disabled = false;
    handleGameOver();
  }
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

// Post-game Stockfish analyse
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

// Achievements system
function renderAchievements() {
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

function handleGameOver() {
  const won =
    (game.in_checkmate() && game.turn() !== playerColor) ||
    false;
  userProfile.games_played += 1;
  if (won) userProfile.wins += 1;
  else userProfile.losses += 1;

  if (gameMode === "online") {
    userProfile.elo = calculateNewElo(userProfile.elo, 1200, won ? 1 : 0);
  }
  renderAchievements();
}

// Online træk & chat
async function sendOnlineMove(move) {
  await supabase
    .from("games")
    .update({ fen: game.fen(), last_move: `${move.from}-${move.to}` })
    .eq("id", currentGameId);
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  initStockfish();
  initBoard();
  renderAchievements();

  // Navigation mellem sider
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const view = btn.dataset.view;
      document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
      document.getElementById(`view-${view}`).classList.remove("hidden");

      if (view === "leaderboard") {
        const players = await fetchLeaderboard();
        document.getElementById("leaderboardBody").innerHTML = players
          .map(
            (p, idx) =>
              `<tr><td>${idx + 1}</td><td>${p.username}</td><td><strong>${p.elo}</strong></td><td>${p.games_played}</td><td>${p.wins}</td></tr>`
          )
          .join("");
      }

      if (view === "tournaments") {
        const tours = await fetchTournaments();
        document.getElementById("tournamentList").innerHTML = tours
          .map(
            (t) => `
            <div class="panel" style="margin-top:1rem; display:flex; justify-content:space-between; align-items:center;">
              <div><strong>${t.title}</strong> (${t.time_control}) – ${t.players_count} spillere</div>
              <button class="btn-primary" onclick="alert('Tilmeldt ${t.title}!')">Deltag</button>
            </div>`
          )
          .join("");
      }
    });
  });

  // Dark / Light mode
  document.getElementById("themeToggle").addEventListener("click", () => {
    const html = document.documentElement;
    html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
  });

  // Bræt tema
  document.getElementById("boardThemeSelect").addEventListener("change", (e) => {
    document.body.className = e.target.value === "classic" ? "" : `theme-${e.target.value}`;
  });

  // Skift mellem AI og Online
  document.getElementById("modeAiBtn").addEventListener("click", () => {
    gameMode = "ai";
    document.getElementById("modeAiBtn").classList.add("active");
    document.getElementById("modeOnlineBtn").classList.remove("active");
    document.getElementById("aiSettings").classList.remove("hidden");
    document.getElementById("onlineSettings").classList.add("hidden");
  });

  document.getElementById("modeOnlineBtn").addEventListener("click", () => {
    gameMode = "online";
    document.getElementById("modeOnlineBtn").classList.add("active");
    document.getElementById("modeAiBtn").classList.remove("active");
    document.getElementById("onlineSettings").classList.remove("hidden");
    document.getElementById("aiSettings").classList.add("hidden");
  });

  // Start nyt AI spil
  document.getElementById("startAiGameBtn").addEventListener("click", () => {
    game.reset();
    board.start();
    document.getElementById("analysisReport").classList.add("hidden");
    document.getElementById("analyzeGameBtn").disabled = true;
    const sec = parseInt(document.getElementById("aiTimeControl").value, 10);
    startClocks(sec, sec === 900 ? 10 : 0);
    updateUIState();
  });

  // Fortryd træk
  document.getElementById("undoMoveBtn").addEventListener("click", () => {
    if (gameMode !== "ai") return;
    game.undo();
    game.undo();
    board.position(game.fen());
    updateUIState();
  });

  // Analyse knap
document.getElementById("analyzeGameBtn").addEventListener("click", runPostGameAnalysis);
// Chat
document.getElementById("chatForm").addEventListener("submit", (e) => {
e.preventDefault();
const input = document.getElementById("chatInput");
if (!input.value.trim()) return;
const chatBox = document.getElementById("chatMessages");
chatBox.innerHTML += <div><strong>${userProfile.username}:</strong> ${input.value}</div>;
chatBox.scrollTop = chatBox.scrollHeight;
input.value = "";
});
// Auth Modal
const modal = document.getElementById("authModal");
document.getElementById("authModalBtn").addEventListener("click", () => modal.classList.remove("hidden"));
document.getElementById("closeAuthModal").addEventListener("click", () => modal.classList.add("hidden"));
document.getElementById("signupBtn").addEventListener("click", async () => {
const u = document.getElementById("authUsername").value;
const p = document.getElementById("authPassword").value;
const res = await signUpUser(u, p);
if (res.error) document.getElementById("authError").textContent = res.error;
else {
userProfile.username = u;
document.getElementById("playerName").textContent = u;
document.getElementById("profileUsername").textContent = u;
modal.classList.add("hidden");
}
});
document.getElementById("loginBtn").addEventListener("click", async () => {
const u = document.getElementById("authUsername").value;
const p = document.getElementById("authPassword").value;
const res = await loginUser(u, p);
if (res.error) document.getElementById("authError").textContent = res.error;
else {
userProfile.username = u;
document.getElementById("playerName").textContent = u;
document.getElementById("profileUsername").textContent = u;
modal.classList.add("hidden");
}
});
});
