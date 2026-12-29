window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  function clampBallVertical() {
    var ball = Brix.ball;
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed === 0) return;
    var minVy = speed * 0.28;
    if (Math.abs(ball.vy) < minVy) {
      ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
      var newVx = Math.sqrt(Math.max(0, speed * speed - ball.vy * ball.vy));
      ball.vx = (ball.vx >= 0 ? 1 : -1) * newVx;
    }
  }

  function resetBallOnPaddle() {
    var paddle = Brix.paddle;
    var ball = Brix.ball;
    Brix.state.ballAttached = true;
    Brix.state.combo = 0;
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail = [];
  }

  function launchBall() {
    var state = Brix.state;
    var ball = Brix.ball;
    if (state.mode !== 'playing' || !state.ballAttached) return false;
    state.ballAttached = false;
    var angleDeg = -90 + (Math.random() * 44 - 22);
    var rad = (angleDeg * Math.PI) / 180;
    var speed = ball.baseSpeed + Math.min(state.level - 1, 8) * 22;
    ball.vx = Math.cos(rad) * speed;
    ball.vy = Math.sin(rad) * speed;
    if (Brix.audio) Brix.audio.playLaunch();
    return true;
  }

  function addShake(amp, duration) {
    var s = Brix.state;
    s.shakeAmp = Math.max(s.shakeAmp, amp);
    s.shakeTime = Math.max(s.shakeTime, duration);
  }

  function stepBall(dt, hooks) {
    var state = Brix.state;
    var paddle = Brix.paddle;
    var ball = Brix.ball;
    var bricks = Brix.bricks;

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Paredes laterais
    if (ball.x - ball.r < Brix.WALL_LEFT) {
      ball.x = Brix.WALL_LEFT + ball.r;
      ball.vx = Math.abs(ball.vx);
      addShake(1.6, 0.05);
      if (Brix.audio) Brix.audio.playWall();
    } else if (ball.x + ball.r > Brix.WALL_RIGHT) {
      ball.x = Brix.WALL_RIGHT - ball.r;
      ball.vx = -Math.abs(ball.vx);
      addShake(1.6, 0.05);
      if (Brix.audio) Brix.audio.playWall();
    }

    // Teto
    if (ball.y - ball.r < Brix.TOP_Y) {
      ball.y = Brix.TOP_Y + ball.r;
      ball.vy = Math.abs(ball.vy);
      addShake(1.6, 0.05);
      if (Brix.audio) Brix.audio.playWall();
    }

    // Raquete
    if (
      ball.vy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x + ball.r >= paddle.x &&
      ball.x - ball.r <= paddle.x + paddle.w
    ) {
      ball.y = paddle.y - ball.r;
      var hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      var clamped = Math.max(-0.96, Math.min(0.96, hit));
      var maxAngle = (62 * Math.PI) / 180;
      var angle = clamped * maxAngle;
      var speed = Math.hypot(ball.vx, ball.vy);
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
      clampBallVertical();
      state.combo = 0;
      addShake(2.1, 0.07);
      if (Brix.renderer) Brix.renderer.spawnBurst(ball.x, paddle.y, Brix.PALETTE.bone, 5);
      if (Brix.audio) Brix.audio.playPaddle();
    }

    // Blocos (com suporte a múltiplos hits)
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive) continue;

      var closestX = Math.max(b.x, Math.min(ball.x, b.x + b.w));
      var closestY = Math.max(b.y, Math.min(ball.y, b.y + b.h));
      var dx = ball.x - closestX;
      var dy = ball.y - closestY;

      if (dx * dx + dy * dy <= ball.r * ball.r) {
        var overlapX = (ball.r + b.w / 2) - Math.abs(ball.x - (b.x + b.w / 2));
        var overlapY = (ball.r + b.h / 2) - Math.abs(ball.y - (b.y + b.h / 2));
        if (overlapX < overlapY) {
          ball.vx = -ball.vx;
        } else {
          ball.vy = -ball.vy;
        }
        clampBallVertical();

        b.hp -= 1;
        var broke = b.hp <= 0;
        if (broke) {
          b.alive = false;
          state.score += b.points;
          state.combo += 1;
          if (state.score > state.highScore) {
            state.highScore = state.score;
            if (Brix.storage) Brix.storage.setHighScore(state.highScore);
          }
          addShake(3.2, 0.09);
          if (Brix.renderer) Brix.renderer.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, b.color, 13);
        } else {
          addShake(2.0, 0.06);
          if (Brix.renderer) Brix.renderer.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, b.color, 5);
        }

        if (Brix.audio) Brix.audio.playBrick(state.combo, broke, b.hp);
        if (hooks && hooks.onScore) hooks.onScore();
        break;
      }
    }

    // Queda fora da tela
    if (ball.y - ball.r > Brix.WORLD_H + 12) {
      state.lives -= 1;
      state.combo = 0;
      addShake(5.2, 0.2);
      if (Brix.audio) Brix.audio.playLoseLife();
      if (hooks && hooks.onLoseLife) hooks.onLoseLife();
    }
  }

  Brix.physics = {
    clampBallVertical: clampBallVertical,
    resetBallOnPaddle: resetBallOnPaddle,
    launchBall: launchBall,
    stepBall: stepBall,
    addShake: addShake
  };
})(window.Brix);
