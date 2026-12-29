window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var els = {};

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
    els.speedEl = document.getElementById('speedEl');
    els.buffsEl = document.getElementById('buffsEl');
    els.muteBtn = document.getElementById('muteBtn');
    els.pauseBtn = document.getElementById('pauseBtn');
    els.overlay = document.getElementById('overlay');
    els.ovTitle = document.getElementById('ovTitle');
    els.ovSubtitle = document.getElementById('ovSubtitle');
    els.ovBtn = document.getElementById('ovBtn');
    els.ovHint = document.getElementById('ovHint');
    return els;
  }

  function updateHud() {
    var s = Brix.state;
    els.score.textContent = String(s.score);
    els.highScore.textContent = String(s.highScore);
    els.level.textContent = String(s.level);
    els.levelName.textContent = s.levelName || '';

    els.lives.innerHTML = '';
    for (var i = 0; i < s.maxLives; i++) {
      var pip = document.createElement('span');
      pip.className = 'soul-pip' + (i >= s.lives ? ' lost' : '');
      els.lives.appendChild(pip);
    }

    var pct = s.soulTimer > 0
      ? Math.round((s.soulTimer / 4.6) * 100)
      : Math.round((s.soul / s.soulMax) * 100);
    els.soulFill.style.width = Math.max(0, Math.min(100, pct)) + '%';

    var soulReady = s.soul >= s.soulMax && s.soulTimer === 0;
    els.soulBtn.classList.toggle('ready', soulReady);
    els.soulBtn.classList.toggle('active', s.soulTimer > 0);
    els.soulBtn.textContent = s.soulTimer > 0 ? 'Alma!' : (soulReady ? 'Alma (E)' : 'Alma');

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

  function setOverlay(visible, title, subtitle, btnText, hintText) {
    if (visible) {
      els.ovTitle.textContent = title;
      els.ovSubtitle.textContent = subtitle;
      els.ovBtn.textContent = btnText;
      els.ovHint.innerHTML = hintText || '';
      els.overlay.classList.remove('hidden');
      els.canvas.classList.add('show-cursor');
    } else {
      els.overlay.classList.add('hidden');
      els.canvas.classList.remove('show-cursor');
    }
  }

  Brix.ui = {
    init: init,
    updateHud: updateHud,
    setOverlay: setOverlay
  };
})(window.Brix);
