$content = [System.IO.File]::ReadAllText('css\style.css', [System.Text.Encoding]::UTF8)

# The start marker before duplicated notification bell code
$startMarker = @"
  .brand-sub {
    display: none;
  }

  /* =======================================================
   Sacred Notification Bell & Dropdown Flyout
   ======================================================= */
"@

# The end marker after mobile-menu-btn
$endMarker = @"
    margin-left: 0.25rem;
    box-shadow: 0 0 10px rgba(245, 158, 11, 0.3);
  }

  /* Hero Section */
"@

$startIdx = $content.IndexOf($startMarker)
$endIdx = $content.IndexOf($endMarker)

Write-Host "startIdx: $startIdx, endIdx: $endIdx"

if ($startIdx -ge 0 -and $endIdx -ge 0) {
    $replaceStart = $startIdx + "  .brand-sub {`r`n    display: none;`r`n  }".Length
    $replaceEnd = $endIdx + $endMarker.Length - "  /* Hero Section */`r`n".Length

    Write-Host "replaceStart: $replaceStart, replaceEnd: $replaceEnd"
} else {
    Write-Host "Markers not found, searching alternative markers..."
}

