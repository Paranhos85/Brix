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

  // Escala menor/dórica melancólica (em Hz) para ecos harmônicos
  var BRICK_SCALE = [
    293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25,
    587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50, 1174.66
  ];

  function readStorageMute() {
    try {
      var st = window.Brix.storage;
      if (st && typeof st.isMuted === 'function') {
        return Boolean(st.isMuted());
      }
    } catch (_) {}
    return false;
  }

  function writeStorageMute(value) {
    try {
      var st = window.Brix.storage;
      if (st && typeof st.setMuted === 'function') {
        st.setMuted(Boolean(value));
      }
    } catch (_) {}
  }

  muted = readStorageMute();

  function createNoiseBuffer(audioCtx) {
    try {
      var length = Math.floor(audioCtx.sampleRate * 1.2);
      var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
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
      masterGain.gain.setValueAtTime(muted ? 0 : 0.65, ctx.currentTime);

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
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    }

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    var output = env;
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

    connectVoice(output, opts.reverb != null ? opts.reverb : 0.35);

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
        if (res && typeof res.catch === 'function') {
          res.catch(function () {});
        }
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

  function isMuted() {
    return muted;
  }

  function setMuted(value) {
    muted = Boolean(value);
    try {
      if (ctx && masterGain) {
        var now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, now, 0.02);
      }
    } catch (_) {}
    writeStorageMute(muted);
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function playLaunch() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playNoise({ time: now, duration: 0.24, attack: 0.02, freq: 420, endFreq: 1600, Q: 2.2, gain: 0.06, reverb: 0.55 });
      playTone({ time: now, type: 'sine', freq: 293.66, endFreq: 440, duration: 0.26, attack: 0.012, gain: 0.14, reverb: 0.55 });
      playTone({ time: now + 0.03, type: 'triangle', freq: 587.33, endFreq: 880, duration: 0.28, attack: 0.015, gain: 0.045, filterFreq: 2000, reverb: 0.65 });
    } catch (_) {}
  }

  function playWall() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var jitter = 0.94 + Math.random() * 0.12;
      playTone({ time: now, type: 'triangle', freq: 185 * jitter, endFreq: 96 * jitter, duration: 0.09, attack: 0.003, gain: 0.095, filterFreq: 680, reverb: 0.42 });
      playNoise({ time: now, duration: 0.055, attack: 0.002, filterType: 'lowpass', freq: 920 * jitter, Q: 0.9, gain: 0.04, reverb: 0.38 });
    } catch (_) {}
  }

  function playPaddle() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var jitter = 0.97 + Math.random() * 0.06;
      playTone({ time: now, type: 'sine', freq: 240 * jitter, endFreq: 128 * jitter, duration: 0.13, attack: 0.004, gain: 0.15, reverb: 0.32 });
      playTone({ time: now, type: 'triangle', freq: 690 * jitter, endFreq: 520 * jitter, duration: 0.11, attack: 0.002, gain: 0.042, filterFreq: 2100, reverb: 0.48 });
      playNoise({ time: now, duration: 0.045, attack: 0.002, filterType: 'bandpass', freq: 1250 * jitter, Q: 2.0, gain: 0.032, reverb: 0.35 });
    } catch (_) {}
  }

  function playBrick(combo, broke, hpLeft) {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var c = Number(combo);
      if (!isFinite(c) || c < 0) c = 0;
      var idx = Math.min(BRICK_SCALE.length - 1, Math.floor(c));
      var baseFreq = BRICK_SCALE[idx];
      var hp = Number(hpLeft);
      var almostBroken = isFinite(hp) && hp === 1;

      if (!broke) {
        var hollowFreq = baseFreq * (almostBroken ? 0.68 : 0.56);
        playTone({ time: now, type: 'triangle', freq: hollowFreq, endFreq: hollowFreq * 0.82, duration: 0.14, attack: 0.004, gain: 0.135, filterFreq: almostBroken ? 1200 : 880, reverb: 0.45 });
        playTone({ time: now, type: 'sine', freq: hollowFreq * 0.5, endFreq: hollowFreq * 0.42, duration: 0.12, attack: 0.004, gain: 0.09, reverb: 0.35 });
        playNoise({ time: now, duration: 0.065, attack: 0.002, filterType: 'bandpass', freq: almostBroken ? 1150 : 760, Q: 2.4, gain: 0.045, reverb: 0.42 });
        return;
      }

      var shimmerBoost = Math.min(1, c / 12);
      playTone({ time: now, type: 'sine', freq: baseFreq, duration: 0.38, attack: 0.005, gain: 0.14, reverb: 0.62 });
      playTone({ time: now, type: 'triangle', freq: baseFreq * 1.5, duration: 0.32, attack: 0.006, gain: 0.045 + shimmerBoost * 0.02, filterFreq: 2800, reverb: 0.68 });
      playTone({ time: now + 0.012, type: 'sine', freq: baseFreq * 2.756, duration: 0.24, attack: 0.004, gain: 0.032 + shimmerBoost * 0.018, reverb: 0.78 });
      playNoise({ time: now, duration: 0.09, attack: 0.003, filterType: 'highpass', freq: 2200 + shimmerBoost * 1200, Q: 0.8, gain: 0.032, reverb: 0.55 });
    } catch (_) {}
  }

  function playLoseLife() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      playTone({ time: now, type: 'triangle', freq: 349.23, endFreq: 196.00, duration: 0.58, attack: 0.015, gain: 0.13, filterFreq: 950, reverb: 0.72 });
      playTone({ time: now + 0.08, type: 'sine', freq: 261.63, endFreq: 146.83, duration: 0.72, attack: 0.02, gain: 0.12, reverb: 0.82 });
      playNoise({ time: now, duration: 0.42, attack: 0.015, filterType: 'bandpass', freq: 620, endFreq: 210, Q: 1.5, gain: 0.055, reverb: 0.7 });
    } catch (_) {}
  }

  function playStageClear() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var notes = [293.66, 349.23, 440.00, 523.25, 659.25, 880.00];
      for (var i = 0; i < notes.length; i++) {
        var t = now + i * 0.095;
        var isLast = i === notes.length - 1;
        playTone({ time: t, type: 'sine', freq: notes[i], duration: isLast ? 1.45 : 0.85, attack: 0.018, gain: isLast ? 0.13 : 0.095, reverb: 0.88 });
        playTone({ time: t + 0.015, type: 'triangle', freq: notes[i] * 2, duration: isLast ? 1.1 : 0.55, attack: 0.02, gain: 0.026, filterFreq: 2600, reverb: 0.9 });
      }
      playNoise({ time: now, duration: 0.7, attack: 0.08, filterType: 'highpass', freq: 1800, endFreq: 3200, Q: 0.7, gain: 0.02, reverb: 0.85 });
    } catch (_) {}
  }

  function playGameOver() {
    try {
      if (!canPlay()) return;
      var now = ctx.currentTime;
      var notes = [293.66, 261.63, 220.00, 146.83];
      var offsets = [0, 0.24, 0.48, 0.78];
      for (var i = 0; i < notes.length; i++) {
        var t = now + offsets[i];
        var isFinal = i === notes.length - 1;
        playTone({ time: t, type: 'sine', freq: notes[i], duration: isFinal ? 1.65 : 0.75, attack: 0.03, gain: isFinal ? 0.16 : 0.11, reverb: 0.9 });
        playTone({ time: t, type: 'triangle', freq: notes[i] * 1.5, duration: isFinal ? 1.2 : 0.5, attack: 0.035, gain: 0.028, filterFreq: 1100, reverb: 0.85 });
      }
      playNoise({ time: now + 0.2, duration: 1.1, attack: 0.12, filterType: 'lowpass', freq: 480, endFreq: 140, Q: 1.0, gain: 0.04, reverb: 0.85 });
    } catch (_) {}
  }

  window.Brix.audio = {
    unlock: unlock,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    playLaunch: playLaunch,
    playWall: playWall,
    playPaddle: playPaddle,
    playBrick: playBrick,
    playLoseLife: playLoseLife,
    playStageClear: playStageClear,
    playGameOver: playGameOver
  };
})();
