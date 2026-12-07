const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 1000;
const GAME_HEIGHT = 600;
const BACKGROUND_COLOR = "#0a192f";

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const RINK = {
  x: 20,
  y: 20,
  width: GAME_WIDTH - 40,
  height: GAME_HEIGHT - 40,
  cornerRadius: 90,
  iceColor: "#dff2ff",
  boardColor: "#1b3b5f",
  redLineColor: "#d62828",
  blueLineColor: "#1d4ed8",
  creaseFill: "#b6e0fe",
};

const PUCK_START = {
  x: RINK.x + 150,
  y: RINK.y + RINK.height / 2,
};

const puck = {
  x: PUCK_START.x,
  y: PUCK_START.y,
  radius: 14,
  speed: 320,
  vx: 0,
  vy: 0,
  fillColor: "#111827",
  strokeColor: "#e2e8f0",
};

const defenders = [
  { x: 420, y: 210, radius: 22, fillColor: "#2563eb", strokeColor: "#ffffff" },
  { x: 580, y: 390, radius: 22, fillColor: "#2563eb", strokeColor: "#ffffff" },
  { x: 740, y: 260, radius: 22, fillColor: "#2563eb", strokeColor: "#ffffff" },
];

const movingDefenders = [
  {
    x: 360,
    y: 135,
    radius: 22,
    axis: "x",
    speed: 170,
    dir: 1,
    min: 300,
    max: 760,
    fillColor: "#1d4ed8",
    strokeColor: "#fde047",
  },
  {
    x: 720,
    y: 465,
    radius: 22,
    axis: "x",
    speed: 210,
    dir: -1,
    min: 320,
    max: 780,
    fillColor: "#1d4ed8",
    strokeColor: "#fde047",
  },
  {
    x: 500,
    y: 220,
    radius: 22,
    axis: "y",
    speed: 155,
    dir: 1,
    min: 110,
    max: 490,
    fillColor: "#1d4ed8",
    strokeColor: "#38bdf8",
  },
  {
    x: 820,
    y: 380,
    radius: 22,
    axis: "y",
    speed: 190,
    dir: -1,
    min: 140,
    max: 460,
    fillColor: "#1d4ed8",
    strokeColor: "#38bdf8",
  },
];

const level3ExtraDefenders = [
  {
    x: 520,
    y: 300,
    radius: 21,
    axis: "x",
    speed: 255,
    dir: 1,
    min: 330,
    max: 700,
    fillColor: "#1e40af",
    strokeColor: "#f97316",
  },
  {
    x: 650,
    y: 190,
    radius: 21,
    axis: "y",
    speed: 210,
    dir: -1,
    min: 95,
    max: 295,
    fillColor: "#1e40af",
    strokeColor: "#f97316",
  },
  {
    x: 650,
    y: 410,
    radius: 21,
    axis: "y",
    speed: 235,
    dir: 1,
    min: 305,
    max: 505,
    fillColor: "#1e40af",
    strokeColor: "#f97316",
  },
];

const level4ExtraDefenders = [
  {
    x: 680,
    y: 225,
    radius: 20,
    axis: "x",
    speed: 270,
    dir: -1,
    min: 340,
    max: 740,
    fillColor: "#1e3a8a",
    strokeColor: "#a855f7",
  },
  {
    x: 380,
    y: 375,
    radius: 20,
    axis: "x",
    speed: 265,
    dir: 1,
    min: 340,
    max: 740,
    fillColor: "#1e3a8a",
    strokeColor: "#a855f7",
  },
  {
    x: 875,
    y: 260,
    radius: 20,
    axis: "y",
    speed: 230,
    dir: 1,
    min: 185,
    max: 415,
    fillColor: "#1e3a8a",
    strokeColor: "#a855f7",
  },
];

function getActiveMovingDefenders() {
  if (currentLevel >= 4) {
    return [...movingDefenders, ...level3ExtraDefenders, ...level4ExtraDefenders];
  }
  return currentLevel >= 3
    ? [...movingDefenders, ...level3ExtraDefenders]
    : movingDefenders;
}

