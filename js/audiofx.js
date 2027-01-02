// ===== 건닷지 사운드 엔진 =====
// - 게임 중 효과음/배경음악은 미리 불러온 소리(AudioBuffer)로 재생:
//   휴대폰에서 게임 진행 중 소리가 막히거나, 연속 발사음이 서로 끊기는 문제를 해결
//   (같은 효과음 최대 4개까지 겹쳐서 재생, 배경음악은 끊김 없이 반복)
// - 음색 다듬기: 음악(저음 정리/선명도/공간감), 효과음(거친 고음 정리/짧은 공간감), 전체 음량 균형(컴프레서/리미터)
// - 불러오기에 실패한 소리는 원래 방식(<audio>)으로 재생
//외계어 (M.A.I·보스 대사 공통): 단어 순서를 거꾸로 + 단어마다 철자도 거꾸로  예) "Who are you?" -> "Uoy era ohw?"
// 음성 파일도 같은 규칙으로 만든 것 (tools/alien.ps1)
window.gdAlien = function (s) {
  var tk = String(s).match(/[A-Za-z']+|\.\.\.|…|[.,?!]/g) || [], end = '';
  tk.reverse(); while (tk.length && !/[A-Za-z]/.test(tk[0])) end = tk.shift() + end;
  var out = '', cap = true;
  tk.forEach(function (x) {
    if (/[A-Za-z]/.test(x)) { var r = x.toLowerCase().split('').reverse().join(''); if (cap) { r = r.charAt(0).toUpperCase() + r.slice(1); cap = false; } out += (out ? ' ' : '') + r; }
    else { out += x; if (/[.?!]$/.test(x) && x !== '...' && x !== '…') cap = true; }
  });
  return out + end;
};
window.GDAudio = (function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, bus = null, reverbIn = null, musicIn = null, sfxIn = null, storyIn = null, gameMuted = false;   //storyIn: 스토리 데모 전용 효과음 출구 (데모 중엔 게임 효과음·환경음 sfxIn 을 잠가도 데모 소리는 나옴)
  var voiceIn = {};   //목소리 음색 (male / female)
  var pending = [];

  function impulse(seconds, decay) {
    var rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function biquad(type, freq, q, gain) {
    var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    if (q != null) f.Q.value = q; if (gain != null) f.gain.value = gain; return f;
  }
  function chain(nodes) { for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[0]; }

  function ensure() {
    if (ctx || !AC) return ctx;
    try {
      //소리 버퍼를 조금 넉넉하게: 게임 화면 그리기가 바쁠 때 소리가 지직거리며 끊기는 것 방지
      //(휴대폰에서 소리가 깨지던 문제) 휴대폰은 처리 속도가 느려 소리 버퍼가 바닥나며 '지직' 끊김 -> 휴대폰만 버퍼를 더 넉넉하게(약 0.08초)
      //(PC 데모 중 소리가 깨지던 문제) PC 도 버퍼를 조금 넉넉하게(약 0.05초): 데모 화면 그리기 + 울림 계산이 겹칠 때 '지직' 끊김 방지
      var TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
      try { ctx = new AC({ latencyHint: TOUCH ? 0.08 : 0.05 }); } catch (e) { try { ctx = new AC({ latencyHint: TOUCH ? 'playback' : 'balanced' }); } catch (e2) { ctx = new AC(); } }
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 3;
      comp.attack.value = 0.008; comp.release.value = 0.3;
      var limiter = ctx.createDynamicsCompressor();
      //마지막 리미터: 너무 빠르게 누르면 저음이 찌그러져 소리가 깨짐 -> 조금 부드럽게
      limiter.threshold.value = -3; limiter.knee.value = 4; limiter.ratio.value = 12;
      limiter.attack.value = 0.004; limiter.release.value = 0.25;
      bus = ctx.createGain(); bus.gain.value = 0.85;   //(소리 깨짐 보완) 배경음·효과음·목소리가 한꺼번에 겹칠 때 여유(헤드룸)를 둠
      chain([bus, comp, limiter, ctx.destination]); master = limiter;

      var conv = ctx.createConvolver(); conv.buffer = impulse(2.2, 2.8);
      var wet = ctx.createGain(); wet.gain.value = 0.22;
      chain([conv, biquad('highpass', 300), wet, bus]);
      reverbIn = conv;

      //음악용 음색: 저음 웅웅거림 정리, 탁한 중저음 줄이고, 고음 선명하게 + 공간감
      musicIn = ctx.createGain();
      var mOut = ctx.createGain();
      chain([musicIn, biquad('highpass', 38, 0.7), biquad('peaking', 320, 0.9, -3), biquad('peaking', 2800, 0.8, 1.5), biquad('highshelf', 9500, null, 1.5), mOut]);
      mOut.connect(bus);
      var mSend = ctx.createGain(); mSend.gain.value = 0.55; mOut.connect(mSend); mSend.connect(reverbIn);

      //효과음용 음색: 거친 고음/웅웅 저음 정리, 몸통감 + 짧은 공간감
      sfxIn = ctx.createGain(); storyIn = ctx.createGain();
      var sOut = ctx.createGain(), sBody = ctx.createGain(); sfxIn.connect(sBody);
      (function () {   //(데모 소리 깨짐 보완) 데모 전용 출구: 아주 낮은 저음 정리 + 부드러운 압축 + 여유 있게 작게
        var sc = ctx.createDynamicsCompressor(); sc.threshold.value = -20; sc.knee.value = 10; sc.ratio.value = 4; sc.attack.value = 0.006; sc.release.value = 0.2;
        var so = ctx.createGain(); so.gain.value = 0.78;
        chain([storyIn, biquad('highpass', 45, 0.7), biquad('peaking', 120, 0.8, -2.5), sc, so]); so.connect(bus);
        var ss = ctx.createGain(); ss.gain.value = 0.2; so.connect(ss); ss.connect(reverbIn);
      })();
      chain([sBody, biquad('highpass', 85), biquad('peaking', 160, 0.9, 2), biquad('peaking', 3800, 1.1, -3), biquad('lowpass', 13000), sOut]);
      sOut.connect(bus);
      var sSend = ctx.createGain(); sSend.gain.value = 0.28; sOut.connect(sSend); sSend.connect(reverbIn);

      //목소리 음색: 탁한 중저음 정리 + 또렷한 존재감 + 살짝 단단한 질감(압축/포화) + 조종석 무전 같은 짧은 울림
      function shaper(k) { var ws = ctx.createWaveShaper(), cv = new Float32Array(1024); for (var i = 0; i < 1024; i++) { var x = i / 511.5 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); } ws.curve = cv; return ws; }
      function vcomp() { var c = ctx.createDynamicsCompressor(); c.threshold.value = -26; c.knee.value = 6; c.ratio.value = 5; c.attack.value = 0.003; c.release.value = 0.12; return c; }
      function voiceChain(nodes, makeup, rev, slap) {
        var vin = ctx.createGain(), vout = ctx.createGain(); vout.gain.value = makeup;
        chain([vin].concat(nodes, [vcomp(), vout])); vout.connect(bus);
        var rs = ctx.createGain(); rs.gain.value = rev; vout.connect(rs); rs.connect(reverbIn);
        var dl = ctx.createDelay(0.5); dl.delayTime.value = 0.085; var dg = ctx.createGain(); dg.gain.value = slap;
        vout.connect(dl); chain([dl, biquad('bandpass', 1800, 0.7), dg, bus]);
        return vin;
      }
      //남성: 가슴 울림은 살리고 웅웅거림은 덜고, 2.5kHz 대를 올려 힘 있고 또렷하게
      voiceIn.male = voiceChain([biquad('highpass', 75), biquad('lowshelf', 140, null, 3), biquad('peaking', 380, 1.0, -3.5), biquad('peaking', 2500, 1.0, 4.5), biquad('highshelf', 7500, null, 2.5), shaper(1.6)], 1.35, 0.16, 0.12);
      //여성: 낮은 잡음 정리, 맑은 고음 + 살짝 단단하게
      voiceIn.female = voiceChain([biquad('highpass', 150), biquad('peaking', 260, 1.0, -2.5), biquad('peaking', 3200, 1.0, 3.5), biquad('highshelf', 8500, null, 3), shaper(1.3)], 1.4, 0.2, 0.1);
      //관제(오퍼레이터) 목소리: 깨끗하게 - 포화(찌그러짐)/메아리 없이 가벼운 음색 정리 + 아주 작은 울림만
      //(예전엔 조종사 목소리 음색을 같이 써서 PC 스피커에서 소리가 깨지듯 들렸음)
      //남성 긴박: 위급한 순간("앗! 위험해") - 숨 가쁜 힘과 날카로운 또렷함(3kHz 크게), 조금 더 거칠게 + 좁은 무전 대역 느낌 + 짧은 메아리
      voiceIn.maleUrgent = voiceChain([biquad('highpass', 110), biquad('peaking', 350, 1.0, -4), biquad('peaking', 1300, 1.2, 2.5), biquad('peaking', 3000, 1.0, 4.5), biquad('lowpass', 8500), shaper(2.4)], 1.3, 0.1, 0.2);
      voiceIn.opMale = voiceChain([biquad('highpass', 70), biquad('lowshelf', 160, null, 2), biquad('peaking', 420, 1.0, -2), biquad('peaking', 2400, 1.0, 2)], 1.15, 0.08, 0);
      voiceIn.opFemale = voiceChain([biquad('highpass', 140), biquad('peaking', 280, 1.0, -2), biquad('peaking', 3000, 1.0, 1.5)], 1.15, 0.08, 0);
      //관제원(관제 센터, 어리고 귀여운 여성): 낮은 울림은 덜고 맑고 반짝이는 고음, 찌그러짐 없이
      voiceIn.ctlGirl = voiceChain([biquad('highpass', 190), biquad('peaking', 300, 1.0, -3), biquad('peaking', 3400, 1.0, 3), biquad('highshelf', 8000, null, 2.5)], 1.2, 0.08, 0);

      //브라우저 정책: 사용자가 화면을 누른 뒤에 소리 시작 (아이폰용 무음 재생 포함)
      var unlocked = false;
      var unlock = function () {
        if (ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
        if (!unlocked) {
          unlocked = true;
          try { var s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) {}
        }
        var list = pending; pending = [];
        list.forEach(function (fn) { fn(); });
      };
      ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click'].forEach(function (t) {
        document.addEventListener(t, unlock, true);
      });
    } catch (e) { ctx = null; }
    return ctx;
  }

  // ---------- 미리 불러온 소리로 재생하는 효과음/배경음악 ----------
  var cache = {};
  //(아이폰 대비) .ogg 를 못 읽는 기기(예전 iOS 사파리 등)는 같은 소리를 sound/ios/*.wav 로 대신 읽음
  var OGG_OK = (function () {
    try { var a = document.createElement('audio'); return !!(a.canPlayType && a.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, '')); } catch (e) { return false; }
  })();
  function iosUrl(u) { return String(u).replace(/sound\/([A-Za-z0-9_]+)\.ogg(\?.*)?$/, 'sound/ios/$1.wav'); }
  function fetchDecode(u) {
    return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (ab) {
        return new Promise(function (res, rej) {
          var p = ctx.decodeAudioData(ab, res, rej);
          if (p && p.then) p.then(res, rej);
        });
      });
  }
  function load(url, cb) {
    if (cache[url]) { if (cache[url].buf || cache[url].fail) cb(cache[url]); else cache[url].cbs.push(cb); return; }
    var entry = cache[url] = { buf: null, fail: false, cbs: [cb] };
    var done = function () { entry.cbs.forEach(function (f) { f(entry); }); entry.cbs = []; };
    var isOgg = /\.ogg(\?.*)?$/.test(url), alt = iosUrl(url);
    try {
      (isOgg && !OGG_OK ? fetchDecode(alt) : fetchDecode(url))
        //ogg 를 읽다가 실패하면(지원한다고 했지만 실제로는 못 읽는 경우) wav 로 한 번 더
        .catch(function (err) { if (isOgg && OGG_OK) return fetchDecode(alt); throw err; })
        .then(function (buf) { entry.buf = buf; done(); })
        .catch(function () { entry.fail = true; done(); });
    } catch (e) { entry.fail = true; done(); }
  }

  function Sound(el, opts) {
    this.el = el;
    this.src = el.src;
    if (!OGG_OK && /\.ogg(\?.*)?$/.test(this.src)) { try { el.src = iosUrl(this.src); } catch (e) {} }   //(아이폰) 예비 재생도 wav 로
    this.music = !!opts.music;
    this.loop = !!opts.loop || this.music;
    this.vary = opts.vary || 0;
    this.maxDur = opts.maxDur || 0;   //긴 효과음은 이 길이(초)에서 부드럽게 끊음
    this.rate = opts.rate || 1;          //기본 재생 빠르기(=음 높이)
    this.voice = opts.voice || null;     //목소리 음색 이름
    this.noSeek = !!opts.noSeek;
    this._vol = opts.volume == null ? 1 : opts.volume;
    this._offset = 0;
    this._voices = [];
    this._startedAt = 0;
    this._lastStart = -1;
    this.paused = true;
    this._buf = null;
    this._fail = !ctx;
    var self = this;
    if (ctx) load(this.src, function (e) { self._buf = e.buf; self._fail = e.fail; });
    try { el.volume = Math.min(1, this._vol); } catch (e) {}
  }
  Sound.prototype._usable = function () { return ctx && this._buf && !this._fail; };
  //(소리 깨짐 보완) 소리를 한 번에 뚝 끊으면 "틱/지직" 잡음이 남 -> 아주 짧게(약 0.02초) 줄이면서 끊음
  function softStop(v) {
    try {
      var t = ctx.currentTime; v.s.onended = null;
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0.0001, t + 0.02);
      v.s.stop(t + 0.03);
    } catch (e) { try { v.s.stop(0); } catch (e2) {} }
  }
  Sound.prototype._stopAll = function () {
    this._voices.forEach(softStop);
    this._voices = [];
  };
  Sound.prototype.play = function () {
    var self = this;
    if (!this._usable()) {
      //아직 불러오는 중이거나 실패 → 원래 <audio>로
      try { this.el.currentTime = this._offset; } catch (e) {}
      this._offset = 0;
      this.paused = false;
      var p = this.el.play(); if (p && p.catch) p.catch(function () {});
      return Promise.resolve();
    }
    //<audio> 와 같은 규칙: 재생 중에 위치를 다시 정하지 않고 play() 만 부르면 무시 (매 프레임 호출로 소리가 쌓이는 것 방지)
    if (!this.music && this._voices.length && !this._seekReq) return Promise.resolve();
    this._seekReq = false;
    if (ctx.state !== 'running') {
      if (this.music) pending.push(function () { if (!self.paused) self.play(); });
      var rp = ctx.resume(); if (rp && rp.catch) rp.catch(function () {});
    }
    var now = ctx.currentTime;
    if (this.music) this._stopAll();
    else {
      //같은 소리를 아주 짧은 간격으로 두 번 부르면 겹치지 않고 다시 시작
      if (now - this._lastStart < 0.05 && this._voices.length) { softStop(this._voices.pop()); }
      while (this._voices.length >= 4) softStop(this._voices.shift());
    }
    var s = ctx.createBufferSource();
    s.buffer = this._buf;
    s.loop = this.loop;
    var rate = this.rate * (this.vary ? 1 + (Math.random() * 2 - 1) * this.vary : 1);
    s.playbackRate.value = rate;
    var g = ctx.createGain(); g.gain.value = this._vol;
    s.connect(g); g.connect(this.music ? musicIn : (this.voice && voiceIn[this.voice]) || sfxIn);
    var off = Math.max(0, Math.min(this._offset, this._buf.duration - 0.01));
    s.start(0, off);
    if (this.maxDur && !this.loop){ var md = this.maxDur; g.gain.setValueAtTime(this._vol, now + md * 0.7); g.gain.linearRampToValueAtTime(0.0001, now + md); try { s.stop(now + md + 0.02); } catch (e) {} }
    var voice = { s: s, g: g };
    this._voices.push(voice);
    this._startedAt = now - off;
    this._lastStart = now;
    this._offset = 0;
    this.paused = false;
    s.onended = function () {
      var i = self._voices.indexOf(voice); if (i >= 0) self._voices.splice(i, 1);
      if (!self._voices.length) self.paused = true;
    };
    return Promise.resolve();
  };
  Sound.prototype.pause = function () {
    if (this.music && this._usable() && !this.paused) {
      this._offset = (ctx.currentTime - this._startedAt) % this._buf.duration;
    }
    this._stopAll();
    try { this.el.pause(); } catch (e) {}
    this.paused = true;
  };
  Object.defineProperty(Sound.prototype, 'currentTime', {
    get: function () {
      if (this._usable() && !this.paused && this._voices.length) return (ctx.currentTime - this._startedAt) % this._buf.duration;
      if (!this._usable()) { try { return this.el.currentTime; } catch (e) {} }
      return this._offset;
    },
    set: function (v) {
      if (this.noSeek) v = 0;   //(새로 만든 짧은 목소리) 앞부분 건너뛰기 무시
      this._offset = v || 0;
      this._seekReq = true;
      //재생 중인 배경음악은 그 위치부터 다시
      if (this.music && !this.paused && this._usable()) this.play();
      if (!this._usable()) { try { this.el.currentTime = v; } catch (e) {} }
    }
  });
  Object.defineProperty(Sound.prototype, 'volume', {
    get: function () { return this._vol; },
    //(소리 깨짐 보완) 음량도 부드럽게 바꿈
    set: function (v) { this._vol = v; this._voices.forEach(function (x) { try { x.g.gain.setTargetAtTime(v, ctx.currentTime, 0.015); } catch (e) { x.g.gain.value = v; } }); try { this.el.volume = Math.min(1, v); } catch (e) {} }
  });
  Object.defineProperty(Sound.prototype, 'duration', {
    get: function () { return this._buf ? this._buf.duration : this.el.duration; }
  });
  Sound.prototype.addEventListener = function () {};
  Sound.prototype.removeEventListener = function () {};

  // ---------- 메인/인트로/종료 화면용: <audio> 를 음색 체인에 연결 ----------
  function connectEl(el, music) {
    if (el._gd) return el._gd;
    var node = { gain: null };
    if (ensure()) {
      try {
        var src = ctx.createMediaElementSource(el);
        var g = ctx.createGain();
        src.connect(g); g.connect(music ? musicIn : sfxIn);
        node.gain = g;
      } catch (e) {}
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

  ensure();

  //칼끼리 부딪히는 금속음: 어긋난 배음 여러 개 + 짧은 쇳소리 잡음
  function clang() {
    if (!ctx) ensure();
    if (!ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime;
    var out = ctx.createGain(); out.gain.value = 0.55; out.connect(sfxIn);
    var base = 0.92 + Math.random() * 0.16;
    [[1180, 0.5, 0.9], [1730, 0.35, 0.7], [2590, 0.3, 0.55], [3810, 0.2, 0.4], [5230, 0.12, 0.3], [620, 0.25, 0.5]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = p[0] < 1000 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(p[0] * base, t);
      o.frequency.exponentialRampToValueAtTime(p[0] * base * 0.985, t + p[2]);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p[1], t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + 0.05);
    });
    var len = Math.floor(ctx.sampleRate * 0.12), nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var ns = ctx.createBufferSource(); ns.buffer = nb;
    var hp = biquad('highpass', 2500), ng = ctx.createGain(); ng.gain.value = 0.8;
    ns.connect(hp); hp.connect(ng); ng.connect(out); ns.start(t);
  }

  return {
    //게임용 소리 만들기: GDAudio.sound(<audio>, {music, volume, vary})
    sound: function (el, opts) { return new Sound(el, opts || {}); },
    clang: clang,

    //화면용 배경음악 (start: 시작 위치(초), volume, fade)
    music: function (el, opts) {
      opts = opts || {};
      var n = connectEl(el, true);
      var vol = opts.volume == null ? 0.85 : opts.volume;
      if (n.gain) n.gain.gain.value = 0;
      var go = function () {
        try {
          if (opts.start != null && !el._gdStarted) el.currentTime = opts.start;
          el._gdStarted = true;
          var p = el.play(); if (p && p.catch) p.catch(function () {});
        } catch (e) {}
        setVol(el, vol, opts.fade == null ? 1.6 : opts.fade);
      };
      go();
      pending.push(go);   //자동재생이 막혔으면 첫 터치 때 다시 시도
    },
    //화면용 효과음
    sfx: function (el, opts) {
      opts = opts || {};
      var n = connectEl(el, false);
      var vol = opts.volume == null ? 1 : opts.volume;
      if (n.gain) n.gain.gain.value = vol; else { try { el.volume = Math.min(1, vol); } catch (e) {} }
    },
    fadeIn: function (el, sec, vol) { setVol(el, vol == null ? 0.85 : vol, sec || 1); },
    fadeOut: function (el, sec, then) {
      if (el && el._synth) { el.fadeOut(sec || 0.8, then); return; }   //코드로 연주하는 배경음악
      setVol(el, 0, sec || 0.8);
      setTimeout(function () { try { el.pause(); } catch (e) {} if (then) then(); }, (sec || 0.8) * 1000 + 50);
    },
    resume: function () { if (ctx && ctx.state !== 'running') ctx.resume(); },
    //자체 작곡 배경음악(js/music.js)이 쓰는 소리 출구
    _engine: function () { ensure(); return ctx ? { ctx: ctx, out: musicIn, rev: reverbIn } : null; },
    //다른 코드가 만든 효과음(스테이지 04 공룡 울음 등)이 쓰는 소리 출구 (같은 장치 + 리미터를 거치게)
    _sfx: function () { ensure(); return ctx ? { ctx: ctx, out: sfxIn, rev: reverbIn } : null; },
    //스토리 데모가 쓰는 효과음 출구 (데모 중 게임 소리를 잠가도 들림)
    _master: function () { ensure(); return ctx ? { ctx: ctx, out: master, bus: bus } : null; },   //(확인용) 마지막 출력 측정
    _story: function () { ensure(); return ctx ? { ctx: ctx, out: storyIn || sfxIn, rev: reverbIn } : null; },
    //데모가 나오는 동안 뒤 게임의 효과음·환경음(스테이지 웅웅거림·물소리 등)·목소리를 천천히 잠금 / 풂
    muteGame: function (on) {
      ensure(); if (!ctx) return; gameMuted = !!on; var t = ctx.currentTime, v = on ? 0 : 1;
      [sfxIn].concat(Object.keys(voiceIn).map(function (k) { return voiceIn[k]; })).forEach(function (n) { try { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(v, t + (on ? .5 : .3)); } catch (e) {} });
    },
    //자막 타이핑 소리: 옛 컴퓨터 단말 같은 클래식 비프 (한 음높이, 짧고 단단한 사각파) - 인트로·스토리 데모 공통
    //위급 경고음: 조종석 경보 삐삐 두 번 + 낮은 심장 쿵 (긴박한 대사 앞에 깔림)
    alertCue: function (vol) {
      if (!ensure()) return; vol = vol == null ? 0.5 : vol;
      try {
        if (ctx.state !== 'running') { var rp = ctx.resume(); if (rp && rp.catch) rp.catch(function () {}); }
        var t0 = ctx.currentTime + 0.01;
        [0, 0.13].forEach(function (d) {
          var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(1560, t0 + d); o.frequency.setValueAtTime(1180, t0 + d + 0.045);
          g.gain.setValueAtTime(0.0001, t0 + d); g.gain.linearRampToValueAtTime(0.16 * vol, t0 + d + 0.005); g.gain.setValueAtTime(0.16 * vol, t0 + d + 0.08); g.gain.linearRampToValueAtTime(0.0001, t0 + d + 0.095);
          o.connect(g); g.connect(gameMuted ? storyIn : sfxIn); o.start(t0 + d); o.stop(t0 + d + 0.11);
        });
        var k = ctx.createOscillator(), kg = ctx.createGain(); k.type = 'sine'; k.frequency.setValueAtTime(95, t0); k.frequency.exponentialRampToValueAtTime(42, t0 + 0.22);
        kg.gain.setValueAtTime(0.0001, t0); kg.gain.linearRampToValueAtTime(0.9 * vol, t0 + 0.01); kg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        k.connect(kg); kg.connect(gameMuted ? storyIn : sfxIn); k.start(t0); k.stop(t0 + 0.32);
      } catch (e) {}
    },
    typeBeep: function () {
      ensure(); if (!ctx || ctx.state !== "running") return;
      try {
        var t0 = ctx.currentTime + 0.003, o = ctx.createOscillator(), g = ctx.createGain(), lpf = ctx.createBiquadFilter();
        o.type = "square"; o.frequency.value = 880; lpf.type = "lowpass"; lpf.frequency.value = 2600; lpf.Q.value = 0.4;
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.045, t0 + 0.002); g.gain.setValueAtTime(0.045, t0 + 0.022); g.gain.linearRampToValueAtTime(0.0001, t0 + 0.03);
        o.connect(lpf); lpf.connect(g); g.connect(gameMuted ? storyIn : sfxIn); o.start(t0); o.stop(t0 + 0.035);
      } catch (e) {}
    }
  };
})();
