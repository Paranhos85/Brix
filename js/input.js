window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var lastTapTime = -Infinity;
  var lastTapX = 0;

  var dashTouchX = null;
  var held = {};

  function movePaddleToClientX(canvas, clientX, relative) {
    if (Brix.paddle.dashTimer > 0) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    var normX = ((clientX - rect.left) / rect.width) * Brix.WORLD_W;
    var paddle = Brix.paddle;
    if (relative) {
      var previous = (dashTouchX - rect.left) * Brix.WORLD_W / rect.width;
      var delta = normX - previous;
      var center = paddle.x + paddle.w / 2;
      // Compense o desvio perto da parede.
      var remaining = delta < 0 ? previous : Brix.WORLD_W - previous;
      var distance = delta < 0 ? center : Brix.WORLD_W - center;
      var edge = paddle.w / 2;
      var margin = Math.min(remaining, edge);
      var left = Math.max(0, remaining - Math.abs(delta));
      if (margin > 0 && left < margin && distance > remaining) {
        delta += (delta < 0 ? -1 : 1) * (distance - remaining) * (1 - left / margin);
      }
      normX = center + delta;
    }
    var nextX = Math.max(
      Brix.WALL_LEFT + 2,
      Math.min(Brix.WALL_RIGHT - 2 - paddle.w, normX - paddle.w / 2)
    );
    var dx = nextX - paddle.x;
    if (dx > 0.5) paddle.lastMoveDir = 1;
    else if (dx < -0.5) paddle.lastMoveDir = -1;
    paddle.x = nextX;
  }

  function syncKeys() {
    var state = Brix.state;
    var active = state.mode === 'playing' && !state.panel;
    state.keys.left = active && !!(held.arrowleft || held.a);
    state.keys.right = active && !!(held.arrowright || held.d);
  }

  function trackKey(e, down) {
    var key = (e.key || '').toLowerCase();
    if (key !== 'arrowleft' && key !== 'arrowright' && key !== 'a' && key !== 'd') return;
    held[key] = down && !document.hidden && (!document.hasFocus || document.hasFocus());
    syncKeys();
  }

  function forgetKeys() {
    held = {};
    clearKeys();
  }

  function clearKeys() {
    Brix.state.keys.left = false;
    Brix.state.keys.right = false;
    lastTapTime = -Infinity;
    dashTouchX = null;
  }

  function init(els, callbacks) {
    var canvas = els.canvas;

    function unlockAudio() {
      if (Brix.audio) Brix.audio.unlock();
      if (Brix.music) Brix.music.unlock();
    }

    function enableIfMuted() {
      if (!Brix.audio || !Brix.audio.isMuted()) return false;
      Brix.audio.setMuted(false);
      if (Brix.music) Brix.music.setMuted(false);
      Brix.ui.updateHud();
      return true;
    }

    function openPanel(name) {
      unlockAudio();
      if (Brix.state.mode === 'playing') {
        callbacks.onTogglePause();
      }
      clearKeys();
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
      dashTouchX = null;
      var touch = e.touches[0];
      var now = performance.now();
      if (now - lastTapTime < 260) {
        var dir = touch.clientX === lastTapX ? Brix.paddle.lastMoveDir : (touch.clientX > lastTapX ? 1 : -1);
        if (Brix.paddle.x <= Brix.WALL_LEFT + 2) dir = 1;
        if (Brix.paddle.x + Brix.paddle.w >= Brix.WALL_RIGHT - 2) dir = -1;
        if (Brix.physics.triggerDash(dir)) dashTouchX = touch.clientX;
      }
      lastTapTime = now;
      lastTapX = touch.clientX;
      movePaddleToClientX(canvas, touch.clientX);
    }, { passive: false });

    canvas.addEventListener('touchmove', function (e) {
      if (Brix.state.mode !== 'playing' || Brix.state.panel) return;
      e.preventDefault();
      var clientX = e.touches[0].clientX;
      movePaddleToClientX(canvas, clientX, dashTouchX !== null);
      if (dashTouchX !== null) dashTouchX = clientX;
    }, { passive: false });

    canvas.addEventListener('touchcancel', function () {
      dashTouchX = null;
      lastTapTime = -Infinity;
    });

    canvas.addEventListener('touchend', function () {
      dashTouchX = null;
      if (Brix.state.mode === 'playing' && !Brix.state.panel && Brix.state.ballAttached) {
        Brix.physics.launchBall();
      }
    });

    window.addEventListener('keydown', function (e) {
      trackKey(e, true);
      if (Brix.state.panel && e.key !== 'm' && e.key !== 'M') {
        if (e.key === 'Escape') closePanel();
        return;
      }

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
      trackKey(e, false);
    });

    window.addEventListener('blur', forgetKeys);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) forgetKeys();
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
      if (Brix.state.panel) return;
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
      var next = enableIfMuted() || Brix.settings.effectsEnabled === false;
      Brix.settings = Brix.storage ? Brix.storage.setSettings({ effectsEnabled: next }) : Object.assign(Brix.settings, { effectsEnabled: next });
      if (Brix.audio) Brix.audio.setVolume(Brix.settings.volume);
      Brix.ui.syncOptionsUi();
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
        var next = enableIfMuted() || Brix.settings.musicEnabled === false;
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
    syncKeys: syncKeys,
    clearKeys: clearKeys,
    init: init
  };
})(window.Brix);
