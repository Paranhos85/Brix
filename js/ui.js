window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var els = {};
  var resetArmed = false;
  var resetTimer = null;

  function init() {
    els.canvas = document.getElementById('game');
    els.stage = document.getElementById('stage');
    els.score = document.getElementById('scoreEl');
    els.highScore = document.getElementById('highScoreEl');
    els.level = document.getElementById('levelEl');
    els.levelName = document.getElementById('levelNameEl');
    els.lives = document.getElementById('livesEl');
    els.soulFill = document.getElementById('soulFillEl');
    els.soulBtn = document.getElementById('soulBtn');
    els.healBtn = document.getElementById('healBtn');
    els.speedEl = document.getElementById('speedEl');
    els.buffsEl = document.getElementById('buffsEl');
    els.muteBtn = document.getElementById('muteBtn');
    els.pauseBtn = document.getElementById('pauseBtn');
    els.manualHudBtn = document.getElementById('manualHudBtn');
    els.optionsHudBtn = document.getElementById('optionsHudBtn');

    els.overlay = document.getElementById('overlay');
    els.ovTitle = document.getElementById('ovTitle');
    els.ovSubtitle = document.getElementById('ovSubtitle');
    els.ovBtn = document.getElementById('ovBtn');
    els.ovAltBtn = document.getElementById('ovAltBtn');
    els.ovHint = document.getElementById('ovHint');

    els.manualPanel = document.getElementById('manualPanel');
    els.manualCloseBtn = document.getElementById('manualCloseBtn');

    els.optionsPanel = document.getElementById('optionsPanel');
    els.optionsCloseBtn = document.getElementById('optionsCloseBtn');
    els.optMuteBtn = document.getElementById('optMuteBtn');
    els.optVolume = document.getElementById('optVolume');
    els.optVolumeVal = document.getElementById('optVolumeVal');
    els.optMusicBtn = document.getElementById('optMusicBtn');
    els.optMusicVolume = document.getElementById('optMusicVolume');
    els.optMusicVolumeVal = document.getElementById('optMusicVolumeVal');
    els.optShakeBtn = document.getElementById('optShakeBtn');
    els.optRainBtn = document.getElementById('optRainBtn');
    els.optResetScoreBtn = document.getElementById('optResetScoreBtn');
    els.speedBtns = document.querySelectorAll('[data-speed-pref]');

    var maskSvg = '<svg viewBox="0 0 24 26" aria-hidden="true">' +
      '<path class="mask-shell" d="M12 2C7.4 2 4 6.1 4 11.4c0 4.5 2.3 9.2 5.4 11.6 1 .8 1.8 1 2.6 1s1.6-.2 2.6-1c3.1-2.4 5.4-7.1 5.4-11.6C20 6.1 16.6 2 12 2z" fill="#eef4fa" stroke="#ffffff" stroke-width="1.2"/>' +
      '<ellipse class="mask-eye" cx="9" cy="13.2" rx="2.2" ry="3.2" fill="#0b121c"/>' +
      '<ellipse class="mask-eye" cx="15" cy="13.2" rx="2.2" ry="3.2" fill="#0b121c"/>' +
      '</svg>';
    for (var i = 0; i < Brix.state.maxLives; i++) {
      var pip = document.createElement('span');
      pip.className = 'mask-icon';
      pip.innerHTML = maskSvg;
      els.lives.appendChild(pip);
    }

    syncOptionsUi();
    return els;
  }

  function syncOptionsUi() {
    var st = Brix.settings || { volume: 0.65, musicEnabled: true, musicVolume: 0.35, speedPref: 1.0, shake: true, rain: true };
    var muted = Brix.audio ? Brix.audio.isMuted() : false;

    if (els.optMuteBtn) {
      var effectsOn = st.effectsEnabled !== false;
      els.optMuteBtn.textContent = !effectsOn ? 'Desligado' : (muted ? 'Mudo geral' : 'Ligado');
      els.optMuteBtn.classList.toggle('is-on', effectsOn && !muted);
    }
    if (els.optVolume) {
      var pct = Math.round(st.volume * 100);
      els.optVolume.value = String(pct);
      els.optVolumeVal.textContent = pct + '%';
    }
    if (els.optMusicBtn) {
      var musicOn = st.musicEnabled !== false;
      els.optMusicBtn.textContent = !musicOn ? 'Desligada' : (muted ? 'Mudo geral' : 'Ligada');
      els.optMusicBtn.classList.toggle('is-on', musicOn && !muted);
    }
    if (els.optMusicVolume) {
      var mpct = Math.round((typeof st.musicVolume === 'number' ? st.musicVolume : 0.35) * 100);
      els.optMusicVolume.value = String(mpct);
      els.optMusicVolumeVal.textContent = mpct + '%';
    }
    if (els.optShakeBtn) {
      els.optShakeBtn.textContent = st.shake ? 'Ligado' : 'Desligado';
      els.optShakeBtn.classList.toggle('is-on', st.shake);
    }
    if (els.optRainBtn) {
      els.optRainBtn.textContent = st.rain ? 'Ligada' : 'Desligada';
      els.optRainBtn.classList.toggle('is-on', st.rain);
    }
    if (els.speedBtns) {
      for (var i = 0; i < els.speedBtns.length; i++) {
        var btn = els.speedBtns[i];
        var val = parseFloat(btn.getAttribute('data-speed-pref'));
        btn.classList.toggle('is-on', Math.abs(val - st.speedPref) < 0.02);
      }
    }
  }

  function showPanel(name) {
    Brix.state.panel = name || null;
    if (els.manualPanel) els.manualPanel.classList.toggle('hidden', name !== 'manual');
    if (els.optionsPanel) els.optionsPanel.classList.toggle('hidden', name !== 'options');
    if (name === 'options') syncOptionsUi();
    if (name) {
      els.canvas.classList.add('show-cursor');
    } else if (Brix.state.mode === 'playing' && els.overlay.classList.contains('hidden')) {
      els.canvas.classList.remove('show-cursor');
    }
  }

  function armResetScore() {
    if (!resetArmed) {
      resetArmed = true;
      els.optResetScoreBtn.textContent = 'Confirmar?';
      els.optResetScoreBtn.classList.add('danger');
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () {
        resetArmed = false;
        els.optResetScoreBtn.textContent = 'Zerar';
        els.optResetScoreBtn.classList.remove('danger');
      }, 3000);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    Brix.state.highScore = 0;
    Brix.state.endlessHighScore = 0;
    if (Brix.storage) {
      Brix.storage.setHighScore(0);
      if (Brix.storage.setEndlessHighScore) Brix.storage.setEndlessHighScore(0);
    }
    els.optResetScoreBtn.textContent = 'Zerado!';
    els.optResetScoreBtn.classList.remove('danger');
    updateHud();
    setTimeout(function () {
      els.optResetScoreBtn.textContent = 'Zerar';
    }, 1500);
  }

  function updateHud() {
    var s = Brix.state;
    var activeBest = s.gameMode === 'endless' ? s.endlessHighScore : s.highScore;
    els.score.textContent = String(s.score);
    els.highScore.textContent = String(activeBest);
    els.level.textContent = s.gameMode === 'endless' ? ('∞' + s.level) : String(s.level);
    els.levelName.textContent = s.levelName || '';

    for (var i = 0; i < s.maxLives; i++) {
      els.lives.children[i].classList.toggle('lost', i >= s.lives);
    }

    var pct = s.soulTimer > 0
      ? Math.round((s.soulTimer / 4.6) * 100)
      : Math.round((s.soul / s.soulMax) * 100);
    els.soulFill.style.width = Math.max(0, Math.min(100, pct)) + '%';

    var soulReady = s.soul >= s.soulMax && s.soulTimer === 0;
    els.soulBtn.classList.toggle('ready', soulReady);
    els.soulBtn.classList.toggle('active', s.soulTimer > 0);
    els.soulBtn.textContent = s.soulTimer > 0 ? 'Alma!' : (soulReady ? 'Alma (E)' : 'Alma');

    if (els.healBtn) {
      var canHeal = soulReady && s.lives < s.maxLives;
      els.healBtn.classList.toggle('heal-ready', canHeal);
      els.healBtn.disabled = !canHeal;
      els.healBtn.textContent = canHeal ? 'Curar (Q)' : 'Curar';
    }

    var speedMult = (Brix.getTargetSpeed() / Brix.ballConfig.baseSpeed).toFixed(2);
    els.speedEl.textContent = speedMult + 'x';

    var buffs = [];
    if (s.furyTimer > 0) buffs.push('Fúria ' + Math.ceil(s.furyTimer) + 's');
    if (s.wideTimer > 0) buffs.push('Lâmina ' + Math.ceil(s.wideTimer) + 's');
    if (Brix.balls.length > 1) buffs.push(Brix.balls.length + ' Orbes');
    els.buffsEl.textContent = buffs.join(' · ');

    els.pauseBtn.textContent = s.mode === 'paused' ? 'Retomar' : 'Pausa';

    var muted = Brix.audio ? Brix.audio.isMuted() : false;
    els.muteBtn.textContent = muted ? 'Som Off' : 'Som On';
    els.muteBtn.classList.toggle('muted', muted);
  }

  function setOverlay(visible, title, subtitle, btnText, hintText, showAlt) {
    if (visible) {
      els.ovTitle.textContent = title;
      els.ovSubtitle.textContent = subtitle;
      els.ovBtn.textContent = btnText;
      if (els.ovAltBtn) {
        els.ovAltBtn.style.display = showAlt ? '' : 'none';
      }
      els.ovHint.innerHTML = hintText || '';
      els.overlay.scrollTop = 0;
      els.overlay.classList.remove('hidden');
      els.canvas.classList.add('show-cursor');
    } else {
      els.overlay.classList.add('hidden');
      if (!Brix.state.panel) els.canvas.classList.remove('show-cursor');
    }
  }

  Brix.ui = {
    init: init,
    updateHud: updateHud,
    setOverlay: setOverlay,
    showPanel: showPanel,
    syncOptionsUi: syncOptionsUi,
    armResetScore: armResetScore
  };
})(window.Brix);
