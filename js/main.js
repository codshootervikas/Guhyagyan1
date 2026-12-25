/**
 * GuhyaGyan - Core Application Logic & Spiritual Interactive Features
 */

// Sacred Maha-Mantra Library (User Curated)
const SACRED_SUTRAS = [
  {
    sanskrit: "हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे ।\nहरे राम हरे राम राम राम हरे हरे ॥",
    transliteration: "HARE KRSNA HARE KRSNA KRSNA KRSNA HARE HARE\nHARE RAM HARE RAM RAM RAM HARE HARE",
    english: "O Supreme All-Attractive Lord Krishna, O Supreme Blissful Lord Rama, O Divine Energy of the Lord Hare — please engage my soul in Your eternal, loving transcendental service.",
    source: "Kali-Santarana Upanishad • Agni Purana"
  }
];

// Initialize Background Celestial Particle Animation
function initCelestialCanvas() {
  const canvas = document.getElementById('celestial-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const starsCount = Math.floor((width * height) / 10000);
  const stars = [];

  for (let i = 0; i < starsCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.5 + 0.3,
      alpha: Math.random() * 0.8 + 0.2,
      velocity: Math.random() * 0.2 + 0.05,
      color: Math.random() > 0.4 ? '#fbe69b' : (Math.random() > 0.5 ? '#a855f7' : '#5eead4')
    });
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    for (let star of stars) {
      star.y -= star.velocity;
      if (star.y < 0) {
        star.y = height;
        star.x = Math.random() * width;
      }

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = star.color;
      ctx.globalAlpha = star.alpha * (0.6 + Math.sin(Date.now() * 0.002 + star.x) * 0.4);
      ctx.fill();
    }

    requestAnimationFrame(render);
  }

  render();
}

