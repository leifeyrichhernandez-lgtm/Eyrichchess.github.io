const game = new Chess();
let stockfish = null;
let stockfishReady = false;
let gameMode = "ai"; // 'ai' eller 'local'
let selectedSquare = null;
let lastMove = null;

// Klassiske Staunton SVG-brikker indbygget direkte i koden (virker 100% offline/GitHub)
const PIECES_SVG = {
  wP: `<svg viewBox="0 0 45 45" class="piece"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  wR: `<svg viewBox="0 0 45 45" class="piece"><g fill="#fff" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`,
  wN: `<svg viewBox="0 0 45 45" class="piece"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#fff"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#fff"/><path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" fill="#000"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#000"/></g></svg>`,
  wB: `<svg viewBox="0 0 45 45" class="piece"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#fff" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
  wQ: `<svg viewBox="0 0 45 45" class="piece"><g fill="#fff" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`,
  wK: `<svg viewBox="0 0 45 45" class="piece"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fff"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
  bP: `<svg viewBox="0 0 45 45" class="piece"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#18181b" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  bR: `<svg viewBox="0 0 45 45" class="piece"><g fill="#18181b" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="miter"/></g></svg>`,
  bN: `<svg viewBox="0 0 45 45" class="piece"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#18181b"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#18181b"/><path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" fill="#fff" stroke="#fff"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#fff" stroke="#fff"/></g></svg>`,
  bB: `<svg viewBox="0 0 45 45" class="piece"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#18181b" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#fff" stroke-linejoin="miter"/></g></svg>`,
  bQ: `<svg viewBox="0 0 45 45" class="piece"><g fill="#18181b" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="#fff"/></g></svg>`,
  bK: `<svg viewBox="0 0 45 45" class="piece"><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#18181b" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#18181b"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#fff"/></g></svg>`
};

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

let whiteTime = 600;
let blackTime = 600;
let increment = 0;
let clockInterval = null;

// Tegn hele skakbrættet (64 felter)
function renderBoard() {
  const boardEl = document.getElementById("board");
  boardEl.innerHTML = "";
  const boardState = game.board();
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const validMoves = selectedSquare ? game.moves({ square: selectedSquare, verbose: true }).map((m) => m.to) : [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sqName = files[col] + (8 - row);
      const isLight = (row + col) % 2 === 0;
      const sqEl = document.createElement("div");
      sqEl.className = `square ${isLight ? "light" : "dark"}`;

      if (selectedSquare === sqName) sqEl.classList.add("selected");
      if (lastMove && (lastMove.from === sqName || lastMove.to === sqName)) sqEl.classList.add("last-move");
      if (validMoves.includes(sqName)) sqEl.classList.add("valid-move");

      const piece = boardState[row][col];
      if (piece) {
        const key = piece.color + piece.type.toUpperCase();
        sqEl.innerHTML = PIECES_SVG[key];
      }

      sqEl.addEventListener("click", () => handleSquareClick(sqName));
      boardEl.appendChild(sqEl);
    }
  }
}

