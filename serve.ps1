# Guhya Gyan Development Server
# Single-instance HTTP Server with complete API endpoints

$port = 3000
$baseDir = $PSScriptRoot
if (-not $baseDir) { $baseDir = (Get-Location).Path }

# Load .env configuration if present
$envFile = Join-Path $baseDir ".env"
$supabaseUrl = ""
$supabaseAnonKey = ""
$smtpHost = ""
$smtpPort = 587
$smtpUser = ""
$smtpPass = ""
$smtpFrom = ""
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#")) {
            $parts = $line.Split('=', 2)
            if ($parts.Length -eq 2) {
                $k = $parts[0].Trim()
                $v = $parts[1].Trim().Trim('"').Trim("'")
                if ($k -eq "SUPABASE_URL") { $supabaseUrl = $v }
                if ($k -eq "SUPABASE_ANON_KEY") { $supabaseAnonKey = $v }
                if ($k -eq "SMTP_HOST") { $smtpHost = $v }
                if ($k -eq "SMTP_PORT") { try { $smtpPort = [int]$v } catch {} }
                if ($k -eq "SMTP_USER") { $smtpUser = $v }
                if ($k -eq "SMTP_PASS") { $smtpPass = $v }
                if ($k -eq "SMTP_FROM") { $smtpFrom = $v }
            }
        }
    }
}

function Send-ResetEmail($toEmail, $seekerName, $resetLink) {
    if (-not $smtpHost -or -not $smtpUser) {
        return $false
    }
    try {
        $smtp = New-Object System.Net.Mail.SmtpClient($smtpHost, [int]$smtpPort)
        $smtp.EnableSsl = $true
        $smtp.Credentials = New-Object System.Net.NetworkCredential($smtpUser, $smtpPass)

        $mail = New-Object System.Net.Mail.MailMessage
        $fromAddr = if ($smtpFrom) { $smtpFrom } else { $smtpUser }
        $mail.From = New-Object System.Net.Mail.MailAddress($fromAddr, "Guhya Gyan Foundation")
        $mail.To.Add($toEmail)
        $mail.Subject = "Password Reset Link - Guhya Gyan Inner Sanctum"
        $mail.IsBodyHtml = $true

        $body = "<!DOCTYPE html><html><body style='font-family: Arial, sans-serif; background-color: #0b0402; color: #f5ede6; padding: 25px;'>" +
        "<div style='max-width: 520px; margin: 0 auto; background: #1c0a03; border: 1px solid #f59e0b; border-radius: 16px; padding: 28px;'>" +
        "<h1 style='color: #f59e0b; text-align: center; margin: 0 0 6px 0; font-size: 22px;'>Guhya Gyan Foundation</h1>" +
        "<p style='color: #d1d5db; font-size: 14px;'>Hare Krishna <b>" + $seekerName + "</b>,</p>" +
        "<p style='font-size: 14px; color: #d1d5db;'>A request was received to reset the password for your sacred seeker account. Click the button below to create your new password:</p>" +
        "<div style='text-align: center; margin: 24px 0;'><a href='" + $resetLink + "' style='background: #f59e0b; color: #000; font-weight: bold; text-decoration: none; padding: 12px 28px; border-radius: 9999px; display: inline-block;'>Create New Password</a></div>" +
        "<p style='font-size: 12px; color: #9ca3af;'>If the button does not work, copy and paste this link:<br><a href='" + $resetLink + "' style='color: #f59e0b; word-break: break-all;'>" + $resetLink + "</a></p>" +
        "<p style='font-size: 11px; color: #9ca3af; border-top: 1px solid rgba(245, 158, 11, 0.2); padding-top: 12px; margin-top: 20px;'>This link is valid for 1 hour. If you did not request this, please ignore this email.</p>" +
        "</div></body></html>"

        $mail.Body = $body
        $smtp.Send($mail)
        $mail.Dispose()
        $smtp.Dispose()
        return $true
    }
    catch {
        Write-Host "SMTP Send Error: $($_.Exception.Message)" -ForegroundColor Yellow
        return $false
    }
}

