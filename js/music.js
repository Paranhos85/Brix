window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var BASE_PATH = './soundtrack/';

  var TRACKS = {
    hallownest: '01. Enter Hallownest.mp3',
    menu: '02. Dirtmouth.mp3',
    crossroads: '03. Crossroads.mp3',
    falseKnight: '04. False Knight.mp3',
    greenpath: '05. Greenpath.mp3',
    hornet: '06. Hornet.mp3',
    reflection: '07. Reflection.mp3',
    mantis: '08. Mantis Lords.mp3',
    tears: '09. City of Tears.mp3',
    soulSanctum: '14. Soul Sanctum.mp3',
    resting: '15. Resting Grounds.mp3',
    dream: '21. Dream.mp3'
  };

  var THEME_TRACKS = {
    crossroads: TRACKS.crossroads,
    greenpath: TRACKS.greenpath,
    tears: TRACKS.tears,
    deepnest: TRACKS.mantis,
    palace: TRACKS.soulSanctum
  };

  var ENDLESS_POOL = [
    TRACKS.crossroads,
    TRACKS.greenpath,
    TRACKS.falseKnight,
    TRACKS.tears,
    TRACKS.hornet,
    TRACKS.mantis,
    TRACKS.soulSanctum,
    TRACKS.dream,
    TRACKS.hallownest
  ];

  var audioEl = null;
  var currentFile = null;
  var unlocked = false;
  var enabled = true;
  var volume = 0.35;
  var muted = false;
  var fadeTimer = null;
  var duckFactor = 1.0;

  function readInitialSettings() {
    if (Brix.storage) {
      if (typeof Brix.storage.isMuted === 'function') muted = Brix.storage.isMuted();
      if (typeof Brix.storage.getSettings === 'function') {
        var s = Brix.storage.getSettings();
        if (typeof s.musicEnabled === 'boolean') enabled = s.musicEnabled;
        if (typeof s.musicVolume === 'number' && isFinite(s.musicVolume)) {
          volume = Math.max(0, Math.min(1, s.musicVolume));
        }
      }
    }
  }

  function ensureAudio() {
    if (audioEl) return audioEl;
    try {
      audioEl = new Audio();
      audioEl.loop = true;
      audioEl.preload = 'auto';
      audioEl.volume = 0;
    } catch (_) {
      audioEl = null;
    }
    return audioEl;
  }

  function targetVolume() {
    if (!enabled || muted) return 0;
    return Math.max(0, Math.min(1, volume * duckFactor));
  }

  function applyVolumeImmediate() {
    if (!audioEl) return;
    try {
      audioEl.volume = targetVolume();
    } catch (_) {}
  }

  function fadeTo(target, durationMs, onDone) {
    if (!audioEl) {
      if (onDone) onDone();
      return;
    }
    clearInterval(fadeTimer);
    var start = audioEl.volume;
    var diff = target - start;
    if (Math.abs(diff) < 0.01 || durationMs <= 0) {
      try { audioEl.volume = Math.max(0, Math.min(1, target)); } catch (_) {}
      if (onDone) onDone();
      return;
    }
    var steps = Math.max(4, Math.round(durationMs / 30));
    var step = 0;
    fadeTimer = setInterval(function () {
      step += 1;
      var t = step / steps;
      try {
        audioEl.volume = Math.max(0, Math.min(1, start + diff * t));
      } catch (_) {}
      if (step >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (onDone) onDone();
      }
    }, 30);
  }

  function pickTrackForState(mode, theme, gameMode, level) {
    if (mode === 'menu') return TRACKS.hallownest;
    if (mode === 'gameover') return TRACKS.resting;
    if (gameMode === 'endless') {
      var idx = Math.max(0, (level || 1) - 1) % ENDLESS_POOL.length;
      return ENDLESS_POOL[idx];
    }
    return THEME_TRACKS[theme] || TRACKS.crossroads;
  }

  function playFile(filename, duck, immediate) {
    duckFactor = typeof duck === 'number' ? duck : 1.0;
    if (!filename) return;
    var el = ensureAudio();
    if (!el) return;

    if (!enabled || muted) {
      currentFile = filename;
      fadeTo(0, 180, function () {
        try { if (!enabled || muted) el.pause(); } catch (_) {}
      });
      return;
    }

    if (!unlocked) {
      currentFile = filename;
      return;
    }

    if (currentFile === filename) {
      if (el.paused) {
        el.src = encodeURI(BASE_PATH + filename);
        el.volume = immediate ? targetVolume() : 0;
        var pr = el.play();
        if (pr && typeof pr.catch === 'function') pr.catch(function () {});
      }
      if (immediate) {
        clearInterval(fadeTimer);
        applyVolumeImmediate();
      } else {
        fadeTo(targetVolume(), 220);
      }
      return;
    }

    currentFile = filename;
    var startNext = function () {
      if (currentFile !== filename || muted || !enabled) return;
      try {
        clearInterval(fadeTimer);
        el.src = encodeURI(BASE_PATH + filename);
        el.currentTime = 0;
        el.volume = immediate ? targetVolume() : 0;
        var p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (!immediate) fadeTo(targetVolume(), 260);
          }).catch(function () {});
        } else if (!immediate) {
          fadeTo(targetVolume(), 260);
        }
      } catch (_) {}
    };

    if (!immediate && !el.paused && el.volume > 0.02) {
      fadeTo(0, 140, startNext);
    } else {
      startNext();
    }
  }

  function syncWithState() {
    var s = Brix.state;
    if (!s) return;
    var file = pickTrackForState(s.mode, s.theme, s.gameMode, s.level);
    var duck = s.mode === 'paused' ? 0.32 : 1.0;
    var immediate = s.mode === 'stage_clear' || s.mode === 'playing';
    playFile(file, duck, immediate);
  }

  function tryAutoplay() {
    if (!enabled || muted) return;
    var el = ensureAudio();
    if (!el) return;
    var s = Brix.state;
    var file = pickTrackForState(s ? s.mode : 'menu', s ? s.theme : 'crossroads', s ? s.gameMode : 'story', s ? s.level : 1);
    currentFile = file;
    duckFactor = 1.0;
    try {
      el.src = encodeURI(BASE_PATH + file);
      el.currentTime = 0;
      el.volume = targetVolume();
      var p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          unlocked = true;
        }).catch(function () {
          unlocked = false;
        });
      } else {
        unlocked = true;
      }
    } catch (_) {
      unlocked = false;
    }
  }

  function unlock() {
    var wasUnlocked = unlocked;
    unlocked = true;
    ensureAudio();
    if (!wasUnlocked && enabled && !muted) {
      syncWithState();
    }
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    if (!enabled) {
      fadeTo(0, 220, function () {
        try { if (audioEl && !enabled) audioEl.pause(); } catch (_) {}
      });
    } else if (unlocked && !muted) {
      syncWithState();
    }
    return enabled;
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (muted) {
      fadeTo(0, 180, function () {
        try { if (audioEl && muted) audioEl.pause(); } catch (_) {}
      });
    } else if (unlocked && enabled) {
      syncWithState();
    }
    return muted;
  }

  function setVolume(val) {
    var v = Number(val);
    if (!isFinite(v)) v = 0.35;
    volume = Math.max(0, Math.min(1, v));
    clearInterval(fadeTimer);
    applyVolumeImmediate();
    return volume;
  }

  function getVolume() { return volume; }
  function isEnabled() { return enabled; }

  readInitialSettings();

  Brix.music = {
    unlock: unlock,
    tryAutoplay: tryAutoplay,
    syncWithState: syncWithState,
    setEnabled: setEnabled,
    setMuted: setMuted,
    setVolume: setVolume,
    getVolume: getVolume,
    isEnabled: isEnabled
  };
})(window.Brix);
