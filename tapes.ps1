$ErrorActionPreference='Stop'
$speaker=New-Object -ComObject SAPI.SpVoice
$speaker.Voice=$speaker.GetVoices('Name=Microsoft Zira Desktop').Item(0)
$folder=New-Item -ItemType Directory -Force -Path ./public/tapes
$rows=node --input-type=module -e "import {archive} from './game/sim/archive.mjs';console.log(JSON.stringify(archive.filter(r=>r.tape)))" | ConvertFrom-Json
foreach ($line in $rows) {
  $stream=New-Object -ComObject SAPI.SpFileStream
  $stream.Format.Type=18
  $stream.Open("$folder/$($line.night).wav",3)
  $speaker.AudioOutputStream=$stream
  $speaker.Speak($line.text)
  $stream.Close()
}
Get-ChildItem public/tapes | Select-Object Name,Length
