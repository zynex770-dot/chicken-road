
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const overlay = document.getElementById("overlay");
const message = document.getElementById("message");
const description = document.getElementById("description");
const startBtn = document.getElementById("startBtn");

const W = canvas.width;
const H = canvas.height;
const TILE = 60;

let score = 0;
let best = Number(localStorage.getItem("chickenBest") || 0);
let running = false;
let chicken;
let lanes = [];
let animationId = null;
let lastTime = 0;
let elapsed = 0;

bestText.textContent = best;

const colors = ["#e74c3c", "#3498db", "#f1c40f", "#9b59b6"];

function resetGame() {
  score = 0;
  elapsed = 0;

  chicken = {
    x: W / 2,
    y: H - TILE / 2,
    size: 38
  };

  lanes = [];

  for (let i = 0; i < 12; i++) {
    lanes.push({
      y: H - (i + 1) * TILE,
      speed: (i % 2 === 0 ? 1 : -1) * (100 + Math.random() * 65),
      cars: [],
      lastCar: 0,
      gap: 140 + Math.random() * 100
    });
  }

  scoreText.textContent = score;
}

function drawGrass(y) {
  ctx.fillStyle = "#65bd58";
  ctx.fillRect(0, y, W, TILE);

  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(i * 60 + 15, y + 15 + (i % 2) * 20, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRoad(lane) {
  ctx.fillStyle = "#454b54";
  ctx.fillRect(0, lane.y, W, TILE);

  ctx.strokeStyle = "#e8e8e8";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 16]);
  ctx.beginPath();
  ctx.moveTo(0, lane.y + TILE / 2);
  ctx.lineTo(W, lane.y + TILE / 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCar(car) {
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(car.x + 3, car.y + 6, car.w, car.h);

  ctx.fillStyle = car.color;
  ctx.fillRect(car.x, car.y, car.w, car.h);

  ctx.fillStyle = "#bce8f5";
  ctx.fillRect(car.x + 9, car.y + 5, 18, 12);

  ctx.fillStyle = "#222";
  ctx.fillRect(car.x + 5, car.y - 2, 10, 5);
  ctx.fillRect(car.x + 5, car.y + car.h - 3, 10, 5);
  ctx.fillRect(car.x + car.w - 15, car.y - 2, 10, 5);
  ctx.fillRect(car.x + car.w - 15, car.y + car.h - 3, 10, 5);
}

function drawChicken() {
  const x = chicken.x;
  const y = chicken.y;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = "#fff7dc";
  ctx.beginPath();
  ctx.ellipse(x, y, 17, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing
  ctx.fillStyle = "#f4dfa5";
  ctx.beginPath();
  ctx.ellipse(x - 10, y + 3, 7, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Comb
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(x - 7, y - 17, 6, 0, Math.PI * 2);
  ctx.arc(x, y - 20, 6, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 17, 6, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = "#222";
  ctx.beginPath();
  ctx.arc(x + 6, y - 5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + 24, y + 4);
  ctx.lineTo(x + 14, y + 8);
  ctx.fill();

  // Feet
  ctx.strokeStyle = "#e58a18";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 17);
  ctx.lineTo(x - 9, y + 22);
  ctx.moveTo(x + 6, y + 17);
  ctx.lineTo(x + 9, y + 22);
  ctx.stroke();
}

function drawWorld() {
  drawGrass(H - TILE);
  drawGrass(0);

  lanes.forEach(lane => {
    drawRoad(lane);
    lane.cars.forEach(drawCar);
  });

  drawChicken();
}

function spawnCar(lane) {
  const width = 48 + Math.random() * 20;
  const height = 34;
  const x = lane.speed > 0 ? -width : W + width;

  lane.cars.push({
    x,
    y: lane.y + 13,
    w: width,
    h: height,
    color: colors[Math.floor(Math.random() * colors.length)]
  });
}

function update(dt) {
  elapsed += dt;

  lanes.forEach(lane => {
    lane.lastCar += dt * 1000;

    if (lane.lastCar > lane.gap) {
      spawnCar(lane);
      lane.lastCar = 0;
    }

    lane.cars.forEach(car => {
      car.x += lane.speed * dt;
    });

    lane.cars = lane.cars.filter(car =>
      car.x < W + 100 && car.x + car.w > -100
    );
  });

  // Collision
  for (const lane of lanes) {
    if (
      chicken.y > lane.y &&
      chicken.y < lane.y + TILE
    ) {
      for (const car of lane.cars) {
        if (
          chicken.x + 12 > car.x &&
          chicken.x - 12 < car.x + car.w &&
          chicken.y + 14 > car.y &&
          chicken.y - 14 < car.y + car.h
        ) {
          gameOver();
          return;
        }
      }
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawWorld();
}

function loop(time) {
  if (!running) return;

  const dt = Math.min((time - lastTime) / 1000, 0.04);
  lastTime = time;

  update(dt);
  draw();

  if (running) {
    animationId = requestAnimationFrame(loop);
  }
}

function move(direction) {
  if (!running) return;

  const oldY = chicken.y;

  if (direction === "up") chicken.y -= TILE;
  if (direction === "down") chicken.y += TILE;
  if (direction === "left") chicken.x -= TILE;
  if (direction === "right") chicken.x += TILE;

  chicken.x = Math.max(25, Math.min(W - 25, chicken.x));
  chicken.y = Math.max(TILE / 2, Math.min(H - TILE / 2, chicken.y));

  if (chicken.y < oldY) {
    score++;
    scoreText.textContent = score;

    if (score > best) {
      best = score;
      bestText.textContent = best;
      localStorage.setItem("chickenBest", best);
    }
  }

  draw();
}

function gameOver() {
  running = false;
  cancelAnimationFrame(animationId);

  message.textContent = "GAME OVER!";
  description.textContent = "Sizning natijangiz: " + score;
  startBtn.textContent = "PLAY AGAIN";
  overlay.style.display = "flex";
}

function startGame() {
  cancelAnimationFrame(animationId);
  resetGame();

  running = true;
  overlay.style.display = "none";

  lastTime = performance.now();
  draw();
  animationId = requestAnimationFrame(loop);
}

startBtn.addEventListener("click", startGame);

document.querySelectorAll("[data-dir]").forEach(button => {
  button.addEventListener("click", () => {
    move(button.dataset.dir);
  });
});

document.addEventListener("keydown", event => {
  const keys = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    s: "down",
    a: "left",
    d: "right"
  };

  if (keys[event.key]) {
    event.preventDefault();
    move(keys[event.key]);
  }
});

resetGame();
draw();