// Global Toast Notification Helper
window.showToast = function(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = '✨';
  if (type === 'success') icon = '✨';
  if (type === 'error') icon = '⚠️';

  toast.innerHTML = `
    <span style="font-size: 1.3rem;">${icon}</span>
    <span style="font-size: 0.92rem; line-height: 1.4;">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(15px) scale(0.9)';
    setTimeout(() => toast.remove(), 400);
  }, 4200);
};

// Sacred Maha-Mantra Contemplation Handler
function initSutraOracle() {
  const sutraBox = document.getElementById('daily-sutra-box');
  const shuffleBtn = document.getElementById('shuffle-sutra-btn');
  const copyBtn = document.getElementById('copy-sutra-btn');

  if (!sutraBox) return;

  function renderSutra(index) {
    const sutra = SACRED_SUTRAS[index % SACRED_SUTRAS.length];
    const sanskritEl = document.getElementById('sutra-sanskrit');
    const translitEl = document.getElementById('sutra-transliteration');
    const englishEl = document.getElementById('sutra-english');
    const sourceEl = document.getElementById('sutra-source');

    if (sanskritEl) sanskritEl.innerHTML = sutra.sanskrit.replace(/\n/g, '<br>');
    if (translitEl) translitEl.innerHTML = sutra.transliteration.replace(/\n/g, '<br>');
    if (englishEl) englishEl.textContent = `“${sutra.english}”`;
    if (sourceEl) sourceEl.textContent = sutra.source;
  }

  // Load Maha-Mantra initially
  renderSutra(0);

  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      renderSutra(0);
      sutraBox.classList.add('sutra-chant-pulse');
      setTimeout(() => sutraBox.classList.remove('sutra-chant-pulse'), 1200);
      window.showToast('॥ हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे । हरे राम हरे राम राम राम हरे हरे ॥', 'success');
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const sanskrit = "हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे ।\nहरे राम हरे राम राम राम हरे हरे ॥";
      const transliteration = "HARE KRSNA HARE KRSNA KRSNA KRSNA HARE HARE\nHARE RAM HARE RAM RAM RAM HARE HARE";
      const text = `${sanskrit}\n\n${transliteration}\n— Kali-Santarana Upanishad (via GuhyaGyan.org)`;
      
      navigator.clipboard.writeText(text).then(() => {
        window.showToast('Sacred Maha-Mantra copied to clipboard.', 'success');
      }).catch(() => {
        window.showToast('Maha-Mantra revered in heart.', 'info');
      });
    });
  }
}

// Pranayama (Box Breathing 4-4-4-4) Guided Visualizer
let pranayamaInterval = null;
let pranayamaActive = false;

function initPranayama() {
  const triggerBtn = document.getElementById('pranayama-toggle-btn');
  const circle = document.getElementById('breath-sphere');
  const instruction = document.getElementById('breath-action-text');
  const timer = document.getElementById('breath-count-text');

  if (!triggerBtn || !circle) return;

  const phases = [
    { name: 'Inhale Prana', class: 'inhale', seconds: 4 },
    { name: 'Retain / Stillness', class: 'hold', seconds: 4 },
    { name: 'Exhale Surrender', class: 'exhale', seconds: 4 },
    { name: 'Sacred Void / Rest', class: 'hold', seconds: 4 }
  ];

  let currentPhaseIndex = 0;
  let remainingSeconds = phases[0].seconds;

  function updateDisplay() {
    const phase = phases[currentPhaseIndex];
    if (instruction) instruction.textContent = phase.name;
    if (timer) timer.textContent = `${remainingSeconds}s`;

    circle.className = `breath-circle ${phase.class}`;
  }

  function tick() {
    remainingSeconds--;
    if (remainingSeconds <= 0) {
      currentPhaseIndex = (currentPhaseIndex + 1) % phases.length;
      remainingSeconds = phases[currentPhaseIndex].seconds;
    }
    updateDisplay();
  }

  triggerBtn.addEventListener('click', () => {
    pranayamaActive = !pranayamaActive;
    if (pranayamaActive) {
      currentPhaseIndex = 0;
      remainingSeconds = phases[0].seconds;
      updateDisplay();
      pranayamaInterval = setInterval(tick, 1000);
      triggerBtn.textContent = 'Pause Breathwork';
      triggerBtn.classList.add('btn-primary');
      triggerBtn.classList.remove('btn-outline');
      window.showToast('Pranayama cycle initiated. Synchronize your breath.', 'info');
    } else {
      clearInterval(pranayamaInterval);
      circle.className = 'breath-circle';
      if (instruction) instruction.textContent = 'Ready to Breathe';
      if (timer) timer.textContent = '4-4-4-4';
      triggerBtn.textContent = 'Begin 4-4-4-4 Pranayama';
      triggerBtn.classList.remove('btn-primary');
      triggerBtn.classList.add('btn-outline');
    }
  });
}

// Global Dynamic Header Offset Adjuster (Guarantees no top content is ever clipped)
window.updateFixedHeaderOffset = function() {
  const header = document.querySelector('.main-header');
  if (!header) return;
  const hHeight = header.offsetHeight || 140;

  // Sanctuary main
  const sanctuaryMain = document.getElementById('sanctuary-main') || document.querySelector('.sanctuary-main');
  if (sanctuaryMain) {
    sanctuaryMain.style.setProperty('padding-top', Math.max(hHeight + 45, 215) + 'px', 'important');
  }

  // Admin main dashboard
  const adminMain = document.getElementById('admin-main-dashboard');
  if (adminMain) {
    adminMain.style.setProperty('padding-top', Math.max(hHeight + 45, 190) + 'px', 'important');
  }

  // Auth pages (login, register, forgot-password, reset-password)
  const authWrappers = document.querySelectorAll('.auth-page-wrapper');
  authWrappers.forEach(w => {
    w.style.setProperty('padding-top', Math.max(hHeight + 35, 180) + 'px', 'important');
  });

  // Generic top-level mains
  const genericMains = document.querySelectorAll('main.section-padding:not(#admin-main-dashboard)');
  genericMains.forEach(gm => {
    if (gm.offsetTop < 150) {
      gm.style.setProperty('padding-top', Math.max(hHeight + 35, 175) + 'px', 'important');
    }
  });
};

window.addEventListener('resize', () => {
  if (typeof window.updateFixedHeaderOffset === 'function') {
    window.updateFixedHeaderOffset();
  }
});
window.addEventListener('load', () => {
  if (typeof window.updateFixedHeaderOffset === 'function') {
    window.updateFixedHeaderOffset();
  }
});

// Header Scroll Effect & Mobile Nav
function initNavigation() {
  const header = document.querySelector('.main-header');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const navLinks = document.getElementById('nav-links');

  window.updateFixedHeaderOffset();

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header?.classList.add('scrolled');
    } else {
      header?.classList.remove('scrolled');
    }
  });

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      navLinks.classList.toggle('open');
      const isOpen = navLinks.classList.contains('open');
      mobileToggle.setAttribute('aria-expanded', isOpen);
      mobileToggle.innerHTML = isOpen ? '✕' : '☰';
    });

    // Dropdown header handling: clicking parent dropdown header never navigates away; toggles menu
    navLinks.querySelectorAll('.dropdown-toggle').forEach(toggle => {
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const parent = toggle.closest('.nav-item-dropdown');
        if (parent) {
          const wasOpen = parent.classList.contains('open');
          // Close all other dropdowns
          document.querySelectorAll('.nav-item-dropdown.open').forEach(d => {
            if (d !== parent) d.classList.remove('open');
          });
          parent.classList.toggle('open', !wasOpen);
        }
      });
    });

    // Auto-close dropdown & menu when clicking any actual option item
    navLinks.querySelectorAll('a:not(.dropdown-toggle)').forEach(link => {
      link.addEventListener('click', () => {
        document.querySelectorAll('.nav-item-dropdown.open').forEach(d => d.classList.remove('open'));
        if (window.innerWidth <= 1060) {
          navLinks.classList.remove('open');
          mobileToggle.setAttribute('aria-expanded', 'false');
          mobileToggle.innerHTML = '☰';
        }
      });
    });

    // Close when clicking outside dropdowns or mobile menu
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-item-dropdown')) {
        document.querySelectorAll('.nav-item-dropdown.open').forEach(d => d.classList.remove('open'));
      }
      if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !mobileToggle.contains(e.target)) {
        navLinks.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.innerHTML = '☰';
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.innerHTML = '☰';
      }
    });
  }

  // Instant Spotlight Search (Ctrl/Cmd + K or Click on Search Button)
  const searchTrigger = document.getElementById('nav-search-trigger');
  
  function openSearchModal() {
    let modal = document.getElementById('spotlight-search-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'spotlight-search-modal';
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-dialog" style="max-width: 580px; padding: 1.5rem; background: rgba(18, 8, 4, 0.95); border: 1px solid var(--border-gold); box-shadow: 0 25px 60px rgba(0,0,0,0.9);">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="font-size: 1.3rem;">🔍</span>
              <h3 style="font-size: 1.15rem; color: #fff; margin: 0; font-family: var(--font-serif);">Search Sacred Wisdom</h3>
            </div>
            <button class="btn btn-ghost" style="padding: 0.2rem 0.6rem; font-size: 1.1rem; border-radius: 8px;" onclick="document.getElementById('spotlight-search-modal').classList.remove('active')">✕</button>
          </div>
          <div class="input-with-icon" style="margin-bottom: 1.25rem;">
            <span class="input-icon">✨</span>
            <input type="text" id="spotlight-search-input" class="form-input" placeholder="Type scriptures, live class, katha, speaker..." autofocus>
          </div>
          <div id="spotlight-search-results" style="max-height: 280px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.5rem;">
            <a href="index.html#harinama-chintamani" class="search-result-item" style="padding: 0.75rem 1rem; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); text-decoration: none; color: #fff; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <strong style="color: var(--gold-light);">🔴 Harinama Chintamani Live Class</strong>
                <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0.2rem 0 0;">Mon–Fri 8:30 PM IST with HG Vraj Kishor Das</p>
              </div>
              <span style="color: var(--gold-primary); font-size: 0.85rem;">Jump →</span>
            </a>
            <a href="about-the-speaker.html" class="search-result-item" style="padding: 0.75rem 1rem; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); text-decoration: none; color: #fff; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <strong style="color: var(--gold-light);">About the Speaker — HG Vraj Kishor Das</strong>
                <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0.2rem 0 0;">AIR 24 GATE Philosophy • BITS Pilani • Ex-Cisco</p>
              </div>
              <span style="color: var(--gold-primary); font-size: 0.85rem;">Read →</span>
            </a>
            <a href="index.html#sutra-oracle" class="search-result-item" style="padding: 0.75rem 1rem; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); text-decoration: none; color: #fff; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <strong style="color: var(--gold-light);">Daily Maha-Mantra Sutra Oracle</strong>
                <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0.2rem 0 0;">Sacred contemplation from Kali-Santarana Upanishad</p>
              </div>
              <span style="color: var(--gold-primary); font-size: 0.85rem;">Chant →</span>
            </a>
            <a href="contact.html" class="search-result-item" style="padding: 0.75rem 1rem; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); text-decoration: none; color: #fff; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <strong style="color: var(--gold-light);">Contact Guhya Gyan Foundation</strong>
                <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0.2rem 0 0;">Aligarh, UP • connect@guhyagyan.com • +91 9258139922</p>
              </div>
              <span style="color: var(--gold-primary); font-size: 0.85rem;">Connect →</span>
            </a>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });

      const input = modal.querySelector('#spotlight-search-input');
      input?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        modal.querySelectorAll('.search-result-item').forEach(res => {
          const text = res.textContent.toLowerCase();
          res.style.display = text.includes(query) ? 'flex' : 'none';
        });
      });
    }

    modal.classList.add('active');
    setTimeout(() => {
      document.getElementById('spotlight-search-input')?.focus();
    }, 100);
  }

  if (searchTrigger) {
    searchTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      openSearchModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
    }
    if (e.key === 'Escape') {
      const modal = document.getElementById('spotlight-search-modal');
      if (modal && modal.classList.contains('active')) modal.classList.remove('active');
    }
  });
}

// Dynamic Scroll Intersection Observer for Reveal Animations
function initScrollAnimations() {
  const targets = document.querySelectorAll(
    '.reveal-fade-up, .reveal-scale-in, .sacred-card, .experience-card, .speaker-profile-card, .speaker-bio-container, .speaker-domain-card, .studio-card, .sutra-oracle-box, .section-header, .feature-split, .stat-item'
  );

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      threshold: 0.08,
      rootMargin: '0px 0px -40px 0px'
    });

    targets.forEach((el) => {
      if (!el.classList.contains('reveal-fade-up') && !el.classList.contains('reveal-scale-in')) {
        el.classList.add('reveal-fade-up');
      }

      // Automatically compute cascading stagger delay for items inside a grid or bar
      if (el.parentElement && (
        el.parentElement.classList.contains('cards-grid') ||
        el.parentElement.classList.contains('experience-grid') ||
        el.parentElement.classList.contains('speaker-domains-grid') ||
        el.parentElement.classList.contains('interactive-studio-grid') ||
        el.parentElement.classList.contains('hero-stats-bar')
      )) {
        const index = Array.from(el.parentElement.children).indexOf(el);
        el.style.transitionDelay = `${(index % 6) * 0.12}s`;
      }

      observer.observe(el);
    });
  } else {
    // Fallback if browser doesn't support IntersectionObserver
    targets.forEach(el => el.classList.add('is-revealed'));
  }
}

// ==========================================================================
// Harinama Chintamani Ongoing Live Class Features
// Organizer: Brajdhama Bhakti Kendra | Speaker: HG Vraj Kishor Das
// Schedule: Monday to Friday • 8:30 PM - 9:00 PM IST • Online via Zoom
// ==========================================================================

function initLiveClassTimer() {
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');
  const statusBadge = document.getElementById('live-session-status-badge');
  const statusText = document.getElementById('live-status-badge-text');
  const headingText = document.getElementById('countdown-status-text');

  if (!hoursEl || !minutesEl || !secondsEl) return;

  function updateTimer() {
    // Current UTC time converted to IST (UTC + 5:30)
    const nowUtc = new Date().getTime();
    const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
    const nowIst = new Date(nowUtc + istOffsetMs);

    const istDay = nowIst.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat
    const istHours = nowIst.getUTCHours();
    const istMinutes = nowIst.getUTCMinutes();
    const istSeconds = nowIst.getUTCSeconds();

    const isWeekday = istDay >= 1 && istDay <= 5;
    const currentMinutesFromMidnight = istHours * 60 + istMinutes;
    const startMinutes = 20 * 60 + 30; // 8:30 PM IST (1230 mins)
    const endMinutes = 21 * 60;        // 9:00 PM IST (1260 mins)

    // Check if class is currently live
    if (isWeekday && currentMinutesFromMidnight >= startMinutes && currentMinutesFromMidnight < endMinutes) {
      if (statusBadge) {
        statusBadge.style.background = 'rgba(239, 68, 68, 0.22)';
        statusBadge.style.borderColor = 'rgba(239, 68, 68, 0.6)';
        statusBadge.style.color = '#fca5a5';
      }
      if (statusText) statusText.innerHTML = '🔴 LIVE RIGHT NOW • Class in Session!';
      if (headingText) headingText.innerHTML = 'Session in progress! Concludes in:';

      const remainingSeconds = (endMinutes * 60) - (currentMinutesFromMidnight * 60 + istSeconds);
      const remMins = Math.floor(remainingSeconds / 60);
      const remSecs = remainingSeconds % 60;

      hoursEl.textContent = '00';
      minutesEl.textContent = String(remMins).padStart(2, '0');
      secondsEl.textContent = String(remSecs).padStart(2, '0');
      return;
    }

    // Otherwise calculate next session
    let targetDay = istDay;
    let daysToAdd = 0;

    if (isWeekday) {
      if (currentMinutesFromMidnight < startMinutes) {
        daysToAdd = 0; // Today
      } else {
        // Today's class finished
        daysToAdd = (istDay === 5) ? 3 : 1; // If Friday, next is Monday (+3)
      }
    } else if (istDay === 6) {
      daysToAdd = 2; // Saturday -> Monday
    } else if (istDay === 0) {
      daysToAdd = 1; // Sunday -> Monday
    }

    const nextTargetIst = new Date(nowIst);
    nextTargetIst.setUTCDate(nextTargetIst.getUTCDate() + daysToAdd);
    nextTargetIst.setUTCHours(20, 30, 0, 0); // 8:30 PM

    const diffMs = nextTargetIst.getTime() - nowIst.getTime();
    if (diffMs > 0) {
      const totalSeconds = Math.floor(diffMs / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      hoursEl.textContent = String(hours).padStart(2, '0');
      minutesEl.textContent = String(minutes).padStart(2, '0');
      secondsEl.textContent = String(seconds).padStart(2, '0');

      if (statusBadge) {
        statusBadge.style.background = 'rgba(34, 197, 94, 0.16)';
        statusBadge.style.borderColor = 'rgba(34, 197, 94, 0.45)';
        statusBadge.style.color = '#86efac';
      }
      if (statusText) statusText.innerHTML = 'Ongoing Class • Mon to Fri';
      if (headingText) {
        headingText.innerHTML = (daysToAdd === 0) ? 'Next Live Session Today in:' : 'Next Live Session in:';
      }
    }
  }

  updateTimer();
  setInterval(updateTimer, 1000);
}

// Modal Handlers
window.openZoomModal = function() {
  const modal = document.getElementById('zoom-class-modal');
  if (modal) modal.classList.add('active');
};

window.closeZoomModal = function() {
  const modal = document.getElementById('zoom-class-modal');
  if (modal) modal.classList.remove('active');
};

// Harinama Chintamani Poster / Speaker Lightbox Modal
window.openPosterModal = function(type = 'scripture') {
  const modal = document.getElementById('poster-lightbox-modal');
  const modalImg = document.getElementById('lightbox-active-img');
  const modalTitle = document.getElementById('lightbox-modal-title');
  const modalCaption = document.getElementById('lightbox-modal-caption');
  const modalDownload = document.getElementById('lightbox-download-link');

  if (type === 'speaker') {
    if (modalImg) {
      modalImg.src = 'assets/images/vraj-kishor-das.jpg';
      modalImg.alt = 'HG Vraj Kishor Das - Daily Class Speaker';
    }
    if (modalTitle) modalTitle.textContent = 'HG Vraj Kishor Das • Daily Class Speaker';
    if (modalCaption) modalCaption.innerHTML = '<strong>Brajdhan Bhakti Centre</strong> • Speaker: HG Vraj Kishor Das • Mon–Fri 8:30 PM IST';
    if (modalDownload) {
      modalDownload.href = 'assets/images/vraj-kishor-das.jpg';
      modalDownload.download = 'HG-Vraj-Kishor-Das-Harinama-Chintamani.jpg';
    }
  } else {
    if (modalImg) {
      modalImg.src = 'assets/images/harinama-chintamani-poster.jpg';
      modalImg.alt = 'Śrīla Bhaktivinoda Ṭhākura - Harinama Chintamani Daily Class';
    }
    if (modalTitle) modalTitle.textContent = 'Śrīla Bhaktivinoda Ṭhākura • Harinama Chintamani';
    if (modalCaption) modalCaption.innerHTML = '<strong>Brajdhan Bhakti Centre</strong> • Sacred Scripture Study • Mon–Fri 8:30 PM IST';
    if (modalDownload) {
      modalDownload.href = 'assets/images/harinama-chintamani-poster.jpg';
      modalDownload.download = 'Srila-Bhaktivinoda-Thakura-Harinama-Chintamani.jpg';
    }
  }

  if (modal) modal.classList.add('active');
};

window.openSpeakerPhotoModal = function() {
  window.openPosterModal('speaker');
};

window.closePosterModal = function() {
  const modal = document.getElementById('poster-lightbox-modal');
  if (modal) modal.classList.remove('active');
};

// Clipboard Helper
window.copyToClipboard = function(text, successMsg = 'Copied to clipboard!') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      window.showToast(successMsg, 'success');
    }).catch(() => {
      window.showToast('Copied: ' + text, 'info');
    });
  } else {
    window.showToast(successMsg + ': ' + text, 'info');
  }
};

// Copy Full Class Invitation
window.copyFullMeetingInvite = function() {
  const message = `🌸 *Brajdhan Bhakti Centre Presents* 🌸\n` +
    `📖 *Harinama Chintamani Daily Class*\n` +
    `✍️ By *Śrīla Bhaktivinoda Ṭhākura*\n` +
    `🎙️ *Speaker:* HG Vraj Kishor Das\n\n` +
    `✨ *Discussion:* Experience the power, practice, and ultimate perfection of the Lord’s Holy Name.\n\n` +
    `🔑 *Key Topics:*\n` +
    `1. Philosophy, power, and nature of Harinama\n` +
    `2. Removing impurities from the heart through Harinama-sankirtana\n` +
    `3. Establishing a deep, lasting connection in humility\n\n` +
    `📅 *Days:* Monday to Friday (Ongoing)\n` +
    `⏰ *Time:* 8:30 PM – 9:00 PM (IST)\n` +
    `🌐 *Platform:* Online via Zoom\n` +
    `🔗 *ज़ूम लिंक (Zoom Link):* https://us06web.zoom.us/j/83810145066?pwd=bbbFLOAxyBxK4DSGJtNmhiHCadCBB6q7.1\n` +
    `🆔 *Meeting ID:* 838 1014 5066\n` +
    `🔑 *Passcode:* 399432\n\n` +
    `All spiritual seekers are cordially invited to participate! 🙏`;

  window.copyToClipboard(message, 'Complete class invitation copied to clipboard!');
};

