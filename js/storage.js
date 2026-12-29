(function (global) {
  'use strict';

  var KEYS = {
    highScore: 'brix.highScore',
    muted: 'brix.muted'
  };

  var memoryFallback = {
    highScore: 0,
    muted: false
  };

  function safeGet(key) {
    try {
      if (global.localStorage) {
        return global.localStorage.getItem(key);
      }
    } catch (e) {
      // Ignora restrições de armazenamento (ex.: file:/// ou modo privado)
    }
    return null;
  }

  function safeSet(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, value);
        return true;
      }
    } catch (e) {
      // Ignora restrições de armazenamento
    }
    return false;
  }

  var storage = {
    getHighScore: function () {
      var raw = safeGet(KEYS.highScore);
      if (raw === null) {
        return memoryFallback.highScore;
      }
      var parsed = parseInt(raw, 10);
      if (!isFinite(parsed) || parsed < 0) {
        return memoryFallback.highScore;
      }
      memoryFallback.highScore = parsed;
      return parsed;
    },

    setHighScore: function (n) {
      var value = Number(n);
      if (!isFinite(value) || value < 0) {
        value = 0;
      } else {
        value = Math.floor(value);
      }
      memoryFallback.highScore = value;
      safeSet(KEYS.highScore, String(value));
      return value;
    },

    isMuted: function () {
      var raw = safeGet(KEYS.muted);
      if (raw === null) {
        return memoryFallback.muted;
      }
      var muted = raw === 'true' || raw === '1';
      memoryFallback.muted = muted;
      return muted;
    },

    setMuted: function (bool) {
      var muted = Boolean(bool);
      memoryFallback.muted = muted;
      safeSet(KEYS.muted, muted ? '1' : '0');
      return muted;
    }
  };

  global.Brix = global.Brix || {};
  global.Brix.storage = storage;
})(window);
