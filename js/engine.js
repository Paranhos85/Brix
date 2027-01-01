window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var hudTick = 0;

  function loadLevel(levelNumber) {
    var state = Brix.state;
    var def = (state.gameMode === 'endless' && Brix.levels.generateProcedural)
      ? Brix.levels.generateProcedural(levelNumber, state.runSeed)
      : Brix.levels.get(levelNumber);
    Brix.bricks = def.bricks;
    state.levelName = def.name;
    state.levelSubtitle = def.subtitle;
    state.theme = def.theme || 'crossroads';
    state.bricksBrokenInStage = 0;
    state.movePhase = 0;
    state.moveDir = 1;
    var count = 0;
    for (var i = 0; i < def.bricks.length; i++) {
      if (!def.bricks[i].indestructible) count += 1;
    }
    state.totalBreakableInStage = count;
  }

  function start(resetAll, chosenMode) {
    var state = Brix.state;
    if (state.panel) return;
    if (chosenMode === 'story' || chosenMode === 'endless') {
      state.gameMode = chosenMode;
    }
    if (resetAll) {
      state.score = 0;
      state.lives = state.maxLives;
      state.level = 1;
      state.soul = 0;
      if (state.gameMode === 'endless') {
        state.runSeed = Math.floor(Math.random() * 2147483647) + 1;
      }
    }
    Brix.renderer.clearParticles();
    Brix.floatTexts = [];
    loadLevel(state.level);
    Brix.resetEntities();
    state.mode = 'playing';
    Brix.input.syncKeys();
    state.lastTime = performance.now();
    Brix.ui.updateHud();
    Brix.ui.setOverlay(false);
    if (Brix.music) Brix.music.syncWithState();
  }

  function togglePause() {
    var state = Brix.state;
    if (state.mode === 'playing') {
      Brix.input.clearKeys();
      state.mode = 'paused';
      Brix.ui.updateHud();
      if (Brix.music) Brix.music.syncWithState();
      Brix.ui.setOverlay(
        true,
        'PAUSA',
        state.levelName + ' · O silêncio aguarda seu retorno',
        'Continuar',
        'Shift dash · E Alma · Q curar · P retomar · M som',
        false
      );
    } else if (state.mode === 'paused' && !state.panel) {
      state.mode = 'playing';
      Brix.input.syncKeys();
      state.lastTime = performance.now();
      Brix.ui.updateHud();
      Brix.ui.setOverlay(false);
      if (Brix.music) Brix.music.syncWithState();
    }
  }

  function updateMovingBricks(dt) {
    var bricks = Brix.bricks;
    var speed = Brix.MOVING_BRICK_SPEED;
    var dir = Brix.state.moveDir;
    var step = speed * dt;
    var room = Infinity;
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive || !b.moving) continue;
      room = Math.min(room, dir > 0 ? Brix.WALL_RIGHT - 6 - b.w - b.x : b.x - Brix.WALL_LEFT - 6);
    }
    if (step >= room) {
      step = room - (step - room);
      Brix.state.moveDir = -dir;
    }
    for (var j = 0; j < bricks.length; j++) {
      var br = bricks[j];
      if (br.alive && br.moving) br.x += dir * step;
    }
    // Inverta a fileira inteira se ela fechar a passagem da bola.
    if (room === Infinity || Brix.state.ballAttached) return;
    for (var k = 0; k < Brix.balls.length; k++) {
      var ball = Brix.balls[k];
      if (Brix.physics.safeReturn(ball, ball.x, ball.y)) continue;
      for (var m = 0; m < bricks.length; m++) {
        if (bricks[m].alive && bricks[m].moving) bricks[m].x -= dir * step;
      }
      Brix.state.moveDir = -dir;
      break;
    }
  }

  function update(dt) {
    var state = Brix.state;
    Brix.renderer.updateEffects(dt);

    if (state.mode !== 'playing' || state.panel) return;

    if (state.hitstop > 0) {
      state.hitstop = Math.max(0, state.hitstop - dt);
      return;
    }

    var paddle = Brix.paddle;
    if (paddle.dashCooldown > 0) paddle.dashCooldown = Math.max(0, paddle.dashCooldown - dt);

    if (paddle.dashTimer > 0) {
      paddle.dashTimer = Math.max(0, paddle.dashTimer - dt);
      paddle.afterimages.push({ x: paddle.x, w: paddle.w, life: 0.22 });
      paddle.x += paddle.dashDir * paddle.dashSpeed * dt;
    } else {
      if (state.keys.left) {
        paddle.x -= paddle.speed * dt;
        paddle.lastMoveDir = -1;
      }
      if (state.keys.right) {
        paddle.x += paddle.speed * dt;
        paddle.lastMoveDir = 1;
      }
    }
    paddle.x = Math.max(
      Brix.WALL_LEFT + 2,
      Math.min(Brix.WALL_RIGHT - 2 - paddle.w, paddle.x)
    );

    if (Brix.powerups) Brix.powerups.update(dt);

    if (state.ballAttached && Brix.balls.length > 0) {
      updateMovingBricks(dt);
      Brix.balls[0].x = paddle.x + paddle.w / 2;
      Brix.balls[0].y = paddle.y - Brix.balls[0].r - 2;
    } else {
      var subSteps = 4;
      var subDt = dt / subSteps;
      for (var s = 0; s < subSteps; s++) {
        if (state.mode !== 'playing' || state.ballAttached) break;
        updateMovingBricks(subDt);
        Brix.physics.stepBalls(subDt, {
          onScore: function () {
            Brix.ui.updateHud();
          },
          onLoseLife: function () {
            Brix.ui.updateHud();
            if (state.lives <= 0) {
              state.mode = 'gameover';
              if (Brix.audio) Brix.audio.playGameOver();
              if (Brix.music) Brix.music.syncWithState();
              var best = state.gameMode === 'endless' ? state.endlessHighScore : state.highScore;
              var modeLabel = state.gameMode === 'endless' ? 'Infinito' : 'História';
              Brix.ui.setOverlay(
                true,
                'RECOLHIDO',
                modeLabel + ' · Nív ' + (state.gameMode === 'endless' ? '∞' : '') + state.level + ' · Pontos: ' + state.score + ' · Recorde: ' + best,
                'História',
                'Suas vidas acabaram · Espaço ou clique reinicia do zero',
                true
              );
            } else {
              Brix.physics.resetBallOnPaddle();
            }
          }
        });
      }

      for (var bi = 0; bi < Brix.balls.length; bi++) {
        var ball = Brix.balls[bi];
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 14) ball.trail.shift();
      }
    }

    hudTick += dt;
    if (hudTick >= 0.12) {
      hudTick = 0;
      Brix.ui.updateHud();
    }

    var allCleared = true;
    for (var i = 0; i < Brix.bricks.length; i++) {
      if (Brix.bricks[i].alive && !Brix.bricks[i].indestructible) {
        allCleared = false;
        break;
      }
    }

    if (allCleared && state.lives > 0) {
      var clearedName = state.levelName;
      state.mode = 'stage_clear';
      state.level += 1;
      loadLevel(state.level);
      Brix.ui.updateHud();
      if (Brix.audio) Brix.audio.playStageClear();
      if (Brix.music) Brix.music.syncWithState();
      Brix.ui.setOverlay(
        true,
        'SELO QUEBRADO',
        clearedName + ' purificada · Próxima: ' + state.levelName,
        'Avançar',
        state.levelSubtitle,
        false
      );
    }
  }

  function loop(now) {
    var state = Brix.state;
    if (!state.lastTime) state.lastTime = now;
    var dt = Math.min(Brix.MAX_DT, (now - state.lastTime) / 1000);
    state.lastTime = now;
    update(dt);
    Brix.renderer.render();
    requestAnimationFrame(loop);
  }

  function registerServiceWorker() {
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.protocol === 'http:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  function boot() {
    var els = Brix.ui.init();
    Brix.renderer.init(els.canvas, els.stage);
    loadLevel(1);
    Brix.resetEntities();
    Brix.ui.updateHud();
    Brix.input.init(els, {
      onStart: start,
      onTogglePause: togglePause
    });
    if (Brix.music && Brix.music.tryAutoplay) Brix.music.tryAutoplay();
    registerServiceWorker();
    requestAnimationFrame(loop);
  }

  Brix.engine = {
    start: start,
    togglePause: togglePause,
    boot: boot
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.Brix);
