$files = Get-ChildItem -Filter '*.html'
foreach($f in $files) {
    $t = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
    $t = [regex]::Replace($t, 'style\.css(\?v=[^"''\s>]+)?', 'style.css?v=12.0')
    $t = [regex]::Replace($t, 'auth\.js(\?v=[^"''\s>]+)?', 'auth.js?v=12.0')
    [System.IO.File]::WriteAllText($f.FullName, $t, [System.Text.Encoding]::UTF8)
    Write-Host "Updated $($f.Name)"
}

