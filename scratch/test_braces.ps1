$text = [System.IO.File]::ReadAllText('css\style.css', [System.Text.Encoding]::UTF8)
$open = ([regex]::Matches($text, '\{')).Count
$close = ([regex]::Matches($text, '\}')).Count
Write-Host "Open { = $open, Close } = $close"

