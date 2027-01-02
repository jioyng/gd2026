# ===== 건닷지 2027 : 게임 중 상황 대사 목소리 만들기 =====
# 사용법 (PowerShell):  .\tools\make_voice_say.ps1
#   - 윈도우 한국어 음성(Microsoft Heami)으로 상황 대사를 만들어 sound\say\ 에 저장합니다.
#     f_<이름>.wav : 젊은 여성 관제 (기체 01 을 탈 때)
#     m_<이름>.wav : 젊은 남성 관제 (기체 02 를 탈 때, 게임에서 조금 더 낮춰 남성 음색으로)
#   - 대사 글은 stage01.js 의 gdSay(...) 호출과 같게 맞춰 두세요.
#   - 기기에 더 자연스러운 음성이 있으면 게임은 그 음성을 먼저 씁니다(js\voice.js).

#   - 일부만 다시 만들기:  .\tools\make_voice_say.ps1 -Only mission,pclear
#   - 남성 관제(m_)만 다시 만들기:  .\tools\make_voice_say.ps1 -MaleOpOnly
param([string[]]$Only, [switch]$MaleOpOnly, [switch]$CtlOnly)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$out = Join-Path $root "sound\say"
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Speech
$syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
$syn.SelectVoice("Microsoft Heami Desktop")
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

