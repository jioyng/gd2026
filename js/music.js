// ===== 건닷지 2026 : 자체 작곡 배경음악 (코드로 실시간 연주) =====
// 외부 음악 파일 없이, 브라우저 안의 가상 악기로 직접 연주합니다. 영화/게임 전투 음악 같은 웅장한 오케스트라 느낌:
//   현악 합주(길게) / 현악 스피카토(짧게 끊는 "다다다다" 반복) / 금관 / 타이코 북 / 합창 / 역방향 심벌 / 낮은 드론
// 곡: battle(전투, C단조, 어둡고 묵직하게 몰아침) / menu(메인, E장조, 장엄하고 밝게)
//     intro(스토리, E♭단조, 긴박한 맥박) / end(엔딩, B♭장조, 희망찬 새벽)
//     원래 배경음악의 조성·빠르기·밝기를 분석해 맞추고, 화음 진행과 선율은 새로 지었습니다.
// 음 깨짐 방지: 곡마다 전용 압축기 + 낮은 악기 음량으로 소리가 겹쳐도 찢어지지 않게.
// 사용법: var bgm = GDMusic.track('battle', { volume: 0.8 }); bgm.play(); bgm.pause(); bgm.currentTime = 0;
window.GDMusic = (function () {
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var noiseBufs = {};
  function noise(c) {
    if (noiseBufs[c.sampleRate]) return noiseBufs[c.sampleRate];
    var b = c.createBuffer(1, Math.floor(c.sampleRate * 1.5), c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (noiseBufs[c.sampleRate] = b);
  }
  function lp(c, f, q) { var x = c.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = f; x.Q.value = q || 0.5; return x; }
  function bp(c, f, q) { var x = c.createBiquadFilter(); x.type = 'bandpass'; x.frequency.value = f; x.Q.value = q || 1; return x; }
  function hp(c, f) { var x = c.createBiquadFilter(); x.type = 'highpass'; x.frequency.value = f; return x; }
  //부드럽게 커졌다 줄어드는 음량 (attack, 유지, release)
  function swell(g, t, a, v, hold, r) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setValueAtTime(v, t + a + Math.max(0, hold));
    g.gain.linearRampToValueAtTime(0.0001, t + a + Math.max(0, hold) + r);
    return t + a + Math.max(0, hold) + r + 0.05;
  }
  function hit(g, t, a, v, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return t + a + d + 0.05;
  }

  // ---------- 악기 ----------
  var I = {
    //현악 합주: 음마다 톱니파 3개(살짝 어긋나게) + 은은한 떨림, 천천히 부풀었다 사라짐
    strings: function (c, o, t, freqs, dur, v, rev, bright) {
      var f1 = lp(c, bright || 1700, 0.3), f2 = hp(c, 90), g = c.createGain();
      f1.connect(f2); f2.connect(g); g.connect(o); if (rev) g.connect(rev);
      var end = swell(g, t, Math.min(0.5, dur * 0.3), v, dur - Math.min(0.5, dur * 0.3) - 0.2, 0.7);
      var vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.2; vg.gain.value = 7; vib.connect(vg);
      freqs.forEach(function (f) {
        [-11, 0, 11].forEach(function (dt) {
          var os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = dt;
          vg.connect(os.detune); os.connect(f1); os.start(t); os.stop(end);
        });
      });
      vib.start(t); vib.stop(end);
    },
    //현악 스피카토: 짧게 끊어 치는 음 (전투 음악의 몰아치는 반복)
    spic: function (c, o, t, f, dur, v, rev) {
      var f1 = c.createBiquadFilter(), g = c.createGain();
      f1.type = 'lowpass'; f1.Q.value = 1.2; f1.frequency.setValueAtTime(2600, t); f1.frequency.exponentialRampToValueAtTime(700, t + dur);
      f1.connect(g); g.connect(o); if (rev) g.connect(rev);
      var end = hit(g, t, 0.006, v, dur);
      [-7, 7].forEach(function (dt) { var os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = dt; os.connect(f1); os.start(t); os.stop(end); });
    },
    //금관: 필터가 열리며 "빠앙" 하고 커지는 소리
    brass: function (c, o, t, freqs, dur, v, rev) {
      var f1 = c.createBiquadFilter(), g = c.createGain();
      f1.type = 'lowpass'; f1.Q.value = 2;
      f1.frequency.setValueAtTime(350, t); f1.frequency.linearRampToValueAtTime(2200, t + 0.18); f1.frequency.linearRampToValueAtTime(1300, t + Math.min(dur, 0.8));
      f1.connect(g); g.connect(o); if (rev) g.connect(rev);
      var end = swell(g, t, 0.07, v, dur - 0.25, 0.35);
      freqs.forEach(function (f) {
        var a = c.createOscillator(); a.type = 'sawtooth'; a.frequency.value = f; a.detune.value = -5; a.connect(f1); a.start(t); a.stop(end);
        var b = c.createOscillator(); b.type = 'sawtooth'; b.frequency.value = f; b.detune.value = 6; b.connect(f1); b.start(t); b.stop(end);
      });
    },
    //타이코(큰 북): 낮게 꺼지는 울림 + 가죽 치는 소리
    taiko: function (c, o, t, v, rev, f0) {
      var os = c.createOscillator(), g = c.createGain();
      os.frequency.setValueAtTime(f0 || 95, t); os.frequency.exponentialRampToValueAtTime((f0 || 95) * 0.45, t + 0.3);
      os.connect(g); g.connect(o); if (rev) g.connect(rev);
      os.start(t); os.stop(hit(g, t, 0.004, v, 0.75));
      var n = c.createBufferSource(), f1 = lp(c, 900, 1), g2 = c.createGain();
      n.buffer = noise(c); n.connect(f1); f1.connect(g2); g2.connect(o); if (rev) g2.connect(rev);
      n.start(t); n.stop(hit(g2, t, 0.002, v * 0.5, 0.12));
    },
    //합창 "아—": 톱니파를 모음 대역(700/1150Hz)으로 걸러 사람 목소리 느낌
    choir: function (c, o, t, freqs, dur, v, rev) {
      var mix = c.createGain(), g = c.createGain(), f1 = bp(c, 700, 4), f2 = bp(c, 1150, 5), f3 = lp(c, 2400);
      mix.connect(f1); mix.connect(f2); f1.connect(f3); f2.connect(f3); f3.connect(g); g.connect(o); if (rev) g.connect(rev);
      var end = swell(g, t, Math.min(1, dur * 0.35), v, dur - Math.min(1, dur * 0.35) - 0.3, 1.0);
      var vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 4.6; vg.gain.value = 10; vib.connect(vg);
      freqs.forEach(function (f) { [-9, 9].forEach(function (dt) { var os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = dt; vg.connect(os.detune); os.connect(mix); os.start(t); os.stop(end); }); });
      vib.start(t); vib.stop(end);
    },
    //역방향 심벌: 점점 커지다 뚝 끊김 (다음 마디로 몰아가는 느낌)
    riser: function (c, o, t, dur, v, rev) {
      var n = c.createBufferSource(), f1 = hp(c, 3000), g = c.createGain();
      n.buffer = noise(c); n.loop = true; n.connect(f1); f1.connect(g); g.connect(o); if (rev) g.connect(rev);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.03);
      n.start(t); n.stop(t + dur + 0.05);
    },
    //현악 베이스(콘트라베이스): 낮고 굵게
    cbass: function (c, o, t, f, dur, v) {
      var f1 = lp(c, 420, 1), g = c.createGain();
      f1.connect(g); g.connect(o);
      var end = swell(g, t, 0.04, v, dur - 0.2, 0.25);
      [-6, 6].forEach(function (dt) { var os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = dt; os.connect(f1); os.start(t); os.stop(end); });
      var s = c.createOscillator(); s.type = 'sine'; s.frequency.value = f / 2; var sg = c.createGain(); sg.gain.value = 0.6; s.connect(sg); sg.connect(g); s.start(t); s.stop(end);
    },
    //낮게 깔리는 드론
    drone: function (c, o, t, f, dur, v) {
      var f1 = lp(c, 220, 3), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = 0.1; lg.gain.value = 90; lfo.connect(lg); lg.connect(f1.frequency);
      f1.connect(g); g.connect(o);
      var end = swell(g, t, 1.5, v, dur - 2, 1.2);
      [[f, -8], [f, 8]].forEach(function (p) { var os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = p[0]; os.detune.value = p[1]; os.connect(f1); os.start(t); os.stop(end); });
      lfo.start(t); lfo.stop(end);
    },
    //종/첼레스타: 반짝이는 음
    bell: function (c, o, t, f, v, rev) {
      [[1, 1], [2.76, 0.3], [5.4, 0.1]].forEach(function (p) {
        var os = c.createOscillator(), g = c.createGain(); os.type = 'sine'; os.frequency.value = f * p[0];
        os.connect(g); g.connect(o); if (rev) g.connect(rev);
        os.start(t); os.stop(hit(g, t, 0.003, v * p[1], 1.4 / p[0] + 0.2));
      });
    }
  };

  // 코드(화음)
  var Q = { m: [0, 3, 7], M: [0, 4, 7] };
  function tones(ch, oct) { return Q[ch[1]].map(function (i) { return ch[0] + i + (oct || 0); }); }
  function F(arr) { return arr.map(midi); }

  // ---------- 곡 ----------
  var SONGS = {
    //전투: C단조 140bpm(반박자로 묵직하게). 16마디: 도입(현악+북) -> 금관 합류 -> 합창+금관 주선율 -> 몰아치기
    battle: {
      bpm: 140, vol: 0.5, tone: 4200,
      chords: [[48, 'm'], [48, 'm'], [44, 'M'], [44, 'M'], [41, 'm'], [41, 'm'], [43, 'M'], [43, 'M'],
               [48, 'm'], [48, 'm'], [44, 'M'], [46, 'M'], [41, 'm'], [43, 'M'], [48, 'm'], [43, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 16, ch = this.chords[sec], r0 = ch[0] - 12;
        // 스피카토 반복: 근음/5도/옥타브로 몰아침 (8분음표, 후반엔 16분)
        var pat = [0, 0, 12, 0, 7, 0, 12, 7];
        if (pos % 2 == 0 || sec >= 12) I.spic(c, o, t, midi(r0 + pat[(pos >> 1) % 8]), sd * 1.5, sec >= 12 ? 0.09 : 0.11, null);
        // 현악 합주 (마디마다 화음)
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.035, rv, 1500);
        // 콘트라베이스 + 드론
        if (pos == 0 || pos == 10) I.cbass(c, o, t, midi(r0 - 12), sd * (pos == 0 ? 9 : 5), 0.16);
        if (pos == 0 && sec % 4 == 0) I.drone(c, o, t, midi(r0 - 12), sd * 64, 0.08);
        // 타이코: 쿵 . . 쿵 / 쿵 . 쿵 쿵 (4마디마다 끝에서 연타)
        var tk = { 0: 0.55, 6: 0.3, 8: 0.45, 11: 0.28, 14: 0.35 };
        if (tk[pos] && sec >= 2) I.taiko(c, o, t, tk[pos], rv, pos == 0 || pos == 8 ? 90 : 120);
        if (sec % 4 == 3 && pos >= 12) I.taiko(c, o, t, 0.2 + (pos - 12) * 0.07, rv, 150);
        // 금관: 4마디부터 마디 첫 박에 화음 강타
        if (sec >= 4 && pos == 0) I.brass(c, o, t, F(tones(ch, 0)), sd * 7, 0.045, rv);
        // 합창 + 금관 주선율 (8~15마디)
        if (sec >= 8 && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.05, rv);
        if (sec >= 8) {
          var r = seeded(4100 + sec * 31), hits = [0, 6, 8, 12];
          for (var i = 0; i < hits.length; i++) {
            var on = i == 0 || r() < 0.55, nr = r();
            if (pos == hits[i] && on) I.brass(c, o, t, [midi(tones(ch, 12)[Math.floor(nr * 3)])], sd * (i == 0 ? 5 : 3), 0.05, rv);
          }
        }
        // 4마디마다 역방향 심벌로 다음 마디로 몰아감
        if (sec % 4 == 3 && pos == 8) I.riser(c, o, t, sd * 8, 0.07, rv);
      }
    },
    //메인: E장조 73bpm, 장엄하게 부풀어 오르는 현악 + 합창 + 느린 금관 주제 + 반짝이는 종
    menu: {
      bpm: 73, vol: 0.5, tone: 7000,
      chords: [[52, 'M'], [47, 'M'], [49, 'm'], [45, 'M'], [52, 'M'], [47, 'M'], [45, 'M'], [47, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec];
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0).concat([ch[0] + 12])), sd * 16, 0.035, rv, 2400);
        if (pos == 0) I.cbass(c, o, t, midi(ch[0] - 24), sd * 15, 0.12);
        if (pos == 0 && bar >= 2) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.04, rv);
        if (pos == 0 && sec % 2 == 0) I.taiko(c, o, t, 0.3, rv, 80);
        if (pos % 2 == 0) I.bell(c, o, t, midi(tones(ch, 24)[(pos >> 1) % 3]), 0.025, rv);
        if (bar >= 4) {   //느린 금관 주제
          var r = seeded(700 + sec * 23), hits = [0, 8];
          for (var i = 0; i < hits.length; i++) { var nr = r(); if (pos == hits[i]) I.brass(c, o, t, [midi(tones(ch, 12)[Math.floor(nr * 3)])], sd * 7, 0.04, rv); }
        }
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 8, 0.04, rv);
      }
    },
    //인트로: E♭단조 146bpm, 영화 예고편처럼 맥박치는 스피카토 + 북 + 부풀어 오르는 금관/합창
    intro: {
      bpm: 146, vol: 0.5, tone: 5500,
      chords: [[51, 'm'], [51, 'm'], [47, 'M'], [47, 'M'], [54, 'M'], [54, 'M'], [49, 'M'], [49, 'M'],
               [51, 'm'], [51, 'm'], [47, 'M'], [47, 'M'], [44, 'm'], [44, 'm'], [46, 'M'], [46, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 16, ch = this.chords[sec], r0 = ch[0] - 12;
        if (pos % 2 == 0) I.spic(c, o, t, midi(r0 + (pos % 8 == 6 ? 7 : 0)), sd * 1.4, 0.09, null);
        if (pos == 0 && sec % 2 == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 32, 0.035, rv, 1800);
        if (pos == 0 && sec % 2 == 0) I.cbass(c, o, t, midi(r0 - 12), sd * 30, 0.13);
        if (pos == 0 && sec % 2 == 0 && sec >= 4) I.taiko(c, o, t, 0.5, rv, 85);
        if (pos == 8 && sec >= 8) I.taiko(c, o, t, 0.3, rv, 110);
        if (pos == 0 && sec >= 8 && sec % 2 == 0) { I.brass(c, o, t, F(tones(ch, 0)), sd * 30, 0.035, rv); I.choir(c, o, t, F(tones(ch, 12)), sd * 32, 0.04, rv); }
        if (sec % 8 == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.06, rv);
      }
    },
    //엔딩: B♭장조 56bpm(원곡 113의 반), 희망찬 현악 + 호른 선율 + 종, 잔잔한 북
    end: {
      bpm: 56, vol: 0.5, tone: 6500,
      chords: [[46, 'M'], [41, 'M'], [43, 'm'], [39, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, ch = this.chords[bar % 4];
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 12)), sd * 16, 0.035, rv, 2600);
        if (pos == 0) I.cbass(c, o, t, midi(ch[0] - 12), sd * 15, 0.11);
        if (pos % 4 == 2) I.bell(c, o, t, midi(tones(ch, 24)[(pos >> 2) % 3]), 0.03, rv);
        if (pos == 0 && bar % 2 == 0) I.taiko(c, o, t, 0.18, rv, 75);
        if (bar % 8 >= 2) {
          var r = seeded(300 + (bar % 4) * 29), hits = [0, 6, 10];
          for (var i = 0; i < hits.length; i++) { var on = i == 0 || r() < 0.6, nr = r(); if (pos == hits[i] && on) I.brass(c, o, t, [midi(tones(ch, 12)[Math.floor(nr * 3)])], sd * 5, 0.035, rv); }
        }
        if (bar % 8 >= 4 && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.03, rv);
      }
    }
  };

  // ---------- 재생기 (Audio 요소와 같은 사용법) ----------
  //곡 출력 체인: 악기 -> 곡 음량 -> 전용 압축기(겹쳐도 안 찢어지게) -> 고음 정리 -> 페이드 -> 음악 출구
  function buildChain(c, song, out, rev) {
    var mix = c.createGain(); mix.gain.value = song.vol;
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.012; comp.release.value = 0.25;
    var tone = lp(c, song.tone || 6000, 0.5);
    var fade = c.createGain(); fade.gain.value = 0.0001;
    mix.connect(comp); comp.connect(tone); tone.connect(fade); fade.connect(out);
    var rs = c.createGain(); rs.gain.value = 0.55; rs.connect(rev || mix);
    return { mix: mix, fade: fade, rev: rs };
  }
  function Track(name, opts) {
    this._synth = true; this.name = name; this.song = SONGS[name] || SONGS.menu;
    this._vol = opts && opts.volume != null ? opts.volume : 0.85;
    this.paused = true; this._step = 0; this._next = 0; this._timer = null; this._g = null;
  }
  Track.prototype._build = function () {
    if (this._g) return true;
    var E = window.GDAudio && GDAudio._engine(); if (!E) return false;
    this._c = E.ctx;
    var ch = buildChain(this._c, this.song, E.out, E.rev);
    this._mix = ch.mix; this._g = ch.fade; this._rv = ch.rev;
    return true;
  };
  Track.prototype._tick = function () {
    var c = this._c; if (!c) return;
    if (c.state !== 'running') { this._next = 0; return; }           // 소리가 막혀 있는 동안은 쌓아두지 않음
    var sd = 60 / this.song.bpm / 4, now = c.currentTime;
    if (this._next < now) this._next = now + 0.06;
    while (this._next < now + 0.2) {
      try { this.song.step(c, this._mix, this._rv, this._next, this._step, sd); } catch (e) {}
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
    this._stopped = false;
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
    },
    //(점검용) 곡을 소리 없이 미리 연주해 보고 최대 음량/평균 음량을 잼: 음 깨짐(1 이상) 확인
    _render: function (name, seconds) {
      var song = SONGS[name], sr = 22050, len = Math.floor(sr * seconds);
      var oc = new OfflineAudioContext(1, len, sr);
      var conv = oc.createConvolver(), ib = oc.createBuffer(2, sr * 2, sr);
      for (var ch = 0; ch < 2; ch++) { var d = ib.getChannelData(ch); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
      conv.buffer = ib; var wet = oc.createGain(); wet.gain.value = 0.22; conv.connect(wet); wet.connect(oc.destination);
      var chn = buildChain(oc, song, oc.destination, conv); chn.fade.gain.value = 0.8;
      var sd = 60 / song.bpm / 4, steps = Math.floor(seconds / sd);
      for (var s = 0; s < steps; s++) song.step(oc, chn.mix, chn.rev, s * sd + 0.05, s, sd);
      return oc.startRendering().then(function (buf) {
        var d = buf.getChannelData(0), pk = 0, sum = 0, clip = 0;
        for (var i = 0; i < d.length; i++) { var a = Math.abs(d[i]); if (a > pk) pk = a; sum += a * a; if (a >= 0.99) clip++; }
        return { song: name, peak: +pk.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(3), clippedSamples: clip };
      });
    }
  };
  return api;
})();
