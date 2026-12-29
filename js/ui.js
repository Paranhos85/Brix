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
