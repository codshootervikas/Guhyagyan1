$urls = @(
    'http://127.0.0.1:3000/index.html',
    'http://127.0.0.1:3000/sanctuary.html',
    'http://127.0.0.1:3000/login.html',
    'http://127.0.0.1:3000/register.html',
    'http://127.0.0.1:3000/forgot-password.html',
    'http://127.0.0.1:3000/reset-password.html',
    'http://127.0.0.1:3000/contact.html',
    'http://127.0.0.1:3000/css/style.css',
    'http://127.0.0.1:3000/js/auth.js'
)

foreach ($u in $urls) {
    try {
        $res = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 3
        Write-Host "$u => $($res.StatusCode)"
    } catch {
        Write-Host "$u => FAILED: $_"
    }
}

