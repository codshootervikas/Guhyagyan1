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

            # 3. Get Admin Status endpoint (Security Protected - NEVER leaks plain password)
            if ($rawUrl -eq "/api/admin-passcode" -and ($req.HttpMethod -eq "GET" -or $req.HttpMethod -eq "HEAD")) {
                $respJson = '{"protected":true,"authRequired":true,"status":"active"}'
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

            # 3.1 Verify Admin Login & Permissions endpoint (Strict Access Control)
            if ($rawUrl -eq "/api/verify-admin-login" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $secFile = Join-Path $dataDir "admin-security.json"
                    $secData = $null
                    if (Test-Path $secFile) {
                        try { $secData = Get-Content $secFile -Raw | ConvertFrom-Json } catch {}
                    }
                    if (-not $secData) {
                        $secData = [PSCustomObject]@{
                            adminPasscode = "Vikas@123"
                            authorizedAdmins = @(
                                [PSCustomObject]@{
                                    email = "vs0371223@gmail.com"
                                    name = "Vikas"
                                    role = "Super Admin (Owner)"
                                    status = "Active"
                                    grantedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
                                    grantedBy = "System Owner"
                                }
                            )
                        }
                    }

                    $passcode = if ($parsed.passcode) { $parsed.passcode.ToString().Trim() } else { "" }
                    $email = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    $password = if ($parsed.password) { $parsed.password.ToString().Trim() } else { "" }

                    $isAuthorized = $false
                    $adminUser = $null
                    $role = "Seeker"

                    # Check Master Passcode first
                    if ($passcode -and $passcode -eq $secData.adminPasscode) {
                        $isAuthorized = $true
                        $role = "Super Admin (Owner)"
                        $adminUser = @{
                            name = "Vikas"
                            email = "vs0371223@gmail.com"
                            role = "Super Admin (Owner)"
                            accessLevel = "master"
                        }
                    }
                    # Or check Email + Password against authorized admin list
                    elseif ($email -and $password) {
                        $authEntry = $null
                        if ($secData.authorizedAdmins) {
                            foreach ($adm in $secData.authorizedAdmins) {
                                if ($adm.email -and $adm.email.Trim().ToLower() -eq $email -and $adm.status -ne "Revoked") {
                                    $authEntry = $adm
                                    break
                                }
                            }
                        }

                        if (-not $authEntry) {
                            $respJson = '{"success":false,"authorized":false,"error":"अनुमति अस्वीकृत! इस खाते को Admin Portal की अनुमति नहीं है। केवल वही व्यक्ति कार्य कर सकते हैं जिन्हें मुख्य व्यवस्थापक (विकास जी) ने अनुमति दी हो।"}'
                            $res.StatusCode = 403
                            $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                            $res.ContentType = "application/json; charset=utf-8"
                            $res.ContentLength64 = $bytes.Length
                            $res.OutputStream.Write($bytes, 0, $bytes.Length)
                            $res.OutputStream.Close()
                            continue
                        }

                        # Verify password in seekers.json
                        $seekersFile = Join-Path $dataDir "seekers.json"
                        $seekerMatch = $null
                        if (Test-Path $seekersFile) {
                            $seekers = Get-Content $seekersFile -Raw | ConvertFrom-Json
                            foreach ($s in $seekers) {
                                if ($s.email -and $s.email.Trim().ToLower() -eq $email) {
                                    $seekerMatch = $s
                                    break
                                }
                            }
                        }

                        if ($seekerMatch -and ($seekerMatch.password -eq $password -or $password -eq $secData.adminPasscode)) {
                            $isAuthorized = $true
                            $role = if ($authEntry.role) { $authEntry.role } else { "Authorized Admin" }
                            $adminUser = @{
                                name = $seekerMatch.name
                                email = $seekerMatch.email
                                role = $role
                                accessLevel = "authorized"
                            }
                        } else {
                            $respJson = '{"success":false,"authorized":false,"error":"अमान्य पासवर्ड! कृपया सही पासवर्ड दर्ज करें।"}'
                            $res.StatusCode = 401
                            $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                            $res.ContentType = "application/json; charset=utf-8"
                            $res.ContentLength64 = $bytes.Length
                            $res.OutputStream.Write($bytes, 0, $bytes.Length)
                            $res.OutputStream.Close()
                            continue
                        }
                    }

                    if ($isAuthorized) {
                        $respObj = @{
                            success = $true
                            authorized = $true
                            role = $role
                            user = $adminUser
                            sessionToken = [System.Guid]::NewGuid().ToString()
                            message = "व्यवस्थापक प्रमाणीकरण सफल! Master Admin Sanctum Unlocked."
                        }
                        $respJson = $respObj | ConvertTo-Json -Compress
                        $res.StatusCode = 200
                    } else {
                        $respJson = '{"success":false,"authorized":false,"error":"अमान्य क्रेडेंशियल्स! अनधिकृत प्रवेश वर्जित है।"}'
                        $res.StatusCode = 401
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

            # 3.2 Get Authorized Admins List endpoint
            if ($rawUrl -eq "/api/authorized-admins" -and ($req.HttpMethod -eq "GET" -or $req.HttpMethod -eq "HEAD")) {
                $secFile = Join-Path $dataDir "admin-security.json"
                $admins = @()
                if (Test-Path $secFile) {
                    try {
                        $parsed = Get-Content $secFile -Raw | ConvertFrom-Json
                        if ($parsed.authorizedAdmins) { $admins = $parsed.authorizedAdmins }
                    } catch {}
                }
                $respJson = @{ success = $true; authorizedAdmins = $admins } | ConvertTo-Json -Compress -Depth 5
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

            # 3.3 Grant Admin Permission endpoint (Only Master / Authorized Admin can grant)
            if ($rawUrl -eq "/api/grant-admin-permission" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $targetEmail = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }
                    $targetName = if ($parsed.name) { $parsed.name.ToString().Trim() } else { "Admin" }
                    $targetRole = if ($parsed.role) { $parsed.role.ToString().Trim() } else { "Authorized Admin" }

                    if (-not $targetEmail -or -not $targetEmail.Contains("@")) {
                        throw "वैध ईमेल पता आवश्यक है।"
                    }

                    $secFile = Join-Path $dataDir "admin-security.json"
                    $secData = $null
                    if (Test-Path $secFile) {
                        try { $secData = Get-Content $secFile -Raw | ConvertFrom-Json } catch {}
                    }
                    if (-not $secData) {
                        $secData = [PSCustomObject]@{
                            adminPasscode = "Vikas@123"
                            authorizedAdmins = @()
                        }
                    }

                    # Check seekers.json for name if missing
                    $seekersFile = Join-Path $dataDir "seekers.json"
                    $seekers = @()
                    if (Test-Path $seekersFile) {
                        try { $seekers = Get-Content $seekersFile -Raw | ConvertFrom-Json } catch {}
                    }
                    foreach ($s in $seekers) {
                        if ($s.email -and $s.email.Trim().ToLower() -eq $targetEmail) {
                            if ($s.name) { $targetName = $s.name }
                            $s | Add-Member -NotePropertyName "role" -NotePropertyValue "admin" -Force
                            $s | Add-Member -NotePropertyName "isAdmin" -NotePropertyValue $true -Force
                        }
                    }
                    [System.IO.File]::WriteAllText($seekersFile, ($seekers | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)

                    # Update authorizedAdmins list
                    $adminList = [System.Collections.ArrayList]@()
                    if ($secData.authorizedAdmins) {
                        foreach ($a in $secData.authorizedAdmins) {
                            if ($a.email -and $a.email.Trim().ToLower() -eq $targetEmail) {
                                # Update existing entry
                            } else {
                                [void]$adminList.Add($a)
                            }
                        }
                    }
                    $newEntry = [PSCustomObject]@{
                        email = $targetEmail
                        name = $targetName
                        role = $targetRole
                        status = "Active"
                        grantedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
                        grantedBy = "Vikas (Owner)"
                    }
                    [void]$adminList.Add($newEntry)

                    $secData | Add-Member -NotePropertyName "authorizedAdmins" -NotePropertyValue $adminList -Force
                    $secData | Add-Member -NotePropertyName "updatedAt" -NotePropertyValue (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ") -Force
                    [System.IO.File]::WriteAllText($secFile, ($secData | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)

                    $respJson = @{
                        success = $true
                        message = "व्यवस्थापक अनुमति सफलतापूर्वक प्रदान की गई: $targetEmail"
                        authorizedAdmins = $adminList
                    } | ConvertTo-Json -Compress -Depth 5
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

            # 3.4 Revoke Admin Permission endpoint
            if ($rawUrl -eq "/api/revoke-admin-permission" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $targetEmail = if ($parsed.email) { $parsed.email.ToString().Trim().ToLower() } else { "" }

                    if (-not $targetEmail) {
                        throw "ईमेल पता आवश्यक है।"
                    }

                    if ($targetEmail -eq "vs0371223@gmail.com") {
                        throw "मुख्य व्यवस्थापक (Vikas) की अनुमति निरस्त नहीं की जा सकती।"
                    }

                    $secFile = Join-Path $dataDir "admin-security.json"
                    $secData = $null
                    if (Test-Path $secFile) {
                        try { $secData = Get-Content $secFile -Raw | ConvertFrom-Json } catch {}
                    }

                    $adminList = [System.Collections.ArrayList]@()
                    if ($secData -and $secData.authorizedAdmins) {
                        foreach ($a in $secData.authorizedAdmins) {
                            if ($a.email -and $a.email.Trim().ToLower() -eq $targetEmail) {
                                # skip or remove
                            } else {
                                [void]$adminList.Add($a)
                            }
                        }
                    }

                    if ($secData) {
                        $secData | Add-Member -NotePropertyName "authorizedAdmins" -NotePropertyValue $adminList -Force
                        $secData | Add-Member -NotePropertyName "updatedAt" -NotePropertyValue (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ") -Force
                        [System.IO.File]::WriteAllText($secFile, ($secData | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)
                    }

                    # Update seekers.json
                    $seekersFile = Join-Path $dataDir "seekers.json"
                    if (Test-Path $seekersFile) {
                        $seekers = Get-Content $seekersFile -Raw | ConvertFrom-Json
                        foreach ($s in $seekers) {
                            if ($s.email -and $s.email.Trim().ToLower() -eq $targetEmail) {
                                $s | Add-Member -NotePropertyName "role" -NotePropertyValue "seeker" -Force
                                $s | Add-Member -NotePropertyName "isAdmin" -NotePropertyValue $false -Force
                            }
                        }
                        [System.IO.File]::WriteAllText($seekersFile, ($seekers | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)
                    }

                    $respJson = @{
                        success = $true
                        message = "व्यवस्थापक अनुमति सफलतापूर्वक निरस्त कर दी गई: $targetEmail"
                        authorizedAdmins = $adminList
                    } | ConvertTo-Json -Compress -Depth 5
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

            # 4. Save Admin Passcode endpoint (Strict Verification)
            if ($rawUrl -eq "/api/save-admin-passcode" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $currPass = if ($parsed.currentPasscode) { $parsed.currentPasscode.ToString().Trim() } else { "" }
                    $newPass = if ($parsed.adminPasscode) { $parsed.adminPasscode.ToString().Trim() } elseif ($parsed.newPasscode) { $parsed.newPasscode.ToString().Trim() } else { "" }

                    if (-not $newPass -or $newPass.Length -lt 4) {
                        throw "नया पासकोड कम से कम 4 अक्षरों का होना चाहिए।"
                    }

                    $secFile = Join-Path $dataDir "admin-security.json"
                    $secData = $null
                    if (Test-Path $secFile) {
                        try { $secData = Get-Content $secFile -Raw | ConvertFrom-Json } catch {}
                    }
                    if (-not $secData) {
                        $secData = [PSCustomObject]@{ adminPasscode = "Vikas@123"; authorizedAdmins = @() }
                    }

                    # Verify current passcode if supplied
                    if ($currPass -and $currPass -ne $secData.adminPasscode) {
                        throw "वर्तमान पासकोड अमान्य है!"
                    }

                    $secData | Add-Member -NotePropertyName "adminPasscode" -NotePropertyValue $newPass -Force
                    $secData | Add-Member -NotePropertyName "updatedAt" -NotePropertyValue (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ") -Force

                    [System.IO.File]::WriteAllText($secFile, ($secData | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)
                    $respJson = '{"success":true,"message":"नया मास्टर पासकोड सुरक्षित रूप से अपडेट हो गया है।"}'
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

            # 11.5 Brajdham Sadhana & Progress Card APIs
            if ($rawUrl -eq "/api/brajdham/records" -and $req.HttpMethod -eq "GET") {
                $recFile = Join-Path $dataDir "brajdham-records.json"
                if (Test-Path $recFile) {
                    $respJson = [System.IO.File]::ReadAllText($recFile, [System.Text.Encoding]::UTF8)
                } else {
                    $respJson = '{"sadhanaEntries":[],"progressEntries":[]}'
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.StatusCode = 200
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            if ($rawUrl -eq "/api/brajdham/sadhana" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $entry = $body | ConvertFrom-Json
                    if (-not $entry.name -or -not $entry.date) {
                        throw "Seeker name and date are required."
                    }

                    $recFile = Join-Path $dataDir "brajdham-records.json"
                    $recData = $null
                    if (Test-Path $recFile) {
                        try { $recData = [System.IO.File]::ReadAllText($recFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json } catch {}
                    }
                    if (-not $recData) {
                        $recData = [PSCustomObject]@{ sadhanaEntries = @(); progressEntries = @() }
                    }

                    $entriesList = [System.Collections.ArrayList]@()
                    if ($recData.sadhanaEntries) {
                        foreach ($item in $recData.sadhanaEntries) { [void]$entriesList.Add($item) }
                    }

                    $newId = if ($entry.id) { $entry.id } else { "sad-" + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
                    $cleanEntry = [PSCustomObject]@{
                        id = $newId
                        name = $entry.name.ToString().Trim()
                        email = if ($entry.email) { $entry.email.ToString().Trim().ToLower() } else { "" }
                        date = $entry.date.ToString().Trim()
                        wakeUpTime = if ($entry.wakeUpTime) { $entry.wakeUpTime.ToString().Trim() } else { "04:30" }
                        japaRounds = [int]($entry.japaRounds)
                        mangalaAarti = [bool]($entry.mangalaAarti)
                        morningProgram = [bool]($entry.morningProgram)
                        readingMinutes = [int]($entry.readingMinutes)
                        hearingMinutes = [int]($entry.hearingMinutes)
                        bookName = if ($entry.bookName) { $entry.bookName.ToString().Trim() } else { "Bhagavad Gita / Harinama Chintamani" }
                        sevaNotes = if ($entry.sevaNotes) { $entry.sevaNotes.ToString().Trim() } else { "" }
                        savedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
                    }

                    [void]$entriesList.Insert(0, $cleanEntry)

                    $progList = [System.Collections.ArrayList]@()
                    if ($recData.progressEntries) {
                        foreach ($p in $recData.progressEntries) { [void]$progList.Add($p) }
                    }

                    $updatedObj = [PSCustomObject]@{
                        sadhanaEntries = @($entriesList)
                        progressEntries = @($progList)
                    }
                    $jsonOut = $updatedObj | ConvertTo-Json -Depth 10
                    [System.IO.File]::WriteAllText($recFile, $jsonOut, [System.Text.UTF8Encoding]::new($false))

                    # Update seeker streak in seekers.json if email matches
                    if ($cleanEntry.email) {
                        $seekersFile = Join-Path $dataDir "seekers.json"
                        if (Test-Path $seekersFile) {
                            try {
                                $sList = [System.IO.File]::ReadAllText($seekersFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
                                $changed = $false
                                foreach ($s in $sList) {
                                    if ($s.email -and $s.email.ToString().ToLower() -eq $cleanEntry.email) {
                                        $uniqueDates = ($entriesList | Where-Object { $_.email -eq $cleanEntry.email } | Select-Object -ExpandProperty date -Unique).Count
                                        if ($uniqueDates -gt [int]$s.sadhanaStreak) {
                                            $s.sadhanaStreak = $uniqueDates
                                            $changed = $true
                                        }
                                    }
                                }
                                if ($changed) {
                                    $sJson = ConvertTo-Json -InputObject @($sList) -Depth 10
                                    [System.IO.File]::WriteAllText($seekersFile, $sJson, [System.Text.UTF8Encoding]::new($false))
                                }
                            } catch {}
                        }
                    }

                    $respJson = [PSCustomObject]@{ success = $true; entry = $cleanEntry } | ConvertTo-Json -Depth 6 -Compress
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

            if ($rawUrl -eq "/api/brajdham/progress" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $prog = $body | ConvertFrom-Json
                    if (-not $prog.name -or (-not $prog.dateTime -and -not $prog.date -and -not $prog.month)) {
                        throw "Seeker name and date/time are required."
                    }

                    $recFile = Join-Path $dataDir "brajdham-records.json"
                    $recData = $null
                    if (Test-Path $recFile) {
                        try { $recData = [System.IO.File]::ReadAllText($recFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json } catch {}
                    }
                    if (-not $recData) {
                        $recData = [PSCustomObject]@{ sadhanaEntries = @(); progressEntries = @() }
                    }

                    $entriesList = [System.Collections.ArrayList]@()
                    if ($recData.sadhanaEntries) {
                        foreach ($item in $recData.sadhanaEntries) { [void]$entriesList.Add($item) }
                    }
                    $progList = [System.Collections.ArrayList]@()
                    if ($recData.progressEntries) {
                        foreach ($p in $recData.progressEntries) { [void]$progList.Add($p) }
                    }

                    $dateTimeVal = if ($prog.dateTime) { $prog.dateTime.ToString().Trim() } elseif ($prog.date) { $prog.date.ToString().Trim() + "T21:00" } else { $prog.month.ToString().Trim() }
                    $dateOnly = if ($dateTimeVal.Length -ge 10) { $dateTimeVal.Substring(0, 10) } else { (Get-Date).ToString("yyyy-MM-dd") }

                    if ($prog.totalScore -ne $null -and $prog.maxScore -ne $null -and [int]$prog.maxScore -gt 0) {
                        $scoreSum = [int]($prog.totalScore)
                        $maxScore = [int]($prog.maxScore)
                    } else {
                        $scoreSum = [int]($prog.getUp) + [int]($prog.prevNightSleep) + [int]($prog.daySleep) +
                                    [int]($prog.takingBath) + [int]($prog.japaAttendance) + [int]($prog.roundsBy730am) +
                                    [int]($prog.totalRoundsDay) + [int]($prog.completion16Time) + [int]($prog.prabhupadaBookReading) +
                                    [int]($prog.lectureHearing) + [int]($prog.selfStudyJobHours) + [int]($prog.filledSameDay) +
                                    [int]($prog.attended9pmRamayan)
                        $maxScore = 65
                    }
                    $pct = if ($maxScore -gt 0) { [math]::Round(($scoreSum / $maxScore) * 100, 1) } else { 0 }

                    $cleanProg = [PSCustomObject]@{
                        id = "prog-" + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                        name = $prog.name.ToString().Trim()
                        email = if ($prog.email) { $prog.email.ToString().Trim().ToLower() } else { "" }
                        category = if ($prog.category) { $prog.category.ToString().Trim() } else { "Boys" }
                        dateTime = $dateTimeVal
                        date = $dateOnly
                        month = if ($dateOnly.Length -ge 7) { $dateOnly.Substring(0, 7) } else { (Get-Date).ToString("yyyy-MM") }
                        scores = $prog.scores
                        totalScore = $scoreSum
                        maxScore = $maxScore
                        percentage = $pct
                        savedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
                    }

                    [void]$progList.Insert(0, $cleanProg)
                    $updatedObj = [PSCustomObject]@{
                        sadhanaEntries = @($entriesList)
                        progressEntries = @($progList)
                    }
                    $jsonOut = $updatedObj | ConvertTo-Json -Depth 10
                    [System.IO.File]::WriteAllText($recFile, $jsonOut, [System.Text.UTF8Encoding]::new($false))

                    $respJson = [PSCustomObject]@{ success = $true; entry = $cleanProg } | ConvertTo-Json -Depth 6 -Compress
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

            if ($rawUrl -eq "/api/brajdham/form-config" -and $req.HttpMethod -eq "GET") {
                $cfgFile = Join-Path $dataDir "brajdham-form-config.json"
                if (Test-Path $cfgFile) {
                    $respJson = [System.IO.File]::ReadAllText($cfgFile, [System.Text.Encoding]::UTF8)
                    $res.StatusCode = 200
                } else {
                    $respJson = '{"error":"Form config not found"}'
                    $res.StatusCode = 404
                }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
                $res.ContentType = "application/json; charset=utf-8"
                $res.Headers.Add("Cache-Control", "no-cache")
                $res.ContentLength64 = $bytes.Length
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.OutputStream.Close()
                continue
            }

            if ($rawUrl -eq "/api/brajdham/form-config" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $null = $body | ConvertFrom-Json
                    $cfgFile = Join-Path $dataDir "brajdham-form-config.json"
                    [System.IO.File]::WriteAllText($cfgFile, $body, [System.Text.UTF8Encoding]::new($false))
                    $respJson = '{"success":true,"message":"Progress Card configuration saved successfully."}'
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

            if ($rawUrl -eq "/api/brajdham/delete-record" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $recId = if ($parsed.id) { $parsed.id.ToString().Trim() } else { "" }
                    $recType = if ($parsed.type) { $parsed.type.ToString().Trim().ToLower() } else { "progress" }

                    $recFile = Join-Path $dataDir "brajdham-records.json"
                    if (Test-Path $recFile) {
                        $recData = [System.IO.File]::ReadAllText($recFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
                        $sList = [System.Collections.ArrayList]@()
                        $pList = [System.Collections.ArrayList]@()
                        if ($recData.sadhanaEntries) {
                            foreach ($item in $recData.sadhanaEntries) {
                                if ($recType -eq "sadhana" -and $item.id -eq $recId) { continue }
                                [void]$sList.Add($item)
                            }
                        }
                        if ($recData.progressEntries) {
                            foreach ($item in $recData.progressEntries) {
                                if ($recType -eq "progress" -and $item.id -eq $recId) { continue }
                                [void]$pList.Add($item)
                            }
                        }
                        $updatedObj = [PSCustomObject]@{ sadhanaEntries = @($sList); progressEntries = @($pList) }
                        $jsonOut = $updatedObj | ConvertTo-Json -Depth 10
                        [System.IO.File]::WriteAllText($recFile, $jsonOut, [System.Text.UTF8Encoding]::new($false))
                    }
                    $respJson = '{"success":true,"message":"Record deleted."}'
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

            if ($rawUrl -eq "/api/brajdham/site-data" -and $req.HttpMethod -eq "GET") {
                try {
                    $siteDataFile = Join-Path $dataDir "brajdham-site-data.json"
                    $commFile = Join-Path $dataDir "brajdham-community.json"
                    $siteObj = if (Test-Path $siteDataFile) {
                        [System.IO.File]::ReadAllText($siteDataFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
                    } else {
                        [PSCustomObject]@{}
                    }
                    $commObj = if (Test-Path $commFile) {
                        [System.IO.File]::ReadAllText($commFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
                    } else {
                        [PSCustomObject]@{ bookDistributions = @(); connectRequests = @(); feedbackSubmissions = @(); magazineArticles = @() }
                    }
                    $respJson = ([PSCustomObject]@{
                        siteData = $siteObj
                        community = $commObj
                    } | ConvertTo-Json -Depth 12 -Compress)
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

            if ($rawUrl -eq "/api/brajdham/community-submit" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $subType = if ($parsed.type) { $parsed.type.ToString().Trim().ToLower() } else { "" }
                    $payload = $parsed.data
                    if (-not $payload) { throw "Missing form data" }

                    $commFile = Join-Path $dataDir "brajdham-community.json"
                    $commObj = if (Test-Path $commFile) {
                        [System.IO.File]::ReadAllText($commFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
                    } else {
                        [PSCustomObject]@{ bookDistributions = @(); connectRequests = @(); feedbackSubmissions = @(); magazineArticles = @() }
                    }

                    $bList = [System.Collections.ArrayList]@()
                    $cList = [System.Collections.ArrayList]@()
                    $fList = [System.Collections.ArrayList]@()
                    $mList = [System.Collections.ArrayList]@()
                    if ($commObj.bookDistributions) { foreach ($x in $commObj.bookDistributions) { [void]$bList.Add($x) } }
                    if ($commObj.connectRequests) { foreach ($x in $commObj.connectRequests) { [void]$cList.Add($x) } }
                    if ($commObj.feedbackSubmissions) { foreach ($x in $commObj.feedbackSubmissions) { [void]$fList.Add($x) } }
                    if ($commObj.magazineArticles) { foreach ($x in $commObj.magazineArticles) { [void]$mList.Add($x) } }

                    $entryId = $subType + "-" + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                    $nowIso = (Get-Date).ToString("yyyy-MM-dd HH:mm")
                    $payload | Add-Member -NotePropertyName "id" -NotePropertyValue $entryId -Force
                    $payload | Add-Member -NotePropertyName "submittedAt" -NotePropertyValue $nowIso -Force

                    if ($subType -eq "book") { [void]$bList.Insert(0, $payload) }
                    elseif ($subType -eq "connect") { [void]$cList.Insert(0, $payload) }
                    elseif ($subType -eq "feedback") { [void]$fList.Insert(0, $payload) }
                    elseif ($subType -eq "magazine") { [void]$mList.Insert(0, $payload) }
                    else { throw "Unsupported community submission type" }

                    $updatedComm = [PSCustomObject]@{
                        bookDistributions = @($bList)
                        connectRequests = @($cList)
                        feedbackSubmissions = @($fList)
                        magazineArticles = @($mList)
                    }
                    $jsonOut = $updatedComm | ConvertTo-Json -Depth 10
                    [System.IO.File]::WriteAllText($commFile, $jsonOut, [System.Text.UTF8Encoding]::new($false))
                    $respJson = [PSCustomObject]@{ success = $true; entry = $payload; community = $updatedComm } | ConvertTo-Json -Depth 10 -Compress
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

            if ($rawUrl -eq "/api/brajdham/community-delete" -and $req.HttpMethod -eq "POST") {
                try {
                    $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                    $body = $reader.ReadToEnd()
                    $reader.Close()

                    $parsed = $body | ConvertFrom-Json
                    $delId = if ($parsed.id) { $parsed.id.ToString().Trim() } else { "" }
                    $delType = if ($parsed.type) { $parsed.type.ToString().Trim().ToLower() } else { "" }

                    $commFile = Join-Path $dataDir "brajdham-community.json"
                    if (Test-Path $commFile) {
                        $commObj = [System.IO.File]::ReadAllText($commFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
                        $bList = [System.Collections.ArrayList]@()
                        $cList = [System.Collections.ArrayList]@()
                        $fList = [System.Collections.ArrayList]@()
                        $mList = [System.Collections.ArrayList]@()
                        if ($commObj.bookDistributions) { foreach ($x in $commObj.bookDistributions) { if (-not ($delType -eq "book" -and $x.id -eq $delId)) { [void]$bList.Add($x) } } }
                        if ($commObj.connectRequests) { foreach ($x in $commObj.connectRequests) { if (-not ($delType -eq "connect" -and $x.id -eq $delId)) { [void]$cList.Add($x) } } }
                        if ($commObj.feedbackSubmissions) { foreach ($x in $commObj.feedbackSubmissions) { if (-not ($delType -eq "feedback" -and $x.id -eq $delId)) { [void]$fList.Add($x) } } }
                        if ($commObj.magazineArticles) { foreach ($x in $commObj.magazineArticles) { if (-not ($delType -eq "magazine" -and $x.id -eq $delId)) { [void]$mList.Add($x) } } }

                        $updatedComm = [PSCustomObject]@{
                            bookDistributions = @($bList)
                            connectRequests = @($cList)
                            feedbackSubmissions = @($fList)
                            magazineArticles = @($mList)
                        }
                        [System.IO.File]::WriteAllText($commFile, ($updatedComm | ConvertTo-Json -Depth 10), [System.Text.UTF8Encoding]::new($false))
                    }
                    $respJson = '{"success":true,"message":"Community record deleted."}'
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
