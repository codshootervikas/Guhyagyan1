@echo off
title Reset Guhya Gyan Admin Passcode
cls
cd /d "%~dp0"
echo ==========================================================
echo    Guhya Gyan Foundation - Master Admin Passcode Reset
echo ==========================================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$secFile = 'data\admin-security.json'; $data = @{ adminPasscode = 'guhya2026'; updatedAt = (Get-Date).ToString('o'); resetBy = 'Reset_Admin_Password.bat' } | ConvertTo-Json -Compress; [System.IO.File]::WriteAllText($secFile, $data, [System.Text.Encoding]::UTF8); Write-Host 'SUCCESS: Admin Passcode has been reset to: guhya2026' -ForegroundColor Green"
echo.
echo ==========================================================
echo  Valid Admin Passcodes:
echo    1) guhya2026  (Default Master Admin)
echo    2) Vikas@123  (Owner Password)
echo.
echo  Admin Portal URL:  http://127.0.0.1:3000/admin.html
echo ==========================================================
echo.
pause
