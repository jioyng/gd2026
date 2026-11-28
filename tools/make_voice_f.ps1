# ===== 건닷지 2026 : 기체 02(여성형) 목소리 만들기 =====
# 사용법 (PowerShell):  .\tools\make_voice_f.ps1
#   - 윈도우 한국어 음성(Microsoft Heami)으로 대사를 만들어 sound\f_*.wav 로 저장합니다.
#   - 게임에서는 js\audiofx.js 의 여성 목소리 음색(맑고 단단하게 + 무전 느낌)으로 다듬어 재생합니다.
#   - 대사나 말투를 바꾸려면 아래 $LINES 의 글/높이/빠르기만 바꾸면 됩니다.

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
Add-Type -AssemblyName System.Speech
$syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
$syn.SelectVoice("Microsoft Heami Desktop")
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

# 파일 이름, 대사, 음 높이, 빠르기, 세기
$LINES = @(
  # 젊은 여성 조종사의 긴박하고 급한 말투: 높은 음, 빠른 말
  @("vstart",  "좋아, 간다!",                "+30%", "+25%", "x-loud"),
  @("vboss",   "잠깐! 저게... 보스야?",       "+42%", "+24%", "x-loud"),
  @("vskill",  "무기 교체, 완료!",            "+30%", "+28%", "loud"),
  @("vregret", "윽! 제대로 맞았어...",        "+22%", "+18%", "loud"),
  @("vfinish", "이제 다... 끝난거야?",         "+18%", "+0%",  "medium"),
  @("vdanger", "위험해! 피해야 돼!",          "+38%", "+35%", "x-loud"),
  @("vsafe",   "여긴 괜찮아, 계속 가자!",      "+26%", "+25%", "loud"),
  @("vbee",    "뭐야, 너무 많잖아!",          "+35%", "+30%", "x-loud"),
  @("vangry",  "비켜! 다 쓸어버릴 거야!",      "+35%", "+30%", "x-loud"),
  @("shout01", "하앗!",                     "+25%", "+30%", "x-loud"),
  @("shout02", "에잇!",                     "+22%", "+30%", "x-loud"),
  @("shout03", "이얍!",                     "+25%", "+30%", "x-loud")
)
foreach ($l in $LINES) {
  $path = Join-Path $root ("sound\f_" + $l[0] + ".wav")
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ko-KR'>" +
          "<prosody pitch='" + $l[2] + "' rate='" + $l[3] + "' volume='" + $l[4] + "'>" + $l[1] + "</prosody></speak>"
  $syn.SetOutputToWaveFile($path, $fmt)
  $syn.SpeakSsml($ssml)
  $syn.SetOutputToNull()
  # 앞뒤 무음 잘라내기 (16bit 모노 WAV, "data" 덩어리 위치를 찾아서)
  $b = [IO.File]::ReadAllBytes($path)
  $di = 12; while ([Text.Encoding]::ASCII.GetString($b, $di, 4) -ne "data") { $di += 8 + [BitConverter]::ToInt32($b, $di + 4) }
  $H = $di + 8
  $n = [int](([BitConverter]::ToInt32($b, $di + 4)) / 2); $th = 500; $s0 = 0; $s1 = $n - 1
  while ($s0 -lt $n -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s0 * 2)) -lt $th) { $s0++ }
  while ($s1 -gt $s0 -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s1 * 2)) -lt $th) { $s1-- }
  $s0 = [Math]::Max(0, $s0 - 600); $s1 = [Math]::Min($n - 1, $s1 + 2500)   # 숨 여유
  $len = ($s1 - $s0 + 1) * 2
  $o = New-Object byte[] ($H + $len)
  [Array]::Copy($b, 0, $o, 0, $H); [Array]::Copy($b, $H + $s0 * 2, $o, $H, $len)
  [BitConverter]::GetBytes([int]($H - 8 + $len)).CopyTo($o, 4); [BitConverter]::GetBytes([int]$len).CopyTo($o, $di + 4)
  [IO.File]::WriteAllBytes($path, $o)
  Write-Host ("f_" + $l[0] + ".wav  " + (Get-Item $path).Length + " bytes")
}
$syn.Dispose()
