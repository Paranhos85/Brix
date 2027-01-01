window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var WORLD_W = 480;
  var WORLD_H = 600;
  var WALL_LEFT = 12;
  var WALL_RIGHT = 468;
  var TOP_Y = 10;

  var initialHigh = 0;
  var initialEndlessHigh = 0;
  var initialSettings = { volume: 0.65, speedPref: 1.0, shake: true, rain: true };
  if (Brix.storage) {
    if (typeof Brix.storage.getHighScore === 'function') initialHigh = Brix.storage.getHighScore();
    if (typeof Brix.storage.getEndlessHighScore === 'function') initialEndlessHigh = Brix.storage.getEndlessHighScore();
    if (typeof Brix.storage.getSettings === 'function') initialSettings = Brix.storage.getSettings();
  }

  Brix.WORLD_W = WORLD_W;
  Brix.WORLD_H = WORLD_H;
  Brix.WALL_LEFT = WALL_LEFT;
  Brix.WALL_RIGHT = WALL_RIGHT;
  Brix.TOP_Y = TOP_Y;
  Brix.MOVING_BRICK_SPEED = 46;
  Brix.MAX_DT = 0.033;
  Brix.settings = initialSettings;

  Brix.state = {
    mode: 'menu', // menu | playing | paused | stage_clear | gameover
    gameMode: 'story', // story | endless
    runSeed: 1,
    panel: null, // null | 'manual' | 'options'
    score: 0,
    highScore: initialHigh,
    endlessHighScore: initialEndlessHigh,
    lives: 3,
    maxLives: 3,
    level: 1,
    levelName: 'Encruzilhada',
    levelSubtitle: '',
    theme: 'crossroads',
    bricksBrokenInStage: 0,
    totalBreakableInStage: 0,
    combo: 0,
    ballAttached: true,
    hitstop: 0,
    shakeTime: 0,
    shakeAmp: 0,
    lastTime: 0,
    movePhase: 0,
    moveDir: 1,
    soul: 0,
    soulMax: 100,
    soulTimer: 0,
    wideTimer: 0,
    furyTimer: 0,
    keys: { left: false, right: false }
  };

  Brix.paddle = {
    baseW: 96,
    w: 96,
    h: 13,
    x: (WORLD_W - 96) / 2,
    y: WORLD_H - 46,
    speed: 490,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: 0,
    dashSpeed: 1080,
    lastMoveDir: 1,
    afterimages: []
  };

  Brix.ballConfig = {
    r: 7,
    baseSpeed: 390,
    maxSpeed: 640
  };

  Brix.balls = [];
  Brix.bricks = [];
  Brix.capsules = [];
  Brix.floatTexts = [];
  Brix.shockwaves = [];

  Brix.createBall = function (x, y, vx, vy) {
    return {
      r: Brix.ballConfig.r,
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      trail: []
    };
  };

  Brix.getTargetSpeed = function () {
    var s = Brix.state;
    var pref = (Brix.settings && typeof Brix.settings.speedPref === 'number')
      ? Brix.settings.speedPref
      : 1.0;
    var stageRamp = Math.min(s.level - 1, 8) * 22;
    var brickRamp = s.bricksBrokenInStage * 4.5;
    var comboBoost = Math.min(s.combo, 10) * 3.5;
    var furyBoost = s.furyTimer > 0 ? 78 : 0;
    var raw = (Brix.ballConfig.baseSpeed + stageRamp + brickRamp + comboBoost + furyBoost) * pref;
    return Math.min(Math.round(Brix.ballConfig.maxSpeed * Math.max(1, pref)), raw);
  };

  Brix.resetEntities = function () {
    var s = Brix.state;
    var p = Brix.paddle;
    p.w = p.baseW;
    p.x = (WORLD_W - p.w) / 2;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.dashDir = 0;
    p.afterimages = [];
    s.combo = 0;
    s.wideTimer = 0;
    s.furyTimer = 0;
    s.soulTimer = 0;
    s.ballAttached = true;
    Brix.capsules = [];
    Brix.shockwaves = [];
    Brix.balls = [
      Brix.createBall(p.x + p.w / 2, p.y - Brix.ballConfig.r - 2, 0, 0)
    ];
  };
})(window.Brix);
