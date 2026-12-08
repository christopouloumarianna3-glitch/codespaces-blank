const boardElement = document.getElementById("board");
const cells = [...document.querySelectorAll(".cell")];
const statusText = document.getElementById("statusText");
const newRoundButton = document.getElementById("newRoundButton");
const restartButton = document.getElementById("restartButton");
const scoreX = document.getElementById("scoreX");
const scoreO = document.getElementById("scoreO");
const scoreDraw = document.getElementById("scoreDraw");
const playerXScore = document.getElementById("playerXScore");
const playerOScore = document.getElementById("playerOScore");

const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let board = Array(9).fill("");
let currentPlayer = "X";
let gameOver = false;
let aiThinking = false;
let roundId = 0;
let scores = { X: 0, O: 0, draw: 0 };

const humanTurnLines = [
  "Your move, champion.",
  "Your turn. Try not to panic.",
  "The board awaits your genius.",
  "Go on, surprise the robot.",
];

const aiMoveLines = [
  "Beep boop. That seemed clever.",
  "I have consulted the ancient manual.",
  "A bold move. I respect the chaos.",
  "My tiny robot brain approves.",
];

const aiWinLines = [
  "I win! Please hold your applause.",
  "Beep boop. Victory tastes like batteries.",
  "Another triumph for Team Toaster.",
];

const humanWinLines = [
  "You win! I was distracted by a software update.",
  "Well played. I shall blame the internet.",
  "Victory is yours. I demand a rematch.",
];

function randomLine(lines) {
  return lines[Math.floor(Math.random() * lines.length)];
}

function getWinner() {
  for (const line of winningLines) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line };
    }
  }
  return null;
}

function updateStatus(message) {
  if (message) {
    statusText.textContent = message;
    return;
  }

  const mark = document.createElement("span");
  mark.className = "status-mark";
  mark.textContent = currentPlayer;
  mark.style.color = currentPlayer === "X" ? "var(--x)" : "var(--o)";

  statusText.replaceChildren(mark, document.createTextNode(
    currentPlayer === "X" ? randomLine(humanTurnLines) : "The AI is plotting...",
  ));
}

function updateActivePlayer() {
  playerXScore.classList.toggle("active", !gameOver && currentPlayer === "X");
  playerOScore.classList.toggle("active", !gameOver && (currentPlayer === "O" || aiThinking));
}

function makeMove(index, player) {
  board[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.add("filled", player.toLowerCase());
  cell.setAttribute("aria-label", `${cell.getAttribute("aria-label")}, ${player}`);

  const winner = getWinner();
  if (winner) {
    gameOver = true;
    scores[winner.player]++;
    scoreX.textContent = scores.X;
    scoreO.textContent = scores.O;
    winner.line.forEach((position) => cells[position].classList.add("winner"));
    updateStatus(winner.player === "X" ? randomLine(humanWinLines) : randomLine(aiWinLines));
    updateActivePlayer();
    return;
  }

  if (board.every(Boolean)) {
    gameOver = true;
    scores.draw++;
    scoreDraw.textContent = scores.draw;
    updateStatus("A draw! The board has chosen peace.");
    playerXScore.classList.remove("active");
    playerOScore.classList.remove("active");
    return;
  }

  currentPlayer = player === "X" ? "O" : "X";
  updateStatus(player === "O" ? randomLine(humanTurnLines) : undefined);
  updateActivePlayer();
  if (currentPlayer === "O") scheduleAiMove();
}

function findImmediateMove(player) {
  for (let index = 0; index < board.length; index++) {
    if (board[index]) continue;
    board[index] = player;
    const wins = Boolean(getWinner());
    board[index] = "";
    if (wins) return index;
  }
  return -1;
}

function chooseAiMove() {
  const winningMove = findImmediateMove("O");
  if (winningMove !== -1) return winningMove;

  const blockingMove = findImmediateMove("X");
  if (blockingMove !== -1) return blockingMove;

  const available = board
    .map((value, index) => value ? -1 : index)
    .filter((index) => index !== -1);
  const preferred = [4, 0, 2, 6, 8, 1, 3, 5, 7].filter((index) => available.includes(index));
  const topChoices = preferred.slice(0, Math.min(3, preferred.length));
  return topChoices[Math.floor(Math.random() * topChoices.length)];
}

function scheduleAiMove() {
  aiThinking = true;
  updateStatus();
  updateActivePlayer();
  const thisRound = roundId;

  window.setTimeout(() => {
    if (thisRound !== roundId || gameOver) return;
    aiThinking = false;
    makeMove(chooseAiMove(), "O");
  }, 550);
}

function startNewRound() {
  roundId++;
  board = Array(9).fill("");
  currentPlayer = "X";
  gameOver = false;
  aiThinking = false;
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.className = "cell";
  });
  cells.forEach((cell, index) => {
    const labels = [
      "Top left", "Top center", "Top right",
      "Middle left", "Center", "Middle right",
      "Bottom left", "Bottom center", "Bottom right",
    ];
    cell.setAttribute("aria-label", labels[index]);
  });
  updateStatus();
  updateActivePlayer();
}

function resetGame() {
  scores = { X: 0, O: 0, draw: 0 };
  scoreX.textContent = "0";
  scoreO.textContent = "0";
  scoreDraw.textContent = "0";
  startNewRound();
}

boardElement.addEventListener("click", (event) => {
  const cell = event.target.closest(".cell");
  if (!cell) return;
  if (currentPlayer !== "X" || aiThinking) return;
  const index = Number(cell.dataset.index);
  if (board[index] || gameOver) return;
  makeMove(index, "X");
});

newRoundButton.addEventListener("click", startNewRound);
restartButton.addEventListener("click", resetGame);
