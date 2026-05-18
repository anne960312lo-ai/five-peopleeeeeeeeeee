// ===== 完整穩定遊戲（金幣避牆 + A*追擊）=====

let player, hunter;
let walls = [];
let coins = [];

let gridSize = 40;
let path = [];

let score = 0;
let totalCoins = 6;

let level = 1;
let gameOver = false;

function setup() {
  createCanvas(1000, 600);
  createGame();
}

// ================== 建立遊戲 ==================
function createGame() {

  player = { x: 100, y: 100, size: 30, speed: 4 };

  hunter = {
    x: 850,
    y: 450,
    size: 40,
    speed: 2.3 + level * 0.15
  };

  walls = [];
  coins = [];
  score = 0;
  path = [];

  // ===== 牆 =====
  for (let i = 0; i < 8 + level; i++) {
    walls.push({
      x: random(150, width - 200),
      y: random(50, height - 200),
      w: random(80, 160),
      h: random(80, 180)
    });
  }

  // ⭐ 金幣（已修：避開牆 + 避開牆中心）
  createCoins();
}

// ================== ⭐ 金幣安全生成 ==================
function createCoins() {

  coins = [];

  for (let i = 0; i < totalCoins; i++) {

    let placed = false;
    let tries = 0;

    while (!placed && tries < 200) {

      let x = random(50, width - 50);
      let y = random(50, height - 50);

      if (!hitWall(x, y, 20)) {

        let ok = true;

        for (let w of walls) {

          let cx = w.x + w.w / 2;
          let cy = w.y + w.h / 2;

          if (dist(x, y, cx, cy) < 60) {
            ok = false;
            break;
          }
        }

        if (ok) {
          coins.push({ x, y, taken: false });
          placed = true;
        }
      }

      tries++;
    }
  }
}

// ================== 主畫面 ==================
function draw() {

  background(30, 35, 45);

  drawMap();
  drawCoins();

  if (!gameOver) {

    movePlayer();
    moveHunter();

    collectCoins();
    checkCatch();
    checkWin();
  }

  drawExit();
  drawPlayer();
  drawHunter();
  drawUI();

  if (gameOver) showGameOver();
}

// ================== 玩家 ==================
function movePlayer() {

  let nx = player.x;
  let ny = player.y;

  if (keyIsDown(LEFT_ARROW)) nx -= player.speed;
  if (keyIsDown(RIGHT_ARROW)) nx += player.speed;
  if (keyIsDown(UP_ARROW)) ny -= player.speed;
  if (keyIsDown(DOWN_ARROW)) ny += player.speed;

  if (!hitWall(nx, player.y, player.size)) player.x = nx;
  if (!hitWall(player.x, ny, player.size)) player.y = ny;
}

// ================== ⭐ A*監管者（穩定版） ==================
function moveHunter() {

  if (frameCount % 10 === 0 || !path || path.length === 0) {

    let start = {
      x: floor(hunter.x / gridSize),
      y: floor(hunter.y / gridSize)
    };

    let end = {
      x: floor(player.x / gridSize),
      y: floor(player.y / gridSize)
    };

    path = astar(start, end);
  }

  // 👉 保底：一定會動
  if (!path || path.length === 0) {

    let dx = player.x - hunter.x;
    let dy = player.y - hunter.y;

    let d = sqrt(dx * dx + dy * dy);

    hunter.x += (dx / d) * hunter.speed;
    hunter.y += (dy / d) * hunter.speed;

    return;
  }

  let target = path[0];

  let tx = target.x * gridSize + gridSize / 2;
  let ty = target.y * gridSize + gridSize / 2;

  let dx = tx - hunter.x;
  let dy = ty - hunter.y;

  let d = sqrt(dx * dx + dy * dy);

  if (d < 6) {
    path.shift();
  } else {
    hunter.x += (dx / d) * hunter.speed;
    hunter.y += (dy / d) * hunter.speed;
  }

  if (hitWall(hunter.x, hunter.y, hunter.size)) {
    hunter.x += random(-3, 3);
    hunter.y += random(-3, 3);
  }
}

