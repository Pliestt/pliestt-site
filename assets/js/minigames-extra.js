(() => {
"use strict";
const ui = window.PliesttUI;
const eggs = window.PliesttEasterEggs;
const games = window.PliesttMinigames;
if (!ui || !eggs || !games) return;
const N = 1, E = 2, S = 4, W = 8;
const DIRS = [[0, -1, N, S], [1, 0, E, W], [0, 1, S, N], [-1, 0, W, E]];
const rotateMask = (mask, turns = 1) => {
let result = mask;
for (let i = 0; i < turns; i += 1) result = ((result << 1) & 15) | ((result & 8) ? 1 : 0);
return result;
};
const minTurnsTo = (current, target) => {
for (let turns = 0; turns < 4; turns += 1) if (rotateMask(current, turns) === target) return turns;
return 4;
};
const generateRoute = (seed) => {
const size = 5;
const random = games.seededRandom(seed);
const start = { x: 0, y: Math.floor(random() * size) };
const goal = { x: size - 1, y: Math.floor(random() * size) };
const visited = new Set([`${start.x}:${start.y}`]);
const stack = [[start.x, start.y]];
let finalPath = null;
while (stack.length && !finalPath) {
const [x, y] = stack[stack.length - 1];
if (x === goal.x && y === goal.y) {
finalPath = [...stack];
break;
}
const options = DIRS.map(([dx, dy]) => [x + dx, y + dy])
.filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < size && ny < size && !visited.has(`${nx}:${ny}`))
.sort((a, b) => {
const da = Math.abs(goal.x - a[0]) + Math.abs(goal.y - a[1]) - random() * 3;
const db = Math.abs(goal.x - b[0]) + Math.abs(goal.y - b[1]) - random() * 3;
return da - db;
});
if (!options.length) {
stack.pop();
continue;
}
const next = options[0];
visited.add(`${next[0]}:${next[1]}`);
stack.push(next);
}
const masks = Array.from({ length: size }, () => Array(size).fill(0));
const path = finalPath || [[start.x, start.y], [goal.x, goal.y]];
const connect = (a, b) => {
const dx = b[0] - a[0];
const dy = b[1] - a[1];
const direction = DIRS.find(([x, y]) => x === dx && y === dy);
if (!direction) return;
masks[a[1]][a[0]] |= direction[2];
masks[b[1]][b[0]] |= direction[3];
};
for (let i = 1; i < path.length; i += 1) connect(path[i - 1], path[i]);
const used = new Set(path.map(([x, y]) => `${x}:${y}`));
path.forEach(([x, y]) => {
if (random() > .42) return;
const options = DIRS.map(([dx, dy]) => [x + dx, y + dy])
.filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < size && ny < size && !used.has(`${nx}:${ny}`));
if (!options.length) return;
const branch = options[Math.floor(random() * options.length)];
connect([x, y], branch);
used.add(`${branch[0]}:${branch[1]}`);
});
const cells = [];
let minimum = 0;
masks.forEach((row, y) => row.forEach((correct, x) => {
if (!correct) {
cells.push({ x, y, correct: 0, mask: 0 });
return;
}
const turns = Math.floor(random() * 4);
const mask = rotateMask(correct, turns);
minimum += minTurnsTo(mask, correct);
cells.push({ x, y, correct, mask });
}));
if (!minimum) {
const item = cells.find((cell) => cell.correct && cell.x !== start.x && rotateMask(cell.correct, 1) !== cell.correct);
if (item) {
item.mask = rotateMask(item.mask, 1);
minimum = minTurnsTo(item.mask, item.correct);
}
}
return { seed: seed >>> 0, size, start, goal, cells, minimum, pathLength: path.length };
};
let routeGame = null;
const openRoute = (trigger) => {
if (!routeGame) {
const { dialog, body } = games.createDialog("route-game", "Static Route", "Миниигра · сеть", "route-dialog");
const intro = document.createElement("p");
intro.className = "minigame-intro";
intro.textContent = "Поворачивай сегменты и соедини источник с конечным узлом. Каждая сеть создаётся заново и имеет гарантированное решение.";
const stats = document.createElement("div");
stats.className = "minigame-stats route-stats";
const timer = document.createElement("span");
const rotations = document.createElement("span");
const best = document.createElement("span");
stats.append(timer, rotations, best);
const status = document.createElement("p");
status.className = "minigame-status";
status.setAttribute("aria-live", "polite");
const board = document.createElement("div");
board.className = "route-board";
board.setAttribute("aria-label", "Сеть статического маршрута");
const actions = document.createElement("div");
actions.className = "minigame-actions";
const repeat = document.createElement("button");
repeat.type = "button";
repeat.className = "button button-secondary";
repeat.textContent = "Повторить сеть";
const fresh = document.createElement("button");
fresh.type = "button";
fresh.className = "button button-primary";
fresh.textContent = "Новая сеть";
actions.append(repeat, fresh);
body.append(intro, stats, status, board, actions);
const state = { dialog, timer, rotations, best, status, board, puzzle: null, moves: 0, startedAt: 0, ticker: 0, won: false };
const elapsed = () => state.startedAt ? (performance.now() - state.startedAt) / 1000 : 0;
const updateStats = () => {
state.timer.textContent = `Время: ${elapsed().toFixed(1)} сек.`;
state.rotations.textContent = `Повороты: ${state.moves}`;
const record = Number(eggs.getStat("static-route", "bestRating", 0)) || 0;
state.best.textContent = record ? `Рекорд: ${record}` : "Рекорд: —";
if (dialog.open) games.setTitle("route", `Static Route — ${state.moves} rotations`);
};
const stopTimer = () => { if (state.ticker) window.clearInterval(state.ticker); state.ticker = 0; };
const cellAt = (x, y) => state.puzzle.cells.find((cell) => cell.x === x && cell.y === y);
const powered = () => {
const reached = new Set([`${state.puzzle.start.x}:${state.puzzle.start.y}`]);
const queue = [[state.puzzle.start.x, state.puzzle.start.y]];
while (queue.length) {
const [x, y] = queue.shift();
const cell = cellAt(x, y);
DIRS.forEach(([dx, dy, bit, opposite]) => {
if (!(cell.mask & bit)) return;
const next = cellAt(x + dx, y + dy);
const key = `${x + dx}:${y + dy}`;
if (!next || !(next.mask & opposite) || reached.has(key)) return;
reached.add(key);
queue.push([next.x, next.y]);
});
}
return reached;
};
const lineSvg = (mask) => {
const ns = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(ns, "svg");
svg.setAttribute("viewBox", "0 0 100 100");
DIRS.forEach(([, , bit], index) => {
if (!(mask & bit)) return;
const line = document.createElementNS(ns, "line");
const ends = [[50, 50, 50, 0], [50, 50, 100, 50], [50, 50, 50, 100], [50, 50, 0, 50]][index];
["x1", "y1", "x2", "y2"].forEach((name, i) => line.setAttribute(name, ends[i]));
svg.append(line);
});
const center = document.createElementNS(ns, "circle");
center.setAttribute("cx", "50"); center.setAttribute("cy", "50"); center.setAttribute("r", "8");
svg.append(center);
return svg;
};
const render = () => {
const reached = powered();
[...board.children].forEach((button) => {
const cell = cellAt(Number(button.dataset.x), Number(button.dataset.y));
button.textContent = "";
if (cell.mask) button.append(lineSvg(cell.mask));
button.classList.toggle("is-powered", reached.has(`${cell.x}:${cell.y}`));
});
updateStats();
};
const win = () => {
state.won = true;
stopTimer();
const seconds = elapsed();
const efficiency = Math.min(1.25, state.puzzle.minimum / Math.max(1, state.moves));
const complexity = 1 + state.puzzle.pathLength / 28 + state.puzzle.minimum / 36;
const tempo = Math.min(1.2, Math.max(12, state.puzzle.minimum * 1.7) / Math.max(1, seconds));
const score = Math.round(650 * complexity * (.64 * efficiency + .36 * tempo));
const old = Number(eggs.getStat("static-route", "bestRating", 0)) || 0;
if (score > old) eggs.setStat("static-route", "bestRating", score);
status.textContent = `Маршрут активен. Route Rating ${score}.`;
updateStats();
};
const build = (seed = games.randomSeed()) => {
stopTimer();
state.puzzle = generateRoute(seed);
state.moves = 0;
state.startedAt = 0;
state.won = false;
board.textContent = "";
state.puzzle.cells.forEach((cell) => {
const button = document.createElement("button");
button.type = "button";
button.className = "route-cell";
button.dataset.x = String(cell.x);
button.dataset.y = String(cell.y);
button.disabled = !cell.correct;
if (cell.x === state.puzzle.start.x && cell.y === state.puzzle.start.y) button.classList.add("is-source");
if (cell.x === state.puzzle.goal.x && cell.y === state.puzzle.goal.y) button.classList.add("is-goal");
button.setAttribute("aria-label", cell.correct ? "Повернуть сегмент сети" : "Пустая клетка");
board.append(button);
});
status.textContent = `Сеть ${state.puzzle.seed.toString(16).toUpperCase().padStart(8, "0")}.`;
render();
};
board.addEventListener("click", (event) => {
const button = event.target.closest("button.route-cell:not(:disabled)");
if (!button || state.won) return;
const cell = cellAt(Number(button.dataset.x), Number(button.dataset.y));
if (!state.startedAt) {
state.startedAt = performance.now();
state.ticker = window.setInterval(updateStats, 100);
}
cell.mask = rotateMask(cell.mask, 1);
state.moves += 1;
render();
const reached = powered();
if (reached.has(`${state.puzzle.goal.x}:${state.puzzle.goal.y}`)) win();
});
repeat.addEventListener("click", () => build(state.puzzle.seed));
fresh.addEventListener("click", () => build());
ui.on("dialog:close", ({ dialog: closed }) => {
if (closed !== dialog) return;
stopTimer();
games.restoreTitle("route");
});
routeGame = { ...state, build };
}
routeGame.build();
ui.openDialog(routeGame.dialog, trigger);
};
window.PliesttStaticRoute = Object.freeze({ open: openRoute });
})();
