window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var lastTapTime = 0;
  var lastTapX = 0;

  function movePaddleToClientX(canvas, clientX) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    var normX = ((clientX - rect.left) / rect.width) * Brix.WORLD_W;
    var paddle = Brix.paddle;
    paddle.x = Math.max(
      Brix.WALL_LEFT + 2,
      Math.min(Brix.WALL_RIGHT - 2 - paddle.w, normX - paddle.w / 2)
    );
  }

  function init(els, callbacks) {
    var canvas = els.canvas;

    function unlockAudio() {
      if (Brix.audio) Brix.audio.unlock();
    }

    window.addEventListener('resize', function () {
      if (Brix.renderer) Brix.renderer.resize();
    });

    canvas.addEventListener('mousemove', function (e) {
      if (Brix.state.mode === 'playing' && Brix.paddle.dashTimer <= 0) {
        movePaddleToClientX(canvas, e.clientX);
      }
    });

    canvas.addEventListener('mousedown', function () {
      unlockAudio();
      if (Brix.state.mode === 'playing' && Brix.state.ballAttached) {
        Brix.physics.launchBall();
      }
    });

    canvas.addEventListener('touchstart', function (e) {
      unlockAudio();
      if (Brix.state.mode !== 'playing') return;
      e.preventDefault();
      var touch = e.touches[0];
      var now = performance.now();
      if (now - lastTapTime < 260) {
        var dir = touch.clientX >= lastTapX ? 1 : -1;
        Brix.physics.triggerDash(dir);
      }
      lastTapTime = now;
      lastTapX = touch.clientX;
      movePaddleToClientX(canvas, touch.clientX);
    }, { passive: false });

    canvas.addEventListener('touchmove', function (e) {
      if (Brix.state.mode !== 'playing') return;
      e.preventDefault();
      movePaddleToClientX(canvas, e.touches[0].clientX);
    }, { passive: false });

    canvas.addEventListener('touchend', function () {
      if (Brix.state.mode === 'playing' && Brix.state.ballAttached) {
        Brix.physics.launchBall();
      }
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') Brix.state.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') Brix.state.keys.right = true;

      if (e.key === 'Shift') {
        unlockAudio();
        Brix.physics.triggerDash(0);
      }

      if (e.key === 'e' || e.key === 'E') {
        unlockAudio();
        if (Brix.powerups) {
          Brix.powerups.activateSoul();
          Brix.ui.updateHud();
        }
      }

      if (e.key === ' ' || e.code === 'Space') {
        unlockAudio();
        var mode = Brix.state.mode;
        if (mode === 'playing') {
          e.preventDefault();
          Brix.physics.launchBall();
        } else if (mode === 'menu' || mode === 'gameover') {
          e.preventDefault();
          callbacks.onStart(true);
        } else if (mode === 'stage_clear') {
          e.preventDefault();
          callbacks.onStart(false);
        }
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (Brix.state.mode === 'playing' || Brix.state.mode === 'paused') {
          callbacks.onTogglePause();
        }
      }

      if (e.key === 'm' || e.key === 'M') {
        unlockAudio();
        if (Brix.audio) {
          Brix.audio.toggleMute();
          Brix.ui.updateHud();
        }
      }
    });

    window.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') Brix.state.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') Brix.state.keys.right = false;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && Brix.state.mode === 'playing') {
        callbacks.onTogglePause();
      }
    });

    els.soulBtn.addEventListener('click', function () {
      unlockAudio();
      if (Brix.powerups) {
        Brix.powerups.activateSoul();
        Brix.ui.updateHud();
      }
    });

    els.muteBtn.addEventListener('click', function () {
      unlockAudio();
      if (Brix.audio) {
        Brix.audio.toggleMute();
        Brix.ui.updateHud();
      }
    });

    els.pauseBtn.addEventListener('click', function () {
      unlockAudio();
      if (Brix.state.mode === 'playing' || Brix.state.mode === 'paused') {
        callbacks.onTogglePause();
      }
    });

    els.ovBtn.addEventListener('click', function () {
      unlockAudio();
      var mode = Brix.state.mode;
      if (mode === 'paused') {
        callbacks.onTogglePause();
      } else if (mode === 'stage_clear') {
        callbacks.onStart(false);
      } else {
        callbacks.onStart(true);
      }
    });
  }

  Brix.input = {
    init: init
  };
})(window.Brix);
