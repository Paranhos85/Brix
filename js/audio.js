(function () {
  'use strict';

  window.Brix = window.Brix || {};

  var AudioCtx = window.AudioContext || window.webkitAudioContext || null;

  var ctx = null;
  var masterGain = null;
  var dryGain = null;
  var reverbSend = null;
  var reverbNode = null;
  var noiseBuffer = null;
  var unlocked = false;
  var muted = false;
  var volume = 0.65;

  var BRICK_SCALE = [
    293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25,
    587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50, 1174.66
  ];

  function readStorageMute() {
    try {
      var st = window.Brix.storage;
      if (st && typeof st.isMuted === 'function') return Boolean(st.isMuted());
    } catch (_) {}
    return false;
  }

  function readStorageVolume() {
    try {
      var st = window.Brix.storage;
      if (st && typeof st.getSettings === 'function') {
        var s = st.getSettings();
        if (s && typeof s.volume === 'number' && isFinite(s.volume)) {
          return Math.max(0, Math.min(1, s.volume));
        }
      }
    } catch (_) {}
    return 0.65;
  }

  function writeStorageMute(value) {
    try {
      var st = window.Brix.storage;
      if (st && typeof st.setMuted === 'function') st.setMuted(Boolean(value));
    } catch (_) {}
  }

  muted = readStorageMute();
  volume = readStorageVolume();

  function createNoiseBuffer(audioCtx) {
    try {
      var length = Math.floor(audioCtx.sampleRate * 1.2);
      var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    } catch (_) {
      return null;
    }
  }

  function createImpulseResponse(audioCtx, duration, decay) {
    try {
      var rate = audioCtx.sampleRate;
      var length = Math.floor(rate * duration);
      var impulse = audioCtx.createBuffer(2, length, rate);
      for (var ch = 0; ch < 2; ch++) {
        var data = impulse.getChannelData(ch);
        var last = 0;
        for (var i = 0; i < length; i++) {
          var env = Math.pow(1 - i / length, decay);
          var white = Math.random() * 2 - 1;
          last = last * 0.62 + white * 0.38;
          data[i] = last * env;
        }
      }
      return impulse;
    } catch (_) {
      return null;
    }
  }

  function ensureContext() {
    if (!AudioCtx) return null;
    if (ctx) return ctx;
    try {
      ctx = new AudioCtx();
      var compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(muted ? 0 : volume, ctx.currentTime);

      dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.88, ctx.currentTime);

      reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.36, ctx.currentTime);

      var reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.setValueAtTime(2400, ctx.currentTime);

      var impulse = createImpulseResponse(ctx, 1.9, 2.8);
      if (impulse) {
        reverbNode = ctx.createConvolver();
        reverbNode.buffer = impulse;
        reverbSend.connect(reverbNode);
        reverbNode.connect(reverbFilter);
        reverbFilter.connect(compressor);
      }

      dryGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
      noiseBuffer = createNoiseBuffer(ctx);
      return ctx;
    } catch (_) {
      ctx = null;
      return null;
    }
  }

  function canPlay() {
    if (muted) return false;
    var audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') {
      try {
        var p = audioCtx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (_) {}
    }
    return audioCtx.state !== 'closed';
  }

  function connectVoice(node, sendLevel) {
    if (!dryGain) return;
    node.connect(dryGain);
    if (reverbSend && sendLevel > 0) {
      var s = ctx.createGain();
      s.gain.setValueAtTime(sendLevel, ctx.currentTime);
      node.connect(s);
      s.connect(reverbSend);
    }
  }

  function playTone(opts) {
    var now = opts.time != null ? opts.time : ctx.currentTime;
    var dur = opts.duration || 0.2;
    var attack = opts.attack || 0.008;
    var peak = opts.gain != null ? opts.gain : 0.15;
    var freq = opts.freq || 440;
    var endFreq = opts.endFreq != null ? opts.endFreq : freq;

    var osc = ctx.createOscillator();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (opts.filterFreq) {
      var filter = ctx.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      filter.frequency.setValueAtTime(opts.filterFreq, now);
      if (opts.filterQ) filter.Q.setValueAtTime(opts.filterQ, now);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }

    connectVoice(env, opts.reverb != null ? opts.reverb : 0.35);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  function playNoise(opts) {
    if (!noiseBuffer) return;
    var now = opts.time != null ? opts.time : ctx.currentTime;
    var dur = opts.duration || 0.1;
    var attack = opts.attack || 0.004;
    var peak = opts.gain != null ? opts.gain : 0.08;

    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    var filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(opts.freq || 900, now);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.endFreq), now + dur);
    }
    filter.Q.setValueAtTime(opts.Q || 1.8, now);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(env);
    connectVoice(env, opts.reverb != null ? opts.reverb : 0.3);
    src.start(now);
    src.stop(now + dur + 0.03);
  }

  function unlock() {
    try {
      var audioCtx = ensureContext();
      if (!audioCtx) return false;
      if (audioCtx.state === 'suspended') {
        var res = audioCtx.resume();
        if (res && typeof res.catch === 'function') res.catch(function () {});
      }
      if (!unlocked) {
        var buf = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
        var src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(audioCtx.destination);
        src.start(0);
        unlocked = true;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function isMuted() { return muted; }

  function getVolume() { return volume; }

  function setVolume(val) {
    var v = Number(val);
    if (!isFinite(v)) v = 0.65;
    volume = Math.max(0, Math.min(1, v));
    try {
      if (ctx && masterGain && !muted) {
        var now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(volume, now, 0.02);
      }
    } catch (_) {}
    return volume;
  }

  function setMuted(value) {
    muted = Boolean(value);
    try {
      if (ctx && masterGain) {
        var now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(muted ? 0 : volume, now, 0.02);
      }
    } catch (_) {}
    writeStorageMute(muted);
    return muted;
  }

  function toggleMute() { return setMuted(!muted); }

  function playLaunch() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playNoise({ time: now, duration: 0.24, attack: 0.02, freq: 420, endFreq: 1600, Q: 2.2, gain: 0.06, reverb: 0.55 });
      playTone({ time: now, type: 'sine', freq: 293.66, endFreq: 440, duration: 0.26, attack: 0.012, gain: 0.14, reverb: 0.55 });
    } catch (_) {}
  }

  function playDash() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playNoise({ time: now, duration: 0.16, attack: 0.01, filterType: 'bandpass', freq: 1400, endFreq: 420, Q: 1.4, gain: 0.09, reverb: 0.42 });
      playTone({ time: now, type: 'triangle', freq: 380, endFreq: 190, duration: 0.12, attack: 0.006, gain: 0.06, reverb: 0.35 });
    } catch (_) {}
  }

  function playWall() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var jitter = 0.94 + Math.random() * 0.12;
      playTone({ time: now, type: 'triangle', freq: 185 * jitter, endFreq: 96 * jitter, duration: 0.09, attack: 0.003, gain: 0.09, filterFreq: 680, reverb: 0.4 });
    } catch (_) {}
  }

  function playPaddle() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var jitter = 0.97 + Math.random() * 0.06;
      playTone({ time: now, type: 'sine', freq: 240 * jitter, endFreq: 128 * jitter, duration: 0.13, attack: 0.004, gain: 0.15, reverb: 0.32 });
      playTone({ time: now, type: 'triangle', freq: 690 * jitter, endFreq: 520 * jitter, duration: 0.11, attack: 0.002, gain: 0.042, filterFreq: 2100, reverb: 0.48 });
    } catch (_) {}
  }

  function playBrick(combo, broke, hpLeft) {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var c = Math.max(0, Number(combo) || 0);
      var idx = Math.min(BRICK_SCALE.length - 1, Math.floor(c));
      var baseFreq = BRICK_SCALE[idx];

      if (!broke) {
        var hollow = baseFreq * (hpLeft === 1 ? 0.68 : 0.56);
        playTone({ time: now, type: 'triangle', freq: hollow, endFreq: hollow * 0.82, duration: 0.14, attack: 0.004, gain: 0.13, filterFreq: 1000, reverb: 0.42 });
        return;
      }

      var boost = Math.min(1, c / 12);
      playTone({ time: now, type: 'sine', freq: baseFreq, duration: 0.36, attack: 0.005, gain: 0.14, reverb: 0.6 });
      playTone({ time: now + 0.012, type: 'sine', freq: baseFreq * 2.756, duration: 0.22, attack: 0.004, gain: 0.032 + boost * 0.018, reverb: 0.76 });
      playNoise({ time: now, duration: 0.08, attack: 0.003, filterType: 'highpass', freq: 2200 + boost * 1200, Q: 0.8, gain: 0.03, reverb: 0.5 });
    } catch (_) {}
  }

  function playPowerup() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var notes = [440, 587.33, 880];
      for (var i = 0; i < notes.length; i++) {
        playTone({ time: now + i * 0.055, type: 'sine', freq: notes[i], duration: 0.32, attack: 0.01, gain: 0.1, reverb: 0.7 });
      }
    } catch (_) {}
  }

  function playSoulActivate() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playTone({ time: now, type: 'sine', freq: 293.66, endFreq: 880, duration: 0.52, attack: 0.03, gain: 0.15, reverb: 0.85 });
      playTone({ time: now + 0.04, type: 'triangle', freq: 587.33, endFreq: 1174.66, duration: 0.48, attack: 0.03, gain: 0.07, reverb: 0.9 });
      playNoise({ time: now, duration: 0.38, attack: 0.02, filterType: 'bandpass', freq: 720, endFreq: 2600, Q: 1.5, gain: 0.07, reverb: 0.8 });
    } catch (_) {}
  }

  function playHeal() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var notes = [392.00, 493.88, 587.33, 783.99];
      for (var i = 0; i < notes.length; i++) {
        playTone({ time: now + i * 0.075, type: 'sine', freq: notes[i], duration: 0.65, attack: 0.025, gain: 0.12, reverb: 0.88 });
      }
      playNoise({ time: now, duration: 0.42, attack: 0.04, filterType: 'bandpass', freq: 1100, endFreq: 2200, Q: 2.0, gain: 0.045, reverb: 0.85 });
    } catch (_) {}
  }

  function playExplode() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playTone({ time: now, type: 'triangle', freq: 145, endFreq: 42, duration: 0.34, attack: 0.005, gain: 0.22, filterFreq: 480, reverb: 0.65 });
      playNoise({ time: now, duration: 0.32, attack: 0.004, filterType: 'lowpass', freq: 1200, endFreq: 180, Q: 1.1, gain: 0.16, reverb: 0.68 });
    } catch (_) {}
  }

  function playLoseLife() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playTone({ time: now, type: 'triangle', freq: 349.23, endFreq: 196.00, duration: 0.58, attack: 0.015, gain: 0.13, filterFreq: 950, reverb: 0.72 });
      playTone({ time: now + 0.08, type: 'sine', freq: 261.63, endFreq: 146.83, duration: 0.72, attack: 0.02, gain: 0.12, reverb: 0.82 });
    } catch (_) {}
  }

  function playStageClear() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playTone({ time: now, type: 'triangle', freq: 293.66, duration: 0.42, attack: 0.015, gain: 0.075, filterFreq: 1200, reverb: 0.55 });
      playTone({ time: now + 0.09, type: 'sine', freq: 440.00, duration: 0.56, attack: 0.02, gain: 0.085, reverb: 0.62 });
      playNoise({ time: now, duration: 0.22, attack: 0.015, filterType: 'bandpass', freq: 1400, endFreq: 2400, Q: 2.0, gain: 0.028, reverb: 0.5 });
    } catch (_) {}
  }

  function playGameOver() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var notes = [293.66, 261.63, 220.00, 146.83];
      var offsets = [0, 0.22, 0.44, 0.72];
      for (var i = 0; i < notes.length; i++) {
        playTone({ time: now + offsets[i], type: 'sine', freq: notes[i], duration: i === 3 ? 1.6 : 0.7, attack: 0.03, gain: 0.13, reverb: 0.9 });
      }
    } catch (_) {}
  }

  window.Brix.audio = {
    unlock: unlock,
    isMuted: isMuted,
    getVolume: getVolume,
    setVolume: setVolume,
    setMuted: setMuted,
    toggleMute: toggleMute,
    playLaunch: playLaunch,
    playDash: playDash,
    playWall: playWall,
    playPaddle: playPaddle,
    playBrick: playBrick,
    playPowerup: playPowerup,
    playSoulActivate: playSoulActivate,
    playHeal: playHeal,
    playExplode: playExplode,
    playLoseLife: playLoseLife,
    playStageClear: playStageClear,
    playGameOver: playGameOver
  };
})();