// Share Class Details Handler
window.shareClassDetails = function() {
  const shareData = {
    title: 'Harinama Chintamani Daily Class',
    text: `Join the daily sacred class on 'Harinama Chintamani' by Śrīla Bhaktivinoda Ṭhākura, organized by Brajdhan Bhakti Centre with speaker HG Vraj Kishor Das. Mon to Fri, 8:30 PM - 9:00 PM IST on Zoom!`,
    url: 'https://us06web.zoom.us/j/83810145066?pwd=bbbFLOAxyBxK4DSGJtNmhiHCadCBB6q7.1'
  };

  if (navigator.share) {
    navigator.share(shareData).catch(() => {});
  } else {
    window.copyFullMeetingInvite();
  }
};

// Download .ics Calendar File for recurring Mon-Fri 8:30-9:00 PM IST class
window.downloadClassCalendar = function() {
  const icsContent = 
`BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Brajdhan Bhakti Centre//Harinama Chintamani Class//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:harinama-chintamani-daily-class@brajdhan
DTSTAMP:20261029T000000Z
DTSTART;TZID=Asia/Kolkata:20261102T203000
DTEND;TZID=Asia/Kolkata:20261102T210000
RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR
SUMMARY:Harinama Chintamani Daily Class - HG Vraj Kishor Das
DESCRIPTION:Organizer: Brajdhan Bhakti Centre\\nBook: Harinama Chintamani by Śrīla Bhaktivinoda Ṭhākura\\nSpeaker: HG Vraj Kishor Das\\nDiscussion: Experience the power\\, practice\\, and ultimate perfection of the Lord's Holy Name.\\nZoom Link: https://us06web.zoom.us/j/83810145066?pwd=bbbFLOAxyBxK4DSGJtNmhiHCadCBB6q7.1\\nMeeting ID: 838 1014 5066\\nPasscode: 399432
LOCATION:https://us06web.zoom.us/j/83810145066?pwd=bbbFLOAxyBxK4DSGJtNmhiHCadCBB6q7.1
STATUS:CONFIRMED
BEGIN:VALARM
TRIGGER:-PT15M
ACTION:DISPLAY
DESCRIPTION:Harinama Chintamani Class starts in 15 minutes!
END:VALARM
END:VEVENT
END:VCALENDAR`;

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Harinama-Chintamani-Daily-Class.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
  window.showToast('Calendar invite (.ics) downloaded!', 'success');
};

