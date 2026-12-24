(() => {
"use strict";
const ui = window.PliesttUI;
const eggs = window.PliesttEasterEggs;
const games = window.PliesttMinigames;
if (!ui || !eggs || !games) return;
const MODES = {
normal: { label: "Обычный", width: 15, height: 15, multiplier: 1, fog: 0 },
hard: { label: "Сложный", width: 19, height: 19, multiplier: 1.32, fog: 0 },
lost: { label: "Потерянный", width: 23, height: 23, multiplier: 1.72, fog: 3 },
};
const DIRECTIONS = [[0, -2], [2, 0], [0, 2], [-2, 0]];
const STEP_DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const shuffle = (items, random) => {
const result = [...items];
for (let index = result.length - 1; index > 0; index -= 1) {
const swap = Math.floor(random() * (index + 1));
[result[index], result[swap]] = [result[swap], result[index]];
}
return result;
};
const keyOf = (x, y) => `${x}:${y}`;
const parseKey = (value) => value.split(":").map(Number);
const generateMaze = (modeKey, seed) => {
const mode = MODES[modeKey] || MODES.normal;
const random = games.seededRandom(seed);
const grid = Array.from({ length: mode.height }, () => Array(mode.width).fill(1));
const stack = [[1, 1]];
grid[1][1] = 0;
while (stack.length) {
const [x, y] = stack[stack.length - 1];
const options = shuffle(DIRECTIONS, random).filter(([dx, dy]) => {
const nx = x + dx;
const ny = y + dy;
return nx > 0 && ny > 0 && nx < mode.width - 1 && ny < mode.height - 1 && grid[ny][nx] === 1;
});
if (!options.length) {
stack.pop();
continue;
}
const [dx, dy] = options[0];
grid[y + dy / 2][x + dx / 2] = 0;
grid[y + dy][x + dx] = 0;
stack.push([x + dx, y + dy]);
}
const distances = new Map([[keyOf(1, 1), 0]]);
const queue = [[1, 1]];
let farthest = [1, 1];
while (queue.length) {
const [x, y] = queue.shift();
const distance = distances.get(keyOf(x, y));
if (distance > distances.get(keyOf(...farthest))) farthest = [x, y];
STEP_DIRECTIONS.forEach(([dx, dy]) => {
const nx = x + dx;
const ny = y + dy;
const key = keyOf(nx, ny);
if (grid[ny]?.[nx] !== 0 || distances.has(key)) return;
distances.set(key, distance + 1);
queue.push([nx, ny]);
});
}
let open = 0;
let deadEnds = 0;
let branches = 0;
grid.forEach((row, y) => row.forEach((cell, x) => {
if (cell) return;
open += 1;
const degree = STEP_DIRECTIONS.reduce((sum, [dx, dy]) => sum + (grid[y + dy]?.[x + dx] === 0 ? 1 : 0), 0);
if (degree === 1) deadEnds += 1;
if (degree >= 3) branches += 1;
}));
const shortest = distances.get(keyOf(...farthest));
const complexity = 1 + deadEnds / Math.max(18, open) * 2.8 + branches / Math.max(18, open) * 2.2;
return {
modeKey,
mode,
seed: seed >>> 0,
grid,
start: { x: 1, y: 1 },
exit: { x: farthest[0], y: farthest[1] },
shortest,
complexity,
deadEnds,
branches,
};
};
const calculateRating = (maze, steps, seconds) => {
const efficiency = Math.min(1, maze.shortest / Math.max(maze.shortest, steps));
const target = Math.max(12, maze.shortest * 0.42 + maze.mode.width * 0.32);
const tempo = Math.min(1.2, target / Math.max(1, seconds));
const performance = 0.62 * efficiency + 0.38 * tempo;
return Math.max(1, Math.round(720 * maze.mode.multiplier * maze.complexity * performance));
};
let game = null;
const openEscape = (trigger) => {
if (!game) {
const { dialog, body } = games.createDialog("escape-game", "404 Escape", "Миниигра · навигация", "escape-dialog");
const intro = document.createElement("p");
intro.className = "minigame-intro";
intro.textContent = "Каждый маршрут генерируется заново и всегда имеет выход. Рекорд зависит от сложности, времени и эффективности пути.";
const toolbar = document.createElement("div");
toolbar.className = "escape-toolbar";
const modeLabel = document.createElement("label");
modeLabel.textContent = "Сложность";
const modeSelect = document.createElement("select");
Object.entries(MODES).forEach(([value, definition]) => {
const option = document.createElement("option");
option.value = value;
option.textContent = definition.label;
modeSelect.append(option);
});
modeLabel.append(modeSelect);
const seedLabel = document.createElement("span");
seedLabel.className = "escape-seed";
toolbar.append(modeLabel, seedLabel);
const stats = document.createElement("div");
stats.className = "minigame-stats escape-stats";
const timer = document.createElement("span");
const moves = document.createElement("span");
const rating = document.createElement("span");
stats.append(timer, moves, rating);
const status = document.createElement("p");
status.className = "minigame-status";
status.setAttribute("aria-live", "polite");
const mazeNode = document.createElement("div");
mazeNode.className = "escape-maze";
mazeNode.setAttribute("role", "img");
mazeNode.setAttribute("aria-label", "Сгенерированный лабиринт 404");
const controls = document.createElement("div");
controls.className = "escape-controls";
const directions = [
["↑", 0, -1, "Вверх"], ["←", -1, 0, "Влево"],
["↓", 0, 1, "Вниз"], ["→", 1, 0, "Вправо"],
];
directions.forEach(([label, dx, dy, aria]) => {
const button = document.createElement("button");
button.type = "button";
button.textContent = label;
button.setAttribute("aria-label", aria);
button.dataset.dx = String(dx);
button.dataset.dy = String(dy);
controls.append(button);
});
const actions = document.createElement("div");
actions.className = "minigame-actions";
const repeat = document.createElement("button");
repeat.type = "button";
repeat.className = "button button-secondary";
repeat.textContent = "Повторить маршрут";
const fresh = document.createElement("button");
fresh.type = "button";
fresh.className = "button button-primary";
fresh.textContent = "Новый маршрут";
actions.append(repeat, fresh);
body.append(intro, toolbar, stats, status, mazeNode, controls, actions);
const state = {
dialog, modeSelect, seedLabel, timer, moves, rating, status, mazeNode, controls,
maze: null, cells: [], position: null, steps: 0, won: false,
startedAt: 0, elapsedBeforePause: 0, pauseStarted: 0, ticker: 0, lastMoveAt: 0,
};
const elapsed = () => {
if (!state.startedAt) return 0;
const end = state.pauseStarted || performance.now();
return Math.max(0, (end - state.startedAt - state.elapsedBeforePause) / 1000);
};
const bestLabel = () => {
const value = Number(eggs.getStat("404-escape", "bestRating", 0)) || 0;
return value ? `Рекорд: ${value}` : "Рекорд: —";
};
const updateStats = () => {
state.timer.textContent = `Время: ${elapsed().toFixed(1)} сек.`;
state.moves.textContent = `Шаги: ${state.steps}`;
state.rating.textContent = bestLabel();
if (dialog.open) games.setTitle("escape", `404 Escape — ${elapsed().toFixed(1)}s`);
};
const startTimer = () => {
if (state.startedAt) return;
state.startedAt = performance.now();
state.ticker = window.setInterval(updateStats, 100);
};
const stopTimer = () => {
if (state.ticker) window.clearInterval(state.ticker);
state.ticker = 0;
};
const renderVisibility = () => {
if (!state.maze?.mode.fog) return;
state.cells.forEach((cell) => {
const distance = Math.abs(Number(cell.dataset.x) - state.position.x) + Math.abs(Number(cell.dataset.y) - state.position.y);
cell.classList.toggle("is-fogged", distance > state.maze.mode.fog && !cell.classList.contains("escape-exit"));
});
};
const renderPlayer = () => {
state.cells.forEach((cell) => cell.classList.remove("is-player"));
state.cells.find((cell) => Number(cell.dataset.x) === state.position.x && Number(cell.dataset.y) === state.position.y)?.classList.add("is-player");
renderVisibility();
updateStats();
};
const build = (seed = games.randomSeed()) => {
stopTimer();
state.maze = generateMaze(modeSelect.value, seed);
state.position = { ...state.maze.start };
state.steps = 0;
state.won = false;
state.startedAt = 0;
state.elapsedBeforePause = 0;
state.pauseStarted = 0;
state.cells = [];
mazeNode.textContent = "";
mazeNode.style.setProperty("--maze-size", String(state.maze.mode.width));
mazeNode.classList.toggle("is-lost", Boolean(state.maze.mode.fog));
state.maze.grid.forEach((row, y) => row.forEach((cell, x) => {
const node = document.createElement("span");
const isExit = x === state.maze.exit.x && y === state.maze.exit.y;
node.className = `escape-cell ${cell ? "escape-wall" : isExit ? "escape-exit" : "escape-path"}`;
node.dataset.x = String(x);
node.dataset.y = String(y);
if (isExit) node.textContent = "↗";
mazeNode.append(node);
state.cells.push(node);
}));
seedLabel.textContent = `Маршрут ${state.maze.seed.toString(16).toUpperCase().padStart(8, "0")}`;
status.textContent = "Таймер запустится после первого шага.";
renderPlayer();
};
const finish = () => {
state.won = true;
stopTimer();
const seconds = elapsed();
const score = calculateRating(state.maze, state.steps, seconds);
const oldBest = Number(eggs.getStat("404-escape", "bestRating", 0)) || 0;
if (score > oldBest) eggs.setStat("404-escape", "bestRating", score);
const modeKey = `best-${state.maze.modeKey}`;
const modeBest = Number(eggs.getStat("404-escape", modeKey, 0)) || 0;
if (score > modeBest) eggs.setStat("404-escape", modeKey, score);
const efficiency = Math.round(state.maze.shortest / Math.max(state.maze.shortest, state.steps) * 100);
status.textContent = `Маршрут найден. Эффективность ${efficiency}%, Navigation Rating ${score}.`;
updateStats();
};
const move = (dx, dy) => {
if (!dialog.open || state.won || state.pauseStarted) return;
const now = performance.now();
if (now - state.lastMoveAt < 54) return;
state.lastMoveAt = now;
const x = state.position.x + dx;
const y = state.position.y + dy;
if (state.maze.grid[y]?.[x] !== 0) return;
startTimer();
state.position = { x, y };
state.steps += 1;
if (x === state.maze.exit.x && y === state.maze.exit.y) finish();
renderPlayer();
};
controls.addEventListener("click", (event) => {
const button = event.target.closest("button[data-dx]");
if (!button) return;
move(Number(button.dataset.dx), Number(button.dataset.dy));
});
document.addEventListener("keydown", (event) => {
if (!dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
const direction = {
arrowup: [0, -1], w: [0, -1], arrowleft: [-1, 0], a: [-1, 0],
arrowdown: [0, 1], s: [0, 1], arrowright: [1, 0], d: [1, 0],
}[event.key.toLowerCase()];
if (!direction) return;
event.preventDefault();
move(...direction);
});
modeSelect.addEventListener("change", () => build());
repeat.addEventListener("click", () => build(state.maze.seed));
fresh.addEventListener("click", () => build());
document.addEventListener("visibilitychange", () => {
if (!dialog.open || !state.startedAt || state.won) return;
if (document.hidden && !state.pauseStarted) {
state.pauseStarted = performance.now();
status.textContent = "Пауза: вкладка скрыта.";
} else if (!document.hidden && state.pauseStarted) {
state.elapsedBeforePause += performance.now() - state.pauseStarted;
state.pauseStarted = 0;
status.textContent = "Маршрут продолжен.";
}
});
ui.on("dialog:close", ({ dialog: closed }) => {
if (closed !== dialog) return;
stopTimer();
games.restoreTitle("escape");
});
game = { ...state, build };
}
game.modeSelect.value = game.modeSelect.value || "normal";
game.build();
ui.openDialog(game.dialog, trigger);
};
window.PliesttEscape = Object.freeze({ open: openEscape });
})();
