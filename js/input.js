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
    var nextX = Math.max(
      Brix.WALL_LEFT + 2,
      Math.min(Brix.WALL_RIGHT - 2 - paddle.w, normX - paddle.w / 2)
    );
    var dx = nextX - paddle.x;
    if (dx > 0.5) paddle.lastMoveDir = 1;
    else if (dx < -0.5) paddle.lastMoveDir = -1;
    paddle.x = nextX;
  }

  function init(els, callbacks) {
    var canvas = els.canvas;

    function unlockAudio() {
      if (Brix.audio) Brix.audio.unlock();
      if (Brix.music) Brix.music.unlock();
    }

    function openPanel(name) {
      unlockAudio();
      if (Brix.state.mode === 'playing') {
        callbacks.onTogglePause();
      }
      Brix.ui.showPanel(name);
    }

    function closePanel() {
      Brix.ui.showPanel(null);
    }

    window.addEventListener('resize', function () {
      if (Brix.renderer) Brix.renderer.resize();
    });

    canvas.addEventListener('mousemove', function (e) {
      if (Brix.state.mode === 'playing' && !Brix.state.panel && Brix.paddle.dashTimer <= 0) {
        movePaddleToClientX(canvas, e.clientX);
      }
    });

    canvas.addEventListener('mousedown', function () {
      unlockAudio();
      if (Brix.state.mode === 'playing' && !Brix.state.panel && Brix.state.ballAttached) {
        Brix.physics.launchBall();
      }
    });

    canvas.addEventListener('touchstart', function (e) {
      unlockAudio();
      if (Brix.state.mode !== 'playing' || Brix.state.panel) return;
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
      if (Brix.state.mode !== 'playing' || Brix.state.panel) return;
      e.preventDefault();
      movePaddleToClientX(canvas, e.touches[0].clientX);
    }, { passive: false });

    canvas.addEventListener('touchend', function () {
      if (Brix.state.mode === 'playing' && !Brix.state.panel && Brix.state.ballAttached) {
        Brix.physics.launchBall();
      }
    });

    window.addEventListener('keydown', function (e) {
      if (Brix.state.panel) {
        if (e.key === 'Escape') closePanel();
        return;
      }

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

      if (e.key === 'q' || e.key === 'Q') {
        unlockAudio();
        if (Brix.powerups) {
          Brix.powerups.healWithSoul();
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
          var nextMuted = Brix.audio.toggleMute();
          if (Brix.music) Brix.music.setMuted(nextMuted);
          Brix.ui.updateHud();
          Brix.ui.syncOptionsUi();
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

    if (els.healBtn) {
      els.healBtn.addEventListener('click', function () {
        unlockAudio();
        if (Brix.powerups) {
          Brix.powerups.healWithSoul();
          Brix.ui.updateHud();
        }
      });
    }

    els.muteBtn.addEventListener('click', function () {
      unlockAudio();
      if (Brix.audio) {
        var nextMuted = Brix.audio.toggleMute();
        if (Brix.music) Brix.music.setMuted(nextMuted);
        Brix.ui.updateHud();
        Brix.ui.syncOptionsUi();
      }
    });

    els.pauseBtn.addEventListener('click', function () {
      unlockAudio();
      if (Brix.state.mode === 'playing' || Brix.state.mode === 'paused') {
        callbacks.onTogglePause();
      }
    });

    els.manualHudBtn.addEventListener('click', function () { openPanel('manual'); });
    els.optionsHudBtn.addEventListener('click', function () { openPanel('options'); });
    els.manualCloseBtn.addEventListener('click', closePanel);
    els.optionsCloseBtn.addEventListener('click', closePanel);

    // Controles da página de Opções
    els.optMuteBtn.addEventListener('click', function () {
      unlockAudio();
      if (Brix.audio) {
        var nextMuted = Brix.audio.toggleMute();
        if (Brix.music) Brix.music.setMuted(nextMuted);
        Brix.ui.updateHud();
        Brix.ui.syncOptionsUi();
      }
    });

    els.optVolume.addEventListener('input', function () {
      unlockAudio();
      var vol = Math.max(0, Math.min(1, parseInt(els.optVolume.value, 10) / 100));
      Brix.settings = Brix.storage ? Brix.storage.setSettings({ volume: vol }) : Object.assign(Brix.settings, { volume: vol });
      if (Brix.audio && Brix.audio.setVolume) Brix.audio.setVolume(vol);
      els.optVolumeVal.textContent = Math.round(vol * 100) + '%';
    });

    if (els.optMusicBtn) {
      els.optMusicBtn.addEventListener('click', function () {
        unlockAudio();
        var next = !(Brix.settings.musicEnabled !== false);
        Brix.settings = Brix.storage ? Brix.storage.setSettings({ musicEnabled: next }) : Object.assign(Brix.settings, { musicEnabled: next });
        if (Brix.music) Brix.music.setEnabled(next);
        Brix.ui.syncOptionsUi();
      });
    }

    if (els.optMusicVolume) {
      els.optMusicVolume.addEventListener('input', function () {
        unlockAudio();
        var mvol = Math.max(0, Math.min(1, parseInt(els.optMusicVolume.value, 10) / 100));
        Brix.settings = Brix.storage ? Brix.storage.setSettings({ musicVolume: mvol }) : Object.assign(Brix.settings, { musicVolume: mvol });
        if (Brix.music) Brix.music.setVolume(mvol);
        els.optMusicVolumeVal.textContent = Math.round(mvol * 100) + '%';
      });
    }

    els.optShakeBtn.addEventListener('click', function () {
      var next = !Brix.settings.shake;
      Brix.settings = Brix.storage ? Brix.storage.setSettings({ shake: next }) : Object.assign(Brix.settings, { shake: next });
      Brix.ui.syncOptionsUi();
    });

    els.optRainBtn.addEventListener('click', function () {
      var next = !Brix.settings.rain;
      Brix.settings = Brix.storage ? Brix.storage.setSettings({ rain: next }) : Object.assign(Brix.settings, { rain: next });
      Brix.ui.syncOptionsUi();
    });

    for (var i = 0; i < els.speedBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var val = parseFloat(btn.getAttribute('data-speed-pref'));
          Brix.settings = Brix.storage ? Brix.storage.setSettings({ speedPref: val }) : Object.assign(Brix.settings, { speedPref: val });
          if (Brix.physics && Brix.physics.normalizeAllBallSpeeds && !Brix.state.ballAttached) {
            Brix.physics.normalizeAllBallSpeeds();
          }
          Brix.ui.syncOptionsUi();
          Brix.ui.updateHud();
        });
      })(els.speedBtns[i]);
    }

    els.optResetScoreBtn.addEventListener('click', function () {
      Brix.ui.armResetScore();
    });

    els.ovBtn.addEventListener('click', function () {
      unlockAudio();
      var mode = Brix.state.mode;
      if (mode === 'paused') {
        callbacks.onTogglePause();
      } else if (mode === 'stage_clear') {
        callbacks.onStart(false);
      } else {
        callbacks.onStart(true, 'story');
      }
    });

    if (els.ovAltBtn) {
      els.ovAltBtn.addEventListener('click', function () {
        unlockAudio();
        callbacks.onStart(true, 'endless');
      });
    }
  }

  Brix.input = {
    init: init
  };
})(window.Brix);
