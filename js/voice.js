// ===== 건닷지 2027 : 대사 목소리 (기체 02 여성 + 상황 대사의 기체 01 남성) =====
// 휴대폰/브라우저에 들어 있는 자연스러운 한국어 여성 음성(안드로이드 Google 한국어, 아이폰 Yuna,
// Edge 의 SunHi/JiMin Natural, 크롬의 Google 한국의 등)을 골라 대사마다 높이/빠르기를 달리해 말함.
// 좋은 음성이 없는 기기(오래된 윈도우 기본 음성만 있는 경우)는 미리 만든 소리 파일(sound/f_*.wav)을 씀.
// 게임 코드는 기존 소리처럼 .play() / .currentTime 만 쓰면 됨.
window.GDVoice = (function () {
  var synth = window.speechSynthesis, best = null, bestScore = -99, bestM = null, bestMScore = -99;

  //자연스러운 여성 한국어 음성일수록 높은 점수
  function score(v) {
    if (!/^ko/i.test(v.lang)) return -99;
    var n = v.name, s = 0;
    if (/natural|neural|online|enhanced|premium|network/i.test(n)) s += 6;   //고품질(신경망/온라인) 음성 우선
    if (/sunhi|jimin|seohyeon|soonbok|yujin|yuna|sora|google/i.test(n)) s += 4;
    if (/x-ism|x-kob/i.test(n)) s += 3;                       //안드로이드 Google 여성 음성
    if (/x-koc|x-kod/i.test(n)) s -= 20;                      //안드로이드 Google 남성 음성 제외
    if (/injoon|bongjin|gookmin|hyunsu|male|minsu|jun/i.test(n) && !/female/i.test(n)) s -= 20;   //남성 음성 제외
    if (/heami/i.test(n)) s -= 4;                                //오래된 기본 음성(기계적) -> 파일 쓰는 편이 나음
    if (!v.localService) s += 1;
    return s;
  }
  //자연스러운 남성 한국어 음성 (기체 01 상황 대사용): Edge InJoon/안드로이드 Google 남성 음성 등
  function scoreM(v) {
    if (!/^ko/i.test(v.lang)) return -99;
    var n = v.name, s = -10;
    if (/injoon|bongjin|gookmin|hyunsu|minsu|x-koc|x-kod/i.test(n) || (/male/i.test(n) && !/female/i.test(n))) s = 4;
    if (s > 0 && /natural|neural|online|enhanced|premium|network/i.test(n)) s += 6;
    return s;
  }
  function pick() {
    if (!synth) return;
    var vs = synth.getVoices();
    best = null; bestScore = -99;
    for (var i = 0; i < vs.length; i++) { var sc = score(vs[i]); if (sc > bestScore) { bestScore = sc; best = vs[i]; } }
    bestM = null; bestMScore = -99;
    for (var j = 0; j < vs.length; j++) { var sm = scoreM(vs[j]); if (sm > bestMScore) { bestMScore = sm; bestM = vs[j]; } }
  }
  if (synth) { pick(); if (synth.addEventListener) synth.addEventListener('voiceschanged', pick); else synth.onvoiceschanged = pick; }
  //(아이폰 대비) iOS 는 사용자가 처음 터치할 때 한 번 말을 시켜야 이후 대사가 나옴 -> 첫 터치 때 소리 없는 짧은 말로 깨워 둠
  if (synth) {
    var wakeEvs = ['touchend', 'click', 'keydown'];
    var wake = function () {
      wakeEvs.forEach(function (t) { document.removeEventListener(t, wake, true); });
      try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'ko-KR'; synth.speak(u); } catch (e) {}
      try { if (!best) pick(); } catch (e) {}
    };
    wakeEvs.forEach(function (t) { document.addEventListener(t, wake, true); });
  }
  //(PC 보완) PC 브라우저의 음성(Edge Natural, 크롬 Google 한국의 등)은 같은 빠르기 값이라도 휴대폰보다 훨씬 빨리 말해
  //알아듣기 어려웠음 -> PC 에서는 빠르기를 크게 줄임 (휴대폰/태블릿은 그대로)
  var DESKTOP = !/android|iphone|ipad|ipod|mobile|silk|kindle/i.test(navigator.userAgent) &&
                !(navigator.maxTouchPoints > 1 && /mac/i.test(navigator.platform || ''));   //아이패드(데스크톱 모드) 제외
  //  (남성 관제 = 여성 플레이어일 때: PC 에서도 약간 빠르게)
  function adjRate(r, male) { return DESKTOP ? (r > 1 ? 1 + (r - 1) * (male ? 0.5 : 0.2) : r * 0.95) : r; }
  //(PC 보완) 음 높이도 너무 높이면 PC 음성은 기계음처럼 갈라짐 -> 높이기 폭을 절반으로
  function adjPitch(p) { return DESKTOP && p > 1 ? 1 + (p - 1) * 0.5 : p; }
  function usable(male) { return male ? !!(synth && bestM && bestMScore > 0) : !!(synth && best && bestScore > 0); }

  //대사 하나: 기존 소리(Sound)와 같은 사용법
  function Line(text, pitch, rate, fallback, male) {
    this.male = !!male; this.text = text; this.pitch = pitch; this.rate = rate; this.fb = fallback;
    this.busy = false; this.paused = true; this.volume = 1; this.lastEnd = 0;
  }
  Line.prototype.play = function () {
    if (!usable(this.male)) {
      //파일로 말할 때도: 방금 말한 대사(시작 후 약 4.5초 안)는 다시 말하지 않음
      if (!this.fb || Date.now() - (this.fbStart || 0) < 4500) return Promise.resolve();
      this.fbStart = Date.now();
      return this.fb.play();
    }
    if (this.busy) return Promise.resolve();          //말하는 중에 또 부르면 무시(매 프레임 호출 대비)
    if (Date.now() - this.lastEnd < 3000) return Promise.resolve();   //방금 끝난 대사를 곧바로 또 말하지 않음(같은 상황이 계속되어 두 번 말하던 문제)
    var self = this;
    this.busy = true; this.paused = false;
    try { synth.cancel(); } catch (e) {}              //다른 대사는 끊고 이 대사를
    var vv = this.male ? bestM : best;
    var done = function () { if (self.busy) self.lastEnd = Date.now(); self.busy = false; self.paused = true; };
    setTimeout(done, 6000);                           //혹시 끝 알림이 안 와도 풀어줌
    //감정(억양): 구절(! ? , ...)마다 나눠 말함 - 첫 구절은 높고 힘차게, "!" 더 세게, "?" 올리고, "..." 낮고 느리게
    var parts = this.text.replace(/LOCK ON/g, "락온").match(/[^!?,.…]+[!?,.…]*/g) || [this.text];
    try {
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k].trim(); if (!p) continue;
        var u = new SpeechSynthesisUtterance(p), pt = this.pitch * (k == 0 ? 1.08 : 1 - 0.04 * k), rt = this.rate;
        if (/!$/.test(p)) { pt *= 1.06; rt *= 1.06; }
        else if (/\?$/.test(p)) pt *= 1.14;
        else if (/(\.\.\.|…)$/.test(p)) { pt *= 0.9; rt *= 0.8; }
        u.lang = vv.lang; u.voice = vv; u.pitch = Math.min(2, adjPitch(pt)); u.rate = Math.min(2, adjRate(rt, this.male)); u.volume = 1;
        if (k == parts.length - 1) { u.onend = done; u.onerror = done; }
        synth.speak(u);
      }
    } catch (e) { done(); if (this.fb) return this.fb.play(); }
    return Promise.resolve();
  };
  Line.prototype.pause = function () { if (usable(this.male) && this.busy) { try { synth.cancel(); } catch (e) {} } if (this.fb) this.fb.pause(); this.busy = false; this.paused = true; };
  Object.defineProperty(Line.prototype, 'currentTime', {
    get: function () { return 0; },
    set: function (v) { if (this.fb) this.fb.currentTime = v; }
  });
  Line.prototype.addEventListener = function () {};
  Line.prototype.removeEventListener = function () {};

  return {
    line: function (text, pitch, rate, fallback, male) { return new Line(text, pitch, rate, fallback, male); },
    available: function (male) { return usable(male); },
    desktop: DESKTOP,
    rateScale: function (r, male) { return adjRate(r, male); },
    voiceName: function () { return best ? best.name : null; }
  };
})();