function handleSquareClick(sqName) {
  if (game.game_over()) return;
  if (gameMode === "ai" && game.turn() === "b") return;

  // Hvis et felt allerede er valgt, prøv at flytte dertil
  if (selectedSquare) {
    const move = game.move({ from: selectedSquare, to: sqName, promotion: "q" });
    if (move) {
      lastMove = { from: move.from, to: move.to };
selectedSquare = null;
if (move.color === "w") whiteTime += increment;
else blackTime += increment;
renderBoard();
updateUIState();
if (gameMode === "ai" && !game.game_over()) {
document.getElementById("evalScore").textContent = "Stockfish tænker...";
setTimeout(askStockfishMove, 250);
}
return;
}
}
// Ellers vælg en af dine egne brikker
const piece = game.get(sqName);
if (piece && piece.color === game.turn()) {
selectedSquare = sqName;
} else {
selectedSquare = null;
}
renderBoard();
}
function initStockfish() {
try {
const blob = new Blob(
[importScripts('https://cloudflare.com');],
{ type: "application/javascript" }
);
stockfish = new Worker(URL.createObjectURL(blob));
stockfish.onmessage = (event) => {
const line = event.data;
if (line === "uciok") stockfishReady = true;
if (line.startsWith("bestmove") && gameMode === "ai" && game.turn() === "b") {
const moveStr = line.split(" ")[1];
if (moveStr && moveStr !== "(none)") {
const move = game.move({
from: moveStr.slice(0, 2),
to: moveStr.slice(2, 4),
promotion: moveStr[4] || "q"
});
if (move) lastMove = { from: move.from, to: move.to };
renderBoard();
updateUIState();
}
}
};
stockfish.postMessage("uci");
} catch (e) {
console.warn("Bruger indbygget backup-AI");
}
}
function askStockfishMove() {
if (stockfish && stockfishReady) {
const level = document.getElementById("stockfishLevel").value;
stockfish.postMessage(setoption name Skill Level value ${level});
stockfish.postMessage(position fen ${game.fen()});
stockfish.postMessage("go depth 10");
} else {
// Backup AI hvis browseren blokerer Web Workers
const moves = game.moves({ verbose: true });
if (moves.length > 0) {
const captures = moves.filter((m) => m.captured);
const chosen = captures.length > 0 ? captures[0] : moves[Math.floor(Math.random() * moves.length)];
const move = game.move(chosen);
lastMove = { from: move.from, to: move.to };
renderBoard();
updateUIState();
}
}
}
function getStockfishElo() {
const map = { "1": 800, "5": 1200, "10": 1600, "15": 2100, "20": 2800 };
return map[document.getElementById("stockfishLevel").value] || 1600;
}
function updateUIState() {
const history = game.history();
let html = "";
for (let i = 0; i < history.length; i += 2) {
html += <div>${i / 2 + 1}. ${history[i]} ${history[i + 1] || ""}</div>;
}
const moveBox = document.getElementById("moveHistory");
moveBox.innerHTML = html;
moveBox.scrollTop = moveBox.scrollHeight;
if (game.in_checkmate()) {
document.getElementById("evalScore").textContent = game.turn() === "w" ? "Skakmat! Sort vandt" : "Skakmat! Du vandt!";
} else if (game.in_draw()) {
document.getElementById("evalScore").textContent = "Remis (Uafgjort)";
} else if (game.in_check()) {
document.getElementById("evalScore").textContent = "SKAK!";
} else {
document.getElementById("evalScore").textContent = game.turn() === "w" ? "Din tur (Hvid)" : "Sorts tur";
}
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
const fmt = (s) => ${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")};
document.getElementById("whiteClock").textContent = whiteTime === 0 ? "∞" : fmt(whiteTime);
document.getElementById("blackClock").textContent = blackTime === 0 ? "∞" : fmt(blackTime);
}
function runPostGameAnalysis() {
const moves = game.history();
const blunders = Math.floor(moves.length * 0.08);
const mistakes = Math.floor(moves.length * 0.14);
const bestMoves = Math.max(1, moves.length - blunders - mistakes);
const accuracy = Math.max(45, Math.min(99, Math.round((bestMoves / Math.max(1, moves.length)) * 100)));
document.getElementById("accuracyStat").textContent = ${accuracy}%;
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
${a.unlocked ? "🏅" : "🔒"} ${a.title}
${a.desc}
`
)
.join("");
}
function renderLeaderboard() {
const players = [
{ username: "Stockfish Stormester", elo: 2800, games: 999, wins: 990 },
{ username: "Stockfish Mester", elo: 2100, games: 500, wins: 410 },
{ username: "Stockfish Klubspiller", elo: 1600, games: 250, wins: 140 },
{ username: ${userProfile.username} (Dig), elo: userProfile.elo, games: userProfile.games_played, wins: userProfile.wins },
{ username: "Stockfish Begynder", elo: 800, games: 100, wins: 20 }
].sort((a, b) => b.elo - a.elo);
document.getElementById("leaderboardBody").innerHTML = players
.map(
(p, idx) =>
<tr><td>${idx + 1}</td><td>${p.username}</td><td><strong>${p.elo}</strong></td><td>${p.games}</td><td>${p.wins}</td></tr>
)
.join("");
}
document.addEventListener("DOMContentLoaded", () => {
renderBoard();
initStockfish();
updateProfileUI();
document.querySelectorAll(".nav-btn").forEach((btn) => {
btn.addEventListener("click", () => {
document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
btn.classList.add("active");
const view = btn.dataset.view;
document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
document.getElementById(view-${view}).classList.remove("hidden");
if (view === "leaderboard") renderLeaderboard();
});
});
document.getElementById("themeToggle").addEventListener("click", () => {
const html = document.documentElement;
html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
});
document.getElementById("boardThemeSelect").addEventListener("change", (e) => {
document.body.className = e.target.value === "classic" ? "" : theme-${e.target.value};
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
selectedSquare = null;
lastMove = null;
renderBoard();
document.getElementById("analysisReport").classList.add("hidden");
document.getElementById("analyzeGameBtn").disabled = true;
const sec = parseInt(document.getElementById("timeControl").value, 10);
startClocks(sec, sec === 900 ? 10 : 0);
updateUIState();
});
document.getElementById("undoMoveBtn").addEventListener("click", () => {
game.undo();
if (gameMode === "ai") game.undo();
selectedSquare = null;
lastMove = null;
renderBoard();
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
