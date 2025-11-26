const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const SCORE_TABLE = [0, 100, 300, 500, 800];
const COLORS = [
  "#0f172a",
  "#f97316",
  "#22d3ee",
  "#38bdf8",
  "#f472b6",
  "#a3e635",
  "#e11d48",
  "#facc15",
];
const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [2, 0, 0],
    [2, 2, 2],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 3],
    [3, 3, 3],
    [0, 0, 0],
  ],
  O: [
    [4, 4],
    [4, 4],
  ],
  S: [
    [0, 5, 5],
    [5, 5, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 6, 0],
    [6, 6, 6],
    [0, 0, 0],
  ],
  Z: [
    [7, 7, 0],
    [0, 7, 7],
    [0, 0, 0],
  ],
};

const KEY_ACTIONS = {
  ArrowLeft: () => game.move(-1),
  ArrowRight: () => game.move(1),
  ArrowDown: () => game.softDrop(),
  ArrowUp: () => game.rotate(1),
  x: () => game.rotate(1),
  X: () => game.rotate(1),
  z: () => game.rotate(-1),
  Z: () => game.rotate(-1),
  " ": () => game.hardDrop(),
};

const boardCanvas = document.getElementById("board");
const nextCanvas = document.getElementById("next");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const touchControls = document.querySelectorAll(".touch-controls button");

const boardCtx = configureCanvas(boardCanvas, COLS * BLOCK, ROWS * BLOCK);
const nextCtx = configureCanvas(nextCanvas, 120, 120);

const bag = () => {
  const keys = Object.keys(SHAPES);
  const pool = [...keys].sort(() => Math.random() - 0.5);
  return {
    items: pool,
    take() {
      if (!this.items.length) {
        this.items = bag().items;
      }
      return this.items.pop();
    },
  };
};

class Piece {
  constructor(shapeKey) {
    this.shapeKey = shapeKey;
    this.matrix = SHAPES[shapeKey].map((row) => [...row]);
    this.pos = { x: 3, y: -1 };
  }

  rotate(dir = 1) {
    const m = this.matrix;
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < y; x++) {
        [m[x][y], m[y][x]] = [m[y][x], m[x][y]];
      }
    }
    if (dir > 0) {
      m.forEach((row) => row.reverse());
    } else {
      m.reverse();
    }
  }
}

class TetrisGame {
  constructor(context, nextContext) {
    this.ctx = context;
    this.nextCtx = nextContext;
    this.reset();
  }

  reset() {
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    this.activePiece = null;
    this.queue = bag();
    this.nextPiece = new Piece(this.queue.take());
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.dropInterval = 900;
    this.dropCounter = 0;
    this.lastTime = 0;
    this.paused = true;
    this.over = false;
    this.spawn();
    this.updateHud();
    this.draw();
    this.drawNext();
  }

  spawn() {
    this.activePiece = this.nextPiece;
    this.activePiece.pos = { x: 3, y: -1 };
    this.nextPiece = new Piece(this.queue.take());
    this.drawNext();
    if (this.collides(0, 0, this.activePiece.matrix)) {
      this.over = true;
      this.pause();
      this.flashGameOver();
    }
  }

  flashGameOver() {
    scoreEl.textContent = `${this.score} ? game over`;
  }

  start() {
    if (this.over) {
      this.reset();
      this.over = false;
    }
    this.paused = false;
    this.lastTime = 0;
    requestAnimationFrame((time) => this.update(time));
  }

  pause() {
    this.paused = true;
  }

  hardDrop() {
    if (this.paused) return;
    while (!this.collides(0, 1, this.activePiece.matrix)) {
      this.activePiece.pos.y++;
    }
    this.lockPiece();
  }

  softDrop() {
    if (this.paused) return;
    this.tick(1);
  }

  move(dir) {
    if (this.paused) return;
    this.activePiece.pos.x += dir;
    if (this.collides(0, 0, this.activePiece.matrix)) {
      this.activePiece.pos.x -= dir;
    }
  }

  rotate(dir) {
    if (this.paused) return;
    const prev = this.activePiece.matrix.map((row) => [...row]);
    this.activePiece.rotate(dir);
    if (this.collides(0, 0, this.activePiece.matrix)) {
      this.activePiece.pos.x += 1;
      if (this.collides(0, 0, this.activePiece.matrix)) {
        this.activePiece.pos.x -= 2;
        if (this.collides(0, 0, this.activePiece.matrix)) {
          this.activePiece.pos.x += 1;
          this.activePiece.matrix = prev;
        }
      }
    }
  }

