(function () {
  "use strict";

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STORAGE_KEY = "edgar-arcade-hi";

  function pad(n) { return String(n).padStart(4, "0"); }

  function loadBest() {
    try { return parseInt(localStorage.getItem(STORAGE_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) {
    try { localStorage.setItem(STORAGE_KEY, String(v)); } catch (e) { /* storage unavailable */ }
  }

  var best = loadBest();
  var hiEl = document.getElementById("hi");
  var bestEl = document.getElementById("best");
  function renderBest() { hiEl.textContent = pad(best); bestEl.textContent = pad(best); }
  renderBest();

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- toast ---------- */

  var toastEl = document.getElementById("toast");
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- CRT toggle ---------- */

  var crt = document.getElementById("crt");
  var crtBtn = document.getElementById("crt-toggle");
  crtBtn.addEventListener("click", function () {
    var off = crt.classList.toggle("off");
    crtBtn.textContent = off ? "CRT: OFF" : "CRT: ON";
    crtBtn.setAttribute("aria-pressed", String(!off));
  });

  /* ---------- continue countdown ---------- */

  var countdownEl = document.getElementById("countdown");
  if (!reducedMotion) {
    var count = 9;
    setInterval(function () {
      count = count === 0 ? 9 : count - 1;
      countdownEl.textContent = String(count);
    }, 1000);
  }

  /* ---------- snake ---------- */

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var CELL = 16;
  var COLS = canvas.width / CELL;
  var scoreEl = document.getElementById("score");
  var coinBtn = document.getElementById("coin");

  var snake, dir, queued, coin, score, timer, running = false, over = false;

  var DIRS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };

  function placeCoin() {
    var free = [];
    for (var x = 0; x < COLS; x++) {
      for (var y = 0; y < COLS; y++) {
        if (!snake.some(function (s) { return s.x === x && s.y === y; })) free.push({ x: x, y: y });
      }
    }
    coin = free[Math.floor(Math.random() * free.length)];
  }

  function start() {
    var mid = Math.floor(COLS / 2);
    snake = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }];
    dir = DIRS.right;
    queued = dir;
    score = 0;
    over = false;
    running = true;
    scoreEl.textContent = pad(0);
    placeCoin();
    coinBtn.textContent = "RESTART";
    schedule();
    draw();
  }

  function schedule() {
    clearInterval(timer);
    var delay = Math.max(60, 120 - Math.floor(score / 100) * 8);
    timer = setInterval(tick, delay);
  }

  function tick() {
    dir = queued;
    var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    var hitWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= COLS;
    var willEat = head.x === coin.x && head.y === coin.y;
    var body = willEat ? snake : snake.slice(0, -1);
    var hitSelf = body.some(function (s) { return s.x === head.x && s.y === head.y; });

    if (hitWall || hitSelf) { return gameOver(); }

    snake.unshift(head);
    if (willEat) {
      score += 10;
      scoreEl.textContent = pad(score);
      placeCoin();
      if (score % 100 === 0) schedule();
    } else {
      snake.pop();
    }
    draw();
  }

  function gameOver() {
    running = false;
    over = true;
    clearInterval(timer);
    if (score > best) {
      best = score;
      saveBest(best);
      renderBest();
      toast("NEW HI-SCORE: " + pad(best));
    }
    coinBtn.textContent = "INSERT COIN";
    draw();
  }

  function centerText(text, y, color) {
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, y);
  }

  function draw() {
    ctx.fillStyle = "#05010f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(0, 240, 255, 0.07)";
    ctx.lineWidth = 1;
    for (var i = 1; i < COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, canvas.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(canvas.width, i * CELL); ctx.stroke();
    }

    ctx.font = "10px 'Press Start 2P', monospace";

    if (!snake) {
      centerText("PRESS", 140, "#ffe600");
      centerText("INSERT COIN", 164, "#ffe600");
      return;
    }

    ctx.fillStyle = "#ffe600";
    ctx.fillRect(coin.x * CELL + 3, coin.y * CELL + 3, CELL - 6, CELL - 6);

    snake.forEach(function (s, idx) {
      ctx.fillStyle = idx === 0 ? "#ff2e97" : "#00f0ff";
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
    });

    if (over) {
      ctx.fillStyle = "rgba(5, 1, 15, 0.7)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      centerText("GAME OVER", 150, "#ff2e97");
      centerText("SCORE " + pad(score), 176, "#ffe600");
    }
  }

  function turn(name) {
    var next = DIRS[name];
    if (!next || !running) return;
    if (next.x === -dir.x && next.y === -dir.y) return; // no 180° turns
    queued = next;
  }

  coinBtn.addEventListener("click", start);

  var KEYMAP = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    w: "up", s: "down", a: "left", d: "right",
    W: "up", S: "down", A: "left", D: "right"
  };

  document.querySelectorAll(".dpad button").forEach(function (b) {
    b.addEventListener("click", function () { turn(b.getAttribute("data-dir")); });
  });

  /* swipe support */
  var touchStart = null;
  canvas.addEventListener("touchstart", function (e) {
    var t = e.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  canvas.addEventListener("touchend", function (e) {
    if (!touchStart) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchStart.x;
    var dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  }, { passive: true });

  /* ---------- keyboard: game controls + cheat code ---------- */

  var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  var progress = 0;

  document.addEventListener("keydown", function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (running && KEYMAP[e.key]) {
      e.preventDefault(); // keep the page from scrolling while playing
      turn(KEYMAP[e.key]);
    }

    progress = key === KONAMI[progress] ? progress + 1 : (key === KONAMI[0] ? 1 : 0);
    if (progress === KONAMI.length) {
      progress = 0;
      var on = document.body.classList.toggle("cheat");
      toast(on ? "CHEAT ACTIVATED: +30 LIVES" : "CHEAT DEACTIVATED");
    }
  });

  draw();
})();