// Close modal when clicking backdrop or escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    window.closeZoomModal();
    window.closePosterModal();
  }
});

document.addEventListener('click', (e) => {
  const zoomModal = document.getElementById('zoom-class-modal');
  const posterModal = document.getElementById('poster-lightbox-modal');
  if (zoomModal && e.target === zoomModal) window.closeZoomModal();
  if (posterModal && e.target === posterModal) window.closePosterModal();
});

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
  initCelestialCanvas();
  initNavigation();
  initSutraOracle();
  initPranayama();
  initScrollAnimations();
  initLiveClassTimer();
  if (typeof window.loadLiveClassNotice === 'function') {
    window.loadLiveClassNotice();
  }
  if (typeof window.loadNotifications === 'function') {
    window.loadNotifications();
  }
  if (typeof window.updateFixedHeaderOffset === 'function') {
    window.updateFixedHeaderOffset();
    setTimeout(window.updateFixedHeaderOffset, 120);
    setTimeout(window.updateFixedHeaderOffset, 500);
  }
});

// ========================================================
// Live Class Broadcast Notice System (Cancellation Alert)
// ========================================================
window.loadLiveClassNotice = async function() {
  let notice = null;

  // 1. Try LocalStorage first (Admin updates take immediate local effect)
  try {
    const localRaw = localStorage.getItem('gg_live_class_notice');
    if (localRaw) notice = JSON.parse(localRaw);
  } catch (e) {}

  // 2. If no local notice or active, try fetching from data/class-notice.json (for live site visitors)
  if (!notice || notice.status === 'active') {
    try {
      const res = await fetch('data/class-notice.json?t=' + Date.now());
      if (res.ok) {
        const fileNotice = await res.json();
        if (fileNotice && fileNotice.status && fileNotice.status !== 'active') {
          notice = fileNotice;
        }
      }
    } catch (e) {}
  }

  const topBanner = document.getElementById('urgent-class-notice-banner');
  const normalHeaderBanner = document.getElementById('header-top-banner');
  const secNoticeBox = document.getElementById('class-cancellation-banner-box');
  const statusBadge = document.getElementById('live-session-status-badge');
  const statusBadgeText = document.getElementById('live-status-badge-text');
  const isDismissed = sessionStorage.getItem('gg_notice_dismissed') === 'true';

  if (notice && notice.status && notice.status !== 'active') {
    const isTodayLive = notice.status === 'today_live';
    const isCancelled = notice.status === 'cancelled';

    // Show Top Urgent Alert Banner
    if (topBanner && !isDismissed) {
      topBanner.style.display = 'block';
      if (isTodayLive) {
        topBanner.classList.add('banner-today-live');
      } else {
        topBanner.classList.remove('banner-today-live');
      }
      const badge = document.getElementById('urgent-badge-text');
      const msg = document.getElementById('urgent-msg-text');
      if (badge) {
        badge.textContent = isTodayLive 
          ? "🟢 TODAY'S LIVE CLASS" 
          : (isCancelled ? '⚠️ CLASS CANCELLED TODAY' : '📢 SCHEDULE UPDATE');
      }
      if (msg) {
        const timeNote = notice.resumesAt ? ` <span style="color: ${isTodayLive ? '#86efac' : '#fef08a'}; font-weight: 600;">(Timing: ${notice.resumesAt})</span>` : '';
        msg.innerHTML = `<strong>${notice.title || 'Notice'}:</strong> ${notice.message || ''}${timeNote}`;
      }
    }

    // Header Announcement Banner handling: Never hide banner unexpectedly
    if (topBanner && !isDismissed) {
      if (normalHeaderBanner) normalHeaderBanner.style.display = 'none';
    } else if (normalHeaderBanner) {
      normalHeaderBanner.style.display = 'block';
      const annText = normalHeaderBanner.querySelector('.announcement-text');
      if (annText && notice && notice.title) {
        const timeNote = notice.resumesAt ? ` • <em>Timing: ${notice.resumesAt}</em>` : '';
        annText.innerHTML = `<strong>${notice.title}:</strong> ${notice.message || ''}${timeNote}`;
      }
    }

    // Show Section Notice Box
    if (secNoticeBox) {
      secNoticeBox.style.display = 'block';
      const title = document.getElementById('cancel-box-heading');
      const msg = document.getElementById('cancel-box-message');
      const resump = document.getElementById('cancel-box-resump-time');
      const tag = document.getElementById('cancel-box-tag');
      const pill = document.getElementById('cancel-box-status-pill');

      if (title && notice.title) title.textContent = notice.title;
      if (msg && notice.message) msg.textContent = notice.message;
      if (resump && notice.resumesAt) resump.textContent = notice.resumesAt;
      if (tag) tag.textContent = isTodayLive ? "TODAY'S SPECIAL LIVE CLASS" : (isCancelled ? 'IMPORTANT CLASS NOTICE' : 'SCHEDULE UPDATE');
      if (pill) {
        pill.innerHTML = isTodayLive
          ? '<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#22c55e;margin-right:6px;box-shadow:0 0 10px #22c55e;"></span><span>Live Class Today</span>'
          : (isCancelled
            ? '<span class="beacon-pulse-red"></span><span>Cancelled Today</span>'
            : '<span class="beacon-pulse-amber"></span><span>Time Changed</span>');
      }
    }

    // Update Live Session Status Badge
    if (statusBadgeText) {
      statusBadgeText.textContent = isTodayLive ? '🟢 Live Class Today • 8:30 PM' : (isCancelled ? '⚠️ Cancelled Today' : '⏰ Schedule Updated');
    }
    if (statusBadge) {
      statusBadge.classList.add('status-pill-alert');
    }
  } else {
    // Normal schedule
    if (topBanner) {
      topBanner.style.display = 'none';
      topBanner.classList.remove('banner-today-live');
    }
    if (normalHeaderBanner) normalHeaderBanner.style.display = 'block';
    if (secNoticeBox) secNoticeBox.style.display = 'none';
    if (statusBadgeText) statusBadgeText.textContent = 'Ongoing Class • Mon to Fri';
    if (statusBadge) statusBadge.classList.remove('status-pill-alert');
  }
};

