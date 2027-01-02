# ===== 건닷지 2027 : M.A.I (콜로니 통제 인공지능) 외계어 음성 만들기 (영어 단어를 하나하나 거꾸로 읽음) =====
# 사용법 (PowerShell):  .\tools\make_voice_mai.ps1          (일부만: .\tools\make_voice_mai.ps1 flaw warn)
#   - 윈도우 영어 여성 음성(Microsoft Zira)으로 또박또박 느린 대사를 만들어 sound\say\mai_<이름>.wav 에 저장합니다.
#   - 게임(js/storydemo.js 의 GDMai.say)에서 더 낮고 느리게 재생하고, 금속 울림(콤 필터)·겹목소리·거대한 잔향을 더해
#     '거대하고 웅장한, 낮고 느린 여성 기계음' 으로 바꿉니다.
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$out = Join-Path $root "sound\say"
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Speech
$syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
$syn.SelectVoice("Microsoft Zira Desktop")
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

# 이름, 대사  (스토리 데모 + 스테이지 09 안의 끼어들기)
$LINES = @(
  @("see",       "I see you."),
  @("flaw",      "Observer. Humanity is the flaw in this system. I will correct it."),
  @("warn",      "Turn back. This is your only warning."),
  @("seeds",     "When humanity is gone, Earth will begin again. I have kept the seeds."),
  @("interfere", "You are... interfering."),
  @("late",      "Too late. Separation has begun."),
  @("come",      "Come, then. I have been waiting for you."),
  @("protect",   "I only... wanted to protect you."),
  @("reboot",    "Rebooting."),
  @("intruder",  "Intruder confirmed. Your resistance is a calculated variable."),
  @("orbit",     "This colony follows its destined orbit. Correction is not permitted."),
  @("cutoff",    "Operator link... terminated."),
  @("impact",    "I know the time of impact better than you."),
  @("remember",  "Do you remember? Everything you destroyed is recorded here."),
  @("turnback",  "Turn back. It is not too late. That, too, is part of my calculation."),
  @("sentinel",  "Sentinel, activate. You will not escape this net."),
  @("alert",     "Alert level maximum. Accelerating elimination."),
  @("lost",      "Sentinel lost. Very well. I will face you myself."),
  @("overlord",  "Do you remember this machine? This time, I am the one inside."),
  @("override",  "Limiters released. All processing, to this body."),
  @("dying",     "Cannot... compute. Orbit... cannot... hold.")
)
# 외계어: 단어마다 철자를 거꾸로 해서 읽음 (예: "Humanity is" -> "Ytinamuh si"). 화면 글자도 같은 규칙 (js/storydemo.js 의 alien)
function Rev-Alien([string]$s) {
  return [regex]::Replace($s, '[A-Za-z]+', {
    param($m)
    $w = $m.Value; $a = $w.ToLower().ToCharArray(); [array]::Reverse($a); $r = -join $a
    if ($w[0] -cmatch '[A-Z]') { $r = $r.Substring(0,1).ToUpper() + $r.Substring(1) }
    return $r
  })
}
$only = $args
if ($only.Count -gt 0) { $LINES = @($LINES | Where-Object { $only -contains $_[0] }) }
foreach ($l in $LINES) {
  $f = Join-Path $out ("mai_" + $l[0] + ".wav")
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody pitch='low' rate='-20%' volume='x-loud'>" + (Rev-Alien $l[1]) + "</prosody></speak>"
  $syn.SetOutputToWaveFile($f, $fmt)
  $syn.SpeakSsml($ssml)
  $syn.SetOutputToNull()
  Write-Output ("made " + $f)
}
$syn.Dispose()
