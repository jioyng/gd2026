// ===== 건닷지 2027 : 자체 작곡 배경음악 (코드로 실시간 연주) =====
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

  // ---------- 악기 (자바스크립트로 직접 소리 파형을 계산) ----------
  //(빠르고 깨끗하게) 브라우저 오디오 노드를 음마다 만들면 휴대폰이 버거워 소리가 깨지고 녹음도 느렸음.
  //이제 각 음을 "울리는 동안만" 직접 계산해 버퍼에 더함. 톱니파는 polyBLEP 로 계산해 고음이 찢어지는(앨리어싱) 소리도 없앰.
  function cents(f, c) { return f * Math.pow(2, c / 1200); }
  function blep(t, dt) {
    if (t < dt) { t /= dt; return t + t - t * t - 1; }
    if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
    return 0;
  }
  //음 하나 그리기: p = { t, dur, att, rel, v, exp(지수 감쇠), oscs:[{f, w:'saw'|'sine', a, f1(끝 주파수), tau}], noise,
  //                    filt:'lp'|'hp'|'bp2', cut(time)->Hz, q, pan, rev }
  function note(c, p) {
    var sr = c.sr, s0 = Math.floor(p.t * sr), total = p.dur + (p.rel || 0);
    var n = Math.min(Math.floor(total * sr), c.n - s0); if (n <= 0 || s0 < 0) return;
    var ph = [], k, i;
    for (k = 0; k < p.oscs.length; k++) ph.push(Math.random());
    var low = 0, band = 0, low2 = 0, band2 = 0, nseed = 12345 + s0;
    var q = 1 / (p.q || 0.7), gl = Math.cos((p.pan || 0) * 0.5 * Math.PI / 2 + Math.PI / 4), gr = Math.sin((p.pan || 0) * 0.5 * Math.PI / 2 + Math.PI / 4);
    var send = p.rev ? 0.55 : 0, L = c.L, R = c.R, VL = c.VL, VR = c.VR;
    var cutNow = p.cut ? p.cut(0) : 1800, fc = 2 * Math.sin(Math.PI * Math.min(cutNow, sr / 6) / sr);
    for (i = 0; i < n; i++) {
      var tt = i / sr, env;
      // 음량 모양
      if (p.exp) env = tt < p.att ? (tt / p.att) : Math.exp(-(tt - p.att) / (p.dur * 0.3));
      else if (tt < p.att) env = tt / p.att;
      else if (tt < p.dur) env = 1;
      else env = Math.max(0, 1 - (tt - p.dur) / (p.rel || 0.01));
      if (env < 0.0005 && tt > p.att) { if (p.exp || tt > p.dur) continue; }
      // 발진기 합
      var x = 0;
      for (k = 0; k < p.oscs.length; k++) {
        var o = p.oscs[k], f = o.f1 ? o.f1 + (o.f - o.f1) * Math.exp(-tt / o.tau) : o.f, dt = f / sr;
        var y = o.w == 'sine' ? Math.sin(2 * Math.PI * ph[k]) : (2 * ph[k] - 1 - blep(ph[k], dt));
        x += y * (o.a || 1);
        ph[k] += dt; if (ph[k] >= 1) ph[k] -= 1;
      }
      if (p.noise) { nseed = (nseed * 1103515245 + 12345) & 0x7fffffff; x += (nseed / 0x3fffffff - 1) * p.noise; }
      // 필터 (상태변수 필터, 16샘플마다 차단주파수 갱신)
      if (p.cut && (i & 15) == 0) fc = 2 * Math.sin(Math.PI * Math.min(p.cut(tt), sr / 6) / sr);
      var out;
      if (p.filt == 'bp2') {          // 합창: 두 모음 대역
        var f2 = 2 * Math.sin(Math.PI * 1150 / sr);
        low += fc * band; var hi = x - low - q * band; band += fc * hi;
        low2 += f2 * band2; var hi2 = x - low2 - 0.2 * band2; band2 += f2 * hi2;
        out = band * 0.6 + band2 * 0.5;
      } else if (p.filt) {
        low += fc * band; var h = x - low - q * band; band += fc * h;
        out = p.filt == 'hp' ? h : low;
      } else out = x;
      out *= env * p.v;
      L[s0 + i] += out * gl; R[s0 + i] += out * gr;
      if (send) { VL[s0 + i] += out * gl * send; VR[s0 + i] += out * gr * send; }
    }
  }
  var panSeq = 0;
  function nextPan() { panSeq++; return ((panSeq * 0.37) % 1) * 1.2 - 0.6; }
  var I = {
    //현악 합주: 두 줄을 살짝 어긋나게 맞춰 넓게, 천천히 부풀었다 사라짐
    strings: function (c, o, t, freqs, dur, v, rev, bright) {
      freqs.forEach(function (f) {
        note(c, { t: t, dur: dur, att: Math.min(0.5, dur * 0.3), rel: 0.7, v: v, oscs: [{ f: cents(f, -12) }, { f: cents(f, 12) }],
          filt: 'lp', cut: function () { return bright || 1700; }, q: 0.7, pan: nextPan(), rev: rev });
      });
    },
    //현악 스피카토: 짧게 끊어 치는 음
    spic: function (c, o, t, f, dur, v, rev) {
      note(c, { t: t, dur: dur, att: 0.006, rel: 0, exp: true, v: v, oscs: [{ f: cents(f, -7) }, { f: cents(f, 7) }],
        filt: 'lp', cut: function (tt) { return 700 + 1900 * Math.exp(-tt / (dur * 0.5)); }, q: 1.2, pan: nextPan() * 0.6, rev: rev });
    },
    //금관: 필터가 열리며 "빠앙"
    brass: function (c, o, t, freqs, dur, v, rev) {
      freqs.forEach(function (f) {
        note(c, { t: t, dur: dur, att: 0.07, rel: 0.35, v: v, oscs: [{ f: cents(f, -5) }, { f: cents(f, 6) }],
          filt: 'lp', cut: function (tt) { return tt < 0.18 ? 350 + 1850 * tt / 0.18 : Math.max(1300, 2200 - 900 * (tt - 0.18) / 0.6); }, q: 2, pan: nextPan() * 0.5, rev: rev });
      });
    },
    //타이코: 낮게 꺼지는 울림 + 가죽 치는 소리
    taiko: function (c, o, t, v, rev, f0) {
      f0 = f0 || 95;
      note(c, { t: t, dur: 0.75, att: 0.004, exp: true, v: v, oscs: [{ f: f0, f1: f0 * 0.45, tau: 0.12, w: 'sine' }], rev: rev });
      note(c, { t: t, dur: 0.1, att: 0.002, exp: true, v: v * 0.45, oscs: [{ f: f0 * 2.3, f1: f0 * 1.2, tau: 0.03, w: 'sine' }], rev: rev });   //가죽 치는 소리(잡음 대신 짧은 음)
    },
    //합창 "아—"
    choir: function (c, o, t, freqs, dur, v, rev) {
      freqs.forEach(function (f) {
        note(c, { t: t, dur: dur, att: Math.min(1, dur * 0.35), rel: 1.0, v: v * 2.2, oscs: [{ f: cents(f, -10) }, { f: cents(f, 10) }],
          filt: 'bp2', cut: function () { return 700; }, q: 4, pan: nextPan(), rev: rev });
      });
    },
    //(지직 소리 방지) 잡음 심벌 대신 점점 빨라지는 북 연타
    riser: function (c, o, t, dur, v, rev) {
      var n = 8; for (var i = 0; i < n; i++) I.tom(c, o, t + dur * (1 - Math.pow(1 - i / n, 1.6)), v * (1.5 + i * 0.5), rev, 160 + i * 12);
    },
    //킥(베이스 드럼): 단단하게 "쿵"
    kick: function (c, o, t, v) {
      note(c, { t: t, dur: 0.32, att: 0.002, exp: true, v: v, oscs: [{ f: 130, f1: 46, tau: 0.035, w: 'sine' }] });
      note(c, { t: t, dur: 0.02, att: 0.001, exp: true, v: v * 0.35, oscs: [{ f: 1800, f1: 600, tau: 0.006, w: 'sine' }] });   //때리는 순간 딱
    },
    //스네어: 음 위주 + 아주 짧은 고음 (잡음을 최소로)
    snare: function (c, o, t, v, rev) {
      note(c, { t: t, dur: 0.16, att: 0.002, exp: true, v: v, oscs: [{ f: 230, f1: 170, tau: 0.04, w: 'sine' }, { f: 330, f1: 260, tau: 0.04, w: 'sine', a: 0.6 }], rev: rev });
      note(c, { t: t, dur: 0.09, att: 0.001, exp: true, v: v * 0.35, oscs: [], noise: 1, filt: 'lp', cut: function () { return 5000; }, q: 0.7, rev: rev });
    },
    //탐(북): 필인용
    tom: function (c, o, t, v, rev, f0) {
      note(c, { t: t, dur: 0.3, att: 0.002, exp: true, v: v, oscs: [{ f: f0 || 150, f1: (f0 || 150) * 0.6, tau: 0.08, w: 'sine' }], rev: rev });
    },
    //콘트라베이스
    cbass: function (c, o, t, f, dur, v) {
      note(c, { t: t, dur: dur, att: 0.04, rel: 0.25, v: v, oscs: [{ f: cents(f, -6) }, { f: cents(f, 6) }, { f: f / 2, w: 'sine', a: 0.6 }],
        filt: 'lp', cut: function () { return 420; }, q: 1 });
    },
    //낮게 깔리는 드론
    drone: function (c, o, t, f, dur, v) {
      note(c, { t: t, dur: dur, att: 1.5, rel: 1.2, v: v, oscs: [{ f: cents(f, -8) }, { f: cents(f, 8) }], filt: 'lp', cut: function () { return 240; }, q: 2 });
    },
    //종
    bell: function (c, o, t, f, v, rev) {
      [[1, 1], [2.76, 0.3], [5.4, 0.1]].forEach(function (p) {
        note(c, { t: t, dur: 1.4 / p[0] + 0.2, att: 0.003, exp: true, v: v * p[1], oscs: [{ f: f * p[0], w: 'sine' }], pan: nextPan() * 0.8, rev: rev });
      });
    }
  };

  // 코드(화음)
  var Q = { m: [0, 3, 7], M: [0, 4, 7] };
  function tones(ch, oct) { return Q[ch[1]].map(function (i) { return ch[0] + i + (oct || 0); }); }
  function F(arr) { return arr.map(midi); }

  // ---------- 곡 ----------
  var SONGS = {
    //전투: C단조 160bpm, 박진감 있게 몰아침. 매 박 킥 + 2·4박 스네어 + 16분음표 현악 + 엇박 금관 + 합창
    //16마디: 도입(현악+킥) 4 -> 전체 4 -> 주선율 6 -> 몰아치기 2
    battle: {
      bpm: 160, vol: 0.5, tone: 5000,
      chords: [[48, 'm'], [48, 'm'], [44, 'M'], [46, 'M'], [41, 'm'], [44, 'M'], [43, 'M'], [43, 'M'],
               [48, 'm'], [44, 'M'], [46, 'M'], [43, 'M'], [41, 'm'], [43, 'M'], [44, 'M'], [43, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 16, ch = this.chords[sec], r0 = ch[0] - 12;
        var full = sec >= 4, drive = sec >= 14;
        // 드럼: 매 박 킥(도입부도), 2·4박 스네어, 엇박 킥 추가로 몰아침
        if (pos % 4 == 0) I.kick(c, o, t, 0.9);
        if (full && (pos == 7 || pos == 10)) I.kick(c, o, t, 0.6);
        if (full && (pos == 4 || pos == 12)) I.snare(c, o, t, 0.5, rv);
        if (drive && pos % 2 == 1) I.snare(c, o, t, 0.12 + pos * 0.012, rv);
        if (sec % 4 == 3 && pos >= 12) I.tom(c, o, t, 0.45, rv, 110 + (pos - 12) * 25);
        if (pos == 0 && sec % 2 == 0) I.taiko(c, o, t, 0.5, rv, 70);
        // 16분음표 현악 스피카토: 근음-옥타브-5도로 쉬지 않고 질주 (박마다 강세)
        var pat = [0, 12, 7, 12, 0, 12, 10, 12, 0, 12, 7, 12, 3, 12, 7, 12];
        I.spic(c, o, t, midi(r0 + pat[pos]), sd * 1.1, pos % 4 == 0 ? 0.12 : 0.08, null);
        // 베이스: 8분음표로 펌핑
        if (pos % 2 == 0) I.cbass(c, o, t, midi(r0 - 12), sd * 1.6, pos % 4 == 0 ? 0.2 : 0.14);
        // 현악 합주
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.03, rv, 1700);
        // 금관: 엇박 강타 (1, 2.5박의 엇박, 4박)
        if (full && (pos == 0 || pos == 6 || pos == 12)) I.brass(c, o, t, F(tones(ch, 0)), sd * (pos == 12 ? 4 : 3), 0.045, rv);
        // 주선율: 금관 + 합창 (8~13마디)
        if (sec >= 8 && sec < 14) {
          if (pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.05, rv);
          var r = seeded(5100 + sec * 37), hits = [0, 3, 6, 8, 11, 14];
          for (var i = 0; i < hits.length; i++) {
            var on = i == 0 || r() < 0.6, nr = r();
            if (pos == hits[i] && on) I.brass(c, o, t, [midi(tones(ch, 12)[Math.floor(nr * 3)] + (nr > 0.8 ? 12 : 0))], sd * 2.6, 0.055, rv);
          }
        }
        // 4마디마다 끝에서 북 연타로 몰아감
        if (sec % 4 == 3 && pos == 8) I.riser(c, o, t, sd * 4, 0.12, rv);
      }
    },
    //메인: E장조 150bpm, 빠르고 신나고 웅장하게 (영웅 테마). 매 박 킥 + 2·4박 스네어 + 16분 현악 질주 + 금관 주제 + 합창
    //8마디: 1~2 질주 시작(현악+킥) / 3~6 금관 영웅 주제 + 합창 / 7~8 몰아치기
    menu: {
      bpm: 150, vol: 0.5, tone: 7000,
      chords: [[52, 'M'], [47, 'M'], [49, 'm'], [45, 'M'], [52, 'M'], [47, 'M'], [45, 'M'], [47, 'M']],   // E B C#m A E B A B
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r0 = ch[0] - 12;
        var full = sec >= 2, drive = sec >= 6;
        // 드럼: 매 박 킥, 2·4박 스네어, 엇박 킥, 마지막엔 스네어 연타
        if (pos % 4 == 0) I.kick(c, o, t, 0.9);
        if (full && (pos == 6 || pos == 14)) I.kick(c, o, t, 0.55);
        if (pos == 4 || pos == 12) I.snare(c, o, t, full ? 0.5 : 0.3, rv);
        if (drive && sec == 7 && pos >= 8) I.snare(c, o, t, 0.18 + (pos - 8) * 0.05, rv);
        if (pos == 0 && sec % 2 == 0) I.taiko(c, o, t, 0.55, rv, 75);
        // 16분음표 현악 질주 (밝은 장조 음형)
        var pat = [0, 12, 7, 12, 4, 12, 7, 12, 0, 12, 7, 12, 4, 16, 7, 12];
        I.spic(c, o, t, midi(r0 + pat[pos]), sd * 1.1, pos % 4 == 0 ? 0.11 : 0.075, null);
        // 베이스 8분 펌핑 + 현악 합주
        if (pos % 2 == 0) I.cbass(c, o, t, midi(r0 - 12), sd * 1.6, pos % 4 == 0 ? 0.2 : 0.14);
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0).concat([ch[0] + 12])), sd * 16, 0.03, rv, 2600);
        // 금관 영웅 주제 (3~6마디): 정해진 리듬의 힘찬 선율 + 화음 강타
        if (full && !drive) {
          var mel = { 0: 7, 3: 4, 6: 7, 8: 12, 11: 11, 12: 7 };   //화음 위에서 위로 뻗는 모양
          if (mel[pos] != null) I.brass(c, o, t, [midi(ch[0] + 12 + mel[pos] + (bar % 16 >= 8 ? 12 : 0))], sd * (pos == 8 ? 3 : 2.6), 0.055, rv);
          if (pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.05, rv);
        }
        // 몰아치기 (7~8마디): 금관 화음 엇박 강타
        if (drive && (pos == 0 || pos == 3 || pos == 6 || pos == 10 || pos == 12)) I.brass(c, o, t, F(tones(ch, 0)), sd * 2.4, 0.05, rv);
        // 반짝이는 종 (위에서)
        if (pos % 4 == 2) I.bell(c, o, t, midi(tones(ch, 36)[(pos >> 2) % 3]), 0.02, rv);
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 4, 0.12, rv);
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
        if (sec >= 4 && pos % 4 == 0) I.kick(c, o, t, 0.7);   //맥박에 킥을 더해 긴박하게
        if (sec >= 8 && (pos == 4 || pos == 12)) I.snare(c, o, t, 0.35, rv);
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
    },
    //최종 보스: D단조 172bpm, 어둡고 육중하게. 매 박 킥 + 큰북(타이코), 반음 섞인 불길한 16분 현악,
    //낮은 금관 강타, 처음부터 합창(공포감), 끝 두 마디는 몰아치기. 8마디 반복
    final: {
      bpm: 172, vol: 0.52, tone: 4800,
      chords: [[50, 'm'], [50, 'm'], [46, 'M'], [45, 'M'], [50, 'm'], [43, 'm'], [46, 'M'], [45, 'M']],   // Dm Dm Bb A Dm Gm Bb A
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r0 = ch[0] - 12;
        var drive = sec >= 6;
        if (pos % 4 == 0) I.kick(c, o, t, 0.95);
        if (pos == 3 || pos == 10) I.kick(c, o, t, 0.6);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.5, rv);
        if (pos == 0 || pos == 8) I.taiko(c, o, t, 0.6, rv, 62);
        if (drive && pos % 2 == 1) I.tom(c, o, t, 0.25 + pos * 0.015, rv, 90 + pos * 6);
        // 불길한 16분 현악: 근음-반음 위-근음-5도 (반음이 섞여 긴장감)
        var pat = [0, 1, 0, 7, 0, 1, 0, 6, 0, 1, 0, 7, 12, 11, 7, 6];
        I.spic(c, o, t, midi(r0 + pat[pos]), sd * 1.1, pos % 4 == 0 ? 0.12 : 0.085, null);
        if (pos % 2 == 0) I.cbass(c, o, t, midi(r0 - 12), sd * 1.7, pos % 4 == 0 ? 0.22 : 0.15);
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.032, rv, 1500);
        if (pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.055, rv);
        // 낮은 금관: 1박, 2.5박, 4박 강타 (몰아치기에선 8분마다)
        if ((!drive && (pos == 0 || pos == 6 || pos == 12)) || (drive && pos % 2 == 0)) I.brass(c, o, t, F(tones(ch, -12)), sd * (drive ? 1.8 : 3), 0.05, rv);
        // 높은 금관 주제 (3~6마디): 하강하는 불길한 선율
        if (sec >= 2 && sec < 6) {
          var mel = { 0: 12, 4: 10, 8: 8, 10: 7, 12: 5 };
          if (mel[pos] != null) I.brass(c, o, t, [midi(ch[0] + 12 + mel[pos] - 5)], sd * 3, 0.05, rv);
        }
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 8, 0.14, rv);
      }
    },
    //스테이지 02 공업 지구: 148bpm, 저음 기계 펄스와 금속 타격음, 경고등처럼 반복되는 고음
    factory: {
      bpm: 148, vol: 0.5, tone: 6200,
      chords: [[38, 'm'], [38, 'm'], [41, 'M'], [39, 'm'], [38, 'm'], [45, 'M'], [41, 'M'], [39, 'm']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0];
        var alarm = [0, 1, 7, 6, 0, 1, 10, 7, 0, 1, 7, 6, 12, 11, 7, 3];
        if (pos % 4 == 0) I.kick(c, o, t, 0.84);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.35, rv);
        if (pos == 2 || pos == 10) I.tom(c, o, t, 0.3, rv, pos == 2 ? 78 : 96);
        if (pos % 2 == 0) I.cbass(c, o, t, midi(root - 12), sd * 1.4, pos % 4 == 0 ? 0.23 : 0.16);
        I.spic(c, o, t, midi(root + alarm[pos]), sd * 1.1, pos % 4 == 0 ? 0.1 : 0.065, null);
        //금속 파이프가 부딪히는 듯한 높은 단음과 저음 기계음을 교차
        if (pos == 6 || pos == 14) I.bell(c, o, t, midi(root + 24 + (sec % 2 ? 1 : 0)), 0.035, rv);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 12, 0.04);
        if (sec >= 2 && (pos == 0 || pos == 8)) I.brass(c, o, t, F(tones(ch, -12)), sd * 2.5, 0.045, rv);
        if (sec >= 6 && pos % 2 == 1) I.tom(c, o, t, 0.16, rv, 110 + pos * 3);
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 4, 0.1, rv, 130);
      }
    },
    // ===== 스토리 데모 곡 (스테이지 사이 이야기 장면마다 다른 곡) =====
    //데모 1 사라진 사람들: A단조 132bpm. 텅 빈 도시의 불안 - 쉬지 않는 16분 스피카토, 차가운 종, 4박 킥, 후반 스네어와 금관
    d1: {
      bpm: 132, vol: 0.5, tone: 5600,
      chords: [[45, 'm'], [45, 'm'], [41, 'M'], [43, 'M'], [45, 'm'], [40, 'm'], [41, 'M'], [40, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        var pat = [0, 12, 7, 12, 0, 12, 7, 15];
        I.spic(c, o, t, midi(r + pat[pos % 8] + (ch[1] == 'M' && pat[pos % 8] == 15 ? 1 : 0) - 12), sd * 0.9, pos % 4 == 0 ? 0.08 : 0.045, null);
        if (pos % 4 == 0) I.kick(c, o, t, 0.7);
        if (pos == 0) { I.drone(c, o, t, midi(r - 24), sd * 16, 0.05); I.cbass(c, o, t, midi(r - 12), sd * 14, 0.15); }
        if (pos % 8 == 6) I.bell(c, o, t, midi(r + 24 + (pos == 14 ? 7 : 0)), 0.018, rv);
        if (sec >= 4 && (pos == 4 || pos == 12)) I.snare(c, o, t, 0.3, rv);
        if (sec >= 4 && pos == 0) I.brass(c, o, t, F(tones(ch, 0)), sd * 12, 0.04, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.09, rv);
      }
    },
    //데모 2 하나의 목소리: F#단조 140bpm. 신호 추적 - 달리는 8분 저음, 날카로운 종 아르페지오, 킥+스네어, 톰 필인
    d2: {
      bpm: 140, vol: 0.5, tone: 6000,
      chords: [[42, 'm'], [42, 'm'], [38, 'M'], [38, 'M'], [40, 'M'], [40, 'M'], [37, 'M'], [37, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        if (pos % 2 == 0) I.cbass(c, o, t, midi(r - 12 + (pos == 14 ? 7 : 0)), sd * 1.5, pos % 8 == 0 ? 0.18 : 0.11);
        if (pos % 4 == 0) I.kick(c, o, t, 0.8);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.34, rv);
        var arp = [0, 7, 12, 15, 19, 15, 12, 7];
        I.bell(c, o, t, midi(r + 24 + arp[pos % 8] + (ch[1] == 'M' && arp[pos % 8] % 12 == 3 ? 1 : 0)), pos % 2 ? 0.008 : 0.013, rv);
        if (pos == 0 && sec % 2 == 0) I.strings(c, o, t, F(tones(ch, 12)), sd * 32, 0.028, rv, 2400);
        if (sec % 2 == 1 && pos >= 12) I.tom(c, o, t, 0.25, rv, 80 + (pos - 12) * 15);
        if (sec >= 4 && pos == 0) I.brass(c, o, t, F(tones(ch, 0)), sd * 6, 0.045, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.1, rv);
      }
    },
    //데모 3 크레이들 폴: C단조 150bpm. 진실 - 폭주하는 16분 현악, 거대한 합창·금관, 한 마디 걸러 타이코 장단
    d3: {
      bpm: 150, vol: 0.5, tone: 5600,
      chords: [[36, 'm'], [36, 'm'], [32, 'M'], [32, 'M'], [29, 'm'], [31, 'M'], [36, 'm'], [31, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        I.spic(c, o, t, midi(r + (pos % 4 == 3 ? 7 : 0)), sd * 0.9, pos % 4 == 0 ? 0.09 : 0.05, null);
        if (pos == 0 || pos == 10) I.taiko(c, o, t, pos == 0 ? 0.6 : 0.35, rv, 60);
        if (pos % 4 == 0) I.kick(c, o, t, 0.75);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.32, rv);
        if (pos == 0) { I.cbass(c, o, t, midi(r - 12), sd * 14, 0.16); I.choir(c, o, t, F(tones(ch, 24)), sd * 16, 0.045, rv); }
        if (pos == 0 || pos == 6) I.brass(c, o, t, F(tones(ch, 12)), sd * (pos == 0 ? 5 : 8), sec >= 4 ? 0.055 : 0.04, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.12, rv);
      }
    },
    //데모 4 거꾸로 흐르는 시간: D단조 138bpm. 시간 왜곡 - 거꾸로 내려오는 16분 종, 어긋난 화음, 엇박 톰, 빨려 드는 상승음
    d4: {
      bpm: 138, vol: 0.5, tone: 5800,
      chords: [[38, 'm'], [40, 'M'], [42, 'M'], [44, 'M'], [38, 'm'], [36, 'M'], [34, 'M'], [37, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        I.bell(c, o, t, midi(r + 36 - pos), pos % 4 == 0 ? 0.016 : 0.009, rv);
        if (pos % 4 == 0) I.kick(c, o, t, 0.7);
        if (pos == 3 || pos == 7 || pos == 14) I.tom(c, o, t, 0.28, rv, 90);
        if (pos == 12) I.snare(c, o, t, 0.34, rv);
        if (pos % 2 == 0) I.cbass(c, o, t, midi(r - 12), sd * 1.5, pos % 8 == 0 ? 0.16 : 0.09);
        if (pos == 0) { I.strings(c, o, t, F(tones(ch, 12)), sd * 16, 0.03, rv, 2200); I.drone(c, o, t, midi(38 - 24), sd * 16, 0.05); }
        if (sec >= 4 && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.035, rv);
        if (sec % 4 == 3 && pos == 0) I.riser(c, o, t, sd * 16, 0.1, rv);
      }
    },
    //데모 5 씨앗을 지키는 자: E 프리지안 132bpm. 고대의 숲과 섬뜩한 계획 - 몰아치는 부족 북 장단, 낮은 합창, 스피카토
    d5: {
      bpm: 132, vol: 0.5, tone: 5400,
      chords: [[40, 'm'], [41, 'M'], [40, 'm'], [38, 'M'], [40, 'm'], [41, 'M'], [36, 'M'], [35, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        if (pos == 0 || pos == 3 || pos == 6 || pos == 10 || pos == 12) I.taiko(c, o, t, pos == 0 ? 0.55 : 0.3, rv, pos == 0 ? 60 : 85);
        if (pos % 2 == 1) I.tom(c, o, t, 0.12, rv, 140);
        if (pos % 2 == 0) I.spic(c, o, t, midi(r + (pos % 8 == 6 ? 1 : 0)), sd * 1.2, 0.06, null);
        if (pos == 0) { I.drone(c, o, t, midi(28), sd * 16, 0.055); I.choir(c, o, t, F(tones(ch, 0)), sd * 16, 0.045, rv); I.cbass(c, o, t, midi(r - 12), sd * 14, 0.15); }
        if (sec >= 4 && (pos == 0 || pos == 8)) I.brass(c, o, t, F(tones(ch, 0)), sd * 6, 0.045, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.09, rv);
      }
    },
    //데모 6 갇힌 사람들: G단조 150bpm. 구조를 향해 질주 - 16분 스피카토, 강한 킥·스네어, 희망이 비치는 금관
    d6: {
      bpm: 150, vol: 0.5, tone: 6200,
      chords: [[43, 'm'], [43, 'm'], [39, 'M'], [39, 'M'], [46, 'M'], [46, 'M'], [41, 'M'], [41, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0] - (ch[0] > 44 ? 12 : 0);
        var pat = [0, 0, 12, 0, 7, 0, 12, 7];
        I.spic(c, o, t, midi(r + pat[pos % 8]), sd * 0.9, pos % 4 == 0 ? 0.085 : 0.05, null);
        if (pos % 4 == 0) I.kick(c, o, t, 0.8);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.36, rv);
        if (pos == 0) { I.cbass(c, o, t, midi(r - 12), sd * 14, 0.15); I.strings(c, o, t, F(tones(ch, 12)), sd * 16, 0.03, rv, 2600); }
        if (sec >= 2 && (pos == 0 || pos == 10)) I.brass(c, o, t, F(tones(ch, 0)), sd * (pos == 0 ? 8 : 5), sec >= 4 ? 0.055 : 0.04, rv);
        if (sec % 2 == 1 && pos >= 13) I.snare(c, o, t, 0.2, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.1, rv);
      }
    },
    //데모 7 분리: B♭단조 160bpm. 재앙 - 연타하는 타이코, 금관 찌르기, 합창, 스네어 롤
    d7: {
      bpm: 160, vol: 0.5, tone: 5800,
      chords: [[34, 'm'], [34, 'm'], [30, 'M'], [32, 'M'], [34, 'm'], [37, 'M'], [29, 'm'], [29, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        if (pos == 0 || pos == 3 || pos == 8 || pos == 11 || pos == 14) I.taiko(c, o, t, pos == 0 ? 0.6 : 0.35, rv, pos == 0 ? 55 : 75);
        if (pos % 4 == 0) I.kick(c, o, t, 0.8);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.4, rv);
        I.spic(c, o, t, midi(r + 12 + (pos % 8 == 6 ? 7 : 0)), sd * 0.9, pos % 2 ? 0.045 : 0.07, null);
        if (pos == 0) { I.drone(c, o, t, midi(r - 12), sd * 16, 0.06); I.choir(c, o, t, F(tones(ch, 24)), sd * 16, 0.045, rv); I.cbass(c, o, t, midi(r), sd * 14, 0.16); }
        if (pos == 0 || pos == 3 || pos == 6) I.brass(c, o, t, F(tones(ch, 12)), sd * 1.6, 0.06, rv);
        if (sec % 2 == 1 && pos >= 12) I.snare(c, o, t, 0.2 + (pos - 12) * 0.05, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.12, rv);
      }
    },
    //데모 8 어머니의 방: D단조 144bpm. 마지막 결전의 결의 - 영웅적인 금관 선율, 16분 현악, 킥·스네어·타이코
    d8: {
      bpm: 144, vol: 0.5, tone: 6200,
      chords: [[38, 'm'], [34, 'M'], [41, 'M'], [36, 'M'], [38, 'm'], [34, 'M'], [36, 'M'], [33, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        I.spic(c, o, t, midi(r + (pos % 8 == 6 ? 7 : 0)), sd * 0.9, pos % 4 == 0 ? 0.08 : 0.045, null);
        if (pos == 0) { I.cbass(c, o, t, midi(r - 12), sd * 14, 0.15); I.strings(c, o, t, F(tones(ch, 12)), sd * 16, 0.03, rv, 2600); }
        var mel = [[14, 8], [10, 8], [12, 8], [16, 8], [14, 4], [17, 4], [21, 8], [19, 6], [16, 2], [12, 8], [14, 16]];
        if (pos == 0 || pos == 8) { var m = mel[(bar * 2 + (pos >> 3)) % mel.length]; I.brass(c, o, t, [midi(38 + m[0])], sd * m[1] * 0.9, sec >= 4 ? 0.06 : 0.045, rv); }
        if (pos % 4 == 0) I.kick(c, o, t, 0.8);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.36, rv);
        if (pos == 0 || pos == 10) I.taiko(c, o, t, 0.4, rv, 70);
        if (sec >= 4 && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.045, rv);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.11, rv);
      }
    },
    //데모 9 에필로그 · 새벽: D장조 100bpm. 승리의 새벽 - 힘차게 뛰는 현악과 북, 반짝이는 종, 합창 (에필로그만 조금 여유 있게)
    d9: {
      bpm: 100, vol: 0.5, tone: 6800,
      chords: [[38, 'M'], [45, 'M'], [47, 'm'], [43, 'M'], [38, 'M'], [42, 'm'], [43, 'M'], [45, 'M']],
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], r = ch[0];
        if (pos == 0) { I.strings(c, o, t, F(tones(ch, 12)), sd * 16, 0.035, rv, 3000); I.cbass(c, o, t, midi(r - 12), sd * 14, 0.12); }
        if (pos % 2 == 0) I.spic(c, o, t, midi(r + (pos % 8 == 4 ? 7 : 0)), sd * 1.2, 0.045, null);
        var arp = [0, 4, 7, 12, 16, 12, 7, 4];
        if (pos % 2 == 0) { var a = arp[(pos >> 1) % 8]; I.bell(c, o, t, midi(r + 24 + a - (ch[1] == 'm' && a % 12 == 4 ? 1 : 0)), 0.012, rv); }
        if (pos == 0 || pos == 8) I.kick(c, o, t, 0.55);
        if (sec >= 2 && pos == 12) I.snare(c, o, t, 0.22, rv);
        if (sec >= 2 && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.035, rv);
        if (sec >= 4 && pos == 0) { I.brass(c, o, t, F(tones(ch, 0)), sd * 14, 0.035, rv); I.taiko(c, o, t, 0.3, rv, 70); }
      }
    },
    //스테이지 09 M.A.I 코어: C#단조 140bpm. 차갑게 반복되는 16분 기계 아르페지오(가끔 음이 튀는 글리치),
    //쉬지 않는 4박 킥과 낮게 깔린 드론, 후반엔 합창과 금관이 겹쳐 마지막 결전의 무게
    mai: {
      bpm: 140, vol: 0.5, tone: 6000,
      chords: [[37, 'm'], [37, 'm'], [33, 'M'], [35, 'M'], [37, 'm'], [40, 'M'], [42, 'm'], [44, 'M']],   // C#m C#m A B C#m E F#m G#
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos % 4 == 0) I.kick(c, o, t, 0.85);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.36, rv);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 16, 0.05);
        I.cbass(c, o, t, midi(root - 12 + (pos % 8 == 6 ? 7 : 0)), sd * 0.9, pos % 4 == 0 ? 0.2 : 0.11);
        var arp = [0, 12, 7, 3, 12, 7, 15, 7], gl = (bar * 7 + pos * 3) % 23 == 0;
        I.spic(c, o, t, midi(root + 12 + arp[pos % 8] + (ch[1] == 'M' && arp[pos % 8] % 12 == 3 ? 1 : 0) + (gl ? 13 : 0)), sd * 0.9, pos % 2 ? 0.05 : 0.08, null);
        if (pos % 8 == 2) I.bell(c, o, t, midi(root + 31), 0.018, rv);
        if (late && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.05, rv);
        if (sec >= 2 && (pos == 0 || pos == 10)) I.brass(c, o, t, F(tones(ch, -12)), sd * 4, late ? 0.06 : 0.04, rv);
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 8, 0.12, rv);
      }
    },
    //스테이지 08 궤도 낙하 구역: E단조 128bpm 반 박자 느낌. 텅 빈 우주의 넓은 패드와 종소리 같은 고음 아르페지오,
    //심장처럼 무겁게 뛰는 저음 + 점점 쌓이는 금관 - 지구로 떨어지는 콜로니의 장엄함과 긴박함
    orbit: {
      bpm: 128, vol: 0.5, tone: 6200,
      chords: [[40, 'm'], [36, 'M'], [43, 'M'], [38, 'M'], [40, 'm'], [45, 'm'], [36, 'M'], [42, 'M']],   // Em C G D Em Am C F#
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos == 0 || pos == 10) I.kick(c, o, t, 0.8);
        if (pos == 8) I.snare(c, o, t, 0.42, rv);
        if (late && pos % 4 == 2) I.tom(c, o, t, 0.16, rv, 120);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 16, 0.05);
        if (pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, late ? 0.055 : 0.04, rv);
        if (pos % 4 == 0 || pos == 6 || pos == 14) I.cbass(c, o, t, midi(root - 12), sd * 2, pos == 0 ? 0.24 : 0.15);
        var arp = [0, 7, 12, 15, 19, 15, 12, 7];
        if (pos % 2 == 0) I.bell(c, o, t, midi(root + 24 + arp[(pos / 2) % 8] - (ch[1] == 'M' && arp[(pos / 2) % 8] == 15 ? -1 : 0)), 0.022, rv);
        if (sec >= 2 && pos == 0) I.brass(c, o, t, F(tones(ch, -12)), sd * 8, late ? 0.06 : 0.04, rv);
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 8, 0.12, rv);
      }
    },
    //스테이지 07 생산 공장: D단조 152bpm. 쇠망치가 모루를 두드리는 듯한 금속 타격 + 컨베이어처럼 끊임없이 도는 16분 저음,
    //반음 부딪히는 경보 선율, 후반엔 금관과 합창이 겹쳐 거대한 기계가 깨어나는 압박감
    forge: {
      bpm: 152, vol: 0.5, tone: 5600,
      chords: [[38, 'm'], [38, 'm'], [34, 'M'], [36, 'M'], [38, 'm'], [41, 'M'], [39, 'M'], [37, 'M']],   // Dm Dm Bb C Dm F Eb C#
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos % 4 == 0) I.kick(c, o, t, 0.86);
        if (pos == 7 || pos == 15) I.kick(c, o, t, 0.45);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.38, rv);
        if (pos == 0 || pos == 6 || pos == 10) I.tom(c, o, t, 0.28, rv, pos == 0 ? 70 : 88);
        I.cbass(c, o, t, midi(root - 12 + (pos % 4 == 3 ? 12 : 0)), sd * 0.9, pos % 4 == 0 ? 0.22 : 0.13);   //컨베이어처럼 쉬지 않고 도는 저음
        var anvil = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0];
        if (anvil[pos]) I.bell(c, o, t, midi(root + 24 + (pos % 3 == 0 ? 1 : 0)), 0.03, rv);   //모루 두드리는 쇳소리
        var siren = [0, 1, 0, -1, 0, 1, 3, 1];
        if (pos % 2 == 0) I.spic(c, o, t, midi(root + 12 + siren[pos / 2]), sd * 1.3, pos % 4 == 0 ? 0.09 : 0.06, null);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 16, 0.045);
        if (late && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.045, rv);
        if (sec >= 2 && (pos == 0 || pos == 8)) I.brass(c, o, t, F(tones(ch, -12)), sd * 3, 0.05, rv);
        if (sec >= 6 && pos % 2 == 1) I.tom(c, o, t, 0.18, rv, 100 + pos * 3);
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 8, 0.12, rv);
      }
    },
    //스테이지 03 코어 통제 구역: C#단조 132bpm, 어둡고 무겁게. 낮은 드론 + 느린 타이코,
    //멀리서 울리는 경보 종소리, 반음으로 내려가는 불길한 현악, 후반엔 합창과 금관이 겹쳐 긴장 고조
    core: {
      bpm: 132, vol: 0.5, tone: 5000,
      chords: [[37, 'm'], [37, 'm'], [33, 'M'], [32, 'M'], [37, 'm'], [30, 'm'], [33, 'M'], [32, 'M']],   // C#m C#m A G# C#m F#m A G#
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos == 0 || pos == 10) I.kick(c, o, t, 0.9);
        if (pos == 6) I.kick(c, o, t, 0.55);
        if (pos == 0 || pos == 8) I.taiko(c, o, t, 0.55, rv, 58);
        if (pos == 12) I.snare(c, o, t, 0.4, rv);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 16, 0.05);
        if (pos % 4 == 0) I.cbass(c, o, t, midi(root - 12), sd * 3, pos == 0 ? 0.24 : 0.16);
        var fall = [12, 11, 10, 9, 7, 6, 5, 4];   //반음씩 내려가는 불길한 선율
        if (pos % 2 == 0) I.spic(c, o, t, midi(root + fall[pos / 2]), sd * 1.6, 0.07, null);
        if ((pos == 4 || pos == 12) && sec % 2 == 0) I.bell(c, o, t, midi(root + 26), 0.03, rv);   //경보 종소리
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.03, rv, 1300);
        if (late && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.05, rv);
        if (late && (pos == 0 || pos == 8)) I.brass(c, o, t, F(tones(ch, -12)), sd * 3, 0.05, rv);
        if (sec >= 6 && pos % 2 == 1) I.tom(c, o, t, 0.18, rv, 84 + pos * 4);
        if (sec == 7 && pos == 8) I.riser(c, o, t, sd * 8, 0.12, rv);
      }
    },
    //스테이지 05 진공 터널: 어둡고 섬뜩하게, 184bpm으로 빠르게. 저음 드론 + 16분 질주 킥 + 반음·트라이톤으로 부딪히는 불길한 현악/합창,
    //쉴 새 없는 저음 펄스, 터널 속 메아리 같은 낮은 종소리, 후반엔 금관이 겹쳐 압박
    tunnel: {
      bpm: 184, vol: 0.52, tone: 3600,
      chords: [[34, 'm'], [35, 'M'], [34, 'm'], [40, 'M'], [34, 'm'], [35, 'M'], [39, 'M'], [41, 'M']],   // Bbm B Bbm E Bbm B D C#
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos % 4 == 0 || pos == 10 || pos == 14) I.kick(c, o, t, 0.92);
        if (late && (pos == 3 || pos == 7)) I.kick(c, o, t, 0.5);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.42, rv);
        if (pos == 0 || pos == 8) I.taiko(c, o, t, 0.6, rv, 52);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 16, 0.07);
        I.cbass(c, o, t, midi(root - 12 + (pos % 8 == 6 ? 1 : 0)), sd * 0.8, pos % 4 == 0 ? 0.24 : 0.14);   //쉴 새 없는 저음 펄스 (가끔 반음 위로 꺾임)
        var creep = [0, 1, 0, 6, 0, 1, 0, 6, 0, 1, 3, 6, 7, 6, 3, 1];   //반음·트라이톤으로 기어오르는 불안한 선율
        if (pos % 2 == 0) I.spic(c, o, t, midi(root + 12 + creep[pos]), sd * 1.2, 0.06, null);
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.03, rv, 1000);
        if (pos == 0) I.choir(c, o, t, F(tones(ch, 0)), sd * 16, 0.045, rv);
        if (pos == 8 && sec % 2 == 0) I.bell(c, o, t, midi(root + 18), 0.035, rv);   //트라이톤 종소리
        if (late && (pos == 0 || pos == 6 || pos == 10)) I.brass(c, o, t, F(tones(ch, -12)), sd * 2, 0.05, rv);
        if (sec % 4 == 3 && pos >= 8) I.tom(c, o, t, 0.2 + (pos - 8) * 0.03, rv, 70 + (pos - 8) * 9);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.14, rv, 110);
      }
    },
    //스테이지 04 원시 지구: D단조 168bpm, 빠르고 박진감 있게. 쉴 새 없는 4박 킥 + 16분 분산화음,
    //옥타브로 튀는 베이스, 금관 엇박 찌르기, 타이코·탐 연타, 후반엔 영웅적인 금관 주제와 합창
    nature: {
      bpm: 168, vol: 0.52, tone: 7000,
      chords: [[38, 'm'], [46, 'M'], [48, 'M'], [45, 'm'], [38, 'm'], [43, 'm'], [46, 'M'], [45, 'M']],   // Dm Bb C Am Dm Gm Bb A
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos % 4 == 0) I.kick(c, o, t, 0.95);   //쉴 새 없는 4박 킥
        if (pos == 14 || (late && pos == 7)) I.kick(c, o, t, 0.6);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.5, rv);
        if (pos == 15 || pos == 9) I.snare(c, o, t, 0.14, rv);   //잔 스네어
        if (pos == 0 || (late && pos == 8)) I.taiko(c, o, t, 0.5, rv, 66);
        I.cbass(c, o, t, midi(root - 12 + (pos % 4 == 2 ? 12 : 0)), sd * 0.9, pos % 4 == 0 ? 0.24 : 0.15);   //옥타브로 튀는 베이스
        var third = ch[1] == 'm' ? 3 : 4, arp = [0, 7, 12, third + 12, 19, third + 12, 12, 7, 0, 7, 12, third + 12, 24, 19, 12, 7];
        I.spic(c, o, t, midi(root + 12 + arp[pos]), sd * 0.9, pos % 4 == 0 ? 0.075 : 0.05, rv);   //16분 분산화음
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.034, rv, 2600);
        if (pos == 0 || pos == 3 || pos == 6 || pos == 10) I.brass(c, o, t, F(tones(ch, -12)), sd * (pos == 10 ? 2 : 1.2), 0.04, rv);   //엇박 금관 찌르기
        if (late && pos == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.05, rv);
        if (late) {   //영웅적인 금관 주제
          var mel = { 0: 12, 3: 10, 6: 12, 8: 15, 11: 14, 12: 12, 14: 10 };
          if (mel[pos] != null) I.brass(c, o, t, [midi(root + 12 + mel[pos])], sd * (pos == 8 ? 3 : 2), 0.05, rv);
        }
        if ((pos == 2 || pos == 10) && sec % 2 == 1) I.bell(c, o, t, midi(root + 31), 0.02, rv);
        if (sec % 4 == 3 && pos >= 12) I.tom(c, o, t, 0.2 + (pos - 12) * 0.05, rv, 80 + (pos - 12) * 14);   //탐 연타 필인
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.12, rv, 140);
      }
    },
    //스테이지 06 수중 탱크: E단조 150bpm, 깊고 묵직하게. 물속에 울리는 소나(핑) 종소리, 출렁이는 저음 펄스,
    //넓게 퍼지는 현악·합창, 후반엔 금관 주제와 타이코가 몰아침 (고음을 깎아 물속처럼 먹먹하게)
    abyss: {
      bpm: 150, vol: 0.54, tone: 3000,
      chords: [[40, 'm'], [36, 'M'], [43, 'M'], [38, 'M'], [40, 'm'], [45, 'm'], [36, 'M'], [47, 'M']],   // Em C G D Em Am C B
      step: function (c, o, rv, t, s, sd) {
        var bar = Math.floor(s / 16), pos = s % 16, sec = bar % 8, ch = this.chords[sec], root = ch[0], late = sec >= 4;
        if (pos == 0 || pos == 6 || pos == 8 || (late && pos == 14)) I.kick(c, o, t, 0.95);
        if (pos == 4 || pos == 12) I.snare(c, o, t, 0.38, rv);
        if (pos == 0) I.drone(c, o, t, midi(root - 24), sd * 16, 0.08);
        var sw = [0, 0, 12, 0, 7, 0, 12, 7, 0, 0, 12, 0, 10, 7, 12, 3];   //출렁이는 저음 (물결처럼 오르내림)
        I.cbass(c, o, t, midi(root - 12 + sw[pos]), sd * 0.85, pos % 4 == 0 ? 0.24 : 0.13);
        if (pos == 0) I.strings(c, o, t, F(tones(ch, 0)), sd * 16, 0.036, rv, 1500);
        if (pos == 0 && sec % 2 == 0) I.choir(c, o, t, F(tones(ch, 12)), sd * 16, 0.04, rv);
        if (pos == 0 || pos == 10) I.bell(c, o, t, midi(root + 31), 0.03, rv);   //소나 핑
        var third = ch[1] == 'm' ? 3 : 4, arp = [0, 7, 12, 7, third + 12, 7, 12, 7];
        if (pos % 2 == 0) I.spic(c, o, t, midi(root + 12 + arp[pos / 2]), sd * 1.4, 0.05, rv);
        if (late && (pos == 0 || pos == 8)) I.taiko(c, o, t, 0.55, rv, 58);
        if (late) { var mel = { 0: 7, 4: 12, 8: 10, 10: 7, 12: 3 }; if (mel[pos] != null) I.brass(c, o, t, [midi(root + 12 + mel[pos])], sd * (pos == 4 ? 3 : 2), 0.05, rv); }
        if (sec % 4 == 3 && pos >= 12) I.tom(c, o, t, 0.2 + (pos - 12) * 0.05, rv, 70 + (pos - 12) * 12);
        if (sec == 7 && pos == 0) I.riser(c, o, t, sd * 16, 0.11, rv, 120);
      }
    }
  };

  // ---------- 재생기 (Audio 요소와 같은 사용법) ----------
  //(음 끊김 수정) 예전엔 악기 수십 개를 실시간으로 계산해 휴대폰이 따라가지 못해 소리가 깨졌음.
  //이제는 곡 한 바퀴를 처음에 한 번만 조용히 "녹음"(미리 연주)해 두고, 그 녹음을 반복 재생 -> 재생 부담 거의 없음.
  var LOOP_BARS = { battle: 16, menu: 16, intro: 16, end: 8, final: 8, factory: 8, core: 8, nature: 8, tunnel: 8, abyss: 8, forge: 8, orbit: 8, mai: 8, d1: 8, d2: 8, d3: 8, d4: 8, d5: 8, d6: 8, d7: 8, d8: 8, d9: 8 };
  var RENDER_RATE = 24000;   //음악 고음은 7kHz 아래로 정리하므로 충분
  //곡 출력 체인: 악기 -> 곡 음량 -> 전용 압축기(겹쳐도 안 찢어지게) -> 고음 정리 -> 출구
  function buildChain(c, song, out, rev) {
    var mix = c.createGain(); mix.gain.value = song.vol;
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.012; comp.release.value = 0.25;
    var tone = lp(c, song.tone || 6000, 0.5);
    var fade = c.createGain(); fade.gain.value = 1;
    mix.connect(comp); comp.connect(tone); tone.connect(fade); fade.connect(out);
    var rs = c.createGain(); rs.gain.value = 0.55; rs.connect(rev || mix);
    return { mix: mix, fade: fade, rev: rs };
  }
  function reverbBuf(c, sec) {
    var len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    return b;
  }
  //녹음해 둔 곡을 기기에 저장(IndexedDB): 다음부터는 바로 재생. 곡 내용이 바뀌면 자동으로 다시 녹음
  function songKey(name) {
    var s = SONGS[name], src = s.step.toString() + JSON.stringify(s.chords) + s.bpm + s.vol + s.tone + (LOOP_BARS[name] || 8) + RENDER_RATE + I.strings.toString().length + I.brass.toString().length + I.spic.toString().length + I.choir.toString().length, h = 0;
    for (var i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) | 0;
    return name + '@' + h;
  }
  function idb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('gdMusic', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('s'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function cacheGet(key) {
    return idb().then(function (db) { return new Promise(function (res) { var q = db.transaction('s').objectStore('s').get(key); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; });
  }
  function cachePut(key, buf) {
    try {
      var v = { sr: buf.sampleRate, ch: [] };
      for (var c = 0; c < buf.numberOfChannels; c++) { var d = buf.getChannelData(c), a = new Int16Array(d.length); for (var i = 0; i < d.length; i++) a[i] = Math.max(-1, Math.min(1, d[i])) * 32767; v.ch.push(a); }
      idb().then(function (db) { var tx = db.transaction('s', 'readwrite'), st = tx.objectStore('s'); st.put(v, key); }).catch(function () {});
    } catch (e) {}
  }
  function fromCache(v) {
    var b = new AudioBuffer({ length: v.ch[0].length, numberOfChannels: v.ch.length, sampleRate: v.sr });
    for (var c = 0; c < v.ch.length; c++) { var a = v.ch[c], d = b.getChannelData(c); for (var i = 0; i < a.length; i++) d[i] = a[i] / 32767; }
    return b;
  }
  //곡 한 바퀴를 미리 연주해 녹음 (끝에 남는 울림은 앞부분에 겹쳐 넣어 이음새 없이 반복되게)
  var rendered = {};
  function renderSong(name) {
    if (rendered[name]) return rendered[name];
    var key = songKey(name);
    rendered[name] = cacheGet(key).then(function (v) { return v ? fromCache(v) : renderNow(name).then(function (b) { cachePut(key, b); return b; }); });
    return rendered[name];
  }
  //잠깐 화면에 양보했다가 이어서 계산 (setTimeout 은 숨겨진 화면에서 1초씩 늦어지므로 MessageChannel 사용)
  var yq = [], ych = null;
  function yieldNext(fn) {
    if (!ych && window.MessageChannel) { ych = new MessageChannel(); ych.port1.onmessage = function () { var f = yq.shift(); if (f) f(); }; }
    if (ych) { yq.push(fn); ych.port2.postMessage(0); } else setTimeout(fn, 0);
  }
  function renderNow(name) {
    var song = SONGS[name], sd = 60 / song.bpm / 4, steps = (LOOP_BARS[name] || 8) * 16, sr = RENDER_RATE;
    var L = Math.round(steps * sd * sr), tail = Math.round(3 * sr), N = L + tail;
    var c = { sr: sr, n: N, L: new Float32Array(N), R: new Float32Array(N), VL: new Float32Array(N), VR: new Float32Array(N) };
    panSeq = 0; var T0 = performance.now(), T1 = 0;
    //1) 음 계산: 두 마디씩 나눠 계산하며 중간중간 화면에 양보(멈춤 없이)
    return new Promise(function (res) {
      var bar = 0, bars = steps / 16;
      (function chunk() {
        var end = Math.min(bars, bar + 2);
        for (; bar < end; bar++) for (var s = bar * 16; s < bar * 16 + 16; s++) song.step(c, c, true, s * sd + 0.001, s, sd);
        if (bar < bars) yieldNext(chunk); else res();
      })();
    }).then(function () {
      T1 = performance.now(); api._lastTimes = { notes: Math.round(T1 - T0) };
      //2) 공간감(잔향) + 압축 + 고음 정리를 한 번에
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;   //(아이폰 예전 버전 대비)
      var oc = new OAC(2, N, sr);
      function mk(a, b) { var x = oc.createBuffer(2, N, sr); x.getChannelData(0).set(a); x.getChannelData(1).set(b); return x; }
      var dry = oc.createBufferSource(); dry.buffer = mk(c.L, c.R);
      var snd = oc.createBufferSource(); snd.buffer = mk(c.VL, c.VR);
      var conv = oc.createConvolver(); conv.buffer = reverbBuf(oc, 2.4);
      var wet = oc.createGain(); wet.gain.value = 0.3;
      var mix = oc.createGain(); mix.gain.value = song.vol;
      var comp = oc.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.012; comp.release.value = 0.25;
      var tone = lp(oc, song.tone || 6000, 0.5);
      dry.connect(mix); snd.connect(conv); conv.connect(wet); wet.connect(mix);
      mix.connect(comp); comp.connect(tone); tone.connect(oc.destination);
      dry.start(0); snd.start(0);
      //(예전 사파리는 startRendering 이 결과를 돌려주지 않고 oncomplete 로 알려줌)
      return new Promise(function (res, rej) { oc.oncomplete = function (ev) { res(ev.renderedBuffer); }; var p = oc.startRendering(); if (p && p.then) p.then(res, rej); });
    }).then(function (buf) {
      if (api._lastTimes) api._lastTimes.fx = Math.round(performance.now() - T1);
      //3) 끝의 울림을 앞에 겹쳐 이음새 없이 반복 + 최대 음량을 0.75 로 맞춤(깨짐 없이 충분히 크게)
      var out = new AudioBuffer({ length: L, numberOfChannels: 2, sampleRate: sr }), pk = 0, ch, i;
      for (ch = 0; ch < 2; ch++) {
        var src = buf.getChannelData(ch), dst = out.getChannelData(ch);
        dst.set(src.subarray(0, L));
        for (i = 0; i < tail; i++) dst[i] += src[L + i];
        for (i = 0; i < L; i++) { var a = Math.abs(dst[i]); if (a > pk) pk = a; }
      }
      if (pk > 0) { var g = 0.65 / pk; for (ch = 0; ch < 2; ch++) { var d = out.getChannelData(ch); for (i = 0; i < L; i++) d[i] *= g; } }
      return out;
    });
  }
  function Track(name, opts) {
    this._synth = true; this.name = name; this.song = SONGS[name] || SONGS.menu;
    this._vol = opts && opts.volume != null ? opts.volume : 0.85;
    this.paused = true; this._g = null; this._src = null; this._buf = null; this._offset = 0;
    try { renderSong(this.name); } catch (e) {}   //화면이 열리자마자 미리 녹음 시작 (첫 재생이 늦지 않게)
  }
  Track.prototype._build = function () {
    if (this._g) return true;
    var E = window.GDAudio && GDAudio._engine(); if (!E) return false;
    this._c = E.ctx;
    this._g = this._c.createGain(); this._g.gain.value = 0.0001; this._g.connect(E.out);
    return true;
  };
  Track.prototype._startSource = function () {
    if (!this._buf || this.paused || this._src) return;
    var c = this._c, s = c.createBufferSource();
    s.buffer = this._buf; s.loop = true; s.connect(this._g);
    s.start(c.currentTime + 0.02, this._offset % this._buf.duration);
    this._src = s; this._startedAt = c.currentTime - this._offset;
    this._ramp(this._vol, 1.2);
  };
  Track.prototype._stopSource = function () {
    if (!this._src) return;
    var s = this._src; this._src = null;
    if (this._buf) this._offset = (this._c.currentTime - this._startedAt) % this._buf.duration;
    try { s.stop(this._c.currentTime + 0.3); } catch (e) {}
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
    if (this._c.state !== 'running') { var p = this._c.resume(); if (p && p.catch) p.catch(function () {}); }
    if (!this.paused) return Promise.resolve();
    this.paused = false;
    if (this._buf) { this._startSource(); return Promise.resolve(); }
    return renderSong(this.name).then(function (buf) { self._buf = buf; self._startSource(); }).catch(function () {});
  };
  Track.prototype.pause = function () {
    if (this.paused) return;
    this.paused = true;
    this._ramp(0.0001, 0.25);
    this._stopSource();
  };
  Track.prototype.fadeOut = function (sec, then) {
    var self = this;
    this._stopped = true;
    this._ramp(0.0001, sec || 0.8);
    setTimeout(function () { self.pause(); if (then) then(); }, (sec || 0.8) * 1000 + 50);
  };
  Object.defineProperty(Track.prototype, 'currentTime', {
    get: function () { return this._src ? (this._c.currentTime - this._startedAt) : this._offset; },
    set: function (v) {                                   //0 이면 처음부터
      this._offset = v || 0;
      if (this._src) { var s = this._src; this._src = null; try { s.stop(); } catch (e) {} this._startSource(); }
    }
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
    //곡을 미리 연주·녹음해 둠 (처음 틀 때 기다리지 않게)
    prepare: function (name) { try { if (SONGS[name]) renderSong(name); } catch (e) {} },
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
    _render: function (name) {
      return renderNow(name).then(function (buf) {
        //튀는 소리(지직) 찾기: 이웃 샘플끼리 갑자기 크게 바뀌는 곳 + 반복 이음새
        var jumps = 0, maxJump = 0, d0 = buf.getChannelData(0), where = [];
        for (var j = 1; j < d0.length; j++) { var dj = Math.abs(d0[j] - d0[j - 1]); if (dj > maxJump) maxJump = dj; if (dj > 0.25) { jumps++; if (where.length < 8) where.push(+(j / buf.sampleRate).toFixed(2)); } }
        var seam = Math.abs(d0[0] - d0[d0.length - 1]);
        var pk = 0, sum = 0, clip = 0, n = 0;
        for (var ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < d.length; i++) { var a = Math.abs(d[i]); if (a > pk) pk = a; sum += a * a; n++; if (a >= 0.99) clip++; } }
        return { song: name, seconds: +buf.duration.toFixed(1), peak: +pk.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(3), clippedSamples: clip, jumps: jumps, maxJump: +maxJump.toFixed(3), jumpAt: where, seam: +seam.toFixed(3) };
      });
    }
  };
  return api;
})();
