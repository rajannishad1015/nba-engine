@echo off
echo ========================================================
echo  Cleaning conflicting NBA Engine and zombie ports...
echo ========================================================

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ports = @(3000, 3001, 3002, 3030, 8000);" ^
  "foreach ($p in $ports) {" ^
  "  $lines = netstat -ano | Select-String \":$p\s.*LISTENING\";" ^
  "  foreach ($line in $lines) {" ^
  "    $parts = ($line -split '\s+') | Where-Object { $_ -ne '' };" ^
  "    $pidVal = $parts[-1];" ^
  "    if ($pidVal -and $pidVal -match '^\d+$' -and $pidVal -ne '0') {" ^
  "      Write-Host \"Terminating PID $pidVal holding port $p...\";" ^
  "      Stop-Process -Id $pidVal -Force -ErrorAction SilentlyContinue;" ^
  "    }" ^
  "  }" ^
  "}"

echo All target ports (3000, 3001, 3002, 3030, 8000) are clear!
