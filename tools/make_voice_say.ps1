# ===== 건닷지 2026 : 게임 중 상황 대사 목소리 만들기 =====
# 사용법 (PowerShell):  .\tools\make_voice_say.ps1
#   - 윈도우 한국어 음성(Microsoft Heami)으로 상황 대사를 만들어 sound\say\ 에 저장합니다.
#     f_<이름>.wav : 기체 02 (젊은 여성, 긴박하고 급한 말투)
#     m_<이름>.wav : 기체 01 (낮고 굵게 - 게임에서 한 번 더 낮춰 남성 음색으로 재생)
#   - 대사 글은 stage01.js 의 gdSay(...) 호출과 같게 맞춰 두세요.
#   - 기기에 더 자연스러운 음성이 있으면 게임은 그 음성을 먼저 씁니다(js\voice.js).

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$out = Join-Path $root "sound\say"
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Speech
$syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
$syn.SelectVoice("Microsoft Heami Desktop")
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

# 이름, 기체 01 대사, 기체 02 대사
$LINES = @(
  @("pup",       "출력 상승! 기체가 가벼워졌다.",        "출력 올라갔어! 좋아!"),
  @("pmax",      "최대 출력이다! 전부 쓸어버린다!",      "최대 출력! 이제 안 무서워!"),
  @("sword",     "검이 더 날카로워졌다.",               "검이 더 강해졌어!"),
  @("melee",     "근접전이다! 검을 뽑아라!",             "가까이 왔어! 검으로 베자!"),
  @("jet",       "전투기 편대 접근!",                   "전투기가 몰려와!"),
  @("intercept", "미사일 요격!",                        "미사일 요격 성공!"),
  @("clash",     "칼을 받아냈다!",                      "칼이 부딪혔어!"),
  @("parry",     "받아쳤다! 지금이다!",                  "막았어! 지금이야!"),
  @("lock",      "폭열탄 부착! 곧 터진다!",              "붙었어! 곧 터진다!"),
  @("dash",      "아슬아슬했군.",                       "휴, 아슬아슬했어!"),
  @("lv",        "적이 점점 강해지고 있다... 집중하자.",   "점점 더 강해지고 있어... 조심해야 돼!"),
  @("boss1",     "보스 격파! 아군 전함이 엄호한다.",      "해냈어! 아군 전함이야!"),
  @("boss2",     "두 번째 보스도 끝이다!",               "또 이겼어! 조금만 더!"),
  @("crit",      "기체 손상 심각... 버텨야 해!",          "안 돼... 기체가 못 버텨!"),
  @("score",     "좋아, 이대로 M.A.I까지 간다!",          "이대로 M.A.I까지 가자!")
)

function Trim-Wav($path) {
  # 앞뒤 무음 잘라내기 (16bit 모노, "data" 덩어리 위치를 찾아서)
  $b = [IO.File]::ReadAllBytes($path)
  $di = 12; while ([Text.Encoding]::ASCII.GetString($b, $di, 4) -ne "data") { $di += 8 + [BitConverter]::ToInt32($b, $di + 4) }
  $H = $di + 8
  $n = [int](([BitConverter]::ToInt32($b, $di + 4)) / 2); $th = 500; $s0 = 0; $s1 = $n - 1
  while ($s0 -lt $n -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s0 * 2)) -lt $th) { $s0++ }
  while ($s1 -gt $s0 -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s1 * 2)) -lt $th) { $s1-- }
  $s0 = [Math]::Max(0, $s0 - 400); $s1 = [Math]::Min($n - 1, $s1 + 1800)
  $len = ($s1 - $s0 + 1) * 2
  $o = New-Object byte[] ($H + $len)
  [Array]::Copy($b, 0, $o, 0, $H); [Array]::Copy($b, $H + $s0 * 2, $o, $H, $len)
  [BitConverter]::GetBytes([int]($H - 8 + $len)).CopyTo($o, 4); [BitConverter]::GetBytes([int]$len).CopyTo($o, $di + 4)
  [IO.File]::WriteAllBytes($path, $o)
}
function Say($file, $text, $pitch, $rate, $vol) {
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ko-KR'>" +
          "<prosody pitch='" + $pitch + "' rate='" + $rate + "' volume='" + $vol + "'>" + $text + "</prosody></speak>"
  $syn.SetOutputToWaveFile($file, $fmt); $syn.SpeakSsml($ssml); $syn.SetOutputToNull()
  Trim-Wav $file
}
foreach ($l in $LINES) {
  Say (Join-Path $out ("f_" + $l[0] + ".wav")) $l[2] "+32%" "+25%" "x-loud"     # 여성: 높고 빠르게
  Say (Join-Path $out ("m_" + $l[0] + ".wav")) $l[1] "-40%" "-8%" "x-loud"      # 남성용: 낮고 묵직하게
  Write-Host ($l[0] + " ok")
}
$syn.Dispose()