window.dismissUrgentNotice = function() {
  const topBanner = document.getElementById('urgent-class-notice-banner');
  const normalHeaderBanner = document.getElementById('header-top-banner');
  if (topBanner) topBanner.style.display = 'none';
  if (normalHeaderBanner) normalHeaderBanner.style.display = 'block';
  sessionStorage.setItem('gg_notice_dismissed', 'true');
};

// =======================================================
// Sacred Notifications Center (Videos, Quizzes, Notices)
// =======================================================
window.notificationsList = [];
window.currentNotifFilter = 'all';

// Clean & Resolve Safe Notification Target URLs
window.resolveSafeNotificationLink = function(notif) {
  if (!notif) return 'index.html#harinama-chintamani';
  var rawLink = (notif.link || '').trim();

  // If rawLink contains newlines, unencoded text, emojis, or is corrupted message
  if (!rawLink || rawLink.includes('\n') || rawLink.includes('\r') || rawLink.length > 250 || rawLink.startsWith('🌸') || rawLink.includes('*Brajdhan') || rawLink === '#') {
    if (notif.type === 'class' || (notif.title && notif.title.toLowerCase().includes('class'))) {
      return 'index.html#harinama-chintamani';
    }
    if (notif.type === 'video') return 'index.html#discourses';
    if (notif.type === 'quiz') return 'quiz.html';
    return 'index.html';
  }

  // If clean external link or valid relative path
  if (rawLink.startsWith('http://') || rawLink.startsWith('https://')) {
    return rawLink;
  }
  if (rawLink.startsWith('#')) {
    return 'index.html' + rawLink;
  }
  if (rawLink.includes('.html') || rawLink.includes('#')) {
    return rawLink;
  }

  if (notif.type === 'class' || (notif.title && notif.title.toLowerCase().includes('class'))) {
    return 'index.html#harinama-chintamani';
  }
  return 'index.html';
};

// User Session & Persistent Notification State Helpers
window.getNotifActiveUserKey = function() {
  try {
    const rawSeeker = localStorage.getItem('guhyagyan_active_seeker');
    if (rawSeeker) {
      const s = JSON.parse(rawSeeker);
      if (s && (s.email || s.id)) {
        return 'seeker_' + (s.email || s.id).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      }
    }
    const admin = localStorage.getItem('guhyagyan_admin_session');
    if (admin === 'true') {
      return 'admin_sanctum';
    }
  } catch(e) {}
  return 'device_user';
};

window.isNotifReadByUser = function(notifId) {
  const userKey = window.getNotifActiveUserKey();
  try {
    const raw = localStorage.getItem('gg_user_read_notifs');
    if (raw) {
      const map = JSON.parse(raw);
      if (map && map[userKey] && map[userKey][notifId]) return true;
    }
  } catch(e) {}
  return false;
};

window.markNotifReadByUser = function(notifId, isRead = true) {
  const userKey = window.getNotifActiveUserKey();
  try {
    let map = {};
    const raw = localStorage.getItem('gg_user_read_notifs');
    if (raw) map = JSON.parse(raw);
    if (!map[userKey]) map[userKey] = {};
    if (isRead) {
      map[userKey][notifId] = true;
    } else {
      delete map[userKey][notifId];
    }
    localStorage.setItem('gg_user_read_notifs', JSON.stringify(map));
  } catch(e) {}
};

window.isPopupSeenByUser = function(notifId) {
  const userKey = window.getNotifActiveUserKey();
  try {
    const raw = localStorage.getItem('gg_user_popup_seen');
    if (raw) {
      const map = JSON.parse(raw);
      if (map && map[userKey] && map[userKey][notifId]) return true;
    }
  } catch(e) {}
  return false;
};

