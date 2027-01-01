(function (global) {
  'use strict';

  var KEYS = {
    highScore: 'brix.highScore',
    endlessHighScore: 'brix.endlessHighScore',
    muted: 'brix.muted',
    settings: 'brix.settings'
  };

  var DEFAULT_SETTINGS = {
    volume: 0.65,
    effectsEnabled: true,
    musicEnabled: true,
    musicVolume: 0.35,
    speedPref: 1.0,
    shake: true,
    rain: true
  };

  var memoryFallback = {
    highScore: 0,
    endlessHighScore: 0,
    muted: false,
    settings: {
      volume: DEFAULT_SETTINGS.volume,
      effectsEnabled: DEFAULT_SETTINGS.effectsEnabled,
      musicEnabled: DEFAULT_SETTINGS.musicEnabled,
      musicVolume: DEFAULT_SETTINGS.musicVolume,
      speedPref: DEFAULT_SETTINGS.speedPref,
      shake: DEFAULT_SETTINGS.shake,
      rain: DEFAULT_SETTINGS.rain
    }
  };

  function safeGet(key) {
    try {
      if (global.localStorage) return global.localStorage.getItem(key);
    } catch (e) {}
    return null;
  }

  function safeSet(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, value);
        return true;
      }
    } catch (e) {}
    return false;
  }

  var storage = {
    getHighScore: function () {
      var raw = safeGet(KEYS.highScore);
      if (raw === null) return memoryFallback.highScore;
      var parsed = parseInt(raw, 10);
      if (!isFinite(parsed) || parsed < 0) return memoryFallback.highScore;
      memoryFallback.highScore = parsed;
      return parsed;
    },

    setHighScore: function (n) {
      var value = Number(n);
      value = (!isFinite(value) || value < 0) ? 0 : Math.floor(value);
      memoryFallback.highScore = value;
      safeSet(KEYS.highScore, String(value));
      return value;
    },

    getEndlessHighScore: function () {
      var raw = safeGet(KEYS.endlessHighScore);
      if (raw === null) return memoryFallback.endlessHighScore;
      var parsed = parseInt(raw, 10);
      if (!isFinite(parsed) || parsed < 0) return memoryFallback.endlessHighScore;
      memoryFallback.endlessHighScore = parsed;
      return parsed;
    },

    setEndlessHighScore: function (n) {
      var value = Number(n);
      value = (!isFinite(value) || value < 0) ? 0 : Math.floor(value);
      memoryFallback.endlessHighScore = value;
      safeSet(KEYS.endlessHighScore, String(value));
      return value;
    },

    isMuted: function () {
      var raw = safeGet(KEYS.muted);
      if (raw === null) return memoryFallback.muted;
      var muted = raw === 'true' || raw === '1';
      memoryFallback.muted = muted;
      return muted;
    },

    setMuted: function (bool) {
      var muted = Boolean(bool);
      memoryFallback.muted = muted;
      safeSet(KEYS.muted, muted ? '1' : '0');
      return muted;
    },

    getSettings: function () {
      var raw = safeGet(KEYS.settings);
      var out = {
        volume: memoryFallback.settings.volume,
        effectsEnabled: memoryFallback.settings.effectsEnabled,
        musicEnabled: memoryFallback.settings.musicEnabled,
        musicVolume: memoryFallback.settings.musicVolume,
        speedPref: memoryFallback.settings.speedPref,
        shake: memoryFallback.settings.shake,
        rain: memoryFallback.settings.rain
      };
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (typeof parsed.volume === 'number' && isFinite(parsed.volume)) {
            out.volume = Math.max(0, Math.min(1, parsed.volume));
          }
          if (typeof parsed.effectsEnabled === 'boolean') out.effectsEnabled = parsed.effectsEnabled;
          if (typeof parsed.musicEnabled === 'boolean') out.musicEnabled = parsed.musicEnabled;
          if (typeof parsed.musicVolume === 'number' && isFinite(parsed.musicVolume)) {
            out.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
          }
          if (typeof parsed.speedPref === 'number' && isFinite(parsed.speedPref)) {
            out.speedPref = Math.max(0.75, Math.min(1.3, parsed.speedPref));
          }
          if (typeof parsed.shake === 'boolean') out.shake = parsed.shake;
          if (typeof parsed.rain === 'boolean') out.rain = parsed.rain;
        } catch (e) {}
      }
      memoryFallback.settings = out;
      return out;
    },

    setSettings: function (patch) {
      var current = storage.getSettings();
      if (patch && typeof patch === 'object') {
        if (typeof patch.volume === 'number' && isFinite(patch.volume)) {
          current.volume = Math.max(0, Math.min(1, patch.volume));
        }
        if (typeof patch.effectsEnabled === 'boolean') current.effectsEnabled = patch.effectsEnabled;
        if (typeof patch.musicEnabled === 'boolean') current.musicEnabled = patch.musicEnabled;
        if (typeof patch.musicVolume === 'number' && isFinite(patch.musicVolume)) {
          current.musicVolume = Math.max(0, Math.min(1, patch.musicVolume));
        }
        if (typeof patch.speedPref === 'number' && isFinite(patch.speedPref)) {
          current.speedPref = Math.max(0.75, Math.min(1.3, patch.speedPref));
        }
        if (typeof patch.shake === 'boolean') current.shake = patch.shake;
        if (typeof patch.rain === 'boolean') current.rain = patch.rain;
      }
      memoryFallback.settings = current;
      safeSet(KEYS.settings, JSON.stringify(current));
      return current;
    }
  };

  global.Brix = global.Brix || {};
  global.Brix.storage = storage;
})(window);
