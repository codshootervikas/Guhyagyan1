$content = [System.IO.File]::ReadAllText('css\style.css', [System.Text.Encoding]::UTF8)

$startMarker = "/* =======================================================`r`n   Sacred Notification Bell & Dropdown Flyout"
if (-not $content.Contains($startMarker)) {
  $startMarker = "/* =======================================================`n   Sacred Notification Bell & Dropdown Flyout"
}

$endMarker = "  /* Hero Section */"

$sIdx = $content.IndexOf($startMarker, 100000)
$eIdx = $content.IndexOf($endMarker, 100000)

Write-Host "sIdx: $sIdx, eIdx: $eIdx"
Write-Host "Sample before start:"
Write-Host $content.Substring($sIdx - 50, 50)
Write-Host "Sample around end:"
Write-Host $content.Substring($eIdx - 50, 80)

