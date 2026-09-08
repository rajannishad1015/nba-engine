@echo off
echo ========================================================
echo  Stopping all NBA-Engine processes (Backend, Apps)...
echo ========================================================

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ports = @(3000, 3002, 3030, 8000);" ^
  "foreach ($p in $ports) {" ^
  "  $lines = netstat -ano | Select-String \":$p\s.*LISTENING\";" ^
  "  foreach ($line in $lines) {" ^
  "    $parts = ($line -split '\s+') | Where-Object { $_ -ne '' };" ^
  "    $pidVal = $parts[-1];" ^
  "    if ($pidVal -and $pidVal -match '^\d+$' -and $pidVal -ne '0') {" ^
  "      Write-Host \"Stopping process on port $p (PID: $pidVal)...\";" ^
  "      Stop-Process -Id $pidVal -Force -ErrorAction SilentlyContinue;" ^
  "    }" ^
  "  }" ^
  "}"

echo NBA Engine stopped successfully!
pause