window.markPopupSeenByUser = function(notifId) {
  const userKey = window.getNotifActiveUserKey();
  try {
    let map = {};
    const raw = localStorage.getItem('gg_user_popup_seen');
    if (raw) map = JSON.parse(raw);
    if (!map[userKey]) map[userKey] = {};
    map[userKey][notifId] = true;
    localStorage.setItem('gg_user_popup_seen', JSON.stringify(map));
  } catch(e) {}
};

window.loadNotifications = async function() {
  let list = [];

  // 1. Fetch fresh list from server first to prevent stale corrupted links
  try {
    const res = await fetch('data/notifications.json?v=' + Date.now());
    if (res.ok) {
      const serverList = await res.json();
      if (Array.isArray(serverList) && serverList.length > 0) {
        list = serverList;
      }
    }
  } catch (e) {}

  // 2. Fallback to localStorage if server not reachable
  if (!list || list.length === 0) {
    try {
      const raw = localStorage.getItem('gg_notifications');
      if (raw) list = JSON.parse(raw);
    } catch (e) {}
  }

  // 3. Fallback defaults if still empty
  if (!list || list.length === 0) {
    list = [
      {
        id: 'notif-1793613615273',
        type: 'class',
        badge: "🟢 TODAY'S LIVE CLASS",
        title: "🟢 Live Class Today at 8:30 PM IST!",
        message: "Dear Devotees, today's 'Harinama Chintamani' live class with HG Vraj Kishor Das will be held at 8:30 PM IST. Click to join.",
        link: "index.html#harinama-chintamani",
        time: "Just Now",
        showPopup: true,
        read: false
      },
      {
        id: 'notif-1',
        type: 'video',
        badge: 'NEW VIDEO',
        title: "Harinama Chintamani Class Uploaded",
        message: "New discourse video with HG Vraj Kishor Das is now available in the Discourse Library. Click to watch.",
        link: "index.html#discourses",
        time: "Just Now",
        read: true
      },
      {
        id: 'notif-2',
        type: 'quiz',
        badge: 'NEW QUIZ',
        title: "Daily Vedic Wisdom Quiz Live!",
        message: "Today's quiz on Ramayana and Indian Knowledge System (IKS) is live. Test your spiritual knowledge now.",
        link: "quiz.html",
        time: "Today",
        read: true
      }
    ];
  }

  // Sanitize all links in list and merge per-user persistent read state
  list.forEach(n => {
    n.link = window.resolveSafeNotificationLink(n);
    if (window.isNotifReadByUser(n.id)) {
      n.read = true;
    } else if (n.read === undefined) {
      n.read = false;
    }
  });

  try {
    localStorage.setItem('gg_notifications', JSON.stringify(list));
  } catch(e) {}

  window.notificationsList = list;
  window.updateNotificationBadgeCount();
  window.renderNotifications();
  if (typeof window.checkAndShowNotificationPopup === 'function') {
    window.checkAndShowNotificationPopup(list);
  }
};

window.updateNotificationBadgeCount = function() {
  const unreadCount = window.notificationsList.filter(n => !n.read).length;
  const desktopBadge = document.getElementById('bell-badge-count');
  const mobileBadge = document.getElementById('mobile-bell-badge-count');
  const totalNum = document.getElementById('notif-total-num');

  [desktopBadge, mobileBadge].forEach(badge => {
    if (badge) {
      if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
  });

  if (totalNum) {
    totalNum.textContent = window.notificationsList.length;
  }
};

window.renderNotifications = function() {
  const container = document.getElementById('notif-list-container');
  if (!container) return;

  const filter = window.currentNotifFilter;
  let items = window.notificationsList;
  if (filter === 'unread') {
    items = window.notificationsList.filter(n => !n.read);
  } else if (filter !== 'all') {
    items = window.notificationsList.filter(n => n.type === filter);
  }

  if (items.length === 0) {
    const emptyMsg = filter === 'unread' 
      ? 'Sabhi suchnayein dekhi ja chuki hain (All caught up! 🎉)' 
      : 'Koi nayi suchna nahi hai (No notifications)';
    container.innerHTML = `
      <div class="notif-empty-state">
        <div class="notif-empty-icon">${filter === 'unread' ? '✅' : '🔔'}</div>
        <p style="margin: 0; font-size: 0.88rem;">${emptyMsg}</p>
      </div>
    `;
    return;
  }

  const icons = {
    video: '📹',
    quiz: '🧩',
    class: '🛕',
    general: '🌸'
  };

  container.innerHTML = items.map(n => {
    const safeUrl = window.resolveSafeNotificationLink(n);
    const isRead = n.read === true;
    return `
      <div class="notif-item ${isRead ? 'read' : 'unread'}" style="cursor: pointer;" onclick="window.handleNotificationClick('${n.id}', event)">
        <div class="notif-item-icon-wrap notif-icon-${n.type || 'general'}">
          <span>${icons[n.type] || '🔔'}</span>
        </div>
        <div class="notif-item-content">
          <div class="notif-item-top">
            <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
              <span class="notif-type-tag tag-${n.type || 'general'}">${n.badge || n.type || 'NOTICE'}</span>
              ${isRead 
                ? '<span class="notif-status-pill status-seen">✓ Seen</span>' 
                : '<span class="notif-status-pill status-unread">● New</span>'
              }
            </div>
            <span class="notif-time">${n.time || 'Recently'}</span>
          </div>
          <h5 class="notif-title" style="${isRead ? 'color: #d1d5db; font-weight: 500;' : 'color: #ffffff; font-weight: 700;'}">${n.title || ''}</h5>
          <p class="notif-desc" style="${isRead ? 'color: #9ca3af;' : 'color: #fed7aa;'}">${n.message || ''}</p>
          <div style="display: flex; justify-content: flex-end; margin-top: 0.35rem;">
            <span style="font-size: 0.72rem; color: ${isRead ? 'var(--text-muted)' : 'var(--gold-light)'}; font-weight: 600;">
              ${isRead ? 'Open →' : 'Open New →'}
            </span>
          </div>
        </div>
      </div>
    `;
  }).join('');
};

window.toggleNotificationDropdown = function(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const dropdown = document.getElementById('notification-dropdown-menu');
  if (!dropdown) return;

  const isVisible = dropdown.style.display === 'flex';
  if (isVisible) {
    dropdown.style.display = 'none';
  } else {
    dropdown.style.display = 'flex';
    window.renderNotifications();
  }
};

window.closeNotificationDropdown = function() {
  const dropdown = document.getElementById('notification-dropdown-menu');
  if (dropdown) dropdown.style.display = 'none';
};

window.filterNotifications = function(type, e) {
  if (e) e.stopPropagation();
  window.currentNotifFilter = type;

  document.querySelectorAll('.notif-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-filter') === type);
  });

  window.renderNotifications();
};

