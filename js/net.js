// ===== 건닷지 2027 : 멀티 플레이 연결 (WebRTC, PeerJS) =====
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
      '<button type="button" id="gdNetCopy" style="margin-top:8px;padding:8px 18px;border-radius:18px;border:2px solid #7fe0ff;background:rgba(20,40,70,.9);color:#e8f4ff;font-size:14px;cursor:pointer">참가 링크 복사</button>' +
      '<div id="gdNetShareWrap" style="display:none;margin-top:10px"><button type="button" id="gdNetShare" style="padding:8px 18px;border-radius:18px;border:2px solid #ffd76a;background:rgba(70,50,10,.92);color:#fff2c8;font-size:14px;cursor:pointer">링크 공유 (카톡·문자·SNS)</button>' +
      '<div style="margin-top:8px;font-size:12px;opacity:.8">아래 링크를 길게 눌러 복사하거나 카톡에 붙여넣으세요</div><input id="gdNetLink" readonly style="margin-top:4px;width:min(86vw,420px);padding:6px 8px;border-radius:8px;border:1px solid #7fe0ff;background:rgba(5,15,30,.9);color:#e8f4ff;font-size:13px;text-align:center"></div></div>' +
      '<div id="gdNetMsg" style="font-size:17px;margin:12px 0;min-height:24px"></div>' +
      '<div id="gdNetCount" style="font:900 80px Arial;color:#ffe066;text-shadow:0 0 18px rgba(255,220,80,.8);min-height:90px"></div>' +
      '<button type="button" id="gdNetCancel" style="margin-top:6px;padding:8px 22px;border-radius:18px;border:1px solid rgba(160,190,220,.5);background:none;color:#9fbfdc;font-size:14px;cursor:pointer">나가기</button>';
    ['click', 'mousedown', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { box.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(box);
    box.querySelector('#gdNetCancel').onclick = function () { leave(); };
    box.querySelector('#gdNetCopy').onclick = function () {
      var url = joinUrl();
      var done = function () { msg('링크를 복사했어요. 아래 [링크 공유]로 카톡·문자에 바로 보내거나 붙여넣으세요. 보낸 뒤 이 화면으로 돌아와 기다려 주세요!'); showShare(); };
      try { navigator.clipboard.writeText(url).then(done, function () { showShare(); msg('아래 링크를 복사해서 보내 주세요'); }); } catch (e) { showShare(); msg('아래 링크를 복사해서 보내 주세요'); }
    };
    box.querySelector('#gdNetShare').onclick = function () { shareLink(); };
    return box;
  }
  function joinUrl() { return location.href.split('?')[0].split('/').slice(0, -1).join('/') + '/index.html?join=' + api.code; }
  //링크 공유: 휴대폰은 공유 창(카톡·문자·SNS 등)을 바로 띄움. 공유 창이 없는 곳(PC 등)은 링크 칸을 보여 줘 복사·붙여넣기
  function shareLink() {
    var url = joinUrl(), txt = '건닷지 2027 같이 하자! 방 코드 ' + api.code + ' · 링크를 눌러 참가해 줘';
    showShare();
    if (navigator.share) { navigator.share({ title: '건닷지 2027 멀티 플레이', text: txt, url: url }).then(null, function () {}); return; }
    var inp = ui && ui.querySelector('#gdNetLink'); if (inp) { try { inp.focus(); inp.select(); } catch (e) {} }
    try { navigator.clipboard.writeText(txt + '\n' + url); } catch (e) {}
    msg('링크를 복사했어요. 카톡이나 SNS 대화창에 붙여넣어 보내 주세요!');
  }
  function showShare() {
    if (ui) { var w = ui.querySelector('#gdNetShareWrap'); if (w) w.style.display = ''; var inp = ui.querySelector('#gdNetLink'); if (inp) { inp.value = joinUrl(); inp.onclick = function () { this.select(); }; } }
    var bs = intro && intro.querySelector('#gdNetBShare'); if (bs) bs.style.display = '';
  }
  function msg(t) { var m = ui && ui.querySelector('#gdNetMsg'); if (m) m.textContent = t; }
  function showCode(c) { if (!ui) return; ui.querySelector('#gdNetCodeWrap').style.display = ''; ui.querySelector('#gdNetCode').textContent = c; bannerPaint(); }
  function leave() { leaving = true; roomForget(); try { if (conn) conn.close(); if (peer) peer.destroy(); } catch (e) {} location.replace('index.html'); }

  // ---------- 시나리오(미션 브리핑): 방을 먼저 만든 뒤 그 위에 띄움. 위쪽 띠에 방 코드·연결 상태 ----------
  function introSrc() { return 'intro.html?embed=1&player=' + api.me + '&side=' + (api.isHost ? 'L' : 'R') + (api.other ? '&ally=' + api.other : ''); }
  function showIntro() {
    intro = document.createElement('div');
    intro.style.cssText = 'position:fixed;inset:0;z-index:10003;background:#000;';
    intro.innerHTML = '<iframe id="gdIntroFrame" src="' + introSrc() + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay"></iframe>' +
      '<div style="position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);padding:7px 14px;border-radius:16px;background:rgba(5,15,30,.82);border:1px solid rgba(120,200,255,.6);color:#d8efff;font:bold 14px Arial;white-space:nowrap;display:flex;gap:10px;align-items:center">' +
      '<span id="gdNetBTxt">방 준비 중…</span><button type="button" id="gdNetBCopy" style="display:none;padding:3px 10px;border-radius:12px;border:1px solid #7fe0ff;background:rgba(20,40,70,.9);color:#e8f4ff;font:bold 12px Arial;cursor:pointer">링크 복사</button><button type="button" id="gdNetBShare" style="display:none;margin-left:6px;padding:3px 10px;border-radius:12px;border:1px solid #ffd76a;background:rgba(70,50,10,.92);color:#fff2c8;font:bold 12px Arial;cursor:pointer">링크 공유</button></div>';
    ['click', 'mousedown', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { intro.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(intro);
    intro.querySelector('#gdNetBShare').onclick = function () { shareLink(); };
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
    var bs = intro.querySelector('#gdNetBShare'); if (bs && (api.connected || !api.isHost)) bs.style.display = 'none';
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

  //호스트: 방 코드로 PeerJS 서버에 등록. 링크를 보내러 메신저로 잠깐 나가면(휴대폰) 서버 연결이 끊겨 방이 사라지던 문제
  // -> 끊기면 같은 코드로 다시 연결(reconnect), 완전히 없어졌으면 같은 코드로 방을 다시 만듦 (보낸 링크가 계속 통하게)
  var keepTries = 0, leaving = false;
  //(링크 공유 후 돌아오기) 휴대폰은 카톡 등으로 나갔다 오면 게임 화면을 새로 불러오는 일이 많음 -> 방 코드를 이 탭에 기억해 두고, 다시 불러와도 같은 방(같은 코드)으로 바로 돌아옴
  var ROOM_KEY = 'gdHostRoom';
  function roomSave() { try { sessionStorage.setItem(ROOM_KEY, JSON.stringify({ code: api.code, t: Date.now(), player: api.me })); var u = new URL(location.href); if (u.searchParams.get('room') !== api.code) { u.searchParams.set('room', api.code); history.replaceState(null, '', u.toString()); } } catch (e) {} }
  function roomForget() { try { sessionStorage.removeItem(ROOM_KEY); } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (api.isHost && !started && !leaving && peer && peer.open) roomSave(); });
  function startHost(keep) {
    api.code = keep || newCode();
    var me = peer = new Peer(PREFIX + api.code, peerOpts());
    peer.on('open', function () { keepTries = 0; if (!started) roomSave(); showCode(api.code); if (!api.connected) msg('상대를 기다리는 중…'); bannerPaint(); });
    peer.on('disconnected', function () { if (me !== peer || me.destroyed) return; bannerPaint(); setTimeout(hostRevive, 600); });
    peer.on('error', function (err) {
      if (me !== peer) return; var ty = err && err.type;
      if (ty === 'unavailable-id') {
        if (keep) { try { peer.destroy(); } catch (e) {} if (keepTries++ < 12) { msg('방 ' + api.code + ' 을(를) 다시 여는 중…'); setTimeout(function () { startHost(api.code); }, 2500); } else { keepTries = 0; startHost(); } return; }   //(같은 코드로 다시 만들 때) 서버가 예전 방을 아직 쥐고 있으면 잠깐 뒤 다시
        else if (tries++ < 5) { try { peer.destroy(); } catch (e) {} startHost(); return; }   //같은 코드의 방이 이미 있으면 새 코드로
      }
      if (ty === 'network' || ty === 'server-error' || ty === 'socket-error' || ty === 'socket-closed' || ty === 'disconnected') { setTimeout(hostRevive, 1500); return; }
      msg('연결 오류: ' + (ty || err));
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
  function hostRevive() {   //호스트 방 살리기: 끊겼으면 다시 연결, 없어졌으면 같은 코드로 다시 만듦
    if (!api.isHost || !peer || leaving) return;
    try { if (peer.destroyed) { startHost(api.code); } else if (peer.disconnected) { peer.reconnect(); } } catch (e) { try { peer.destroy(); } catch (e2) {} startHost(api.code); }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (api.isHost) hostRevive(); else if (!api.connected && guestRetry) guestRetry(true); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) leaving = false; if (e.persisted && api.isHost && peer) { try { if (!peer.destroyed) peer.destroy(); } catch (er) {} startHost(api.code); } });
  //게스트: 방을 못 찾으면 바로 포기하지 않고 2초마다 다시 찾아봄 (약 40초). 호스트가 잠깐 화면을 벗어나 있어도 돌아오면 바로 연결
  var guestRetry = null;
  function startGuest() {
    if (!/^\d{4,6}$/.test(api.code)) { msg('방 코드가 올바르지 않아요.'); return; }
    msg('방 ' + api.code + ' 에 연결하는 중…');
    var n = 0, MAXN = 20, waitT = 0;
    function tryConnect() {
      if (api.connected || !peer || peer.destroyed) return;
      if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} return; }
      var c = peer.connect(PREFIX + api.code, { reliable: true });
      bind(c);
      clearTimeout(waitT); waitT = setTimeout(function () { if (!api.connected) again(); }, 6000);   //응답이 없으면 다시
    }
    var lastAgain = 0;
    function again() {
      var nw = Date.now(); if (nw - lastAgain < 1500) return; lastAgain = nw;   //(오류·시간 초과가 겹쳐 두 번 세지 않게)
      if (api.connected || api.noRetry) return;
      if (++n > MAXN) { msg('방 ' + api.code + ' 을(를) 찾지 못했어요. 방을 만든 사람이 게임 화면(방 코드 화면)을 켜 두었는지 확인하고 다시 들어와 주세요.'); return; }
      msg('방 ' + api.code + ' 을(를) 찾는 중… (' + n + '/' + MAXN + ')  방을 만든 사람이 게임 화면으로 돌아오면 바로 연결돼요');
      clearTimeout(waitT); waitT = setTimeout(tryConnect, 2000);
    }
    guestRetry = function (now) { if (api.connected) return; if (n > MAXN) n = MAXN - 5; clearTimeout(waitT); if (now) tryConnect(); };
    peer = new Peer(peerOpts());
    peer.on('open', function () { tryConnect(); });
    peer.on('disconnected', function () { setTimeout(function () { try { if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch (e) {} }, 800); });
    peer.on('error', function (err) {
      var ty = err && err.type;
      if (ty === 'peer-unavailable') { again(); return; }
      if (ty === 'network' || ty === 'server-error' || ty === 'socket-error' || ty === 'socket-closed' || ty === 'disconnected') { if (!api.connected) again(); return; }
      msg('연결 오류: ' + (ty || err));
    });
  }
  function bind(c) {
    conn = c;
    c.on('open', function () { c.send({ t: 'hello', mecha: api.me, ready: meReady }); });
    c.on('data', function (d) {
      if (!d || !d.t || c !== conn) return;   //예전(끊긴) 연결에서 늦게 온 것은 무시
      lastRx = performance.now();
      if (d.t === 'full') { api.noRetry = true; msg('이미 두 명이 들어가 있는 방이에요.'); return; }
      if (d.t === 'closed') { api.noRetry = true; msg('이미 게임이 시작된 방이라 들어갈 수 없어요. 새 방을 만들어 주세요.'); if (intro) { intro.remove(); intro = null; } return; }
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
    roomForget();   //게임이 시작되면 방 기억은 지움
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
  window.addEventListener('pagehide', function () { leaving = true; try { if (conn) conn.close(); if (peer) peer.destroy(); } catch (e) {} });
  api.send = function (obj) { if (conn && conn.open) { try { conn.send(obj); } catch (e) {} } };
  api._peer = function () { return peer; };   //(테스트용)
  api.on = function (type, fn) { (handlers[type] || (handlers[type] = [])).push(fn); };

  function init() { ui = makeUI(); msg('준비 중…'); showIntro(); loadPeer(function () { if (api.isHost) startHost(/^\d{4,6}$/.test(api.code) ? api.code : undefined); else startGuest(); }); }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  return api;
})();
