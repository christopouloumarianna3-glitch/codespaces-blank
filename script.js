const SUITS = [
  { name: "hearts", symbol: "♥", color: "red" },
  { name: "diamonds", symbol: "♦", color: "red" },
  { name: "clubs", symbol: "♣", color: "black" },
  { name: "spades", symbol: "♠", color: "black" },
];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUIT_ORDER = ["hearts", "diamonds", "clubs", "spades"];
const COURT_CARDS = {
  11: { portrait: "🧌", title: "CHAOS INTERN", name: "goblin intern" },
  12: { portrait: "🧙‍♀️", title: "WIFI WITCH", name: "Wi-Fi witch" },
  13: { portrait: "👑", title: "SNACK CEO", name: "snack CEO" },
};
const QUIPS = {
  newGame: [
    "The goblin shuffled. It claims the cards were like that already.",
    "Fresh deck, fresh start, same questionable life choices.",
    "The goblin dealt. It would like credit for the whole thing.",
  ],
  select: [
    "A promising card. The goblin has no idea why.",
    "Excellent choice. Probably. The goblin is not certified.",
    "That card has been selected for a very important meeting.",
  ],
  draw: [
    "New card! The goblin shuffled these with its elbows.",
    "Stock draw. The goblin calls this inventory management.",
    "A card appears. It looks nervous.",
  ],
  recycle: [
    "The waste pile has been recycled. The goblin calls it circular chaos.",
    "Back in the deck you go. Nobody saw anything.",
  ],
  flip: [
    "Plot twist: cardboard.",
    "A face-up card! It was just resting its eyes.",
    "The goblin flipped it. Please do not ask about its technique.",
  ],
  move: [
    "Card promoted. The goblin wants a raise.",
    "That was legal. Legal is not the same as wise.",
    "The goblin nodded. It may have been a sneeze.",
    "Excellent. Nobody tell the deck it can be rearranged.",
  ],
  foundation: [
    "One step closer to freedom. The goblin is still on the clock.",
    "A suit goes home. Unlike the goblin, who lives in the supply closet.",
    "Neatly filed. The goblin has never filed anything in its life.",
  ],
  undo: [
    "Rewound. The goblin insists it was a rehearsal.",
    "History has been mildly edited.",
    "A do-over! The goblin calls it creative accounting.",
  ],
};
const tableauElement = document.getElementById("tableau");
const foundationsElement = document.getElementById("foundations");
const stockElement = document.getElementById("stock");
const wasteElement = document.getElementById("waste");
const moveCountElement = document.getElementById("moveCount");
const timerElement = document.getElementById("timer");
const undoButton = document.getElementById("undoButton");
const gameMessage = document.getElementById("gameMessage");

let state;
let history = [];
let selected = null;
let moveCount = 0;
let startedAt = null;
let elapsedBeforeStart = 0;

function createDeck() {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank, index) => ({
      id: `${suit.name}-${index + 1}`,
      rank,
      value: index + 1,
      suit: suit.name,
      symbol: suit.symbol,
      color: suit.color,
      faceUp: false,
    })),
  );
}

function shuffle(cards) {
  for (let index = cards.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [cards[index], cards[swapIndex]] = [cards[swapIndex], cards[index]];
  }
  return cards;
}

function newGame() {
  const deck = shuffle(createDeck());
  const tableau = Array.from({ length: 7 }, () => []);
  for (let pileIndex = 0; pileIndex < tableau.length; pileIndex++) {
    for (let cardIndex = 0; cardIndex <= pileIndex; cardIndex++) {
      const card = deck.pop();
      card.faceUp = cardIndex === pileIndex;
      tableau[pileIndex].push(card);
    }
  }

  state = { stock: deck, waste: [], foundations: [[], [], [], []], tableau };
  history = [];
  selected = null;
  moveCount = 0;
  startedAt = null;
  elapsedBeforeStart = 0;
  sayRandom("newGame");
  updateStats();
  render();
}

function saveHistory() {
  history.push({
    state: JSON.parse(JSON.stringify(state)),
    moveCount,
    elapsedBeforeStart: getElapsedSeconds(),
  });
  undoButton.disabled = false;
  startClock();
}