// ================== A* ==================
function astar(start, end) {

  let open = [];
  let closed = [];

  let s = makeNode(start.x, start.y);
  let e = makeNode(end.x, end.y);

  open.push(s);

  while (open.length > 0) {

    let best = 0;

    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[best].f) best = i;
    }

    let current = open[best];

    if (current.x === e.x && current.y === e.y) {

      let path = [];
      let temp = current;

      while (temp) {
        path.push(temp);
        temp = temp.parent;
      }

      return path.reverse();
    }

    open.splice(best, 1);
    closed.push(current);

    for (let n of getNeighbors(current)) {

      if (isWallGrid(n.x, n.y)) continue;
      if (closed.find(c => c.x === n.x && c.y === n.y)) continue;

      let g = current.g + 1;
      let h = dist(n.x, n.y, e.x, e.y);

      let exist = open.find(o => o.x === n.x && o.y === n.y);

      if (!exist || g < n.g) {

        n.g = g;
        n.h = h;
        n.f = g + h;
        n.parent = current;

        if (!exist) open.push(n);
      }
    }
  }

  return [];
}

// ================== Node ==================
function makeNode(x, y) {
  return { x, y, g: 0, h: 0, f: 0, parent: null };
}

function getNeighbors(n) {
  return [
    { x: n.x + 1, y: n.y, parent: n },
    { x: n.x - 1, y: n.y, parent: n },
    { x: n.x, y: n.y + 1, parent: n },
    { x: n.x, y: n.y - 1, parent: n }
  ];
}

function isWallGrid(x, y) {
  let px = x * gridSize + gridSize / 2;
  let py = y * gridSize + gridSize / 2;
  return hitWall(px, py, 20);
}

// ================== 碰撞 ==================
function hitWall(x, y, size) {

  for (let w of walls) {

    let m = 10;

    if (
      x + size / 2 > w.x - m &&
      x - size / 2 < w.x + w.w + m &&
      y + size / 2 > w.y - m &&
      y - size / 2 < w.y + w.h + m
    ) {
      return true;
    }
  }

  return false;
}

// ================== 金幣 ==================
function collectCoins() {
  for (let c of coins) {
    if (!c.taken && dist(player.x, player.y, c.x, c.y) < 25) {
      c.taken = true;
      score++;
    }
  }
}

// ================== 畫面 ==================
function drawMap() {

  stroke(40);

  for (let x = 0; x < width; x += 40)
    line(x, 0, x, height);

  for (let y = 0; y < height; y += 40)
    line(0, y, width, y);

  noStroke();

  for (let w of walls) {
    fill(70);
    rect(w.x, w.y, w.w, w.h, 10);
  }
}

function drawCoins() {
  for (let c of coins) {
    if (!c.taken) {
      fill(255, 220, 0);
      ellipse(c.x, c.y, 20);
    }
  }
}

function drawExit() {

  fill(score >= totalCoins ? 100 : 120);
  rect(900, 500, 60, 60);

  fill(0);
  textAlign(CENTER, CENTER);
  text(score >= totalCoins ? "出口" : "鎖", 930, 530);
}

function checkWin() {
  if (score >= totalCoins && player.x > 900 && player.y > 500) {
    level++;
    createGame();
  }
}

function checkCatch() {
  if (dist(player.x, player.y, hunter.x, hunter.y) < 35) {
    gameOver = true;
  }
}

function drawPlayer() {
  fill(120, 220, 255);
  ellipse(player.x, player.y, player.size);
}

function drawHunter() {
  fill(255, 70, 70);
  ellipse(hunter.x, hunter.y, hunter.size);
}

function drawUI() {
  fill(255);
  textSize(18);
  text("關卡：" + level, 20, 30);
  text("金幣：" + score + "/" + totalCoins, 20, 60);
}

function showGameOver() {
  background(0, 180);
  fill(255, 80, 80);
  textAlign(CENTER, CENTER);
  textSize(50);
  text("你被抓到了！", width / 2, height / 2);
}