# Ensure asset directories exist
$assetsImgDir = Join-Path $baseDir "assets\images"
if (-not (Test-Path $assetsImgDir)) {
    New-Item -ItemType Directory -Path $assetsImgDir -Force | Out-Null
}

$posterSource = "C:\Users\lenovo\.gemini\antigravity\brain\a8b6de61-1b9c-4714-a7ee-502e9db1d300\harinama_chintamani_poster_1793263858600.jpg"
$posterDest = Join-Path $assetsImgDir "harinama-chintamani-poster.jpg"
if ((Test-Path $posterSource) -and (-not (Test-Path $posterDest))) {
    try {
        Copy-Item -Path $posterSource -Destination $posterDest -Force
    }
    catch {}
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://127.0.0.1:$port/"
$listener.Prefixes.Add($prefix)

try {
    $listener.Start()
    Write-Host "Server started at $prefix" -ForegroundColor Green
}
catch {
    Write-Host "Failed to start server on $prefix : $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

$mimeTypes = @{
    ".html"  = "text/html; charset=utf-8"
    ".css"   = "text/css; charset=utf-8"
    ".js"    = "application/javascript; charset=utf-8"
    ".json"  = "application/json; charset=utf-8"
    ".jpg"   = "image/jpeg"
    ".jpeg"  = "image/jpeg"
    ".png"   = "image/png"
    ".svg"   = "image/svg+xml"
    ".ico"   = "image/x-icon"
    ".webp"  = "image/webp"
    ".woff"  = "font/woff"
    ".woff2" = "font/woff2"
    ".ttf"   = "font/ttf"
}

$dataDir = Join-Path $baseDir "data"
if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Path $dataDir -Force | Out-Null }

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $req = $context.Request
        $res = $context.Response

        try {
            $rawUrl = $req.RawUrl.Split('?')[0]
            if ($rawUrl -eq "/" -or [string]::IsNullOrEmpty($rawUrl)) {
                $rawUrl = "/index.html"
            }

            # 1. Config endpoint
            if ($rawUrl -eq "/api/config") {
                $configJson = @{
                    SUPABASE_URL      = $supabaseUrl
                    SUPABASE_ANON_KEY = $supabaseAnonKey
                } | ConvertTo-Json -Compress

                $bytes = [System.Text.Encoding]::UTF8.GetBytes($configJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($bytes, 0, $bytes.Length)
                }
                $res.OutputStream.Close()
                continue
            }

            # 2. Save Notice endpoint
            if ($rawUrl -eq "/api/save-notice" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $noticeFile = Join-Path $dataDir "class-notice.json"
                    [System.IO.File]::WriteAllText($noticeFile, $body, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Notice saved successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 3. Get Admin Passcode endpoint
            if ($rawUrl -eq "/api/admin-passcode" -and ($req.HttpMethod -eq "GET" -or $req.HttpMethod -eq "HEAD")) {
                $secFile = Join-Path $dataDir "admin-security.json"
                $pass = "guhya2026"
                if (Test-Path $secFile) {
                    try {
                        $parsed = Get-Content $secFile -Raw | ConvertFrom-Json
                        if ($parsed.adminPasscode) { $pass = $parsed.adminPasscode }
                    }
                    catch {}
                }
                $respJson = @{ adminPasscode = $pass } | ConvertTo-Json -Compress
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($bytes, 0, $bytes.Length)
                }
                $res.OutputStream.Close()
                continue
            }

            # 4. Save Admin Passcode endpoint
            if ($rawUrl -eq "/api/save-admin-passcode" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $newPass = if ($parsed.adminPasscode) { $parsed.adminPasscode } else { $parsed.passcode }
                    if (-not $newPass -or $newPass.Length -lt 4) {
                        throw "Passcode must be at least 4 characters"
                    }

                    $secData = @{
                        adminPasscode = $newPass
                        updatedAt     = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
                    } | ConvertTo-Json -Compress

                    $secFile = Join-Path $dataDir "admin-security.json"
                    [System.IO.File]::WriteAllText($secFile, $secData, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Admin passcode updated successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 5. Reset Admin Passcode endpoint (Emergency Recovery Key)
            if ($rawUrl -eq "/api/reset-admin-passcode" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $recoveryKey = if ($parsed.recoveryKey) { $parsed.recoveryKey.ToString().Trim() } else { "" }

                    if ($recoveryKey -ne "GUHYA-RESET-108") {
                        $respJson = '{"success":false,"error":"Invalid emergency recovery key."}'
                        $res.StatusCode = 403
                    }
                    else {
                        $secData = @{
                            adminPasscode = "guhya2026"
                            updatedAt     = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
                            resetBy       = "Emergency Recovery Key"
                        } | ConvertTo-Json -Compress

                        $secFile = Join-Path $dataDir "admin-security.json"
                        [System.IO.File]::WriteAllText($secFile, $secData, [System.Text.Encoding]::UTF8)
                        $respJson = '{"success":true,"message":"Admin passcode has been reset to default: guhya2026","adminPasscode":"guhya2026"}'
                        $res.StatusCode = 200
                    }
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 6. Get Seekers endpoint (GET)
            if ($rawUrl -eq "/api/seekers" -and ($req.HttpMethod -eq "GET" -or $req.HttpMethod -eq "HEAD")) {
                $seekersFile = Join-Path $dataDir "seekers.json"
                $seekersJson = "[]"
                if (Test-Path $seekersFile) {
                    $seekersJson = [System.IO.File]::ReadAllText($seekersFile, [System.Text.Encoding]::UTF8)
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($seekersJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($bytes, 0, $bytes.Length)
                }
                $res.OutputStream.Close()
                continue
            }

            # 7. Save Seekers endpoint (POST)
            if ($rawUrl -eq "/api/save-seekers" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $seekersFile = Join-Path $dataDir "seekers.json"
                    [System.IO.File]::WriteAllText($seekersFile, $body, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Seekers saved successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 7b. Auth Register endpoint (POST)
            if ($rawUrl -eq "/api/auth/register" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $email = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    $pass = if ($parsed.password) { $parsed.password.ToString().Trim() } else { "" }
                    $name = if ($parsed.name) { $parsed.name.ToString().Trim() } else { $email.Split('@')[0] }
                    $path = if ($parsed.path) { $parsed.path.ToString().Trim() } else { "Classical Yoga & Meditation" }
                    $level = if ($parsed.level) { $parsed.level.ToString().Trim() } else { "Beginning Seeker (Aarambha)" }
                    $avatar = if ($parsed.avatar) { $parsed.avatar.ToString().Trim() } else { [char]0xD83E + [char]0xDEB7 }
                    $intention = if ($parsed.intention) { $parsed.intention.ToString().Trim() } else { "Cultivating peace and divine truth within." }

                    if (-not $email -or -not ($email -like "*@*.*")) {
                        throw "Please enter a valid email address."
                    }
                    if (-not $pass -or $pass.Length -lt 4) {
                        throw "Passphrase must be at least 4 characters."
                    }

                    $seekersFile = Join-Path $dataDir "seekers.json"
                    $seekersList = [System.Collections.ArrayList]@()
                    if (Test-Path $seekersFile) {
                        try {
                            $existing = Get-Content $seekersFile -Raw -Encoding UTF8 | ConvertFrom-Json
                            if ($existing) {
                                foreach ($s in $existing) { [void]$seekersList.Add($s) }
                            }
                        }
                        catch {}
                    }

                    $found = $null
                    foreach ($s in $seekersList) {
                        if ($s.email -and $s.email.ToLower() -eq $email) {
                            $found = $s
                            break
                        }
                    }

                    if ($found) {
                        $found.password = $pass
                        if ($name) { $found.name = $name }
                        if ($path) { $found.path = $path }
                        if ($level) { $found.level = $level }
                        if ($avatar) { $found.avatar = $avatar }
                    }
                    else {
                        $nowStr = (Get-Date).ToString("MMM d, yyyy")
                        $found = @{
                            id            = "seeker-" + [System.DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                            name          = $name
                            spiritualName = $name
                            email         = $email
                            password      = $pass
                            path          = $path
                            level         = $level
                            avatar        = $avatar
                            sadhanaStreak = 1
                            joinedDate    = $nowStr
                            intention     = $intention
                            source        = "cloud"
                        }
                        [void]$seekersList.Add($found)
                    }

                    $seekersJson = $seekersList | ConvertTo-Json -Depth 5 -Compress
                    [System.IO.File]::WriteAllText($seekersFile, $seekersJson, [System.Text.Encoding]::UTF8)

                    $respObj = @{
                        success = $true
                        message = "Seeker successfully registered"
                        user    = $found
                    }
                    $respJson = $respObj | ConvertTo-Json -Compress
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 400
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 7c. Auth Login endpoint (POST)
            if ($rawUrl -eq "/api/auth/login" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $email = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    $pass = if ($parsed.password) { $parsed.password.ToString().Trim() } else { "" }

                    if (-not $email) { throw "Please enter registered email." }
                    if (-not $pass) { throw "Please enter passphrase." }

                    $seekersFile = Join-Path $dataDir "seekers.json"
                    $seekersList = @()
                    if (Test-Path $seekersFile) {
                        try {
                            $seekersList = Get-Content $seekersFile -Raw -Encoding UTF8 | ConvertFrom-Json
                        }
                        catch {}
                    }

                    $found = $null
                    foreach ($s in $seekersList) {
                        if ($s.email -and $s.email.ToLower() -eq $email) {
                            $found = $s
                            break
                        }
                    }

                    if (-not $found) {
                        throw "No seeker found with this registered email. Please verify or register first."
                    }

                    $expectedPass = if ($found.password) { $found.password.ToString().Trim() } else { "" }
                    $isPassValid = $false

                    if ($expectedPass) {
                        if ($pass -eq $expectedPass -or $pass.ToLower() -eq $expectedPass.ToLower()) {
                            $isPassValid = $true
                        }
                    }
                    else {
                        # First time initialization if password was empty
                        $found.password = $pass
                        $isPassValid = $true
                        [System.IO.File]::WriteAllText($seekersFile, ($seekersList | ConvertTo-Json -Depth 5 -Compress), [System.Text.Encoding]::UTF8)
                    }

                    if (-not $isPassValid) {
                        throw "गलत पासवर्ड! (Incorrect Passphrase). Please enter the correct password."
                    }

                    $respObj = @{
                        success = $true
                        message = "Login successful"
                        user    = $found
                    }
                    $respJson = $respObj | ConvertTo-Json -Compress
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 400
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 8. Save Discourses endpoint
            if ($rawUrl -eq "/api/save-discourses" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $discFile = Join-Path $dataDir "discourses.json"
                    [System.IO.File]::WriteAllText($discFile, $body, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Discourses saved successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 9. Save Notifications endpoint
            if ($rawUrl -eq "/api/save-notifications" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $notifFile = Join-Path $dataDir "notifications.json"
                    [System.IO.File]::WriteAllText($notifFile, $body, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Notifications saved successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 10. Save Quizzes endpoint
            if ($rawUrl -eq "/api/save-quizzes" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $quizFile = Join-Path $dataDir "quizzes.json"
                    [System.IO.File]::WriteAllText($quizFile, $body, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Quizzes saved successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 11. Save Quiz Results endpoint
            if ($rawUrl -eq "/api/save-quiz-results" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $resFile = Join-Path $dataDir "quiz-results.json"
                    [System.IO.File]::WriteAllText($resFile, $body, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Quiz results saved successfully"}'
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 500
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 12. Forgot Password - Generate Reset Token & Dispatch Email
            if ($rawUrl -eq "/api/forgot-password" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $email = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    $origin = if ($parsed.origin) { $parsed.origin.ToString().Trim().TrimEnd('/') } else { "http://127.0.0.1:$port" }

                    if (-not $email -or -not ($email -like "*@*.*")) {
                        throw "Please provide a valid registered email address."
                    }

                    # Find user in seekers.json
                    $seekersFile = Join-Path $dataDir "seekers.json"
                    $seekers = @()
                    if (Test-Path $seekersFile) {
                        try {
                            $seekers = Get-Content $seekersFile -Raw -Encoding UTF8 | ConvertFrom-Json
                        }
                        catch {}
                    }

                    $seekerName = "Devoted Seeker"
                    $foundSeeker = $null
                    foreach ($s in $seekers) {
                        if ($s.email -and $s.email.ToLower() -eq $email) {
                            $foundSeeker = $s
                            if ($s.name) { $seekerName = $s.name }
                            break
                        }
                    }

                    if (-not $foundSeeker -and $email -eq "seeker@guhyagyan.org") {
                        $seekerName = "Ananda Giri"
                        $foundSeeker = @{ email = "seeker@guhyagyan.org"; name = "Ananda Giri" }
                    }

                    if (-not $foundSeeker) {
                        $seekerName = $email.Split('@')[0]
                        $foundSeeker = @{
                            id       = "seeker-" + [System.DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                            name     = $seekerName
                            email    = $email
                            password = ""
                            source   = "cloud"
                        }
                        $seekersList = [System.Collections.ArrayList]@()
                        if ($seekers) { foreach ($s in $seekers) { [void]$seekersList.Add($s) } }
                        [void]$seekersList.Add($foundSeeker)
                        [System.IO.File]::WriteAllText($seekersFile, ($seekersList | ConvertTo-Json -Depth 5 -Compress), [System.Text.Encoding]::UTF8)
                    }

                    # Generate secure token
                    $resetToken = [System.Guid]::NewGuid().ToString("N") + [System.Guid]::NewGuid().ToString("N").Substring(0, 8)
                    $now = (Get-Date).ToUniversalTime()
                    $expiresAt = $now.AddHours(1).ToString("yyyy-MM-ddTHH:mm:ssZ")
                    $resetRecord = @{
                        token     = $resetToken
                        email     = $email
                        name      = $seekerName
                        createdAt = $now.ToString("yyyy-MM-ddTHH:mm:ssZ")
                        expiresAt = $expiresAt
                        used      = $false
                        usedAt    = ""
                    }

                    # Save to password-resets.json
                    $resetsFile = Join-Path $dataDir "password-resets.json"
                    $resetsList = [System.Collections.ArrayList]@()
                    if (Test-Path $resetsFile) {
                        try {
                            $existingResets = Get-Content $resetsFile -Raw -Encoding UTF8 | ConvertFrom-Json
                            if ($existingResets) {
                                foreach ($er in $existingResets) { [void]$resetsList.Add($er) }
                            }
                        }
                        catch {}
                    }

                    [void]$resetsList.Add($resetRecord)
                    $resetsJson = $resetsList | ConvertTo-Json -Depth 5 -Compress
                    [System.IO.File]::WriteAllText($resetsFile, $resetsJson, [System.Text.Encoding]::UTF8)

                    $encodedEmail = [System.Uri]::EscapeDataString($email)
                    $resetUrl = $origin + "/reset-password.html?token=" + $resetToken + "&email=" + $encodedEmail

                    # Try sending email via SMTP
                    $smtpSuccess = Send-ResetEmail -toEmail $email -seekerName $seekerName -resetLink $resetUrl

                    # Log to sent-emails.json
                    $sentEmailsFile = Join-Path $dataDir "sent-emails.json"
                    $sentList = [System.Collections.ArrayList]@()
                    if (Test-Path $sentEmailsFile) {
                        try {
                            $existingSent = Get-Content $sentEmailsFile -Raw -Encoding UTF8 | ConvertFrom-Json
                            if ($existingSent) {
                                foreach ($es in $existingSent) { [void]$sentList.Add($es) }
                            }
                        }
                        catch {}
                    }

                    $emailLog = @{
                        to               = $email
                        seekerName       = $seekerName
                        subject          = "Password Reset Link"
                        resetUrl         = $resetUrl
                        sentAt           = $now.ToString("yyyy-MM-ddTHH:mm:ssZ")
                        deliveredViaSmtp = $smtpSuccess
                    }
                    [void]$sentList.Add($emailLog)
                    [System.IO.File]::WriteAllText($sentEmailsFile, ($sentList | ConvertTo-Json -Depth 5 -Compress), [System.Text.Encoding]::UTF8)

                    $respObj = @{
                        success          = $true
                        message          = "Password reset link has been dispatched to $email"
                        email            = $email
                        seekerName       = $seekerName
                        resetUrl         = $resetUrl
                        deliveredViaSmtp = $smtpSuccess
                    }
                    $respJson = $respObj | ConvertTo-Json -Compress
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 400
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 13. Verify Reset Token
            if ($rawUrl.StartsWith("/api/verify-reset-token")) {
                try {
                    $token = ""
                    $email = ""
                    if ($req.HttpMethod -eq "POST") {
                        $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                        $body = $reader.ReadToEnd()
                        $reader.Close()
                        $parsed = $body | ConvertFrom-Json
                        $token = if ($parsed.token) { $parsed.token.ToString().Trim() } else { "" }
                        $email = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    }
                    else {
                        $qIdx = $req.RawUrl.IndexOf('?')
                        if ($qIdx -ge 0) {
                            $qStr = $req.RawUrl.Substring($qIdx + 1)
                            $parts = $qStr.Split('&')
                            foreach ($p in $parts) {
                                $kv = $p.Split('=')
                                if ($kv.Length -eq 2) {
                                    $k = [System.Uri]::UnescapeDataString($kv[0])
                                    $v = [System.Uri]::UnescapeDataString($kv[1])
                                    if ($k -eq "token") { $token = $v }
                                    if ($k -eq "email") { $email = $v.ToLower().Trim() }
                                }
                            }
                        }
                    }

                    $resetsFile = Join-Path $dataDir "password-resets.json"
                    $isValid = $false
                    $matchedRecord = $null
                    if (Test-Path $resetsFile) {
                        $allResets = Get-Content $resetsFile -Raw -Encoding UTF8 | ConvertFrom-Json
                        $now = (Get-Date).ToUniversalTime()
                        foreach ($r in $allResets) {
                            if ($r.token -eq $token -and -not $r.used) {
                                if (-not $email -or $r.email.ToLower() -eq $email) {
                                    $exp = [DateTime]::Parse($r.expiresAt).ToUniversalTime()
                                    if ($now -le $exp) {
                                        $isValid = $true
                                        $matchedRecord = $r
                                        break
                                    }
                                }
                            }
                        }
                    }

                    if ($isValid) {
                        $respObj = @{
                            valid   = $true
                            email   = $matchedRecord.email
                            name    = $matchedRecord.name
                            message = "Token is valid"
                        }
                        $res.StatusCode = 200
                    }
                    else {
                        $respObj = @{
                            valid = $false
                            error = "This password reset link is invalid, expired, or has already been used. Please request a new link."
                        }
                        $res.StatusCode = 400
                    }
                    $respJson = $respObj | ConvertTo-Json -Compress
                }
                catch {
                    $respJson = '{"valid":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 400
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # 14. Complete Password Reset
            if ($rawUrl -eq "/api/reset-password" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $token = if ($parsed.token) { $parsed.token.ToString().Trim() } else { "" }
                    $email = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    $newPass = if ($parsed.newPassword) { $parsed.newPassword.ToString().Trim() } else { "" }

                    if (-not $newPass -or $newPass.Length -lt 4) {
                        throw "New password must be at least 4 characters."
                    }

                    # Verify token
                    $resetsFile = Join-Path $dataDir "password-resets.json"
                    if (-not (Test-Path $resetsFile)) {
                        throw "Password reset record not found. Please request a new link."
                    }

                    $allResets = [System.Collections.ArrayList]@()
                    $existingResets = Get-Content $resetsFile -Raw -Encoding UTF8 | ConvertFrom-Json
                    if ($existingResets) {
                        foreach ($er in $existingResets) { [void]$allResets.Add($er) }
                    }

                    $targetRecord = $null
                    $now = (Get-Date).ToUniversalTime()
                    foreach ($r in $allResets) {
                        if ($r.token -eq $token -and -not $r.used) {
                            if (-not $email -or $r.email.ToLower() -eq $email) {
                                $exp = [DateTime]::Parse($r.expiresAt).ToUniversalTime()
                                if ($now -le $exp) {
                                    $targetRecord = $r
                                    break
                                }
                            }
                        }
                    }

                    if (-not $targetRecord) {
                        throw "This reset link is invalid, expired, or has already been used. Please request a new link."
                    }

                    $targetEmail = $targetRecord.email.ToLower()

                    # Update password in data/seekers.json
                    $seekersFile = Join-Path $dataDir "seekers.json"
                    $seekers = [System.Collections.ArrayList]@()
                    if (Test-Path $seekersFile) {
                        try {
                            $existingSeekers = Get-Content $seekersFile -Raw -Encoding UTF8 | ConvertFrom-Json
                            if ($existingSeekers) {
                                foreach ($es in $existingSeekers) { [void]$seekers.Add($es) }
                            }
                        }
                        catch {}
                    }

                    $userUpdated = $null
                    foreach ($s in $seekers) {
                        if ($s.email -and $s.email.ToLower() -eq $targetEmail) {
                            $s.password = $newPass
                            $userUpdated = $s
                            break
                        }
                    }

                    if ($userUpdated) {
                        $seekersJson = $seekers | ConvertTo-Json -Depth 5 -Compress
                        [System.IO.File]::WriteAllText($seekersFile, $seekersJson, [System.Text.Encoding]::UTF8)
                    }

                    # Mark token as used
                    $targetRecord.used = $true
                    if ($targetRecord.PSObject.Properties['usedAt']) {
                        $targetRecord.usedAt = $now.ToString("yyyy-MM-ddTHH:mm:ssZ")
                    }
                    else {
                        $targetRecord | Add-Member -NotePropertyName 'usedAt' -NotePropertyValue $now.ToString("yyyy-MM-ddTHH:mm:ssZ") -Force
                    }
                    [System.IO.File]::WriteAllText($resetsFile, ($allResets | ConvertTo-Json -Depth 5 -Compress), [System.Text.Encoding]::UTF8)

                    $respObj = @{
                        success = $true
                        message = "Your sacred passphrase has been successfully updated! You can now log in."
                        email   = $targetEmail
                        name    = if ($userUpdated -and $userUpdated.name) { $userUpdated.name } else { $targetRecord.name }
                    }
                    $respJson = $respObj | ConvertTo-Json -Compress
                    $res.StatusCode = 200
                }
                catch {
                    $respJson = '{"success":false,"error":"' + $_.Exception.Message.Replace('"', '\"') + '"}'
                    $res.StatusCode = 400
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            # Static file serving
            $relPath = $rawUrl.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            $filePath = Join-Path $baseDir $relPath

            if (-not (Test-Path $filePath -PathType Leaf)) {
                if ($relPath -like "*harinama-chintamani-poster.jpg" -and (Test-Path $posterSource)) {
                    try {
                        if (-not (Test-Path $posterDest)) {
                            Copy-Item -Path $posterSource -Destination $posterDest -Force
                        }
                    }
                    catch {}
                    $filePath = if (Test-Path $posterDest) { $posterDest } else { $posterSource }
                }
            }

            if (Test-Path $filePath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
                $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
                $res.ContentType = $contentType
                $res.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
                $res.Headers.Add("Pragma", "no-cache")
                $res.Headers.Add("Expires", "0")
                
                $fileBytes = [System.IO.File]::ReadAllBytes($filePath)
                $res.ContentLength64 = $fileBytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($fileBytes, 0, $fileBytes.Length)
                }
                $res.OutputStream.Close()
            }
            else {
                $res.StatusCode = 404
                $errBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $res.ContentLength64 = $errBytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($errBytes, 0, $errBytes.Length)
                }
                $res.OutputStream.Close()
            }
        }
        catch {
            Write-Host "Request error: $($_.Exception.Message)" -ForegroundColor DarkYellow
            try { $res.OutputStream.Close() } catch {}
        }
    }
}
finally {
    $listener.Stop()
    $listener.Close()
}
