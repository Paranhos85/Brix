window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var WORLD_W = 480;
  var WORLD_H = 600;
  var WALL_LEFT = 12;
  var WALL_RIGHT = 468;
  var TOP_Y = 10;

  var initialHigh = 0;
  if (Brix.storage && typeof Brix.storage.getHighScore === 'function') {
    initialHigh = Brix.storage.getHighScore();
  }

  Brix.WORLD_W = WORLD_W;
  Brix.WORLD_H = WORLD_H;
  Brix.WALL_LEFT = WALL_LEFT;
  Brix.WALL_RIGHT = WALL_RIGHT;
  Brix.TOP_Y = TOP_Y;
  Brix.MAX_DT = 0.033;

  Brix.state = {
    mode: 'menu', // menu | playing | paused | stage_clear | gameover
    score: 0,
    highScore: initialHigh,
    lives: 3,
    maxLives: 3,
    level: 1,
    levelName: 'Encruzilhada',
    levelSubtitle: '',
    combo: 0,
    ballAttached: true,
    shakeTime: 0,
    shakeAmp: 0,
    lastTime: 0,
    keys: { left: false, right: false }
  };

  Brix.paddle = {
    w: 96,
    h: 13,
    x: (WORLD_W - 96) / 2,
    y: WORLD_H - 46,
    speed: 420
  };

  Brix.ball = {
    r: 7,
    x: WORLD_W / 2,
    y: WORLD_H - 60,
    vx: 0,
    vy: 0,
    baseSpeed: 335,
    trail: []
  };

  Brix.bricks = [];

  Brix.resetEntities = function () {
    Brix.paddle.x = (WORLD_W - Brix.paddle.w) / 2;
    Brix.state.combo = 0;
    Brix.state.ballAttached = true;
    Brix.ball.x = Brix.paddle.x + Brix.paddle.w / 2;
    Brix.ball.y = Brix.paddle.y - Brix.ball.r - 2;
    Brix.ball.vx = 0;
    Brix.ball.vy = 0;
    Brix.ball.trail = [];
  };
})(window.Brix);