const scoreValueEl = document.getElementById("scoreValue");
const bonusValueEl = document.getElementById("bonusValue");
const levelValueEl = document.getElementById("levelValue");
const livesValueEl = document.getElementById("livesValue");
const timerValueEl = document.getElementById("timerValue");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const restartBtn = document.getElementById("restartBtn");
const mainMenuBtn = document.getElementById("mainMenuBtn");
const mainMenuOverlay = document.getElementById("mainMenuOverlay");
const pauseOverlay = document.getElementById("pauseOverlay");
const startGameBtn = document.getElementById("startGameBtn");
const pauseBtn = document.getElementById("pauseBtn");
const soundToggleBtn = document.getElementById("soundToggleBtn");
const resumeBtn = document.getElementById("resumeBtn");
const pauseRestartBtn = document.getElementById("pauseRestartBtn");
const pauseMenuBtn = document.getElementById("pauseMenuBtn");

const TARGET_SCORE = 3;
const GOAL_POINTS = 100;
const NO_HIT_BONUS = 150;
const BASE_PUCK_SPEED = 320;
const LEVEL3_TIME_LIMIT = 45;
const LEVEL4_TIME_LIMIT = 35;
const MAX_LIVES = 3;
const COLLISION_COOLDOWN_SECONDS = 1.0;
const GOAL_COOLDOWN_SECONDS = 0.3;

let currentLevel = 1;
let defenderSpeedMultiplier = 1;
let goalsInLevel = 0;
let totalScore = 0;
let bonusPoints = 0;
let levelElapsedTime = 0;
let levelCollisions = 0;
let lives = MAX_LIVES;
let collisionCooldown = 0;
let goalCooldown = 0;
let goalFlashTimer = 0;
let levelComplete = false;
let timeUp = false;
let gameOver = false;
let inMainMenu = true;
let isPaused = false;
let soundEnabled = true;
let timeRemaining = 0;
let timerAccumulator = 0;

// Web Audio API sound effects & background music
let audioCtx = null;
let bgMusicInterval = null;
let bgNoteIndex = 0;

function ensureAudioContext() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq, duration, type = "sine", volume = 0.12) {
  const ctxAudio = ensureAudioContext();
  if (!ctxAudio) return;

  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctxAudio.currentTime);

  gain.gain.setValueAtTime(volume, ctxAudio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctxAudio.destination);
  osc.start();
  osc.stop(ctxAudio.currentTime + duration);
}

function playGoalSound() {
  playTone(523.25, 0.12, "triangle", 0.16);
  setTimeout(() => playTone(659.25, 0.18, "triangle", 0.16), 90);
}

function playHitSound() {
  playTone(140, 0.2, "sawtooth", 0.14);
}

function playLevelCompleteSound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    setTimeout(() => playTone(freq, 0.18, "triangle", 0.15), idx * 90);
  });
}

function playGameOverSound() {
  [330, 261.63, 196].forEach((freq, idx) => {
    setTimeout(() => playTone(freq, 0.22, "sawtooth", 0.12), idx * 120);
  });
}

function startBgMusic() {
  if (!soundEnabled || bgMusicInterval) return;
  const notes = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 392.0, 349.23];
  bgMusicInterval = setInterval(() => {
    if (!soundEnabled || inMainMenu || isPaused || gameOver || timeUp || levelComplete) {
      return;
    }
    playTone(notes[bgNoteIndex % notes.length], 0.16, "sine", 0.04);
    bgNoteIndex += 1;
  }, 320);
}

function stopBgMusic() {
  if (bgMusicInterval) {
    clearInterval(bgMusicInterval);
    bgMusicInterval = null;
  }
}

const RIGHT_GOAL = {
  x: RINK.x + RINK.width - 78,
  depth: 26,
  yTop: RINK.y + RINK.height / 2 - 48,
  yBottom: RINK.y + RINK.height / 2 + 48,
};

let statusMessage = "";
let statusMessageColor = "#ef4444";
let statusMessageTimer = 0;

const keys = {};

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    e.preventDefault();
  }
  if ((key === "p" || key === "escape") && !inMainMenu && !levelComplete && !timeUp && !gameOver) {
    togglePause();
  }
  keys[key] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  for (const key in keys) {
    keys[key] = false;
  }
});

let lastTime = 0;

