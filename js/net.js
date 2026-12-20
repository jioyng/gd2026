// ===== 건닷지 2026 : 멀티 플레이 연결 (WebRTC, PeerJS) =====
// play.html?mp=host            -> 방 만들기: 4자리 코드를 받고 상대를 기다림 (호스트 = P1, 게임 계산 담당)
// play.html?mp=guest&room=1234 -> 게임방 참가: 그 코드의 방에 연결 (게스트 = P2)
// 연결되면 서로 기체 번호를 알리고 3·2·1 뒤 함께 시작.
// 게임 코드에서는 GDNet.send({t:'...', ...}) / GDNet.on('...', fn) 로 주고받음.
window.GDNet = (function () {
  var q = new URLSearchParams(location.search), role = q.get('mp');
  if (role !== 'host' && role !== 'guest') return { active: false, role: null, send: function () {}, on: function () {} };

  var PEER_JS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  var PREFIX = 'gd2026-room-';
  var api = { active: true, role: role, isHost: role === 'host', connected: false, code: q.get('room') || '', me: mechaNum(), other: null, ping: 0 };
  var peer = null, conn = null, handlers = {}, ui = null, tries = 0;
  var meReady = false, otherReady = false, started = false, intro = null, pingT = 0, lastRx = 0;   //시나리오(미션 브리핑)를 다 봤는지 (둘 다 보면 시작)

  function mechaNum() { var p = q.get('player'); return p == '2' ? 2 : 1; }
  function newCode() { return String(1000 + Math.floor(Math.random() * 9000)); }

  // ---------- 대기 화면 ----------
  function makeUI() {
    var box = document.createElement('div'); box.id = 'gdNetUI';
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(3,6,14,.9);color:#cfe8ff;font-family:Arial,sans-serif;text-align:center;';
    box.innerHTML =
      '<div style="font:900 22px Arial;letter-spacing:3px;color:#9fe0ff;margin-bottom:14px">MULTI PLAY</div>' +
      '<div id="gdNetCodeWrap" style="display:none;margin-bottom:10px"><div style="font-size:14px;opacity:.8">방 코드</div>' +
      '<div id="gdNetCode" style="font:900 56px Arial;letter-spacing:12px;color:#fff;text-shadow:0 0 14px rgba(80,180,255,.9)"></div>' +
      '<button type="button" id="gdNetCopy" style="margin-top:8px;padding:8px 18px;border-radius:18px;border:2px solid #7fe0ff;background:rgba(20,40,70,.9);color:#e8f4ff;font-size:14px;cursor:pointer">참가 링크 복사</button></div>' +
      '<div id="gdNetMsg" style="font-size:17px;margin:12px 0;min-height:24px"></div>' +
      '<div id="gdNetCount" style="font:900 80px Arial;color:#ffe066;text-shadow:0 0 18px rgba(255,220,80,.8);min-height:90px"></div>' +
      '<button type="button" id="gdNetCancel" style="margin-top:6px;padding:8px 22px;border-radius:18px;border:1px solid rgba(160,190,220,.5);background:none;color:#9fbfdc;font-size:14px;cursor:pointer">나가기</button>';
    ['click', 'mousedown', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { box.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(box);
    box.querySelector('#gdNetCancel').onclick = function () { leave(); };
    box.querySelector('#gdNetCopy').onclick = function () {
      var url = location.href.split('/').slice(0, -1).join('/') + '/index.html?join=' + api.code;
      var done = function () { msg('링크를 복사했어요. 상대에게 보내 주세요!'); };
      try { navigator.clipboard.writeText(url).then(done, function () { prompt('이 링크를 복사해서 보내세요', url); }); } catch (e) { prompt('이 링크를 복사해서 보내세요', url); }
    };
    return box;
  }
  function msg(t) { var m = ui && ui.querySelector('#gdNetMsg'); if (m) m.textContent = t; }
  function showCode(c) { if (!ui) return; ui.querySelector('#gdNetCodeWrap').style.display = ''; ui.querySelector('#gdNetCode').textContent = c; bannerPaint(); }
  function leave() { try { if (conn) conn.close(); if (peer) peer.destroy(); } catch (e) {} location.replace('index.html'); }

  // ---------- 시나리오(미션 브리핑): 방을 먼저 만든 뒤 그 위에 띄움. 위쪽 띠에 방 코드·연결 상태 ----------
  function introSrc() { return 'intro.html?embed=1&player=' + api.me + '&side=' + (api.isHost ? 'L' : 'R') + (api.other ? '&ally=' + api.other : ''); }
  function showIntro() {
    intro = document.createElement('div');
    intro.style.cssText = 'position:fixed;inset:0;z-index:10003;background:#000;';
    intro.innerHTML = '<iframe id="gdIntroFrame" src="' + introSrc() + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay"></iframe>' +
      '<div style="position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);padding:7px 14px;border-radius:16px;background:rgba(5,15,30,.82);border:1px solid rgba(120,200,255,.6);color:#d8efff;font:bold 14px Arial;white-space:nowrap;display:flex;gap:10px;align-items:center">' +
      '<span id="gdNetBTxt">방 준비 중…</span><button type="button" id="gdNetBCopy" style="display:none;padding:3px 10px;border-radius:12px;border:1px solid #7fe0ff;background:rgba(20,40,70,.9);color:#e8f4ff;font:bold 12px Arial;cursor:pointer">링크 복사</button></div>';
    ['click', 'mousedown', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { intro.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(intro);
    intro.querySelector('#gdNetBCopy').onclick = function () {
      ui.querySelector('#gdNetCopy').click();
      var b = this; b.textContent = '복사됨'; setTimeout(function () { b.textContent = '링크 복사'; }, 1500);
    };
    bannerPaint();
  }
  function bannerPaint() {
    var t = intro && intro.querySelector('#gdNetBTxt'); if (!t) return;
    if (api.connected) t.textContent = '연결됨 · 방 ' + api.code + (otherReady ? ' · 상대 준비 완료' : ' · 상대가 브리핑 보는 중');
    else if (api.isHost) t.textContent = (peer && peer.open) ? '방 코드 ' + api.code + ' · 상대를 기다리는 중' : '방 만드는 중…';
    else t.textContent = '방 ' + api.code + ' 에 연결하는 중…';
    var cp = intro.querySelector('#gdNetBCopy'); if (cp) cp.style.display = (api.isHost && !api.connected && peer && peer.open) ? '' : 'none';
  }
  //상대 기체를 브리핑 장면에 함께 보여 줌 (연결되면 알려 줌)
  function introAlly() { try { var f = intro && intro.querySelector('#gdIntroFrame'); if (f && api.other) f.contentWindow.postMessage({ gdAlly: api.other }, '*'); } catch (e) {} }
  window.addEventListener('message', function (e) {
    if (!e.data) return;
    if (e.data.gdIntroReady) { introAlly(); return; }
    if (!e.data.gdIntroDone || meReady) return;
    meReady = true; if (intro) { intro.remove(); intro = null; }
    api.send({ t: 'ready' });
    if (api.connected && !otherReady) msg('상대가 미션 브리핑을 보는 중… 끝나면 바로 시작해요');
    maybeGo();
  });
  function maybeGo() {   //호스트: 연결됨 + 둘 다 브리핑을 봤으면 시작 신호
    if (!api.isHost || !api.connected || !otherReady) return;
    //(게임 중에 새 게스트가 들어옴) 브리핑을 다 보면 게스트만 3·2·1 뒤 바로 합류 (호스트 게임은 그대로)
    if (started) { if (!lateGo) { lateGo = true; api.send({ t: 'go', late: 1 }); } return; }
    if (!meReady) return;
    started = true; lateGo = true;
    setTimeout(function () { api.send({ t: 'go' }); countdown(); }, 800);
  }
  var lateGo = false;

  // ---------- 연결 ----------
  function loadPeer(cb) {
    if (window.Peer) return cb();
    var s = document.createElement('script'); s.src = PEER_JS; s.onload = cb;
    s.onerror = function () { msg('연결 모듈을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); };
    document.head.appendChild(s);
  }
  function peerOpts() { return { debug: 1, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } }; }

  function startHost() {
    api.code = newCode();
    peer = new Peer(PREFIX + api.code, peerOpts());
    peer.on('open', function () { showCode(api.code); msg('상대를 기다리는 중…'); bannerPaint(); });
    peer.on('error', function (err) {
      if (err && err.type === 'unavailable-id' && tries++ < 5) { try { peer.destroy(); } catch (e) {} startHost(); return; }   //같은 코드의 방이 이미 있으면 새 코드로
      msg('연결 오류: ' + (err && err.type || err));
    });
    peer.on('connection', function (c) {
      //이미 한 명이 들어와 있으면 거절. 단, 그 연결이 4초 넘게 조용하면(휴대폰에서 브라우저를 나가 끊긴 채 남은 것) 버리고 새로 받음
      if (conn && conn.open && performance.now() - lastRx < 4000) { c.on('open', function () { c.send({ t: 'full' }); setTimeout(function () { c.close(); }, 300); }); return; }
      if (conn) { var old = conn; conn = null; onLost(); try { old.close(); } catch (e) {} }
      //게임 중이어도 게스트 자리가 비어 있으면 새 게스트를 받음 (호스트가 방을 유지하는 동안)
      otherReady = false; lateGo = false;
      bind(c);
    });
  }
  function startGuest() {
    if (!/^\d{4,6}$/.test(api.code)) { msg('방 코드가 올바르지 않아요.'); return; }
    msg('방 ' + api.code + ' 에 연결하는 중…');
    peer = new Peer(peerOpts());
    peer.on('open', function () {
      var c = peer.connect(PREFIX + api.code, { reliable: true });
      bind(c);
      setTimeout(function () { if (!api.connected) msg('방을 찾지 못했어요. 코드를 확인해 주세요.'); }, 9000);
    });
    peer.on('error', function (err) {
      if (err && err.type === 'peer-unavailable') msg('방 ' + api.code + ' 을(를) 찾지 못했어요. 코드를 확인해 주세요.');
      else msg('연결 오류: ' + (err && err.type || err));
    });
  }
  function bind(c) {
    conn = c;
    c.on('open', function () { c.send({ t: 'hello', mecha: api.me, ready: meReady }); });
    c.on('data', function (d) {
      if (!d || !d.t || c !== conn) return;   //예전(끊긴) 연결에서 늦게 온 것은 무시
      lastRx = performance.now();
      if (d.t === 'full') { msg('이미 두 명이 들어가 있는 방이에요.'); return; }
      if (d.t === 'closed') { msg('이미 게임이 시작된 방이라 들어갈 수 없어요. 새 방을 만들어 주세요.'); if (intro) { intro.remove(); intro = null; } return; }
      if (d.t === 'hello') { api.other = d.mecha == 2 ? 2 : 1; if (d.ready) otherReady = true; if (!api.connected) onConnected(); return; }
      if (d.t === 'ready') { otherReady = true; bannerPaint(); if (meReady) msg('상대도 준비 완료!'); maybeGo(); return; }
      if (d.t === 'ping') { c.send({ t: 'pong', s: d.s }); return; }
      if (d.t === 'pong') { api.ping = Math.round(performance.now() - d.s); return; }
      if (d.t === 'go' && !api.isHost) { countdown(); return; }
      (handlers[d.t] || []).forEach(function (fn) { try { fn(d); } catch (e) { console.error(e); } });
    });
    c.on('close', function () { if (c === conn) onLost(); });
    c.on('error', function () {});
  }
  function onConnected() {
    api.connected = true;
    var me = 'MECHA 0' + api.me, ot = 'MECHA 0' + api.other;
    msg('연결됨!  P1 ' + (api.isHost ? me : ot) + '  ·  P2 ' + (api.isHost ? ot : me));
    lastRx = performance.now();
    if (!pingT) pingT = setInterval(function () {
      if (conn && conn.open) conn.send({ t: 'ping', s: performance.now() });
      //8초 넘게 아무것도 안 오면(상대가 브라우저를 나가 연결만 남음 등) 나간 것으로 보고 혼자 계속
      if (api.connected && performance.now() - lastRx > 8000) { var old = conn; conn = null; onLost(); try { old && old.close(); } catch (e) {} }
    }, 2000);
    (handlers.join || []).forEach(function (fn) { try { fn(); } catch (e) {} });   //(게임 중 합류 포함) 새 상대가 붙음
    if (started) { try { var tj = document.createElement('div'); tj.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:10001;padding:10px 18px;border-radius:12px;background:rgba(10,30,40,.9);border:2px solid #7fe0ff;color:#d8f4ff;font:bold 15px Arial;'; tj.textContent = '새 게스트가 들어오는 중… (브리핑을 보면 합류)'; document.body.appendChild(tj); setTimeout(function () { tj.remove(); }, 4000); } catch (e) {} }
    if (meReady) api.send({ t: 'ready' });   //(늦게 붙은 경우) 나는 이미 브리핑을 봤음
    if (meReady && !otherReady) msg('상대가 미션 브리핑을 보는 중… 끝나면 바로 시작해요');
    bannerPaint(); introAlly(); maybeGo();   //호스트: 둘 다 브리핑을 보면 시작 신호
  }
  function countdown() {
    var n = 3, el = ui.querySelector('#gdNetCount'); ui.querySelector('#gdNetCancel').style.display = 'none';
    (function tick() {
      if (n > 0) { el.textContent = n; n--; setTimeout(tick, 800); return; }
      el.textContent = 'GO!';
      setTimeout(function () { ui.remove(); ui = null; startGame(); }, 400);
    })();
  }
  function startGame() {
    //시작 안내(READY/START) 화면을 누른 것처럼 시작
    var ov = document.getElementById('startOverlay');
    if (ov) ov.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    (handlers.start || []).forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
  }
  function onLost() {
    if (!api.connected) return;
    api.connected = false;
    (handlers.lost || []).forEach(function (fn) { try { fn(); } catch (e) {} });
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:10001;padding:10px 18px;border-radius:12px;background:rgba(40,10,10,.9);border:2px solid #ff8a8a;color:#ffd0d0;font:bold 15px Arial;';
    t.textContent = '상대가 나갔어요 · 혼자 계속합니다';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4000);
  }

  //게임을 나가거나 브라우저를 닫으면 바로 연결을 끊어서 상대가 곧바로 혼자 하기로 넘어가게 (방도 사라짐)
  window.addEventListener('pagehide', function () { try { if (conn) conn.close(); if (peer) peer.destroy(); } catch (e) {} });
  api.send = function (obj) { if (conn && conn.open) { try { conn.send(obj); } catch (e) {} } };
  api.on = function (type, fn) { (handlers[type] || (handlers[type] = [])).push(fn); };

  function init() { ui = makeUI(); msg('준비 중…'); showIntro(); loadPeer(function () { if (api.isHost) startHost(); else startGuest(); }); }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  return api;
})();