function undo() {
  const previous = history.pop();
  if (!previous) return;
  state = previous.state;
  moveCount = previous.moveCount;
  elapsedBeforeStart = previous.elapsedBeforeStart;
  startedAt = elapsedBeforeStart ? Date.now() : null;
  selected = null;
  sayRandom("undo");
  undoButton.disabled = history.length === 0;
  updateStats();
  render();
}

function startClock() {
  if (startedAt === null) startedAt = Date.now();
}

function getElapsedSeconds() {
  const runningSeconds = startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000);
  return elapsedBeforeStart + runningSeconds;
}

function updateStats() {
  moveCountElement.textContent = String(moveCount);
  const seconds = getElapsedSeconds();
  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secondsText = String(seconds % 60).padStart(2, "0");
  timerElement.textContent = `${minutesText}:${secondsText}`;
}

function sourceForCard(cardElement) {
  return {
    type: cardElement.dataset.source,
    index: Number(cardElement.dataset.pileIndex),
    startIndex: Number(cardElement.dataset.startIndex),
  };
}

function sameSource(first, second) {
  return first && second && first.type === second.type && first.index === second.index &&
    first.startIndex === second.startIndex;
}

function getSourceCards(source) {
  if (source.type === "tableau") return state.tableau[source.index].slice(source.startIndex);
  if (source.type === "waste") return state.waste.length ? [state.waste.at(-1)] : [];
  if (source.type === "foundation") return state.foundations[source.index].length
    ? [state.foundations[source.index].at(-1)]
    : [];
  return [];
}

function removeSourceCards(source) {
  if (source.type === "tableau") {
    const removed = state.tableau[source.index].splice(source.startIndex);
    const newTop = state.tableau[source.index].at(-1);
    if (newTop && !newTop.faceUp) newTop.faceUp = true;
    return removed;
  }
  if (source.type === "waste") return [state.waste.pop()];
  if (source.type === "foundation") return [state.foundations[source.index].pop()];
  return [];
}

function canMoveToTableau(cards, pileIndex) {
  if (!cards.length) return false;
  const destination = state.tableau[pileIndex];
  const movingCard = cards[0];
  if (!destination.length) return movingCard.value === 13;
  const topCard = destination.at(-1);
  return topCard.faceUp && topCard.color !== movingCard.color &&
    topCard.value === movingCard.value + 1;
}

function canMoveToFoundation(cards, pileIndex) {
  if (cards.length !== 1) return false;
  const destination = state.foundations[pileIndex];
  const movingCard = cards[0];
  if (!destination.length) return movingCard.value === 1;
  const topCard = destination.at(-1);
  return topCard.suit === movingCard.suit && topCard.value + 1 === movingCard.value;
}

function moveCards(source, destinationType, destinationIndex) {
  if (!source || (source.type === destinationType && source.index === destinationIndex)) return false;
  const cards = getSourceCards(source);
  const canMove = destinationType === "tableau"
    ? canMoveToTableau(cards, destinationIndex)
    : canMoveToFoundation(cards, destinationIndex);
  if (!canMove) return false;

  saveHistory();
  const movingCards = removeSourceCards(source);
  if (destinationType === "tableau") state.tableau[destinationIndex].push(...movingCards);
  else state.foundations[destinationIndex].push(...movingCards);
  selected = null;
  moveCount++;
  if (!checkForWin()) sayRandom(destinationType === "foundation" ? "foundation" : "move");
  updateStats();
  render();
  return true;
}

function drawFromStock() {
  const isRecycling = state.stock.length === 0;
  if (state.stock.length) {
    saveHistory();
    const card = state.stock.pop();
    card.faceUp = true;
    state.waste.push(card);
    moveCount++;
  } else if (state.waste.length) {
    saveHistory();
    state.stock = state.waste.reverse().map((card) => ({ ...card, faceUp: false }));
    state.waste = [];
    moveCount++;
  } else {
    return;
  }
  selected = null;
  sayRandom(isRecycling ? "recycle" : "draw");
  updateStats();
  render();
}

function flipTopCard(pileIndex) {
  const pile = state.tableau[pileIndex];
  const topCard = pile.at(-1);
  if (!topCard || topCard.faceUp) return;
  saveHistory();
  topCard.faceUp = true;
  selected = null;
  moveCount++;
  sayRandom("flip");
  updateStats();
  render();
}