  tick(offsetY = 1) {
    this.activePiece.pos.y += offsetY;
    if (this.collides(0, 0, this.activePiece.matrix)) {
      this.activePiece.pos.y -= offsetY;
      this.lockPiece();
      return true;
    }
    return false;
  }

  lockPiece() {
    const matrix = this.activePiece.matrix;
    matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          const boardY = y + this.activePiece.pos.y;
          if (boardY < 0) return;
          this.board[boardY][x + this.activePiece.pos.x] = value;
        }
      });
    });
    this.clearLines();
    this.spawn();
  }

  clearLines() {
    let cleared = 0;
    outer: for (let y = this.board.length - 1; y >= 0; y--) {
      if (this.board[y].every((cell) => cell !== 0)) {
        this.board.splice(y, 1);
        this.board.unshift(Array(COLS).fill(0));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      this.score += SCORE_TABLE[cleared] * this.level;
      this.lines += cleared;
      if (this.lines >= this.level * 10) {
        this.level++;
        this.dropInterval = Math.max(200, this.dropInterval - 75);
      }
      this.updateHud();
    }
  }

  collides(offsetX, offsetY, matrix) {
    for (let y = 0; y < matrix.length; y++) {
      for (let x = 0; x < matrix[y].length; x++) {
        if (!matrix[y][x]) continue;
        const boardX = x + this.activePiece.pos.x + offsetX;
        const boardY = y + this.activePiece.pos.y + offsetY;
        if (boardX < 0 || boardX >= COLS || boardY >= ROWS) {
          return true;
        }
        if (boardY >= 0 && this.board[boardY][boardX]) {
          return true;
        }
      }
    }
    return false;
  }

  update(time = 0) {
    if (this.paused) return;
    if (!this.lastTime) this.lastTime = time;
    const delta = time - this.lastTime;
    this.lastTime = time;
    this.dropCounter += delta;
    if (this.dropCounter > this.dropInterval) {
      this.tick();
      this.dropCounter = 0;
    }
    this.draw();
    requestAnimationFrame((t) => this.update(t));
  }

  draw() {
    this.ctx.fillStyle = COLORS[0];
    this.ctx.fillRect(0, 0, COLS * BLOCK, ROWS * BLOCK);
    this.drawMatrix(this.board, { x: 0, y: 0 });
    this.drawMatrix(this.activePiece.matrix, this.activePiece.pos);
  }

  drawMatrix(matrix, offset) {
    matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (!value) return;
        this.ctx.fillStyle = COLORS[value];
        this.ctx.strokeStyle = "rgba(15, 23, 42, 0.8)";
        this.ctx.lineWidth = 0.08 * BLOCK;
        this.ctx.fillRect((x + offset.x) * BLOCK, (y + offset.y) * BLOCK, BLOCK, BLOCK);
        this.ctx.strokeRect((x + offset.x) * BLOCK, (y + offset.y) * BLOCK, BLOCK, BLOCK);
      });
    });
  }

  drawNext() {
    this.nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    const matrix = this.nextPiece.matrix;
    const cellSize = 24;
    const offsetX = (nextCanvas.clientWidth / 2) / cellSize - matrix[0].length / 2;
    const offsetY = (nextCanvas.clientHeight / 2) / cellSize - matrix.length / 2;
    matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (!value) return;
        this.nextCtx.fillStyle = COLORS[value];
        this.nextCtx.fillRect((x + offsetX) * cellSize, (y + offsetY) * cellSize, cellSize - 2, cellSize - 2);
      });
    });
  }

  updateHud() {
    scoreEl.textContent = this.score.toLocaleString();
    linesEl.textContent = this.lines;
    levelEl.textContent = this.level;
  }
}

function configureCanvas(canvas, width, height) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  return ctx;
}

const game = new TetrisGame(boardCtx, nextCtx);

document.addEventListener("keydown", (event) => {
  const handler = KEY_ACTIONS[event.key];
  if (handler) {
    event.preventDefault();
    handler();
  }
});

startBtn.addEventListener("click", () => {
  startBtn.textContent = "Restart";
  pauseBtn.disabled = false;
  pauseBtn.textContent = "Pause";
  game.start();
});

pauseBtn.addEventListener("click", () => {
  if (game.paused) {
    game.start();
    pauseBtn.textContent = "Pause";
  } else {
    game.pause();
    pauseBtn.textContent = "Resume";
  }
});

touchControls.forEach((btn) => {
  btn.addEventListener("click", () => {
    const action = btn.dataset.action;
    if (action === "left") game.move(-1);
    if (action === "right") game.move(1);
    if (action === "rotate") game.rotate(1);
    if (action === "down") game.softDrop();
  });
});
