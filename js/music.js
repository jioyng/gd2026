// ===== 건닷지 2026 : 자체 작곡 배경음악 (코드로 실시간 연주) =====
// 외부 음악 파일 없이, 브라우저 안의 신시사이저(드럼/베이스/아르페지오/패드/멜로디/벨)로 직접 연주합니다.
// 곡: menu(메인, E장조 밝고 몽환적) / intro(스토리, E♭단조 맥박) / battle(전투, C단조 어둡고 묵직) / end(엔딩, B♭장조 따뜻함)
//     원래 배경음악의 조성·빠르기·밝기·박자감을 분석해 맞추고, 화음 진행과 선율은 새로 지었습니다.
// 사용법: var bgm = GDMusic.track('battle', { volume: 0.8 }); bgm.play(); bgm.pause(); bgm.currentTime = 0;
//        GDAudio.fadeOut(bgm, 0.8, then) 도 됩니다.
window.GDMusic = (function () {
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var noiseBuf = null;
  function noise(c) {
    if (noiseBuf) return noiseBuf;
    var b = c.createBuffer(1, Math.floor(c.sampleRate * 0.6), c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (noiseBuf = b);
  }
  function env(g, t, a, peak, d, end) {        // 빠른 어택 -> 지수 감쇠
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return t + a + d + (end || 0.02);
  }

  // ---------- 악기 ----------
  var I = {
    kick: function (c, o, t, v, f0) {
      var os = c.createOscillator(), g = c.createGain();
      os.frequency.setValueAtTime(f0 || 155, t); os.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      os.connect(g); g.connect(o); os.start(t); os.stop(env(g, t, 0.003, v, 0.38));
    },
    snare: function (c, o, t, v) {
      var n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = noise(c); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
      n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(env(g, t, 0.002, v, 0.17));
      var os = c.createOscillator(), g2 = c.createGain(); os.type = 'triangle'; os.frequency.setValueAtTime(200, t); os.frequency.exponentialRampToValueAtTime(140, t + 0.08);
      os.connect(g2); g2.connect(o); os.start(t); os.stop(env(g2, t, 0.002, v * 0.6, 0.09));
    },
    hat: function (c, o, t, v, open) {
      var n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = noise(c); f.type = 'highpass'; f.frequency.value = 7600;
      n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(env(g, t, 0.001, v, open ? 0.16 : 0.035));
    },
    boom: function (c, o, t, v, rev) {            // 영화 같은 큰 울림 (인트로)
      var os = c.createOscillator(), g = c.createGain();
      os.frequency.setValueAtTime(90, t); os.frequency.exponentialRampToValueAtTime(32, t + 0.6);
      os.connect(g); g.connect(o); if (rev) g.connect(rev); os.start(t); os.stop(env(g, t, 0.005, v, 1.3));
      var n = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
      n.buffer = noise(c); f.type = 'lowpass'; f.frequency.value = 700;
      n.connect(f); f.connect(g2); g2.connect(o); if (rev) g2.connect(rev); n.start(t); n.stop(env(g2, t, 0.01, v * 0.5, 0.5));
    },
    bass: function (c, o, t, f, dur, v, cut) {
      var a = c.createOscillator(), b = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = f; b.frequency.value = f / 2;
      lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(cut || 1100, t); lp.frequency.exponentialRampToValueAtTime(180, t + dur * 0.9);
      var bg = c.createGain(); bg.gain.value = 0.5;
      a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(g); g.connect(o);
      var e = env(g, t, 0.004, v, dur);
      a.start(t); b.start(t); a.stop(e); b.stop(e);
    },
    pluck: function (c, o, t, f, dur, v, type, send) {
      var os = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      os.type = type || 'square'; os.frequency.value = f;
      lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur);
      os.connect(lp); lp.connect(g); g.connect(o); if (send) g.connect(send);
      os.start(t); os.stop(env(g, t, 0.003, v, dur));
    },
    pad: function (c, o, t, freqs, dur, v, rev, bright) {
      var lp = c.createBiquadFilter(), g = c.createGain();
      lp.type = 'lowpass'; lp.frequency.value = bright || 1300; lp.Q.value = 0.4;
      lp.connect(g); g.connect(o); if (rev) g.connect(rev);
      var att = Math.min(0.8, dur * 0.3), rel = Math.min(1.2, dur * 0.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att);
      g.gain.setValueAtTime(v, t + dur - rel * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur + rel);
      freqs.forEach(function (f) {
        [-7, 7].forEach(function (cents) {
          var os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = cents;
          os.connect(lp); os.start(t); os.stop(t + dur + rel + 0.05);
        });
      });
    },
    lead: function (c, o, t, f, dur, v, send, type, cut) {
      var os = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), lp = c.createBiquadFilter(), g = c.createGain();
      os.type = type || 'sawtooth'; os.frequency.value = f;
      vib.frequency.value = 5.6; vg.gain.value = f * 0.006; vib.connect(vg); vg.connect(os.frequency);
      lp.type = 'lowpass'; lp.frequency.value = cut || 2600; lp.Q.value = 1;
      os.connect(lp); lp.connect(g); g.connect(o); if (send) g.connect(send);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02);
      g.gain.setValueAtTime(v * 0.8, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
      os.start(t); vib.start(t); os.stop(t + dur + 0.15); vib.stop(t + dur + 0.15);
    },
    drone: function (c, o, t, f, dur, v) {           // 낮게 깔리는 어두운 지속음 (필터가 천천히 열렸다 닫힘)
      var lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 4;
      lfo.frequency.value = 0.12; lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency);
      lp.connect(g); g.connect(o);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 1.2);
      g.gain.setValueAtTime(v, t + dur - 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.8);
      [[f, -9, 'sawtooth'], [f, 9, 'sawtooth'], [f / 2, 0, 'sine']].forEach(function (p) {
        var os = c.createOscillator(); os.type = p[2]; os.frequency.value = p[0]; os.detune.value = p[1];
        os.connect(lp); os.start(t); os.stop(t + dur + 0.9);
      });
      lfo.start(t); lfo.stop(t + dur + 0.9);
    },
    bell: function (c, o, t, f, v, rev) {
      [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(function (p) {
        var os = c.createOscillator(), g = c.createGain(); os.type = 'sine'; os.frequency.value = f * p[0];
        os.connect(g); g.connect(o); if (rev) g.connect(rev);
        os.start(t); os.stop(env(g, t, 0.004, v * p[1], 1.6 / p[0] + 0.2));
      });
    }
  };

  // 코드(화음): 근음(midi) + 종류
  var Q = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s4: [0, 5, 7] };
  function tones(ch, oct) { return Q[ch[1]].map(function (i) { return ch[0] + i + (oct || 0); }); }
  function scaleNote(ch, r) { var t = tones(ch, 24); return t[Math.floor(r * t.length)] + (r > 0.85 ? 12 : 0); }

  // ---------- 곡 ----------
  // 원래 배경음악의 분위기(조성/빠르기/밝기/박자감)를 분석해 맞춘 새 곡들. 화음 진행과 선율은 새로 지은 것.
  //  - battle: C단조, 아주 어둡고 묵직함(저음 위주, 고음 거의 없음), 뚜렷한 드럼 없이 낮게 깔리는 긴장감
  //  - menu  : E장조, 밝고 몽환적(저음 적음), 박자 없이 반짝이는 아르페지오와 패드
  //  - intro : D#(E♭)단조, 또렷한 맥박(146bpm 8분), 중고음 위주의 영화 같은 긴장감
  //  - end   : B♭장조, 113bpm의 가벼운 맥박, 밝고 따뜻함
  var SONGS = {
    battle: {
      bpm: 70, vol: 0.75,
      chords: [[36, 'm'], [32, 'M'], [29, 'm'], [31, 'M'], [36, 'm'], [32, 'M'], [34, 'M'], [31, 'M']],   // Cm Ab Fm G Cm Ab Bb G
      step: function (c, o, d, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, ch = this.chords[bar % 8];
        // 낮게 깔리는 드론(2마디마다 새로) + 어두운 패드
        if (pos == 0 && bar % 2 == 0) I.drone(c, o, t, midi(ch[0] - 12), sd * 32, 0.32);
        if (pos == 0) I.pad(c, o, t, tones(ch, 12).map(midi), sd * 16, 0.085, rv, 520);
        // 심장 박동 같은 낮은 울림 (박자 1, 1.5)
        if (pos == 0 || pos == 6) I.kick(c, o, t, pos == 0 ? 0.42 : 0.24, 90);
        // 무겁게 움직이는 베이스 (8분 셋잇단 느낌)
        if (pos % 4 == 0 || pos == 10) I.bass(c, o, t, midi(ch[0] + (pos == 10 ? 7 : 0)), sd * 3, 0.34, 420);
        // 어두운 저음 선율 (4마디째부터, 마디마다 정해진 음)
        if (bar % 16 >= 4) {
          var r = seeded(2000 + (bar % 8) * 41), hits = [0, 6, 10];
          for (var i = 0; i < hits.length; i++) { var on = r() < 0.75, nr = r(); if (pos == hits[i] && on) I.lead(c, o, t, midi(tones(ch, 12)[Math.floor(nr * 3)]), sd * 4.5, 0.07, d, 'triangle', 700); }
        }
        // 멀리서 울리는 금속성 긴장음 (가끔)
        if (pos == 8 && bar % 4 == 3) I.bell(c, o, t, midi(ch[0] + 24 + 6), 0.025, rv);
      }
    },
    menu: {
      bpm: 73, vol: 0.55,
      chords: [[40, 'M'], [47, 'M'], [49, 'm'], [45, 'M']],   // E B C#m A
      step: function (c, o, d, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, ch = this.chords[bar % 4];
        if (pos == 0) I.pad(c, o, t, tones(ch, 24).concat([ch[0] + 36]).map(midi), sd * 16, 0.075, rv, 2600);
        if (pos == 0) I.bass(c, o, t, midi(ch[0]), sd * 14, 0.12, 300);
        // 반짝이는 16분 아르페지오 (부드럽게)
        var at = tones(ch, 36), ap = [0, 1, 2, 1, 2, 0, 1, 2, 0, 2, 1, 2, 1, 0, 2, 1][pos];
        I.pluck(c, o, t, midi(at[ap] + (pos % 8 >= 4 ? 12 : 0)), sd * 1.8, 0.04, 'triangle', d);
        // 종소리 선율 (4마디마다 바뀜)
        if (bar % 8 >= 2) {
          var r = seeded(700 + (bar % 4) * 23), hits = [0, 6, 10, 14];
          for (var i = 0; i < hits.length; i++) { var on = r() < 0.6, nr = r(); if (pos == hits[i] && on) I.bell(c, o, t, midi(scaleNote(ch, nr) + 12), 0.05, rv); }
        }
      }
    },
    intro: {
      bpm: 146, vol: 0.6,
      chords: [[51, 'm'], [47, 'M'], [54, 'M'], [49, 'M'], [51, 'm'], [47, 'M'], [44, 'm'], [46, 'M']],   // E♭m B G♭ D♭ E♭m B A♭m B♭
      step: function (c, o, d, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, ch = this.chords[Math.floor(bar / 2) % 8];   // 2마디마다 화음
        // 맥박: 8분음표 스타카토 (중음)
        if (pos % 2 == 0) I.pluck(c, o, t, midi(ch[0] + 12 + (pos % 8 == 4 ? 7 : 0)), sd * 1.2, 0.07, 'sawtooth');
        if (pos == 0 && bar % 2 == 0) I.pad(c, o, t, tones(ch, 12).concat([ch[0] + 24]).map(midi), sd * 32, 0.08, rv, 1500);
        if (pos == 0 && bar % 4 == 0) I.boom(c, o, t, 0.35, rv);
        // 위에서 흐르는 아르페지오 (4마디째부터)
        if (bar % 16 >= 4 && pos % 2 == 1) I.pluck(c, o, t, midi(tones(ch, 24)[((pos - 1) / 2) % 3] + 12), sd * 1.5, 0.035, 'square', d);
        // 긴 현악 같은 선율 (8마디째부터)
        if (bar % 16 >= 8 && pos == 0) { var r = seeded(900 + (bar % 8) * 17); I.lead(c, o, t, midi(scaleNote(ch, r())), sd * 14, 0.05, d, 'sawtooth', 1800); }
        if (pos % 4 == 2) I.hat(c, o, t, 0.035, false);
      }
    },
    end: {
      bpm: 113, vol: 0.55,
      chords: [[46, 'M'], [41, 'M'], [43, 'm'], [39, 'M']],   // B♭ F Gm E♭
      step: function (c, o, d, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, ch = this.chords[bar % 4];
        if (pos == 0) I.pad(c, o, t, tones(ch, 12).map(midi), sd * 16, 0.07, rv, 1800);
        // 가벼운 맥박: 부드러운 킥/림 + 8분 플럭
        if (pos == 0 || pos == 8) I.kick(c, o, t, 0.3, 110);
        if (pos == 4 || pos == 12) I.hat(c, o, t, 0.07, true);
        if (pos % 2 == 0) I.pluck(c, o, t, midi(tones(ch, 24)[(pos / 2) % 3]), sd * 1.6, 0.045, 'triangle', d);
        if (pos % 8 == 0) I.bass(c, o, t, midi(ch[0] - 12), sd * 6, 0.14, 350);
        // 따뜻한 선율 (2마디째부터)
        if (bar % 8 >= 2) {
          var r = seeded(300 + (bar % 4) * 29), hits = [0, 3, 6, 8, 12];
          for (var i = 0; i < hits.length; i++) { var on = r() < 0.65, nr = r(); if (pos == hits[i] && on) I.lead(c, o, t, midi(scaleNote(ch, nr)), sd * 2.6, 0.055, d, 'triangle', 2200); }
        }
      }
    }
  };

  // ---------- 재생기 (Audio 요소와 같은 사용법) ----------
  function Track(name, opts) {
    this._synth = true; this.name = name; this.song = SONGS[name] || SONGS.menu;
    this._vol = opts && opts.volume != null ? opts.volume : 0.85;
    this.paused = true; this._step = 0; this._next = 0; this._timer = null; this._g = null;
  }
  Track.prototype._build = function () {
    if (this._g) return true;
    var E = window.GDAudio && GDAudio._engine(); if (!E) return false;
    var c = E.ctx; this._c = c;
    this._g = c.createGain(); this._g.gain.value = 0.0001; this._g.connect(E.out);
    this._mix = c.createGain(); this._mix.gain.value = this.song.vol; this._mix.connect(this._g);
    // 박자에 맞춘 메아리(딜레이): 점8분
    var sd = 60 / this.song.bpm / 4;
    this._d = c.createGain(); this._d.gain.value = 0.35;
    var dl = c.createDelay(1.5), fb = c.createGain(), lp = c.createBiquadFilter();
    dl.delayTime.value = sd * 3; fb.gain.value = 0.32; lp.type = 'lowpass'; lp.frequency.value = 2400;
    this._d.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this._mix);
    this._rv = c.createGain(); this._rv.gain.value = 0.5; this._rv.connect(E.rev);
    return true;
  };
  Track.prototype._tick = function () {
    var c = this._c; if (!c) return;
    if (c.state !== 'running') { this._next = 0; return; }           // 소리가 막혀 있는 동안은 쌓아두지 않음
    var sd = 60 / this.song.bpm / 4, now = c.currentTime;
    if (this._next < now) this._next = now + 0.06;
    while (this._next < now + 0.15) {
      try { this.song.step(c, this._mix, this._d, this._rv, this._next, this._step, sd); } catch (e) {}
      this._step++; this._next += sd;
    }
  };
  Track.prototype._ramp = function (v, sec) {
    if (!this._g) return;
    var c = this._c, g = this._g.gain, t = c.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t);
    g.linearRampToValueAtTime(Math.max(0.0001, v), t + Math.max(0.02, sec));
  };
  Track.prototype.play = function () {
    if (!this._build()) return Promise.resolve();
    var self = this;
    if (this.paused) {
      this.paused = false;
      if (!this._timer) this._timer = setInterval(function () { self._tick(); }, 30);
      this._ramp(this._vol, 1.2);
    }
    if (this._c.state !== 'running') { var p = this._c.resume(); if (p && p.catch) p.catch(function () {}); }
    return Promise.resolve();
  };
  Track.prototype.pause = function () {
    if (this.paused) return;
    this.paused = true;
    this._ramp(0.0001, 0.25);
    var self = this;
    setTimeout(function () { if (self.paused && self._timer) { clearInterval(self._timer); self._timer = null; } }, 300);
  };
  Track.prototype.fadeOut = function (sec, then) {
    var self = this;
    this._stopped = true;
    this._ramp(0.0001, sec || 0.8);
    setTimeout(function () { self.pause(); if (then) then(); }, (sec || 0.8) * 1000 + 50);
  };
  Object.defineProperty(Track.prototype, 'currentTime', {
    get: function () { return this._c ? this._step * 60 / this.song.bpm / 4 : 0; },
    set: function (v) { if (!v) { this._step = 0; this._next = 0; } }   //0 이면 처음부터
  });
  Object.defineProperty(Track.prototype, 'volume', {
    get: function () { return this._vol; },
    set: function (v) { this._vol = v; if (!this.paused) this._ramp(v, 0.2); }
  });
  Track.prototype.addEventListener = function () {};
  Track.prototype.removeEventListener = function () {};

  var api = {
    current: null,   //지금 화면의 배경음악 (확인용)
    track: function (name, opts) { return (api.current = new Track(name, opts)); },
    // 화면 배경음악 시작: 소리가 막혀 있으면 첫 터치 때 시작
    start: function (name, opts) {
      var tr = (api.current = new Track(name, opts));
      tr.play();
      //첫 터치 한 번만: 소리가 막혀 있었다면 이때 시작 (이미 일부러 멈춘 뒤에는 다시 켜지 않음)
      var evs = ['pointerdown', 'touchend', 'keydown', 'click'];
      var once = function () { evs.forEach(function (ev) { document.removeEventListener(ev, once, true); }); if (!tr._stopped) tr.play(); };
      evs.forEach(function (ev) { document.addEventListener(ev, once, true); });
      return tr;
    }
  };
  return api;
})();