function checkForWin() {
  const cardsInFoundations = state.foundations.reduce((total, pile) => total + pile.length, 0);
  if (cardsInFoundations === 52) {
    gameMessage.textContent = `You won in ${moveCount} moves! The goblin promoted you to Assistant Regional Card Manager.`;
    return true;
  }
  return false;
}

function sayRandom(category) {
  const lines = QUIPS[category];
  gameMessage.textContent = lines[Math.floor(Math.random() * lines.length)];
}

function selectCard(source) {
  selected = sameSource(selected, source) ? null : source;
  sayRandom("select");
  render();
}

function handleCardClick(cardElement) {
  const source = sourceForCard(cardElement);
  if (cardElement.classList.contains("face-down")) {
    if (source.type === "tableau" && source.startIndex === state.tableau[source.index].length - 1) {
      flipTopCard(source.index);
    }
    return;
  }

  if (selected && source.type !== "waste" && !sameSource(selected, source)) {
    const destinationType = source.type === "foundation" ? "foundation" : "tableau";
    if (moveCards(selected, destinationType, source.index)) return;
  }
  selectCard(source);
}

function trySelectedMove(destinationType, destinationIndex) {
  if (!selected) return false;
  return moveCards(selected, destinationType, destinationIndex);
}

function handleDoubleClick(cardElement) {
  const source = sourceForCard(cardElement);
  if (cardElement.classList.contains("face-down")) return;
  const cards = getSourceCards(source);
  if (cards.length !== 1) return;
  const foundationIndex = SUIT_ORDER.indexOf(cards[0].suit);
  if (foundationIndex !== -1) moveCards(source, "foundation", foundationIndex);
}

function cardMarkup(card, source, startIndex, isSelected) {
  const button = document.createElement("button");
  const faceDown = !card.faceUp;
  const courtCard = COURT_CARDS[card.value];
  button.type = "button";
  button.className = `card ${faceDown ? "face-down" : card.color}${isSelected ? " selected" : ""}`;
  const cardName = courtCard ? `${card.rank} of ${card.suit}, ${courtCard.name}` : `${card.rank} of ${card.suit}`;
  button.setAttribute("aria-label", faceDown ? "Face-down card" : cardName);
  button.dataset.source = source.type;
  button.dataset.pileIndex = String(source.index);
  button.dataset.startIndex = String(startIndex);
  button.draggable = !faceDown;

  if (!faceDown) {
    const corner = document.createElement("span");
    corner.className = "card-corner";
    const rank = document.createElement("span");
    rank.textContent = card.rank;
    const smallSuit = document.createElement("span");
    smallSuit.className = "suit-small";
    smallSuit.textContent = card.symbol;
    corner.append(rank, smallSuit);
    const reverseCorner = document.createElement("span");
    reverseCorner.className = "card-corner bottom-corner";
    reverseCorner.setAttribute("aria-hidden", "true");
    const reverseRank = document.createElement("span");
    reverseRank.textContent = card.rank;
    const reverseSuit = document.createElement("span");
    reverseSuit.className = "suit-small";
    reverseSuit.textContent = card.symbol;
    reverseCorner.append(reverseRank, reverseSuit);

    const art = document.createElement("span");
    art.className = "card-art";
    art.setAttribute("aria-hidden", "true");
    if (courtCard) {
      art.classList.add("court-art");
      const portrait = document.createElement("span");
      portrait.className = "court-portrait";
      portrait.textContent = courtCard.portrait;
      const label = document.createElement("span");
      label.className = "court-label";
      label.textContent = courtCard.title;
      art.append(portrait, label);
    } else if (card.value === 1) {
      art.classList.add("ace-art");
      const symbol = document.createElement("span");
      symbol.className = "card-center";
      symbol.textContent = card.symbol;
      const label = document.createElement("span");
      label.className = "ace-label";
      label.textContent = "THE MVP";
      art.append(symbol, label);
    } else {
      art.classList.add("pip-grid");
      for (let pip = 0; pip < card.value; pip++) {
        const symbol = document.createElement("span");
        symbol.textContent = card.symbol;
        art.append(symbol);
      }
    }
    button.append(corner, art, reverseCorner);
  }
  return button;
}