window.handleNotificationClick = function(id, e) {
  if (e) {
    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }

  const item = window.notificationsList.find(n => n.id === id);
  if (item) {
    item.read = true;
    window.markNotifReadByUser(id, true);
    window.markPopupSeenByUser(id);
    try {
      localStorage.setItem('gg_notifications', JSON.stringify(window.notificationsList));
    } catch (err) {}
    window.updateNotificationBadgeCount();
    window.renderNotifications();
  }
  window.closeNotificationDropdown();

  const targetUrl = window.resolveSafeNotificationLink(item);

  // If target points to #harinama-chintamani (Live Class page/section)
  if (targetUrl.includes('#harinama-chintamani')) {
    const isCurrentIndex = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');
    if (isCurrentIndex) {
      const sec = document.getElementById('harinama-chintamani');
      if (sec) {
        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sec.classList.add('highlight-section-glow');
        setTimeout(() => sec.classList.remove('highlight-section-glow'), 3200);
        return;
      }
    }
    window.location.href = 'index.html#harinama-chintamani';
    return;
  }

  // External web URL
  if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
    window.open(targetUrl, '_blank');
    return;
  }

  // Normal relative page navigation
  window.location.href = targetUrl;
};

window.markAllNotificationsRead = function() {
  window.notificationsList.forEach(n => {
    n.read = true;
    window.markNotifReadByUser(n.id, true);
    window.markPopupSeenByUser(n.id);
  });
  try {
    localStorage.setItem('gg_notifications', JSON.stringify(window.notificationsList));
  } catch (err) {}
  window.updateNotificationBadgeCount();
  window.renderNotifications();
  if (typeof window.showToast === 'function') {
    window.showToast('Sabhi notifications padhe huye (Seen) mark kar diye gaye!', 'info');
  }
};

// Global click outside listener to close notification dropdown
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('notification-dropdown-menu');
  const bell = document.getElementById('nav-bell-trigger');
  const mobBell = document.getElementById('mobile-bell-trigger');

  if (dropdown && dropdown.style.display === 'flex') {
    if (!dropdown.contains(e.target) && (!bell || !bell.contains(e.target)) && (!mobBell || !mobBell.contains(e.target))) {
      dropdown.style.display = 'none';
    }
  }
});

// ========================================================
// On-Screen Floating Notification Popup (e.g. "आज क्लास है")
// ========================================================
window.renderScreenNotificationPopup = function(notif) {
  if (!notif) return;

  let container = document.getElementById('gg-screen-popup-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'gg-screen-popup-container';
    container.className = 'gg-screen-popup-container';
    document.body.appendChild(container);
  }

  const isClass = notif.type === 'class';
  const badgeText = notif.badge || (isClass ? "🟢 TODAY'S LIVE CLASS" : '🔔 NEW UPDATE');
  const actionText = isClass ? 'Open Class Page →' : 'View Now →';
  const link = window.resolveSafeNotificationLink(notif);
  const icon = isClass ? '🛕' : (notif.type === 'video' ? '📹' : (notif.type === 'quiz' ? '🏆' : '🌸'));

  container.innerHTML = `
    <div class="gg-screen-popup" id="gg-screen-popup" onclick="window.handleScreenPopupClick('${notif.id}', '${link}', event)" style="cursor: pointer;">
      <div class="gg-popup-glow"></div>
      <div class="gg-popup-header">
        <div class="gg-popup-badge-wrap">
          <span class="gg-popup-beacon ${isClass ? 'beacon-green' : ''}"></span>
          <span class="gg-popup-badge">${badgeText}</span>
        </div>
        <button class="gg-popup-close-btn" onclick="window.dismissScreenPopup('${notif.id}', event)" aria-label="Close notification" title="Dismiss">✕</button>
      </div>
      <div class="gg-popup-body">
        <div class="gg-popup-icon">${icon}</div>
        <div class="gg-popup-text">
          <h4 class="gg-popup-title">${notif.title || ''}</h4>
          <p class="gg-popup-desc">${notif.message || ''}</p>
        </div>
      </div>
      <div class="gg-popup-actions">
        <a href="${link}" class="btn btn-primary btn-sm gg-popup-action-btn" onclick="window.handleScreenPopupClick('${notif.id}', '${link}', event)">
          <span>${actionText}</span>
        </a>
      </div>
    </div>
  `;
};

window.dismissScreenPopup = function(notifId, e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const popupEl = document.getElementById('gg-screen-popup');
  if (popupEl) {
    popupEl.classList.add('hiding');
    setTimeout(() => {
      const container = document.getElementById('gg-screen-popup-container');
      if (container) container.remove();
    }, 380);
  }
  if (notifId) {
    window.markPopupSeenByUser(notifId);
    window.markNotifReadByUser(notifId, true);
    const item = window.notificationsList.find(n => n.id === notifId);
    if (item) item.read = true;
    window.updateNotificationBadgeCount();
    window.renderNotifications();
  }
  try {
    sessionStorage.setItem('gg_popup_dismissed_' + notifId, 'true');
  } catch(e) {}
};

window.handleScreenPopupClick = function(notifId, targetUrl, e) {
  if (e && e.target && e.target.closest('.gg-popup-close-btn')) return;
  if (e && e.preventDefault) e.preventDefault();
  if (notifId) {
    window.markPopupSeenByUser(notifId);
    window.markNotifReadByUser(notifId, true);
    const item = window.notificationsList.find(n => n.id === notifId);
    if (item) item.read = true;
    window.updateNotificationBadgeCount();
    window.renderNotifications();
  }
  window.dismissScreenPopup(notifId);

  if (!targetUrl || targetUrl === '#') targetUrl = 'index.html#harinama-chintamani';

  const isCurrentIndex = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');

  if (targetUrl.includes('#harinama-chintamani') && isCurrentIndex) {
    const sec = document.getElementById('harinama-chintamani');
    if (sec) {
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sec.classList.add('highlight-section-glow');
      setTimeout(() => sec.classList.remove('highlight-section-glow'), 3200);
      return;
    }
  }

  window.location.href = targetUrl;
};

window.checkAndShowNotificationPopup = function(list) {
  if (!Array.isArray(list) || list.length === 0) return;
  
  // Find the latest notification that has popup enabled AND has NOT been seen or read yet by this user
  const target = list.find(n => {
    const wantsPopup = n.showPopup === true || n.type === 'class';
    const isSeen = window.isPopupSeenByUser(n.id);
    const isRead = window.isNotifReadByUser(n.id) || n.read === true;
    return wantsPopup && !isSeen && !isRead;
  });

  if (target) {
    // Delay slightly so page renders smoothly first
    setTimeout(() => {
      // Double check before rendering
      if (!window.isPopupSeenByUser(target.id) && !window.isNotifReadByUser(target.id)) {
        window.renderScreenNotificationPopup(target);
      }
    }, 1000);
  }
};

// Cross-tab real-time sync for popup and urgent notice
window.addEventListener('storage', (e) => {
  if (e.key === 'gg_notifications' || e.key === 'gg_instant_popup_trigger') {
    window.loadNotifications();
  }
  if (e.key === 'gg_live_class_notice') {
    window.loadLiveClassNotice();
  }
});

