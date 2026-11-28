# ===== 건닷지 2026 : 기체 02(여성형) 목소리 만들기 =====
# 사용법 (PowerShell):  .\tools\make_voice_f.ps1
#   - 윈도우 한국어 음성(Microsoft Heami)으로 대사를 만들어 sound\f_*.wav 로 저장합니다.
#   - 감정(억양): 대사를 구절(! ? , ...)마다 나눠 높이/빠르기를 다르게 줌
#       첫 구절은 높고 힘차게, "!" 는 더 세게, "?" 는 끝을 올리고, "..." 는 낮고 느리게 흐리듯
#     구절 사이의 긴 쉼은 짧게 줄여 급하고 생생하게.
#   - 게임에서는 js\audiofx.js 의 여성 목소리 음색으로 다듬어 재생합니다.
#   - 대사나 말투를 바꾸려면 아래 $LINES 의 글/기본 높이/기본 빠르기만 바꾸면 됩니다.

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
Add-Type -AssemblyName System.Speech
$syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
$syn.SelectVoice("Microsoft Heami Desktop")
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

# 파일 이름, 대사, 기본 음 높이(%), 기본 빠르기(%)
$LINES = @(
  # 젊은 여성 조종사의 긴박하고 감정 있는 말투
  @("vstart",  "좋아, 간다!",               24, 30),
  @("vboss",   "잠깐! 저게... 보스야?",      30, 30),
  @("vskill",  "무기 교체, 완료!",           24, 32),
  @("vregret", "윽! 제대로 맞았어...",       20, 25),
  @("vfinish", "이제 다... 끝난거야?",        14, 10),
  @("vdanger", "위험해! 피해야 돼!",         32, 40),
  @("vsafe",   "여긴 괜찮아, 계속 가자!",     20, 30),
  @("vbee",    "뭐야, 너무 많잖아!",         28, 35),
  @("vangry",  "비켜! 다 쓸어버릴 거야!",     28, 35)
)

function Fix($v) { $(if ($v -ge 0) { '+' } else { '' }) + $v + '%' }
function Build-Ssml($text, $pitch, $rate) {
  $parts = [regex]::Split($text, '(?<=[!?,]|\.\.\.)\s*') | Where-Object { $_ -ne '' }
  $body = ''; $k = 0
  foreach ($p in $parts) {
    $pp = $pitch + $(if ($k -eq 0) { 10 } else { -6 * $k }); $rr = $rate
    if ($p.EndsWith('!')) { $pp += 8; $rr += 8; $vol = 'x-loud' }
    elseif ($p.EndsWith('?')) { $pp += 16; $vol = 'loud' }
    elseif ($p.EndsWith('...')) { $pp -= 12; $rr -= 22; $vol = 'medium' }
    else { $vol = 'loud' }
    $body += "<prosody pitch='" + (Fix $pp) + "' rate='" + (Fix $rr) + "' volume='$vol'>" + $p + "</prosody>"
    $k++
  }
  "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ko-KR'>" + $body + "</speak>"
}
function Trim-Wav($src, $dst) {
  # 앞뒤 무음 잘라내고, 구절 사이 긴 쉼은 0.09초로 줄임 (16bit 모노)
  $b = [IO.File]::ReadAllBytes($src)
  $di = 12; while ([Text.Encoding]::ASCII.GetString($b, $di, 4) -ne "data") { $di += 8 + [BitConverter]::ToInt32($b, $di + 4) }
  $H = $di + 8; $sr = [BitConverter]::ToInt32($b, 24)
  $n = [int](([BitConverter]::ToInt32($b, $di + 4)) / 2); $s0 = 0; $s1 = $n - 1
  while ($s0 -lt $n -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s0 * 2)) -lt 500) { $s0++ }
  while ($s1 -gt $s0 -and [Math]::Abs([BitConverter]::ToInt16($b, $H + $s1 * 2)) -lt 500) { $s1-- }
  $s0 = [Math]::Max(0, $s0 - 500); $s1 = [Math]::Min($n - 1, $s1 + [int]($sr * 0.12))
  $maxQuiet = [int]($sr * 0.09); $run = 0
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
foreach ($l in $LINES) {
  $path = Join-Path $root ("sound\f_" + $l[0] + ".wav")
  $tmp = Join-Path $env:TEMP ("gdf_" + [guid]::NewGuid().ToString("N") + ".wav")
  $syn.SetOutputToWaveFile($tmp, $fmt); $syn.SpeakSsml((Build-Ssml $l[1] $l[2] $l[3])); $syn.SetOutputToNull()
  Trim-Wav $tmp $path
  Remove-Item $tmp -ErrorAction SilentlyContinue
  Write-Host ("f_" + $l[0] + ".wav  " + [Math]::Round((Get-Item $path).Length / 44100, 1) + "s")
}
$syn.Dispose()