function render() {
  tableauElement.replaceChildren();
  foundationsElement.replaceChildren();
  wasteElement.replaceChildren();

  stockElement.classList.toggle("empty", state.stock.length === 0);
  stockElement.replaceChildren();
  stockElement.setAttribute("aria-label", state.stock.length
    ? `Draw from stock, ${state.stock.length} cards remaining`
    : "Recycle waste pile");
  if (state.stock.length) {
    const back = document.createElement("span");
    back.className = "stock-back";
    back.setAttribute("aria-hidden", "true");
    stockElement.append(back);
  }

  for (let index = 0; index < state.foundations.length; index++) {
    const pile = document.createElement("div");
    const suit = SUIT_ORDER[index];
    pile.className = "pile foundation-pile";
    pile.dataset.type = "foundation";
    pile.dataset.index = String(index);
    pile.dataset.suit = suit;
    pile.setAttribute("aria-label", `${suit} foundation`);
    const cards = state.foundations[index];
    if (cards.length) {
      const source = { type: "foundation", index, startIndex: cards.length - 1 };
      pile.append(cardMarkup(cards.at(-1), source, source.startIndex, sameSource(selected, source)));
    }
    foundationsElement.append(pile);
  }

  if (state.waste.length) {
    const source = { type: "waste", index: 0, startIndex: 0 };
    wasteElement.append(cardMarkup(state.waste.at(-1), source, 0, sameSource(selected, source)));
  }

  state.tableau.forEach((cards, pileIndex) => {
    const pile = document.createElement("div");
    pile.className = "pile tableau-pile";
    pile.dataset.type = "tableau";
    pile.dataset.index = String(pileIndex);
    pile.setAttribute("aria-label", `Tableau pile ${pileIndex + 1}`);
    const offset = window.matchMedia("(max-width: 720px)").matches ? 23 : 29;
    let verticalOffset = 0;
    cards.forEach((card, cardIndex) => {
      const source = { type: "tableau", index: pileIndex, startIndex: cardIndex };
      const button = cardMarkup(card, source, cardIndex,
        selected?.type === "tableau" && selected.index === pileIndex && cardIndex >= selected.startIndex);
      button.style.top = `${verticalOffset}px`;
      pile.append(button);
      verticalOffset += card.faceUp ? offset : 16;
    });
    pile.style.height = `${Math.max(190, 140 + verticalOffset + 8)}px`;
    tableauElement.append(pile);
  });
}

function handleDrop(event, destinationType, destinationIndex) {
  event.preventDefault();
  const rawSource = event.dataTransfer.getData("text/plain");
  if (!rawSource) return;
  let source;
  try {
    source = JSON.parse(rawSource);
  } catch {
    return;
  }
  moveCards(source, destinationType, destinationIndex);
}

document.getElementById("newGameButton").addEventListener("click", newGame);
undoButton.addEventListener("click", undo);
stockElement.addEventListener("click", drawFromStock);

document.querySelector(".table").addEventListener("click", (event) => {
  const card = event.target.closest(".card");
  if (card) {
    handleCardClick(card);
    return;
  }
  const pile = event.target.closest(".pile");
  if (pile) trySelectedMove(pile.dataset.type, Number(pile.dataset.index));
});

document.querySelector(".table").addEventListener("dblclick", (event) => {
  const card = event.target.closest(".card");
  if (card) handleDoubleClick(card);
});

document.querySelector(".table").addEventListener("dragstart", (event) => {
  const card = event.target.closest(".card");
  if (!card || card.classList.contains("face-down")) {
    event.preventDefault();
    return;
  }
  event.dataTransfer.setData("text/plain", JSON.stringify(sourceForCard(card)));
  event.dataTransfer.effectAllowed = "move";
});

document.querySelector(".table").addEventListener("dragover", (event) => {
  const pile = event.target.closest(".pile");
  if (!pile) return;
  event.preventDefault();
  pile.classList.add("drag-over");
});

document.querySelector(".table").addEventListener("dragleave", (event) => {
  const pile = event.target.closest(".pile");
  if (pile && !pile.contains(event.relatedTarget)) pile.classList.remove("drag-over");
});

document.querySelector(".table").addEventListener("drop", (event) => {
  const pile = event.target.closest(".pile");
  if (!pile) return;
  pile.classList.remove("drag-over");
  handleDrop(event, pile.dataset.type, Number(pile.dataset.index));
});

window.setInterval(updateStats, 1000);
newGame();
