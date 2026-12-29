window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  function loadLevel(levelNumber) {
    var def = Brix.levels.get(levelNumber);
    Brix.bricks = def.bricks;
    Brix.state.levelName = def.name;
    Brix.state.levelSubtitle = def.subtitle;
  }

  function start(resetAll) {
    var state = Brix.state;
    if (resetAll) {
      state.score = 0;
      state.lives = state.maxLives;
      state.level = 1;
    }
    Brix.renderer.clearParticles();
    loadLevel(state.level);
    Brix.resetEntities();
    state.mode = 'playing';
    state.lastTime = performance.now();
    Brix.ui.updateHud();
    Brix.ui.setOverlay(false);
  }

  function togglePause() {
    var state = Brix.state;
    if (state.mode === 'playing') {
      state.mode = 'paused';
      Brix.ui.updateHud();
      Brix.ui.setOverlay(
        true,
        'PAUSA',
        state.levelName + ' · O silêncio aguarda seu retorno',
        'Continuar',
        'P ou Esc para retomar · M para silenciar'
      );
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      state.lastTime = performance.now();
      Brix.ui.updateHud();
      Brix.ui.setOverlay(false);
    }
  }

  function update(dt) {
    var state = Brix.state;
    Brix.renderer.updateEffects(dt);

    if (state.mode !== 'playing') return;

    var paddle = Brix.paddle;
    var ball = Brix.ball;

    if (state.keys.left) paddle.x -= paddle.speed * dt;
    if (state.keys.right) paddle.x += paddle.speed * dt;
    paddle.x = Math.max(
      Brix.WALL_LEFT + 2,
      Math.min(Brix.WALL_RIGHT - 2 - paddle.w, paddle.x)
    );

    if (state.ballAttached) {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = paddle.y - ball.r - 2;
      return;
    }

    var subSteps = 3;
    var subDt = dt / subSteps;
    for (var s = 0; s < subSteps; s++) {
      if (state.mode !== 'playing' || state.ballAttached) break;
      Brix.physics.stepBall(subDt, {
        onScore: function () {
          Brix.ui.updateHud();
        },
        onLoseLife: function () {
          Brix.ui.updateHud();
          if (state.lives <= 0) {
            state.mode = 'gameover';
            if (Brix.audio) Brix.audio.playGameOver();
            Brix.ui.setOverlay(
              true,
              'RECOLHIDO',
              'Pontos: ' + state.score + ' · Recorde: ' + state.highScore,
              'Tentar Novamente',
              'Espaço ou clique para reiniciar'
            );
          } else {
            Brix.physics.resetBallOnPaddle();
          }
        }
      });
    }

    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 12) ball.trail.shift();

    var allCleared = true;
    for (var i = 0; i < Brix.bricks.length; i++) {
      if (Brix.bricks[i].alive) {
        allCleared = false;
        break;
      }
    }

    if (allCleared) {
      var clearedName = state.levelName;
      state.mode = 'stage_clear';
      state.level += 1;
      loadLevel(state.level);
      Brix.ui.updateHud();
      if (Brix.audio) Brix.audio.playStageClear();
      Brix.ui.setOverlay(
        true,
        'SELO QUEBRADO',
        clearedName + ' purificada · Próxima: ' + state.levelName,
        'Avançar',
        state.levelSubtitle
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