# 이름, 기체 01 대사, 기체 02 대사
$LINES = @(
  # 관제(오퍼레이터) 대사: 존댓말, 빠르고 긴박하게. 기체 01 에게는 젊은 여성 관제, 기체 02 에게는 젊은 남성 관제가 말함
  @("pup",       "출력 상승 확인! 기체가 가벼워졌습니다!"),
  @("pmax",      "최대 출력입니다! 전부 쓸어버리세요!"),
  @("sword",     "검 출력 강화! 더 깊이 베어집니다!"),
  @("melee",     "근접전입니다! 검을 사용하세요!"),
  @("jet",       "경고! 전투기 편대가 접근합니다!"),
  @("intercept", "미사일 요격 성공! 좋습니다!"),
  @("clash",     "칼날 충돌! 밀리면 안 됩니다!"),
  @("clashheal", "검이 맞부딪쳤습니다! 체력이 회복됩니다!"),
  @("parry",     "막아냈습니다! 지금 반격하세요!"),
  @("lock",      "폭열탄 부착! 곧 폭발합니다!"),
  @("dash",      "회피 성공! 아슬아슬했습니다!"),
  @("lv",        "적 전력 증가! 집중하세요!"),
  @("boss1",     "보스 격파 확인! 적 수송함이 앞으로 도주합니다!"),
  @("boss2",     "두 번째 보스 격파! 조금만 더 버티세요!"),
  @("crit",      "위험합니다! 기체 손상이 심각합니다!"),
  @("score",     "좋습니다! 이대로 M.A.I까지 돌파하세요!"),
  # 초반 조작 안내 (랜덤 순서로)
  @("tip_move",    "누른 채로 끌면 이동! 누르는 동안 자동 사격합니다!"),
  @("tip_move_pc", "스페이스 키를 누르면! 무기가 발사됩니다!"),   # 윈도우 PC 용
  @("tip_dodge",   "회피! 같은 방향으로 두 번 빠르게 미세요!"),
  @("tip_sword",   "적이 가까이 오면! 좌우로 밀어 검으로 베세요!"),
  @("tip_parry",   "적이 칼을 들 때! 먼저 베면 받아칠 수 있습니다!"),
  @("tip_clash",   "적과 검을 맞부딪치면! 체력이 회복됩니다!"),
  @("tip_weapon",  "특수 무기 아이템을 먹으면! 무기가 변경됩니다!"),
  @("tip_capsule", "에너지 캡슐을 먹으면! 출력이 올라갑니다!"),
  @("tip_missile", "적 미사일은! 공격으로 요격할 수 있습니다!"),
  # 스테이지 클리어 (최종 보스 격파)
  @("mission",     "미션 성공! 정말 훌륭합니다!"),
  # 무기 아이템을 먹었을 때 (어떤 무기를 장착했는지)
  @("wrail",       "레일건 장착! 관통탄 사격 가능합니다!"),
  @("wlaser",      "레이저 장착! 드론 레이저 지원합니다!"),
  @("wbomb",       "폭열탄 장착! 강력한 폭발 공격입니다!"),
  @("wion",        "이온포 장착! 충전 후 발사하세요!"),
  @("wmissile",    "미사일 장착! 유도 미사일 발사 가능합니다!"),
  # 처음 무기 아이템을 먹었을 때 조준 안내 / 부활 아이템
  @("tip_aim",     "손을 떼면! 타겟이 도로 끝 원거리로 돌아갑니다!"),
  @("tip_lock",    "누른 채로 적을 조준하면! 손을 뗄 때까지 그 적을 계속 공격합니다!"),
  @("tip_lock_pc", "스페이스를 누른 채 적을 조준하면! 뗄 때까지 그 적을 계속 공격합니다!"),
  @("tip_retarget","타겟을 바꾸려면! 손을 뗐다가 다시 조준하세요!"),
  @("tip_lockon",  "타겟 포착! 손을 떼기 전까지 자동으로 계속 추적합니다!"),
  @("revive",      "부활 아이템 확보! 예비 기체가 추가됩니다!"),
  # 스테이지 1 시작 안내 / 적을 잠갔을 때 짧은 안내 (초반에 가끔)
  @("city",        "도시 구역 진입! 생체 반응이 없습니다!"),
  @("lockon",      "자동 타겟! 락온!")
)
# 콜로니 밖 관제 센터 관제원 (보스 약점 안내): 남·여 조종사 모두 같은 귀엽고 어린 여성 목소리 -> c_<이름>.wav
#   게임(stage01.js 의 GD_BOSS_HINTS)과 글을 같게 맞춰 두세요. 관제원만 다시 만들기:  .\tools\make_voice_say.ps1 -CtlOnly
$CTL = @(
  @("h_charon",    "관제 센터 분석입니다. 수송함은 실어 온 로봇부터 내려보냅니다. 내려오는 로봇을 먼저 정리하고 본체를 노리십시오."),
  @("h_legion",    "분석 결과, 각 기체의 방어막이 꺼지는 순간에만 공격이 통합니다. 방어막이 깜빡이면 사격을 준비하십시오."),
  @("h_centipede", "합체 형태는 머리로 크게 돌진합니다. 돌진 경로에서 먼저 비켜선 뒤 반격하십시오."),
  @("h_twins",     "쌍둥이 기체가 번갈아 공격합니다. 화력을 한 대에 모아 먼저 쓰러뜨리십시오."),
  @("h_drone",     "드론 편대입니다. 흩어지기 전에 한꺼번에 정리하는 것이 안전합니다."),
  @("h_arsenal",   "포드가 빛나면 미사일이 나옵니다. 미사일은 사격으로 요격할 수 있으니, 피하기 어려우면 쏘아 떨어뜨리십시오."),
  @("h_oblit",     "팔 캐논이 빛나는 줄이 발사 경로입니다. 발사 직후 다시 충전하는 동안이 공격 기회로 보입니다."),
  @("h_ranger",    "녹색 육각 방어막이 펼쳐지면 사격이 막힙니다. 방어막이 꺼질 때까지 피하면서 기다리십시오."),
  @("h_rex",       "입에 불꽃이 모이면 정면이 위험합니다. 옆으로 비켜선 뒤 반격하십시오."),
  @("h_warden",    "쇠사슬 철퇴와 검기는 검으로 쳐 낼 수 있습니다. 쳐 내면 기체 체력도 회복됩니다."),
  @("h_mailink",   "체력이 절반 아래로 떨어지면 M.A.I 가 출력을 올립니다. 공격은 거세지지만 장갑도 약해지니 그때 밀어붙이십시오."),
  @("h_overlord",  "칼 돌진의 검기는 검으로 쳐 낼 수 있습니다. 쳐 내면 기체 체력이 회복됩니다. 대포 난사 때는 크게 움직이십시오."),
  @("h_leviathan", "약점은 함교 관제탑의 새 문양입니다. 몸통 장갑은 거의 통하지 않으니 관제탑을 집중 공격하십시오."),
  @("h_kraken",    "갑각 팔로 몸을 감싼 동안은 공격이 통하지 않습니다. 팔을 펼칠 때를 노리십시오. 촉수 칼날은 검으로 막을 수 있습니다."),
  @("h_assembler", "집게가 내리꽂히는 순간 검으로 받아치면 크게 휘청입니다. 휘청이는 동안 피해가 크게 들어갑니다."),
  @("h_proto",     "장갑을 두른 동안은 피해가 줄어듭니다. 칼날 검기를 검으로 튕겨 내면 크게 휘청이니, 그때 집중 공격하십시오."),
  @("h_graviton",  "던지는 파편이 닿는 순간 검으로 쳐 내면 본체로 되돌아가 큰 피해를 줍니다."),
  @("h_orbit",     "체력이 절반 아래로 떨어지면 추진기가 과열되며 가슴 노심이 열립니다. 그때가 가장 큰 기회입니다."),
  @("h_sentinel",  "레이저 그물에는 반드시 틈이 있습니다. 틈의 위치를 먼저 확인하고 움직이십시오.")
  # 스테이지 클리어 · 고전할 때 약점 · 스테이지마다 주요 정보 (stage01.js 의 gdCtlSay / GD_CTL_INTEL 과 글을 같게)
  @("mission",    "관제 센터입니다. 미션 성공! 잘하셨습니다!"),
  @("s6struggle", "관제 센터입니다. 전함의 약점은 중앙 상단의 조종실입니다! 조종실을 집중 공격하십시오!"),
  @("i1", "관제 센터입니다. 파괴한 적이 떨어뜨리는 캡슐을 먹으면 무기 출력이 오릅니다. 놓치지 마십시오."),
  @("i2", "관제 센터입니다. 공업 지구의 로봇들은 서로 합체할 수 있습니다. 흩어져 있을 때 하나씩 정리하십시오."),
  @("i3", "관제 센터입니다. 관제 구역 포대는 정면을 노립니다. 한자리에 머물지 말고 계속 움직이십시오."),
  @("i4", "관제 센터입니다. 터널의 거대 터빈 날개에는 닿지 마십시오. 날개 사이 틈으로 빠져나가야 합니다."),
  @("i5", "관제 센터입니다. 돔 안쪽에서 약한 생체 신호가 잡힙니다. 기계 속에 사람이 있을지도 모릅니다."),
  @("i6", "관제 센터입니다. 바닥의 기뢰는 부딪히면 크게 다칩니다. 가까이 오기 전에 쏘아 터뜨리십시오."),
  @("i7", "관제 센터입니다. 공장 안 시민들의 생체 신호가 점점 약해지고 있습니다. 서둘러 주십시오."),
  @("i8", "관제 센터입니다. 낙하 속도가 계속 빨라지고 있습니다. 표면 포대의 탄막에 주의하십시오."),
  @("i9", "관제 센터입니다. 코어 주변 통신이 불안정합니다. 지금부터는 귀관의 판단을 믿겠습니다.")
)
# 플레이어 대사 (클리어 기쁨): 이름, 남성 조종사(기체 01) 대사, 여성 조종사(기체 02) 대사
#   m_<이름> 은 남성 조종사 목소리, f_<이름> 은 여성 조종사 목소리
$PLAYER = @(
  ,@("pclear", "해냈다! 우리가 이겼다!", "해냈어! 우리가 이겼어!")   # (앞의 쉼표: 하나뿐이어도 목록으로)
  ,@("phuman", "뭐야! 인간이잖아!", "뭐야! 인간이잖아!")   # 스테이지 R-17 WILD RANGER 안에 사람이 타고 있는 걸 알았을 때
)

