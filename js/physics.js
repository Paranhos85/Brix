window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  function clampBallVertical(ball) {
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed === 0) return;
    var minVy = speed * 0.28;
    if (Math.abs(ball.vy) < minVy) {
      ball.vy = (ball.vy >= 0 ? 1 : -1) * minVy;
      var newVx = Math.sqrt(Math.max(0, speed * speed - ball.vy * ball.vy));
      ball.vx = (ball.vx >= 0 ? 1 : -1) * newVx;
    }
  }

  function setBallSpeed(ball, targetSpeed) {
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed === 0) return;
    var scale = targetSpeed / speed;
    ball.vx *= scale;
    ball.vy *= scale;
    clampBallVertical(ball);
  }

  function normalizeAllBallSpeeds() {
    var target = Brix.getTargetSpeed();
    for (var i = 0; i < Brix.balls.length; i++) {
      setBallSpeed(Brix.balls[i], target);
    }
  }

  function resetBallOnPaddle() {
    var p = Brix.paddle;
    Brix.state.ballAttached = true;
    Brix.state.combo = 0;
    Brix.balls = [
      Brix.createBall(p.x + p.w / 2, p.y - Brix.ballConfig.r - 2, 0, 0)
    ];
  }

  function launchBall() {
    var state = Brix.state;
    if (state.mode !== 'playing' || !state.ballAttached || !Brix.balls.length) return false;
    state.ballAttached = false;
    var b = Brix.balls[0];
    var angleDeg = -90 + (Math.random() * 44 - 22);
    var rad = (angleDeg * Math.PI) / 180;
    var speed = Brix.getTargetSpeed();
    b.vx = Math.cos(rad) * speed;
    b.vy = Math.sin(rad) * speed;
    if (Brix.audio) Brix.audio.playLaunch();
    return true;
  }

  function triggerDash(dir) {
    var p = Brix.paddle;
    var s = Brix.state;
    if (s.mode !== 'playing' || p.dashCooldown > 0 || p.dashTimer > 0) return false;
    var d = 0;
    if (s.keys.left && !s.keys.right) {
      d = -1;
    } else if (s.keys.right && !s.keys.left) {
      d = 1;
    } else if (dir === -1 || dir === 1) {
      d = dir;
    } else {
      d = p.lastMoveDir || 1;
    }
    p.lastMoveDir = d;
    p.dashDir = d;
    p.dashTimer = 0.13;
    p.dashCooldown = 1.05;
    addShake(1.8, 0.06);
    if (Brix.audio && Brix.audio.playDash) Brix.audio.playDash();
    if (Brix.renderer) {
      Brix.renderer.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, { rim: '#cde9ff' }, 7);
    }
    return true;
  }

  function addShake(amp, duration) {
    if (Brix.settings && Brix.settings.shake === false) return;
    var s = Brix.state;
    s.shakeAmp = Math.max(s.shakeAmp, amp);
    s.shakeTime = Math.max(s.shakeTime, duration);
  }

  function stepSingleBall(ball, dt, hooks) {
    var state = Brix.state;
    var paddle = Brix.paddle;
    var bricks = Brix.bricks;
    var piercing = state.soulTimer > 0;

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Paredes laterais
    if (ball.x - ball.r < Brix.WALL_LEFT) {
      ball.x = Brix.WALL_LEFT + ball.r;
      ball.vx = Math.abs(ball.vx);
      addShake(1.4, 0.05);
      if (Brix.audio) Brix.audio.playWall();
    } else if (ball.x + ball.r > Brix.WALL_RIGHT) {
      ball.x = Brix.WALL_RIGHT - ball.r;
      ball.vx = -Math.abs(ball.vx);
      addShake(1.4, 0.05);
      if (Brix.audio) Brix.audio.playWall();
    }

    // Teto
    if (ball.y - ball.r < Brix.TOP_Y) {
      ball.y = Brix.TOP_Y + ball.r;
      ball.vy = Math.abs(ball.vy);
      addShake(1.4, 0.05);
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
      var maxAngle = (64 * Math.PI) / 180;
      var angle = clamped * maxAngle;
      var target = Brix.getTargetSpeed();
      ball.vx = Math.sin(angle) * target;
      ball.vy = -Math.cos(angle) * target;
      clampBallVertical(ball);
      state.combo = 0;
      addShake(2.0, 0.06);
      if (Brix.renderer) Brix.renderer.spawnBurst(ball.x, paddle.y, Brix.PALETTE.bone, 5);
      if (Brix.audio) Brix.audio.playPaddle();
    }

    // Blocos e pilares
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive) continue;

      var closestX = Math.max(b.x, Math.min(ball.x, b.x + b.w));
      var closestY = Math.max(b.y, Math.min(ball.y, b.y + b.h));
      var dx = ball.x - closestX;
      var dy = ball.y - closestY;

      if (dx * dx + dy * dy <= ball.r * ball.r) {
        var bounce = !piercing || b.indestructible || b.hp > 1;
        if (bounce) {
          var overlapX = (ball.r + b.w / 2) - Math.abs(ball.x - (b.x + b.w / 2));
          var overlapY = (ball.r + b.h / 2) - Math.abs(ball.y - (b.y + b.h / 2));
          if (overlapX < overlapY) {
            ball.vx = -ball.vx;
            ball.x += ball.vx > 0 ? 1.5 : -1.5;
          } else {
            ball.vy = -ball.vy;
            ball.y += ball.vy > 0 ? 1.5 : -1.5;
          }
          clampBallVertical(ball);
        }

        if (b.indestructible) {
          addShake(2.1, 0.06);
          if (Brix.audio) Brix.audio.playWall();
          if (Brix.renderer) Brix.renderer.spawnBurst(closestX, closestY, b.color, 4);
          break;
        }

        b.hp -= 1;
        var broke = b.hp <= 0;
        var bx = b.x + b.w / 2;
        var by = b.y + b.h / 2;

        if (broke) {
          b.alive = false;
          state.bricksBrokenInStage += 1;
          state.combo += 1;
          var mult = (state.furyTimer > 0 ? 2 : 1) * (state.combo >= 6 ? 1.5 : 1);
          var gained = Math.round(b.points * mult);
          state.score += gained;

          if (state.gameMode === 'endless') {
            if (state.score > state.endlessHighScore) {
              state.endlessHighScore = state.score;
              if (Brix.storage && Brix.storage.setEndlessHighScore) Brix.storage.setEndlessHighScore(state.endlessHighScore);
            }
          } else if (state.score > state.highScore) {
            state.highScore = state.score;
            if (Brix.storage) Brix.storage.setHighScore(state.highScore);
          }

          if (Brix.powerups) {
            Brix.powerups.chargeSoul(b.maxHp >= 2 ? 5 : 3);
            if (state.combo >= 3) {
              Brix.powerups.addFloatText(bx, by - 4, 'x' + state.combo, state.furyTimer > 0 ? '#ffd1a3' : '#9ad1f5', 0.95 + Math.min(0.35, state.combo * 0.04));
            }
            if (b.explosive) {
              Brix.powerups.triggerExplosion(b, hooks);
            } else {
              Brix.powerups.maybeDropCapsule(bx, by, b.maxHp >= 2);
            }
          }

          if (b.maxHp >= 2) {
            state.hitstop = Math.max(state.hitstop, 0.02);
          }
          addShake(b.maxHp >= 2 ? 3.8 : 2.8, 0.09);
          if (Brix.renderer) Brix.renderer.spawnBurst(bx, by, b.color, 13);
          normalizeAllBallSpeeds();
        } else {
          addShake(2.0, 0.06);
          if (Brix.powerups) Brix.powerups.chargeSoul(1);
          if (Brix.renderer) Brix.renderer.spawnBurst(bx, by, b.color, 5);
        }

        if (Brix.audio) Brix.audio.playBrick(state.combo, broke, b.hp);
        if (hooks && hooks.onScore) hooks.onScore();
        if (bounce) break;
      }
    }

    return ball.y - ball.r <= Brix.WORLD_H + 14;
  }

  function stepBalls(dt, hooks) {
    var aliveBalls = [];
    for (var i = 0; i < Brix.balls.length; i++) {
      var ball = Brix.balls[i];
      if (stepSingleBall(ball, dt, hooks)) {
        aliveBalls.push(ball);
      }
    }
    Brix.balls = aliveBalls;

    if (Brix.balls.length === 0) {
      Brix.state.lives -= 1;
      Brix.state.combo = 0;
      addShake(5.2, 0.2);
      if (Brix.state.lives > 0 && Brix.powerups) {
        Brix.powerups.addFloatText(Brix.paddle.x + Brix.paddle.w / 2, Brix.paddle.y - 28, '-1 VIDA', '#f2a294', 1.15);
      }
      if (Brix.audio) Brix.audio.playLoseLife();
      if (hooks && hooks.onLoseLife) hooks.onLoseLife();
    }
  }

  Brix.physics = {
    clampBallVertical: clampBallVertical,
    normalizeAllBallSpeeds: normalizeAllBallSpeeds,
    resetBallOnPaddle: resetBallOnPaddle,
    launchBall: launchBall,
    triggerDash: triggerDash,
    stepBalls: stepBalls,
    addShake: addShake
  };
})(window.Brix);
