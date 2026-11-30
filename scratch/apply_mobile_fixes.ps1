$cssPath = "css\style.css"
$content = [System.IO.File]::ReadAllText($cssPath, [System.Text.Encoding]::UTF8)

$startMarker = "/* =======================================================`r`n   Sacred Notification Bell & Dropdown Flyout"
if (-not $content.Contains($startMarker)) {
  $startMarker = "/* =======================================================`n   Sacred Notification Bell & Dropdown Flyout"
}

$endMarker = "  /* Hero Section */"

$sIdx = $content.IndexOf($startMarker, 100000)
$eIdx = $content.IndexOf($endMarker, 100000)

if ($sIdx -lt 0 -or $eIdx -lt 0) {
    Write-Error "Markers not found in css\style.css! sIdx: $sIdx, eIdx: $eIdx"
    exit 1
}

$newMobileNavCss = @"
  /* =======================================================
     Mobile Header & Navigation Bar (Single Row, No Overflow)
     ======================================================= */
  .nav-notification-wrap {
    display: none !important;
  }

  .mobile-bell-btn {
    display: none !important; /* Bell is available in drawer to keep header clean */
  }

  .nav-actions {
    display: flex !important;
    align-items: center !important;
    gap: 0.35rem !important;
    flex-shrink: 0 !important;
    margin-left: auto !important;
  }

  /* Live Class button on mobile */
  .btn-pill-live {
    padding: 0.28rem 0.55rem !important;
    font-size: 0.65rem !important;
    letter-spacing: 0.02em !important;
    flex-shrink: 0 !important;
    white-space: nowrap !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 0.35rem !important;
    border-radius: 9999px !important;
  }

  .btn-pill-live .live-beacon-pulse {
    width: 6px !important;
    height: 6px !important;
  }

  /* Contact Us pill in header:
     On mobile (<= 640px) it's hidden from the top bar because it's prominent
     inside the mobile drawer and floating FAB. On tablets (> 640px) it is visible. */
  .btn-pill-contact {
    padding: 0.28rem 0.55rem !important;
    font-size: 0.65rem !important;
    letter-spacing: 0.02em !important;
    flex-shrink: 0 !important;
    white-space: nowrap !important;
    display: inline-flex !important;
    border-radius: 9999px !important;
  }

  @media (max-width: 640px) {
    .nav-actions .btn-pill-contact {
      display: none !important;
    }
  }

  /* Seeker Profile & Logout slot in Top Bar */
  .nav-auth-slot,
  #nav-auth-actions {
    display: inline-flex !important;
    align-items: center !important;
    flex-direction: row !important;
    gap: 0.25rem !important;
    flex-shrink: 0 !important;
    margin: 0 !important;
  }

  .user-nav-profile {
    display: inline-flex !important;
    align-items: center !important;
    padding: 0.18rem 0.45rem 0.18rem 0.25rem !important;
    background: rgba(245, 158, 11, 0.15) !important;
    border: 1px solid rgba(245, 158, 11, 0.45) !important;
    border-radius: 9999px !important;
    text-decoration: none !important;
    flex-shrink: 0 !important;
    box-shadow: 0 0 10px rgba(245, 158, 11, 0.2) !important;
  }

  .user-nav-profile .avatar-badge {
    width: 22px !important;
    height: 22px !important;
    font-size: 0.8rem !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    border-radius: 50% !important;
    background: rgba(245, 158, 11, 0.25) !important;
    flex-shrink: 0 !important;
  }

  .user-nav-name {
    font-size: 0.72rem !important;
    max-width: 62px !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    color: #fde68a !important;
    margin-left: 0.25rem !important;
    font-weight: 600 !important;
    display: inline-block !important;
  }

  #nav-logout-btn.btn-ghost-icon {
    width: 26px !important;
    height: 26px !important;
    min-width: 26px !important;
    border-radius: 50% !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    flex-shrink: 0 !important;
    background: rgba(239, 68, 68, 0.15) !important;
    border: 1px solid rgba(239, 68, 68, 0.4) !important;
    color: #fca5a5 !important;
    cursor: pointer !important;
    padding: 0 !important;
    margin: 0 !important;
    transition: all 0.2s ease !important;
  }

  #nav-logout-btn.btn-ghost-icon:hover {
    background: rgba(239, 68, 68, 0.35) !important;
    color: #fff !important;
  }

  #nav-login-pill {
    display: inline-flex !important;
    align-items: center !important;
    padding: 0.22rem 0.55rem !important;
    border-radius: 9999px !important;
    background: rgba(245, 158, 11, 0.2) !important;
    border: 1px solid var(--gold-primary) !important;
    color: #fde68a !important;
    font-size: 0.72rem !important;
    font-weight: 700 !important;
    text-decoration: none !important;
    flex-shrink: 0 !important;
  }

  .mobile-menu-btn {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 36px !important;
    height: 36px !important;
    border-radius: 9px !important;
    background: rgba(234, 88, 12, 0.22) !important;
    border: 1.5px solid var(--gold-primary) !important;
    color: var(--gold-light) !important;
    font-size: 1.3rem !important;
    line-height: 1 !important;
    cursor: pointer !important;
    flex-shrink: 0 !important;
    margin-left: 0.2rem !important;
    box-shadow: 0 0 10px rgba(245, 158, 11, 0.3) !important;
  }

  /* Universal Mobile Single-Column Grids */
  .cards-grid,
  .experience-grid,
  .speaker-domains-grid,
  .speaker-initiatives-grid,
  .interactive-studio-grid,
  .quizzes-grid,
  .category-cards-grid,
  .sanctuary-grid,
  .feature-split,
  .speaker-hero-top,
  .footer-grid,
  .wisdom-articles-grid,
  .initiatives-grid,
  .daily-darshan-grid,
  .temple-grid {
    grid-template-columns: 1fr !important;
    gap: 1.25rem !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  /* Floating Contact Button on Mobile - Bottom Right */
  .floating-contact-btn {
    top: auto !important;
    bottom: 20px !important;
    right: 16px !important;
    font-size: 0.78rem !important;
    padding: 0.5rem 0.95rem !important;
    z-index: 990 !important;
  }

"@

$updated = $content.Substring(0, $sIdx) + $newMobileNavCss + $content.Substring($eIdx)
[System.IO.File]::WriteAllText($cssPath, $updated, [System.Text.Encoding]::UTF8)
Write-Host "Successfully replaced corrupted chunk in $cssPath. New length: " $updated.Length