function Trim-Wav($path, $dst, $maxQuiet = 1280) {
  # 앞뒤 무음 잘라내기 (16bit 모노, "data" 덩어리 위치를 찾아서)
  $b = [IO.File]::ReadAllBytes($path)
  $di = 12; while ([Text.Encoding]::ASCII.GetString($b, $di, 4) -ne "data") { $di += 8 + [BitConverter]::ToInt32($b, $di + 4) }
  $H = $di + 8
  $n = [int](([BitConverter]::ToInt32($b, $di + 4)) / 2); $th = 500; $s0 = 0; $s1 = $n - 1
  while ($s0 -lt $n -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s0 * 2)) -lt $th) { $s0++ }
  while ($s1 -gt $s0 -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s1 * 2)) -lt $th) { $s1-- }
  $s0 = [Math]::Max(0, $s0 - 400); $s1 = [Math]::Min($n - 1, $s1 + 1800)
  # 문장 사이 긴 쉼(느낌표 뒤 약 1초)을 줄임 (조종사 대사 0.08초: 빠르고 긴박하게, 관제 대사 0.2초: 알아듣기 쉽게)
  $run = 0
  $ms = New-Object System.IO.MemoryStream
  for ($i = $s0; $i -le $s1; $i++) {
    $v = [BitConverter]::ToInt16($b, $H + $i * 2)
    if ([Math]::Abs($v) -lt 300) { $run++ } else { $run = 0 }
    if ($run -le $maxQuiet) { $ms.WriteByte($b[$H + $i * 2]); $ms.WriteByte($b[$H + $i * 2 + 1]) }
  }
  $data = $ms.ToArray(); $len = $data.Length
  $o = New-Object byte[] ($H + $len)
  [Array]::Copy($b, 0, $o, 0, $H); [Array]::Copy($data, 0, $o, $H, $len)
  [BitConverter]::GetBytes([int]($H - 8 + $len)).CopyTo($o, 4); [BitConverter]::GetBytes([int]$len).CopyTo($o, $di + 4)
  [IO.File]::WriteAllBytes($dst, $o)
}
function Say($file, $text, $pitch, $rate, $vol, $quiet = 1280, $gap = 60, $flat = $false) {
  # 억양: 느낌표마다 끊어서, 앞 구절은 더 높고 빠르고 강하게, 뒤로 갈수록 조금 내려가게
  # ($flat: 남성 관제용. 여성 음성을 낮춰 남성 음색을 만들므로, 첫 구절만 높이면 그 부분이 여자/아이 목소리처럼 튀었음 -> 높이는 일정하게, 빠르기만 바꿈)
  $parts = [regex]::Split($text, '(?<=!)\s*') | Where-Object { $_ -ne '' }
  $body = ''; $k = 0
  foreach ($p in $parts) {
    $pp = [int]($pitch.TrimEnd('%')) + $(if ($flat) { 0 } else { 12 - 10 * $k }); $rr = [int]($rate.TrimEnd('%')) + 8 - 4 * $k
    $ps = $(if ($pp -ge 0) { '+' } else { '' }) + $pp + '%'; $rs = $(if ($rr -ge 0) { '+' } else { '' }) + $rr + '%'
    $body += "<prosody pitch='$ps' rate='$rs' volume='$vol'>" + $p + "</prosody><break time='" + $gap + "ms'/>"
    $k++
  }
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ko-KR'>" + $body + "</speak>"
  # 음성은 임시 파일에 먼저 쓰고(엔진이 파일을 잡고 있는 문제 회피), 다듬어서 최종 파일로 저장
  $tmp = Join-Path $env:TEMP ("gdsay_" + [guid]::NewGuid().ToString("N") + ".wav")
  $syn.SetOutputToWaveFile($tmp, $fmt); $syn.SpeakSsml($ssml); $syn.SetOutputToNull()
  Trim-Wav $tmp $file $quiet
  Remove-Item $tmp -ErrorAction SilentlyContinue
}
foreach ($l in $CTL) {
  if ($MaleOpOnly) { break }
  if ($Only -and ($Only -notcontains $l[0])) { continue }
  # 귀엽고 어린 여성: 아주 높게 (게임에서 1.12배로 재생해 더 어리게), 문장 사이 짧은 쉼 ("M.A.I" 는 "엠에이아이" 로 읽게)
  Say (Join-Path $out ("c_" + $l[0] + ".wav")) ($l[1] -replace 'M\.A\.I', '엠에이아이') "+48%" "+0%" "x-loud" 2600 110   # (더 어리고 귀엽게) 더 높게 만들고, 게임에서 1.12배로 재생
  Write-Host ($l[0] + " (ctl) ok")
}
if ($CtlOnly) { $syn.Dispose(); return }
foreach ($l in $PLAYER) {
  if ($MaleOpOnly) { break }
  if ($Only -and ($Only -notcontains $l[0])) { continue }
  Say (Join-Path $out ("m_" + $l[0] + ".wav")) $l[1] "-38%" "+50%" "x-loud"     # 남성 조종사: 게임에서 0.8배로 재생
  Say (Join-Path $out ("f_" + $l[0] + ".wav")) $l[2] "+24%" "+30%" "x-loud"     # 여성 조종사: 높고 생기 있게
  Write-Host ($l[0] + " (player) ok")
}
foreach ($l in $LINES) {
  if ($Only -and ($Only -notcontains $l[0])) { continue }
  if (-not $MaleOpOnly) { Say (Join-Path $out ("f_" + $l[0] + ".wav")) $l[1] "+10%" "+0%" "x-loud" 3200 140 }     # 젊은 여성 관제: (PC에서 너무 빨라 못 알아듣던 문제) 보통 빠르기 + 구절 사이 쉼
  # 젊은 남성 관제: 가장 낮게(엔진 한계 약 157Hz) 빠르게 만든 뒤, 게임에서 0.72배로 재생 -> 약 120Hz 남성 음색, 보통보다 약간 빠르게
  #   (어색하던 부분) 문장 중간의 "누르면!" 같은 느낌표는 쉼표로, "M.A.I"는 "엠에이아이"로 읽게, 높이는 일정하게
  $mt = ($l[1] -replace '!(?=\s*\S)', ',') -replace 'M\.A\.I', '엠에이아이'
  Say (Join-Path $out ("m_" + $l[0] + ".wav")) $mt "-60%" "+45%" "x-loud" 2200 110 $true   # (너무 빨라 이상하던 문제) +80% -> +45%
  Write-Host ($l[0] + " ok")
}
$syn.Dispose()
