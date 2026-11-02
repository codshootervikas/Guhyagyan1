# Guhya Gyan Development Server
# Single-instance HTTP Server with complete API endpoints

$port = 3000
$baseDir = $PSScriptRoot
if (-not $baseDir) { $baseDir = (Get-Location).Path }

# Load .env configuration if present
$envFile = Join-Path $baseDir ".env"
$supabaseUrl = ""
$supabaseAnonKey = ""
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
            }
        }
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
    } catch {}
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://127.0.0.1:$port/"
$listener.Prefixes.Add($prefix)

try {
    $listener.Start()
    Write-Host "Server started at $prefix" -ForegroundColor Green
} catch {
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
                    SUPABASE_URL = $supabaseUrl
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
                } catch {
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
                    } catch {}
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
                        updatedAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
                    } | ConvertTo-Json -Compress

                    $secFile = Join-Path $dataDir "admin-security.json"
                    [System.IO.File]::WriteAllText($secFile, $secData, [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"Admin passcode updated successfully"}'
                    $res.StatusCode = 200
                } catch {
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
                    } else {
                        $secData = @{
                            adminPasscode = "guhya2026"
                            updatedAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
                            resetBy = "Emergency Recovery Key"
                        } | ConvertTo-Json -Compress

                        $secFile = Join-Path $dataDir "admin-security.json"
                        [System.IO.File]::WriteAllText($secFile, $secData, [System.Text.Encoding]::UTF8)
                        $respJson = '{"success":true,"message":"Admin passcode has been reset to default: guhya2026","adminPasscode":"guhya2026"}'
                        $res.StatusCode = 200
                    }
                } catch {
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
                } catch {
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
                } catch {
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
                } catch {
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
                } catch {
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
                } catch {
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

            # Static file serving
            $relPath = $rawUrl.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            $filePath = Join-Path $baseDir $relPath

            if (-not (Test-Path $filePath -PathType Leaf)) {
                if ($relPath -like "*harinama-chintamani-poster.jpg" -and (Test-Path $posterSource)) {
                    try {
                        if (-not (Test-Path $posterDest)) {
                            Copy-Item -Path $posterSource -Destination $posterDest -Force
                        }
                    } catch {}
                    $filePath = if (Test-Path $posterDest) { $posterDest } else { $posterSource }
                }
            }

            if (Test-Path $filePath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
                $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
                $res.ContentType = $contentType
                $res.Headers.Add("Cache-Control", "no-cache")
                
                $fileBytes = [System.IO.File]::ReadAllBytes($filePath)
                $res.ContentLength64 = $fileBytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($fileBytes, 0, $fileBytes.Length)
                }
                $res.OutputStream.Close()
            } else {
                $res.StatusCode = 404
                $errBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $res.ContentLength64 = $errBytes.Length
                if ($req.HttpMethod -ne "HEAD") {
                    $res.OutputStream.Write($errBytes, 0, $errBytes.Length)
                }
                $res.OutputStream.Close()
            }
        } catch {
            Write-Host "Request error: $($_.Exception.Message)" -ForegroundColor DarkYellow
            try { $res.OutputStream.Close() } catch {}
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
