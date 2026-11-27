// ===== 음악을 더 세련되게: 기존 곡의 느낌은 그대로 두고 음색만 다듬기 =====
// - 저음 웅웅거림 정리(하이패스), 탁한 중저음 살짝 줄이기, 고음 공기감/선명도 올리기
// - 은은한 공간감(리버브), 음량 고르게(컴프레서/리미터)
// - 부드러운 페이드 인/아웃
// Web Audio 를 못 쓰는 환경에서는 원래 소리 그대로 재생됩니다.
window.GDAudio = (function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, bus = null, reverbIn = null;

  function impulse(seconds, decay) {
    var rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function ensure() {
    if (ctx || !AC) return ctx;
    try {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 3;
      comp.attack.value = 0.008; comp.release.value = 0.3;
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20;
      limiter.attack.value = 0.002; limiter.release.value = 0.1;
      bus = ctx.createGain(); bus.gain.value = 1;
      bus.connect(comp); comp.connect(limiter); limiter.connect(ctx.destination);

      var conv = ctx.createConvolver(); conv.buffer = impulse(2.4, 2.8);
      var wet = ctx.createGain(); wet.gain.value = 0.22;
      var wetHp = ctx.createBiquadFilter(); wetHp.type = 'highpass'; wetHp.frequency.value = 300;
      conv.connect(wetHp); wetHp.connect(wet); wet.connect(bus);
      reverbIn = conv;

      //브라우저 정책: 사용자가 화면을 누른 뒤에 소리 시작
      var unlock = function () {
        if (ctx.state !== 'running') ctx.resume();
        pending.forEach(function (fn) { fn(); });
        pending = [];
      };
      ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (t) {
        document.addEventListener(t, unlock, true);
      });
    } catch (e) { ctx = null; }
    return ctx;
  }
  var pending = [];

  function connect(el, music) {
    if (el._gd) return el._gd;
    var node = { gain: null };
    if (ensure()) {
      try {
        var src = ctx.createMediaElementSource(el);
        var g = ctx.createGain();
        if (music) {
          var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.7;
          var mud = ctx.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 320; mud.Q.value = 0.9; mud.gain.value = -3;
          var pres = ctx.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2800; pres.Q.value = 0.8; pres.gain.value = 1.5;
          var air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 9500; air.gain.value = 3.5;
          var send = ctx.createGain(); send.gain.value = 0.55;
          src.connect(hp); hp.connect(mud); mud.connect(pres); pres.connect(air); air.connect(g);
          g.connect(bus); g.connect(send); send.connect(reverbIn);
        } else {
          //효과음: 거친 고음/웅웅거리는 저음 정리 + 짧은 공간감
          var shp = ctx.createBiquadFilter(); shp.type = 'highpass'; shp.frequency.value = 85;
          var harsh = ctx.createBiquadFilter(); harsh.type = 'peaking'; harsh.frequency.value = 3800; harsh.Q.value = 1.1; harsh.gain.value = -3;
          var body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 160; body.Q.value = 0.9; body.gain.value = 2;
          var slp = ctx.createBiquadFilter(); slp.type = 'lowpass'; slp.frequency.value = 13000;
          var ssend = ctx.createGain(); ssend.gain.value = 0.28;
          src.connect(shp); shp.connect(body); body.connect(harsh); harsh.connect(slp); slp.connect(g);
          g.connect(bus); g.connect(ssend); ssend.connect(reverbIn);
        }
        node.gain = g;
      } catch (e) { /* 이미 연결됐거나 지원 안 함 → 원래 소리 */ }
    }
    el._gd = node;
    return node;
  }

  function setVol(el, v, sec) {
    var n = el._gd;
    if (n && n.gain) {
      var t = ctx.currentTime;
      n.gain.gain.cancelScheduledValues(t);
      n.gain.gain.setValueAtTime(n.gain.gain.value, t);
      n.gain.gain.linearRampToValueAtTime(v, t + (sec || 0.01));
    } else {
      try { el.volume = Math.max(0, Math.min(1, v)); } catch (e) {}
    }
  }

  return {
    //배경음악으로 등록하고 재생 (start: 시작 위치(초), volume: 음량)
    music: function (el, opts) {
      opts = opts || {};
      var n = connect(el, true);
      var vol = opts.volume == null ? 0.85 : opts.volume;
      if (n.gain) n.gain.gain.value = 0;
      var go = function () {
        try {
          if (opts.start != null && !el._gdStarted) el.currentTime = opts.start;
          el._gdStarted = true;
          var p = el.play();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
        setVol(el, vol, opts.fade == null ? 1.6 : opts.fade);
      };
      if (opts.autoplay === false) {   //재생은 게임이 직접 함 → 음량만 맞춰둠
        if (n.gain) n.gain.gain.value = vol; else { try { el.volume = vol; } catch (e) {} }
        return;
      }
      go();
      pending.push(go);   //자동재생이 막혔으면 첫 터치 때 다시 시도
    },
    //효과음 등록 (같은 컴프레서를 거쳐 음악과 음량 균형을 맞춤)
    //opts.volume: 음량 조절, opts.vary: 재생할 때마다 음 높이를 살짝 바꿔 반복감 줄이기(0.04 = ±4%)
    sfx: function (el, opts) {
      opts = opts || {};
      var n = connect(el, false);
      var vol = opts.volume == null ? 1 : opts.volume;
      if (n.gain) n.gain.gain.value = vol; else { try { el.volume = Math.min(1, vol); } catch (e) {} }
      if (opts.vary && !el._gdVary) {
        el._gdVary = true;
        var play = el.play;
        el.play = function () {
          try {
            el.preservesPitch = false; el.mozPreservesPitch = false; el.webkitPreservesPitch = false;
            el.playbackRate = 1 + (Math.random() * 2 - 1) * opts.vary;
          } catch (e) {}
          return play.apply(el, arguments);
        };
      }
    },
    fadeIn: function (el, sec, vol) { setVol(el, vol == null ? 0.85 : vol, sec || 1); },
    fadeOut: function (el, sec, then) {
      setVol(el, 0, sec || 0.8);
      setTimeout(function () { try { el.pause(); } catch (e) {} if (then) then(); }, (sec || 0.8) * 1000 + 50);
    },
    resume: function () { if (ctx && ctx.state !== 'running') ctx.resume(); }
  };
})();