// ============================================================================
// Daily 9:00 PM Progress Card Mobile & Screen Reminder System
// ============================================================================
(function initDaily9PmProgressReminder() {
  function getTodayKeyDate() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  // Register Service Worker for Mobile OS Push Popups
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  window.sendMobileProgressNotification = async function(title, body) {
    const msgTitle = title || '⏰ 9:00 PM Daily Progress Card Reminder';
    const msgBody = body || 'Hare Krishna! 🙏 It is 9:00 PM — please fill out your daily Brajdham Progress Card.';

    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.active) {
          reg.active.postMessage({
            type: 'SHOW_PROGRESS_REMINDER',
            title: msgTitle,
            body: msgBody
          });
          return;
        }
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(msgTitle, {
            body: msgBody,
            icon: '/assets/images/logo.png',
            tag: 'gg-9pm-progress-reminder',
            renotify: true,
            vibrate: [200, 100, 200]
          });
          return;
        }
      }
      new Notification(msgTitle, { body: msgBody, icon: '/assets/images/logo.png' });
    } catch (e) {}
  };

  window.dismiss9PmReminderModal = function(markSnooze) {
    const el = document.getElementById('gg-9pm-progress-modal');
    if (el) el.remove();
    if (markSnooze) {
      try {
        localStorage.setItem('gg_9pm_dismissed_' + getTodayKeyDate(), 'true');
      } catch (e) {}
    }
  };

  let cachedReminderCfg = {
    enabled: true,
    hour: 21,
    minute: 0,
    title: "Fill Today's Progress Card",
    message: "Hare Krishna! It is 9:00 PM — time to fill out your daily Brajdham Progress Card. Record your Japa rounds, reading, and morning program now."
  };

  async function refreshReminderConfig() {
    try {
      const res = await fetch('/api/brajdham/form-config?v=' + Date.now());
      if (res.ok) {
        const cfg = await res.json();
        if (cfg && cfg.reminder) {
          cachedReminderCfg = { ...cachedReminderCfg, ...cfg.reminder };
        }
      }
    } catch (e) {}
  }

  window.trigger9PmReminderPopup = function(isManualTest = false) {
    const existing = document.getElementById('gg-9pm-progress-modal');
    if (existing) existing.remove();

    const todayStr = getTodayKeyDate();
    if (!isManualTest) {
      try {
        localStorage.setItem('gg_9pm_shown_' + todayStr, 'true');
      } catch (e) {}
    }

    const rCfg = cachedReminderCfg;
    const hrDisp = String(rCfg.hour).padStart(2, '0');
    const minDisp = String(rCfg.minute).padStart(2, '0');
    const needsMobilePerm = ('Notification' in window && Notification.permission === 'default');

    const modal = document.createElement('div');
    modal.id = 'gg-9pm-progress-modal';
    modal.style.cssText = [
      'position: fixed',
      'inset: 0',
      'z-index: 999999',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 1rem',
      'background: rgba(5, 2, 1, 0.78)',
      'backdrop-filter: blur(8px)',
      '-webkit-backdrop-filter: blur(8px)'
    ].join(';');

    modal.innerHTML = `
      <div style="width: 100%; max-width: 410px; background: linear-gradient(145deg, rgba(35, 13, 5, 0.98), rgba(14, 5, 2, 0.99)); border: 1.5px solid #f59e0b; border-radius: 22px; padding: 1.6rem 1.35rem; text-align: center; box-shadow: 0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(245,158,11,0.35); position: relative;">
        <button type="button" onclick="window.dismiss9PmReminderModal(true)" aria-label="Close" style="position: absolute; top: 0.85rem; right: 0.95rem; background: rgba(255,255,255,0.08); border: none; color: #fde68a; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; font-size: 0.95rem;">✕</button>
        <div style="font-size: 2.5rem; margin-bottom: 0.45rem;">⏰</div>
        <div style="font-size: 0.76rem; color: #fbbf24; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 0.3rem;">
          Daily Reminder (${hrDisp}:${minDisp})
        </div>
        <h3 style="font-family: var(--font-serif, Georgia, serif); color: #fff; font-size: 1.35rem; margin: 0 0 0.55rem;">
          ${rCfg.title || "Fill Today's Progress Card"}
        </h3>
        <p style="color: #e2e8f0; font-size: 0.88rem; line-height: 1.55; margin: 0 0 1.25rem;">
          ${rCfg.message || ''}
        </p>
        <div style="display: flex; flex-direction: column; gap: 0.65rem;">
          <a href="brajdham.html#progress-card" onclick="window.dismiss9PmReminderModal(false)" class="btn btn-primary" style="width: 100%; justify-content: center; font-weight: 700; padding: 0.8rem 1rem;">
            📈 Fill Progress Card Now →
          </a>
          ${needsMobilePerm ? `
            <button type="button" onclick="if(window.enable9PmMobileAlerts){window.enable9PmMobileAlerts();}else if('Notification' in window){Notification.requestPermission();}" class="btn btn-outline btn-sm" style="width: 100%; justify-content: center; color: #fde68a;">
              📱 Allow Mobile Popup Notifications
            </button>
          ` : ''}
          <button type="button" onclick="window.dismiss9PmReminderModal(true)" style="background: transparent; border: none; color: #94a3b8; font-size: 0.82rem; padding: 0.4rem; cursor: pointer;">
            Later / Already Filled Today
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    window.sendMobileProgressNotification(rCfg.title, rCfg.message);
  };

  async function check9PmReminderCondition() {
    await refreshReminderConfig();
    if (cachedReminderCfg.enabled === false) return;

    const now = new Date();
    const targetMins = (Number(cachedReminderCfg.hour) || 21) * 60 + (Number(cachedReminderCfg.minute) || 0);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    if (nowMins < targetMins) return;

    const todayStr = getTodayKeyDate();
    try {
      if (localStorage.getItem('gg_progress_filled_' + todayStr) === 'true') return;
      if (localStorage.getItem('gg_9pm_dismissed_' + todayStr) === 'true') return;
      if (localStorage.getItem('gg_9pm_shown_' + todayStr) === 'true') return;
    } catch (e) {}

    // Double-check server records so already-submitted users aren't reminded
    try {
      const res = await fetch('/api/brajdham/records?v=' + Date.now());
      if (res.ok) {
        const rec = await res.json();
        const currUser = window.authManager && typeof window.authManager.getCurrentUser === 'function'
          ? window.authManager.getCurrentUser() : null;
        const currEmail = currUser && currUser.email ? currUser.email.toLowerCase() : '';
        const filledServer = Array.isArray(rec.progressEntries) && rec.progressEntries.some(p => {
          const sameDay = (p.date || '').startsWith(todayStr);
          if (!sameDay) return false;
          return !currEmail || !p.email || p.email.toLowerCase() === currEmail;
        });
        if (filledServer) {
          try { localStorage.setItem('gg_progress_filled_' + todayStr, 'true'); } catch (e) {}
          return;
        }
      }
    } catch (e) {}

    window.trigger9PmReminderPopup(false);
  }

  function scheduleExact9PmTimeout() {
    const now = new Date();
    const target9pm = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 0, 2, 0);
    const diff = target9pm.getTime() - now.getTime();
    if (diff > 0 && diff < 86400000) {
      setTimeout(() => {
        check9PmReminderCondition();
      }, diff);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(check9PmReminderCondition, 2500);
    scheduleExact9PmTimeout();
    setInterval(check9PmReminderCondition, 60000);
  });
})();