function drawRoundedRectPath(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawFaceoffCircle(x, y, radius, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoalCrease(x, y, radius, isLeft) {
  ctx.fillStyle = RINK.creaseFill;
  ctx.strokeStyle = RINK.redLineColor;
  ctx.lineWidth = 3;

  ctx.beginPath();
  if (isLeft) {
    ctx.arc(x, y, radius, -Math.PI / 2, Math.PI / 2, false);
  } else {
    ctx.arc(x, y, radius, Math.PI / 2, -Math.PI / 2, false);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawGoalpost(goalLineX, centerY, isLeft) {
  const goalWidth = 96;
  const goalDepth = 26;
  const halfWidth = goalWidth / 2;
  const backX = isLeft ? goalLineX - goalDepth : goalLineX + goalDepth;

  // Netting background
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.rect(
    isLeft ? backX : goalLineX,
    centerY - halfWidth,
    goalDepth,
    goalWidth
  );
  ctx.fill();

  // Netting mesh lines
  ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
  ctx.lineWidth = 1;
  for (let y = centerY - halfWidth + 12; y < centerY + halfWidth; y += 12) {
    ctx.beginPath();
    ctx.moveTo(goalLineX, y);
    ctx.lineTo(backX, y);
    ctx.stroke();
  }

  // Goal frame
  ctx.strokeStyle = RINK.redLineColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(goalLineX, centerY - halfWidth);
  ctx.lineTo(backX, centerY - halfWidth);
  ctx.lineTo(backX, centerY + halfWidth);
  ctx.lineTo(goalLineX, centerY + halfWidth);
  ctx.stroke();

  // Goalposts
  ctx.fillStyle = RINK.redLineColor;
  for (const postY of [centerY - halfWidth, centerY + halfWidth]) {
    ctx.beginPath();
    ctx.arc(goalLineX, postY, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRink() {
  const { x, y, width, height, cornerRadius } = RINK;
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const leftGoalLineX = x + 78;
  const rightGoalLineX = x + width - 78;
  const leftBlueLineX = x + width * 0.34;
  const rightBlueLineX = x + width * 0.66;

  // Ice surface
  drawRoundedRectPath(x, y, width, height, cornerRadius);
  ctx.fillStyle = RINK.iceColor;
  ctx.fill();

  // Clip markings to the rounded rink
  ctx.save();
  drawRoundedRectPath(x, y, width, height, cornerRadius);
  ctx.clip();

  // Goal lines (red)
  ctx.strokeStyle = RINK.redLineColor;
  ctx.lineWidth = 3;
  for (const lineX of [leftGoalLineX, rightGoalLineX]) {
    ctx.beginPath();
    ctx.moveTo(lineX, y);
    ctx.lineTo(lineX, y + height);
    ctx.stroke();
  }

  // Blue lines
  ctx.strokeStyle = RINK.blueLineColor;
  ctx.lineWidth = 8;
  for (const lineX of [leftBlueLineX, rightBlueLineX]) {
    ctx.beginPath();
    ctx.moveTo(lineX, y);
    ctx.lineTo(lineX, y + height);
    ctx.stroke();
  }

  // Center red line
  ctx.strokeStyle = RINK.redLineColor;
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(centerX, y);
  ctx.lineTo(centerX, y + height);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center circle & center dot
  drawFaceoffCircle(centerX, centerY, 68, RINK.blueLineColor);

  // End-zone faceoff circles
  const endCircleOffsetX = 165;
  const endCircleOffsetY = 140;
  drawFaceoffCircle(x + endCircleOffsetX, centerY - endCircleOffsetY, 52, RINK.redLineColor);
  drawFaceoffCircle(x + endCircleOffsetX, centerY + endCircleOffsetY, 52, RINK.redLineColor);
  drawFaceoffCircle(x + width - endCircleOffsetX, centerY - endCircleOffsetY, 52, RINK.redLineColor);
  drawFaceoffCircle(x + width - endCircleOffsetX, centerY + endCircleOffsetY, 52, RINK.redLineColor);

  // Neutral-zone faceoff dots
  ctx.fillStyle = RINK.redLineColor;
  for (const dotX of [leftBlueLineX + 35, rightBlueLineX - 35]) {
    for (const dotY of [centerY - endCircleOffsetY, centerY + endCircleOffsetY]) {
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Goal creases
  drawGoalCrease(leftGoalLineX, centerY, 44, true);
  drawGoalCrease(rightGoalLineX, centerY, 44, false);

  // Goalpost structures
  drawGoalpost(leftGoalLineX, centerY, true);
  drawGoalpost(rightGoalLineX, centerY, false);

  ctx.restore();

  // Rink boundary boards
  drawRoundedRectPath(x, y, width, height, cornerRadius);
  ctx.strokeStyle = RINK.boardColor;
  ctx.lineWidth = 6;
  ctx.stroke();
}

function drawDefenders() {
  for (const defender of [...defenders, ...getActiveMovingDefenders()]) {
    ctx.save();
    ctx.fillStyle = defender.fillColor;
    ctx.strokeStyle = defender.strokeColor;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(defender.x, defender.y, defender.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner accent ring
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(defender.x, defender.y, defender.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function showStatusMessage(text, color, duration = 1.5) {
  statusMessage = text;
  statusMessageColor = color;
  statusMessageTimer = duration;
}

function drawStatusMessage() {
  if (statusMessageTimer <= 0 || !statusMessage) return;

  ctx.save();
  ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const textWidth = ctx.measureText(statusMessage).width;
  const boxWidth = textWidth + 36;
  const boxHeight = 42;
  const boxX = GAME_WIDTH / 2 - boxWidth / 2;
  const boxY = 36;

  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

  ctx.strokeStyle = statusMessageColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

  ctx.fillStyle = "#f8fafc";
  ctx.fillText(statusMessage, GAME_WIDTH / 2, boxY + boxHeight / 2);
  ctx.restore();
}

function drawLevelCompleteBanner() {
  if (!levelComplete) return;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fillRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 3;
  ctx.strokeRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#4ade80";
  ctx.font = "bold 30px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    currentLevel === 4 ? "CHAMPIONSHIP VICTORY!" : `LEVEL ${currentLevel} COMPLETED`,
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2 - 16
  );

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  if (currentLevel >= 3) {
    ctx.fillText(
      `Total Score: ${totalScore}  |  Bonus: ${bonusPoints}  |  Time Left: ${timeRemaining}s`,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 20
    );
  } else {
    ctx.fillText(
      `Total Score: ${totalScore}  |  Bonus: ${bonusPoints}`,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 20
    );
  }
  ctx.restore();
}

function drawGameOverBanner() {
  if (!gameOver) return;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 3;
  ctx.strokeRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f87171";
  ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
  ctx.fillText("GAME OVER", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Level ${currentLevel} • Total Score: ${totalScore}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
  ctx.restore();
}

function drawTimeUpBanner() {
  if (!timeUp) return;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fillRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 3;
  ctx.strokeRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f87171";
  ctx.font = "bold 30px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    currentLevel === 4 ? "CHAMPIONSHIP FAILED!" : "TIME UP!",
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2 - 16
  );

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  if (currentLevel === 3) {
    ctx.fillText(
      `Total Score: ${totalScore}  |  Bonus: ${bonusPoints}  |  Time Left: ${timeRemaining}s`,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 20
    );
  } else {
    ctx.fillText(
      `Total Score: ${totalScore}  |  Bonus: ${bonusPoints}`,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 20
    );
  }
  ctx.restore();
}

function drawGameOverBanner() {
  if (!gameOver) return;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 3;
  ctx.strokeRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT / 2 - 55, 440, 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f87171";
  ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
  ctx.fillText("GAME OVER", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Level ${currentLevel} • Total Score: ${totalScore}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
  ctx.restore();
}

const INITIAL_MOVING_DEFENDERS = movingDefenders.map((d) => ({
  x: d.x,
  y: d.y,
  dir: d.dir,
}));

const INITIAL_LEVEL3_DEFENDERS = level3ExtraDefenders.map((d) => ({
  x: d.x,
  y: d.y,
  dir: d.dir,
}));

const INITIAL_LEVEL4_DEFENDERS = level4ExtraDefenders.map((d) => ({
  x: d.x,
  y: d.y,
  dir: d.dir,
}));

function resetMovingDefenders() {
  movingDefenders.forEach((defender, index) => {
    defender.x = INITIAL_MOVING_DEFENDERS[index].x;
    defender.y = INITIAL_MOVING_DEFENDERS[index].y;
    defender.dir = INITIAL_MOVING_DEFENDERS[index].dir;
  });

  level3ExtraDefenders.forEach((defender, index) => {
    defender.x = INITIAL_LEVEL3_DEFENDERS[index].x;
    defender.y = INITIAL_LEVEL3_DEFENDERS[index].y;
    defender.dir = INITIAL_LEVEL3_DEFENDERS[index].dir;
  });

  level4ExtraDefenders.forEach((defender, index) => {
    defender.x = INITIAL_LEVEL4_DEFENDERS[index].x;
    defender.y = INITIAL_LEVEL4_DEFENDERS[index].y;
    defender.dir = INITIAL_LEVEL4_DEFENDERS[index].dir;
  });
}

function updateTimerHUD() {
  if (!timerValueEl) return;
  timerValueEl.textContent = currentLevel >= 3 ? `${timeRemaining}s` : "--";
}

function updateScoreHUD() {
  if (scoreValueEl) scoreValueEl.textContent = String(totalScore);
  if (bonusValueEl) bonusValueEl.textContent = String(bonusPoints);
}

function awardLevelCompletionBonuses() {
  const speedBonus =
    currentLevel === 3
      ? timeRemaining * 5
      : Math.max(0, Math.round((30 - levelElapsedTime) * 5));
  const noHitBonus = levelCollisions === 0 ? NO_HIT_BONUS : 0;
  const levelBonus = speedBonus + noHitBonus;

  bonusPoints += levelBonus;
  totalScore += levelBonus;
  updateScoreHUD();
  return levelBonus;
}

function startNextLevel() {
  currentLevel += 1;
  goalsInLevel = 0;
  levelElapsedTime = 0;
  levelCollisions = 0;
  levelComplete = false;
  timeUp = false;
  goalCooldown = 0;
  timerAccumulator = 0;
  timeRemaining =
    currentLevel === 4
      ? LEVEL4_TIME_LIMIT
      : currentLevel === 3
      ? LEVEL3_TIME_LIMIT
      : 0;
  defenderSpeedMultiplier =
    currentLevel === 2 ? 1.25 : currentLevel === 3 ? 1.5 : 1.65;
  puck.speed =
    currentLevel === 2
      ? BASE_PUCK_SPEED * 1.1
      : currentLevel === 3
      ? BASE_PUCK_SPEED * 1.22
      : BASE_PUCK_SPEED * 1.28;

  resetPuck();
  resetMovingDefenders();

  if (levelValueEl) levelValueEl.textContent = String(currentLevel);
  updateScoreHUD();
  updateTimerHUD();
  hideEndButtons();

  showStatusMessage(`Level ${currentLevel}! Speed Up!`, "#38bdf8", 2.0);
}

function updateLivesHUD() {
  if (livesValueEl) {
    livesValueEl.textContent = String(lives);
  }
}

function hideEndButtons() {
  if (nextLevelBtn) nextLevelBtn.classList.add("hidden");
  if (restartBtn) restartBtn.classList.add("hidden");
  if (mainMenuBtn) mainMenuBtn.classList.add("hidden");
}

function restartCurrentLevel() {
  goalsInLevel = 0;
  levelElapsedTime = 0;
  levelCollisions = 0;
  lives = MAX_LIVES;
  collisionCooldown = 0;
  goalCooldown = 0;
  levelComplete = false;
  timeUp = false;
  gameOver = false;
  timerAccumulator = 0;
  timeRemaining =
    currentLevel === 4
      ? LEVEL4_TIME_LIMIT
      : currentLevel === 3
      ? LEVEL3_TIME_LIMIT
      : 0;
  defenderSpeedMultiplier = currentLevel === 3 ? 1.5 : currentLevel === 2 ? 1.25 : 1;

  resetPuck();
  resetMovingDefenders();

  updateScoreHUD();
  updateLivesHUD();
  updateTimerHUD();
  hideEndButtons();

  showStatusMessage(`Level ${currentLevel} Restarted!`, "#38bdf8", 1.5);
}

function startGame() {
  inMainMenu = false;
  isPaused = false;
  if (mainMenuOverlay) mainMenuOverlay.classList.add("hidden");
  if (pauseOverlay) pauseOverlay.classList.add("hidden");
  if (pauseBtn) pauseBtn.classList.remove("hidden");

  returnToMainMenu(true);
  startBgMusic();
}

function togglePause() {
  if (inMainMenu || levelComplete || timeUp || gameOver) return;
  isPaused = !isPaused;
  if (pauseOverlay) {
    pauseOverlay.classList.toggle("hidden", !isPaused);
  }
  if (pauseBtn) {
    pauseBtn.textContent = isPaused ? "Resume" : "Pause";
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  if (soundToggleBtn) {
    soundToggleBtn.textContent = soundEnabled ? "Sound: ON" : "Sound: OFF";
  }
  if (!soundEnabled) {
    stopBgMusic();
  } else if (!inMainMenu) {
    startBgMusic();
  }
}

function returnToMainMenu(stayInGame = false) {
  currentLevel = 1;
  goalsInLevel = 0;
  totalScore = 0;
  bonusPoints = 0;
  levelElapsedTime = 0;
  levelCollisions = 0;
  lives = MAX_LIVES;
  collisionCooldown = 0;
  goalCooldown = 0;
  levelComplete = false;
  timeUp = false;
  gameOver = false;
  isPaused = false;
  timerAccumulator = 0;
  timeRemaining = 0;
  defenderSpeedMultiplier = 1;
  puck.speed = BASE_PUCK_SPEED;

  resetPuck();
  resetMovingDefenders();

  if (levelValueEl) levelValueEl.textContent = String(currentLevel);
  updateScoreHUD();
  updateLivesHUD();
  updateTimerHUD();
  hideEndButtons();
  if (pauseOverlay) pauseOverlay.classList.add("hidden");
  if (pauseBtn) pauseBtn.textContent = "Pause";

  if (!stayInGame) {
    inMainMenu = true;
    if (mainMenuOverlay) mainMenuOverlay.classList.remove("hidden");
    if (pauseBtn) pauseBtn.classList.add("hidden");
    stopBgMusic();
  } else {
    showStatusMessage("Level 1 — Go!", "#38bdf8", 1.5);
  }
}

if (startGameBtn) startGameBtn.addEventListener("click", startGame);
if (pauseBtn) pauseBtn.addEventListener("click", togglePause);
if (soundToggleBtn) soundToggleBtn.addEventListener("click", toggleSound);
if (resumeBtn) resumeBtn.addEventListener("click", togglePause);
if (pauseRestartBtn) {
  pauseRestartBtn.addEventListener("click", () => {
    togglePause();
    restartCurrentLevel();
  });
}
if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", () => returnToMainMenu(false));

if (nextLevelBtn) {
  nextLevelBtn.addEventListener("click", startNextLevel);
}

if (restartBtn) {
  restartBtn.addEventListener("click", restartCurrentLevel);
}

if (mainMenuBtn) {
  mainMenuBtn.addEventListener("click", () => returnToMainMenu(false));
}

function resetPuck() {
  puck.x = PUCK_START.x;
  puck.y = PUCK_START.y;
  puck.vx = 0;
  puck.vy = 0;
}

function updateMovingDefenders(deltaTime) {
  for (const defender of getActiveMovingDefenders()) {
    const coord = defender.axis === "y" ? "y" : "x";
    defender[coord] += defender.speed * defenderSpeedMultiplier * defender.dir * deltaTime;

    if (defender[coord] >= defender.max) {
      defender[coord] = defender.max;
      defender.dir = -1;
    } else if (defender[coord] <= defender.min) {
      defender[coord] = defender.min;
      defender.dir = 1;
    }
  }
}

function checkDefenderCollisions() {
  if (collisionCooldown > 0) return;

  for (const defender of [...defenders, ...getActiveMovingDefenders()]) {
    const dx = puck.x - defender.x;
    const dy = puck.y - defender.y;
    const radiusSum = puck.radius + defender.radius;

    if (dx * dx + dy * dy < radiusSum * radiusSum) {
      levelCollisions += 1;
      lives = Math.max(0, lives - 1);
      updateLivesHUD();
      collisionCooldown = COLLISION_COOLDOWN_SECONDS;
      resetPuck();

      if (lives === 0) {
        gameOver = true;
        playGameOverSound();
        if (restartBtn) restartBtn.classList.remove("hidden");
        if (mainMenuBtn) mainMenuBtn.classList.remove("hidden");
        showStatusMessage("GAME OVER!", "#ef4444", 2.0);
      } else {
        playHitSound();
        showStatusMessage(`Hit! Lives Left: ${lives}`, "#ef4444", 1.5);
      }
      return;
    }
  }
}

function checkGoal() {
  if (goalCooldown > 0) return;

  const activeGoal = getActiveGoalBounds();
  const inGoalX =
    puck.x + puck.radius >= activeGoal.x &&
    puck.x - puck.radius <= activeGoal.x + activeGoal.depth;
  const inGoalY =
    puck.y >= activeGoal.yTop &&
    puck.y <= activeGoal.yBottom;

  if (inGoalX && inGoalY) {
    goalCooldown = GOAL_COOLDOWN_SECONDS;
    goalFlashTimer = 0.6;
    goalsInLevel += 1;
    totalScore += GOAL_POINTS;
    updateScoreHUD();
    resetPuck();

    if (goalsInLevel >= TARGET_SCORE) {
      const levelBonus = awardLevelCompletionBonuses();
      playLevelCompleteSound();
      if (currentLevel === 1) {
        currentLevel = 2;
        goalsInLevel = 0;
        levelElapsedTime = 0;
        levelCollisions = 0;
        defenderSpeedMultiplier = 1.25;
        puck.speed = BASE_PUCK_SPEED * 1.1;
        resetMovingDefenders();
        if (levelValueEl) {
          levelValueEl.textContent = String(currentLevel);
        }
        showStatusMessage(`Level 2! +${levelBonus} Bonus!`, "#38bdf8", 2.0);
      } else if (currentLevel === 2) {
        levelComplete = true;
        if (nextLevelBtn) {
          nextLevelBtn.classList.remove("hidden");
        }
        showStatusMessage(`GOAL! +${levelBonus} Bonus!`, "#22c55e", 1.5);
      } else if (currentLevel === 3) {
        levelComplete = true;
        if (nextLevelBtn) {
          nextLevelBtn.classList.remove("hidden");
        }
        showStatusMessage(`Level 3 Complete! +${levelBonus} Bonus!`, "#22c55e", 2.0);
      } else {
        levelComplete = true;
        if (restartBtn) restartBtn.classList.remove("hidden");
        if (mainMenuBtn) mainMenuBtn.classList.remove("hidden");
        showStatusMessage(`CHAMPIONSHIP COMPLETE! +${levelBonus} Bonus!`, "#22c55e", 2.0);
      }
    } else {
      if (currentLevel === 3) {
        defenderSpeedMultiplier = 1.5 + goalsInLevel * 0.12;
      } else if (currentLevel === 4) {
        defenderSpeedMultiplier = 1.65 + goalsInLevel * 0.14;
      }
      showStatusMessage(`GOAL! +${GOAL_POINTS}`, "#22c55e", 1.5);
      playGoalSound();
    }
  }
}

function getActiveGoalBounds() {
  if (currentLevel >= 4) {
    const centerY = RINK.y + RINK.height / 2;
    return {
      x: RIGHT_GOAL.x,
      depth: RIGHT_GOAL.depth,
      yTop: centerY - 32,
      yBottom: centerY + 32,
    };
  }
  return RIGHT_GOAL;
}

function drawChampionshipGoalBlocks() {
  if (currentLevel < 4) return;

  const activeGoal = getActiveGoalBounds();
  ctx.save();

  // Subtle highlight on the valid narrow scoring region
  ctx.fillStyle = "rgba(34, 197, 94, 0.22)";
  ctx.fillRect(
    activeGoal.x,
    activeGoal.yTop,
    activeGoal.depth,
    activeGoal.yBottom - activeGoal.yTop
  );

  // Top and bottom goal-mouth blockers
  ctx.fillStyle = "#ef4444";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;

  for (const blockY of [activeGoal.yTop - 8, activeGoal.yBottom + 8]) {
    ctx.beginPath();
    ctx.arc(activeGoal.x, blockY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawGoalEffect() {
  if (goalFlashTimer <= 0) return;

  const progress = 1 - goalFlashTimer / 0.6;
  const centerY = RINK.y + RINK.height / 2;
  const radius = 24 + progress * 55;

  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - progress);
  ctx.strokeStyle = "#4ade80";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(RIGHT_GOAL.x + 10, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPuck() {
  ctx.save();
  ctx.fillStyle = puck.fillColor;
  ctx.strokeStyle = puck.strokeColor;
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.arc(puck.x, puck.y, puck.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function constrainPuckToRink() {
  const minX = RINK.x + puck.radius;
  const maxX = RINK.x + RINK.width - puck.radius;
  const minY = RINK.y + puck.radius;
  const maxY = RINK.y + RINK.height - puck.radius;

  puck.x = Math.max(minX, Math.min(maxX, puck.x));
  puck.y = Math.max(minY, Math.min(maxY, puck.y));

  // Keep puck inside the four rounded rink corners
  const innerLeft = RINK.x + RINK.cornerRadius;
  const innerRight = RINK.x + RINK.width - RINK.cornerRadius;
  const innerTop = RINK.y + RINK.cornerRadius;
  const innerBottom = RINK.y + RINK.height - RINK.cornerRadius;
  const maxCornerDist = RINK.cornerRadius - puck.radius;

  let cornerX = null;
  let cornerY = null;

  if (puck.x < innerLeft && puck.y < innerTop) {
    cornerX = innerLeft;
    cornerY = innerTop;
  } else if (puck.x > innerRight && puck.y < innerTop) {
    cornerX = innerRight;
    cornerY = innerTop;
  } else if (puck.x < innerLeft && puck.y > innerBottom) {
    cornerX = innerLeft;
    cornerY = innerBottom;
  } else if (puck.x > innerRight && puck.y > innerBottom) {
    cornerX = innerRight;
    cornerY = innerBottom;
  }

  if (cornerX !== null && cornerY !== null) {
    const dx = puck.x - cornerX;
    const dy = puck.y - cornerY;
    const dist = Math.hypot(dx, dy);

    if (dist > maxCornerDist && dist > 0) {
      puck.x = cornerX + (dx / dist) * maxCornerDist;
      puck.y = cornerY + (dy / dist) * maxCornerDist;
    }
  }
}

function update(deltaTime) {
  if (statusMessageTimer > 0) {
    statusMessageTimer = Math.max(0, statusMessageTimer - deltaTime);
  }

  if (collisionCooldown > 0) {
    collisionCooldown = Math.max(0, collisionCooldown - deltaTime);
  }

  if (goalCooldown > 0) {
    goalCooldown = Math.max(0, goalCooldown - deltaTime);
  }

  if (goalFlashTimer > 0) {
    goalFlashTimer = Math.max(0, goalFlashTimer - deltaTime);
  }

  if (inMainMenu || isPaused || levelComplete || timeUp || gameOver) return;

  levelElapsedTime += deltaTime;

  if (currentLevel >= 3) {
    timerAccumulator += deltaTime;
    while (timerAccumulator >= 1) {
      timerAccumulator -= 1;
      timeRemaining = Math.max(0, timeRemaining - 1);
      updateTimerHUD();

      if (timeRemaining === 0) {
        timeUp = true;
        if (restartBtn) restartBtn.classList.remove("hidden");
        if (mainMenuBtn) mainMenuBtn.classList.remove("hidden");
        showStatusMessage(
          currentLevel === 4 ? "CHAMPIONSHIP FAILED!" : "TIME UP!",
          "#ef4444",
          2.0
        );
        return;
      }
    }
  }

  let moveX = 0;
  let moveY = 0;

  if (keys["arrowleft"] || keys["a"]) moveX -= 1;
  if (keys["arrowright"] || keys["d"]) moveX += 1;
  if (keys["arrowup"] || keys["w"]) moveY -= 1;
  if (keys["arrowdown"] || keys["s"]) moveY += 1;

  if (moveX !== 0 && moveY !== 0) {
    const invSqrt2 = 1 / Math.SQRT2;
    moveX *= invSqrt2;
    moveY *= invSqrt2;
  }

  puck.vx = moveX * puck.speed;
  puck.vy = moveY * puck.speed;

  puck.x += puck.vx * deltaTime;
  puck.y += puck.vy * deltaTime;

  constrainPuckToRink();
  updateMovingDefenders(deltaTime);
  checkDefenderCollisions();
  checkGoal();
}

function render() {
  ctx.fillStyle = BACKGROUND_COLOR;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawRink();
  drawChampionshipGoalBlocks();
  drawDefenders();
  drawPuck();
  drawGoalEffect();
  drawStatusMessage();
  drawLevelCompleteBanner();
  drawTimeUpBanner();
  drawGameOverBanner();
}

function gameLoop(timestamp) {
  const rawDelta = (timestamp - lastTime) / 1000;
  const deltaTime = lastTime === 0 ? 0 : Math.min(rawDelta, 0.05);
  lastTime = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
