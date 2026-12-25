/**
 * Guhya Gyan - Admin Portal & Seeker Directory Manager
 * Comprehensive user management dashboard with cloud sync & local vault controls
 */

(function (window, document) {
  'use strict';

  const ADMIN_SESSION_KEY = 'guhyagyan_admin_session';
  const MASTER_ADMIN_PASSCODE = 'Vikas@123';
  const USERS_STORAGE_KEY = 'guhyagyan_seekers_vault';

  class AdminDashboard {
  constructor() {
    this.users = [];
    this.filteredUsers = [];
    this.authorizedAdmins = [];
    this.activeUserModalId = null;
    this.activePasscode = null;

    try {
      const saved = localStorage.getItem('guhyagyan_custom_admin_passcode');
      if (saved && saved.trim()) this.activePasscode = saved.trim();
    } catch (e) {}

    this.init();
  }

  syncPasscodeFromServer() {
    try {
      fetch('/api/admin-passcode')
        .then(r => r.json())
        .then(data => {
          if (data && data.adminPasscode) {
            this.activePasscode = data.adminPasscode;
            try { localStorage.setItem('guhyagyan_custom_admin_passcode', data.adminPasscode); } catch(e) {}
          }
        })
        .catch(() => {});
    } catch(e) {}
  }

  async init() {
    const isAuth = this.checkAdminAuth();
    this.setupEventListeners();
    if (isAuth) {
      await this.loadAllUsers();
      await this.loadAuthorizedAdmins();
        if (typeof window.adminLoadBrajdhamManager === 'function') { window.adminLoadBrajdhamManager(); }
      if (typeof window.adminLoadBrajdhamManager === 'function') { await window.adminLoadBrajdhamManager(); }
      if (typeof window.updateAdminGlobalStats === 'function') {
        window.updateAdminGlobalStats();
      }
    }
  }

  // Check if admin is currently authenticated
  checkAdminAuth() {
    let isAuth = false;
    try {
      isAuth = sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true' || 
               localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    } catch(e) {}

    const gate = document.getElementById('admin-gate-overlay');
    const mainDashboard = document.getElementById('admin-main-dashboard');
    const header = document.getElementById('main-header');
    const blocker = document.getElementById('admin-gate-fouc-blocker');

    if (isAuth) {
      if (blocker) blocker.remove();
      if (gate) {
        gate.classList.add('hidden');
        gate.style.display = 'none';
      }
      if (header) header.style.display = '';
      if (mainDashboard) mainDashboard.style.display = 'block';
      return true;
    } else {
      if (gate) {
        gate.classList.remove('hidden');
        gate.style.display = 'flex';
      }
      if (header) header.style.display = 'none';
      if (mainDashboard) mainDashboard.style.display = 'none';
      return false;
    }
  }

  // Get current valid master passcode (supports custom password set by admin)
  getMasterPasscode() {
    if (this.activePasscode && this.activePasscode.trim()) {
      return this.activePasscode.trim();
    }
    try {
      const custom = localStorage.getItem('guhyagyan_custom_admin_passcode');
      if (custom && custom.trim()) {
        this.activePasscode = custom.trim();
        return this.activePasscode;
      }
    } catch(e) {}
    return MASTER_ADMIN_PASSCODE;
  }

  // Handle Master Passcode Login with Secure Server Verification
  async loginAdmin(code, rememberDevice = true) {
    const entered = (code || '').trim();
    const errorEl = document.getElementById('admin-gate-error');
    const cardEl = document.querySelector('.admin-gate-card');

    if (!entered) {
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.innerHTML = '\u26A0\uFE0F \u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0938\u094D\u091F\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093E \u092A\u093E\u0938\u0915\u094B\u0921 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964';
      }
      return false;
    }

    try {
      const res = await fetch('/api/verify-admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: entered })
      });
      const data = await res.json();

      if (res.ok && data.success && data.authorized) {
        if (rememberDevice) {
          try { localStorage.setItem(ADMIN_SESSION_KEY, 'true'); } catch(e) {}
        }
        try { sessionStorage.setItem(ADMIN_SESSION_KEY, 'true'); } catch(e) {}
        try { localStorage.setItem('guhyagyan_active_admin_role', data.role || 'Super Admin'); } catch(e) {}

        if (errorEl) errorEl.style.display = 'none';
        this.checkAdminAuth();
        await this.loadAllUsers();
        await this.loadAuthorizedAdmins();
        if (typeof window.adminLoadBrajdhamManager === 'function') { window.adminLoadBrajdhamManager(); }
      if (typeof window.adminLoadBrajdhamManager === 'function') { await window.adminLoadBrajdhamManager(); }
        if (typeof window.updateAdminGlobalStats === 'function') {
          window.updateAdminGlobalStats();
        }
        if (window.showToast) {
          window.showToast('\uD83D\uDEE1\uFE0F \u092A\u094D\u0930\u092E\u093E\u0923\u0940\u0915\u0930\u0923 \u0938\u092B\u0932! Master Admin Sanctum Unlocked.', 'success');
        }
        return true;
      } else {
        const errMsg = data.error || '\u0905\u092E\u093E\u0928\u094D\u092F \u0938\u0941\u0930\u0915\u094D\u0937\u093E \u0915\u0941\u0902\u091C\u0940! \u0905\u0928\u0927\u093F\u0915\u0943\u0924 \u092A\u094D\u0930\u0935\u0947\u0936 \u0935\u0930\u094D\u091C\u093F\u0924 \u0939\u0948\u0964';
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.innerHTML = `\u26A0\uFE0F <strong>\u092A\u094D\u0930\u0935\u0947\u0936 \u0905\u0938\u094D\u0935\u0940\u0915\u0943\u0924!</strong> ${errMsg}`;
        }
        if (cardEl) {
          cardEl.classList.remove('shake');
          void cardEl.offsetWidth;
          cardEl.classList.add('shake');
        }
        const codeInput = document.getElementById('admin-passcode-input');
        if (codeInput) {
          codeInput.focus();
          codeInput.select();
        }
        return false;
      }
    } catch (err) {
      // Local fallback for offline mode
      const savedPass = localStorage.getItem('guhyagyan_custom_admin_passcode') || 'Vikas@123';
      if (entered === savedPass) {
        if (rememberDevice) localStorage.setItem(ADMIN_SESSION_KEY, 'true');
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
        this.checkAdminAuth();
        this.loadAllUsers();
        this.loadAuthorizedAdmins();
        if (typeof window.adminLoadBrajdhamManager === 'function') { window.adminLoadBrajdhamManager(); }
        return true;
      }
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.innerHTML = '\u26A0\uFE0F <strong>\u092A\u094D\u0930\u0935\u0947\u0936 \u0905\u0938\u094D\u0935\u0940\u0915\u0943\u0924!</strong> \u0905\u092E\u093E\u0928\u094D\u092F \u092E\u093E\u0938\u094D\u091F\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093E \u0915\u0941\u0902\u091C\u0940\u0964';
      }
      return false;
    }
  }

  // Handle Authorized Admin Account Login (Email + Password)
  async loginAdminWithAccount(email, password, rememberDevice = true) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const errorEl = document.getElementById('admin-gate-error');
    const cardEl = document.querySelector('.admin-gate-card');

    if (!cleanEmail || !cleanPass) {
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.innerHTML = '\u26A0\uFE0F \u0915\u0943\u092A\u092F\u093E \u0905\u0927\u093F\u0915\u0943\u0924 \u0908\u092E\u0947\u0932 \u0914\u0930 \u092A\u093E\u0938\u0935\u0930\u094D\u0921 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964';
      }
      return false;
    }

    try {
      const res = await fetch('/api/verify-admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: cleanPass })
      });
      const data = await res.json();

      if (res.ok && data.success && data.authorized) {
        if (rememberDevice) {
          try { localStorage.setItem(ADMIN_SESSION_KEY, 'true'); } catch(e) {}
        }
        try { sessionStorage.setItem(ADMIN_SESSION_KEY, 'true'); } catch(e) {}
        try { 
          localStorage.setItem('guhyagyan_active_admin_email', cleanEmail);
          localStorage.setItem('guhyagyan_active_admin_role', data.role || 'Authorized Admin');
        } catch(e) {}

        if (errorEl) errorEl.style.display = 'none';
        this.checkAdminAuth();
        await this.loadAllUsers();
        await this.loadAuthorizedAdmins();
        if (typeof window.adminLoadBrajdhamManager === 'function') { window.adminLoadBrajdhamManager(); }
      if (typeof window.adminLoadBrajdhamManager === 'function') { await window.adminLoadBrajdhamManager(); }
        if (typeof window.updateAdminGlobalStats === 'function') {
          window.updateAdminGlobalStats();
        }
        if (window.showToast) {
          window.showToast('\uD83D\uDEE1\uFE0F \u0938\u094D\u0935\u093E\u0917\u0924 \u0939\u0948! Admin Sanctum Unlocked.', 'success');
        }
        return true;
      } else {
        const errMsg = data.error || '\u0905\u0928\u0941\u092E\u0924\u093F \u0905\u0938\u094D\u0935\u0940\u0915\u0943\u0924! \u0907\u0938 \u0916\u093E\u0924\u0947 \u0915\u094B Admin Portal \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964';
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.innerHTML = `\u26A0\uFE0F <strong>\u092A\u094D\u0930\u0935\u0947\u0936 \u0905\u0938\u094D\u0935\u0940\u0915\u0943\u0924!</strong> ${errMsg}`;
        }
        if (cardEl) {
          cardEl.classList.remove('shake');
          void cardEl.offsetWidth;
          cardEl.classList.add('shake');
        }
        return false;
      }
    } catch (err) {
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.innerHTML = '\u26A0\uFE0F \u0938\u0930\u094D\u0935\u0930 \u092A\u094D\u0930\u092E\u093E\u0923\u0940\u0915\u0930\u0923 \u0924\u094D\u0930\u0941\u091F\u093F! \u0915\u0943\u092A\u092F\u093E \u0938\u0930\u094D\u0935\u0930 \u091a\u0932\u0928\u0947 \u0915\u0940 \u092A\u0941\u0937\u094D\u091F\u093F \u0915\u0930\u0947\u0902\u0964';
      }
      return false;
    }
  }

  // Admin Logout
  logoutAdmin() {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      localStorage.removeItem(ADMIN_SESSION_KEY);
    } catch(e) {}
    this.checkAdminAuth();
    if (window.showToast) {
      window.showToast('🔒 Admin session locked successfully.', 'info');
    }
  }

  // Fetch all users from Local Vault + Server Disk + Supabase Cloud
  async loadAllUsers() {
    const refreshBtn = document.getElementById('admin-refresh-btn');
    if (refreshBtn) refreshBtn.classList.add('loading');

    let allUsersMap = new Map();

    // 1. Load from local vault
    try {
      const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
      const localUsers = localRaw ? JSON.parse(localRaw) : [];
      if (Array.isArray(localUsers)) {
        localUsers.forEach(u => {
          allUsersMap.set(u.email ? u.email.toLowerCase() : u.id, {
            ...u,
            source: u.source || 'local'
          });
        });
      }
    } catch (e) {
      console.warn('Error reading local vault:', e);
    }

    // 2. Fetch from server backend (/api/seekers)
    try {
      const res = await fetch('/api/seekers');
      if (res.ok) {
        const serverSeekers = await res.json();
        if (Array.isArray(serverSeekers)) {
          serverSeekers.forEach(su => {
            const emailKey = su.email ? su.email.toLowerCase() : su.id;
            const existing = allUsersMap.get(emailKey) || {};
            allUsersMap.set(emailKey, {
              ...su,
              ...existing,
              source: existing.source || su.source || 'cloud'
            });
          });
        }
      }
    } catch (err) {
      console.warn('Server seekers sync note:', err);
    }

    // 3. Fallback default seekers if still empty
    if (allUsersMap.size === 0) {
      const defaultSeekers = [
        {
          id: 'seeker-108',
          name: 'Ananda Giri',
          spiritualName: 'Swami Anandamayi',
          email: 'seeker@guhyagyan.org',
          password: 'omshanti108',
          path: 'Advaita Vedanta & Kundalini Vidya',
          level: 'Dedicated Seeker (Madhyama Sadhaka)',
          avatar: '🪷',
          sadhanaStreak: 14,
          joinedDate: 'Oct 15, 2026',
          intention: 'Seeking direct realization of Non-Duality (Brahman) and inner stillness.',
          source: 'local'
        },
        {
          id: 'seeker-109',
          name: 'Priya Sharma',
          spiritualName: 'Priyambada Devi',
          email: 'priya.sharma@vedicmail.in',
          password: 'shanti2026',
          path: 'Classical Raja Yoga & Meditation',
          level: 'Advanced Practitioner (Uttama Adhikari)',
          avatar: '🧘‍♀️',
          sadhanaStreak: 28,
          joinedDate: 'Sep 22, 2026',
          intention: 'Deepening Dharana and Dhyana practice every morning before sunrise.',
          source: 'cloud'
        },
        {
          id: 'seeker-110',
          name: 'Rahul Verma',
          spiritualName: 'Ramananda',
          email: 'rahul.verma@techvedic.org',
          password: 'ram2026',
          path: 'Advaita Vedanta & Upadesha Sahasri',
          level: 'Dedicated Seeker (Madhyama Sadhaka)',
          avatar: '⚡',
          sadhanaStreak: 9,
          joinedDate: 'Oct 04, 2026',
          intention: 'Direct investigation into the nature of witness consciousness (Sakshi).',
          source: 'cloud'
        },
        {
          id: 'seeker-111',
          name: 'Meera Devi',
          spiritualName: 'Maitreyi Dasi',
          email: 'meera.sadhan@outlook.com',
          password: 'krishna108',
          path: 'Nada Yoga & Sacred Sound',
          level: 'Beginning Seeker (Aarambha)',
          avatar: '🔔',
          sadhanaStreak: 5,
          joinedDate: 'Oct 19, 2026',
          intention: 'Immersing in the primordial vibration of Om and inner sound currents.',
          source: 'local'
        },
        {
          id: 'seeker-112',
          name: 'Rajesh Iyer',
          spiritualName: 'Shankara Chaitanya',
          email: 'rajesh.iyer@mumbai.ac.in',
          password: 'shiva2026',
          path: 'Kashmir Shaivism & Spanda',
          level: 'Dedicated Seeker (Madhyama Sadhaka)',
          avatar: '🔱',
          sadhanaStreak: 21,
          joinedDate: 'Sep 10, 2026',
          intention: 'Recognizing Shiva Consciousness in every wave of sensation and mind.',
          source: 'cloud'
        },
        {
          id: 'seeker-113',
          name: 'Devavrata Shastri',
          spiritualName: 'Jnaneshwara',
          email: 'jnana.seeker@guhyagyan.org',
          password: 'tatvamasi',
          path: 'Advaita Vedanta & Mandukya Karika',
          level: 'Advanced Practitioner (Uttama Adhikari)',
          avatar: '🕉️',
          sadhanaStreak: 42,
          joinedDate: 'Aug 14, 2026',
          intention: 'Contemplation on the four states of consciousness (Turiya).',
          source: 'cloud'
        }
      ];
      defaultSeekers.forEach(u => allUsersMap.set(u.email.toLowerCase(), u));
    }

    // Render immediate local + server seekers without delay
    this.users = Array.from(allUsersMap.values());
    this.filteredUsers = [...this.users];

    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(this.users));
    } catch (e) {}

    this.renderStats();
    this.renderTable();

    // 4. Query Supabase profiles table in background with timeout safety
    if (window.supabaseClient) {
      try {
        const cloudPromise = window.supabaseClient.from('profiles').select('*');
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000));
        const { data: cloudProfiles, error } = await Promise.race([cloudPromise, timeoutPromise]);

        if (!error && Array.isArray(cloudProfiles) && cloudProfiles.length > 0) {
          cloudProfiles.forEach(p => {
            const emailKey = p.email ? p.email.toLowerCase() : p.id;
            const existing = allUsersMap.get(emailKey) || {};
            allUsersMap.set(emailKey, {
              ...existing,
              id: p.id || existing.id,
              name: p.name || p.full_name || existing.name || 'Sacred Seeker',
              spiritualName: p.spiritual_name || existing.spiritualName || p.name || '',
              email: p.email || existing.email,
              path: p.path || existing.path || 'Classical Yoga & Meditation',
              level: p.level || existing.level || 'Beginning Seeker (Aarambha)',
              avatar: p.avatar || existing.avatar || '🪷',
              sadhanaStreak: p.sadhana_streak || existing.sadhanaStreak || 1,
              joinedDate: p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (existing.joinedDate || 'Recently'),
              intention: p.intention || existing.intention || 'Devoted contemplation and seeking truth.',
              source: 'cloud'
            });
          });

          this.users = Array.from(allUsersMap.values());
          this.filteredUsers = [...this.users];
          this.renderStats();
          this.renderTable();
        }
      } catch (err) {
        // Supabase network offline or slow, local & server seekers remain active
      }
    }

    if (refreshBtn) refreshBtn.classList.remove('loading');
  }

  // Calculate & render dashboard metric cards
  renderStats() {
    const totalUsersEl = document.getElementById('stat-total-users');
    const cloudUsersEl = document.getElementById('stat-cloud-users');
    const activeSadhakasEl = document.getElementById('stat-active-sadhakas');
    const avgStreakEl = document.getElementById('stat-avg-streak');

    const total = this.users.length;
    const cloudCount = this.users.filter(u => u.source === 'cloud').length;
    const activeCount = this.users.filter(u => (u.sadhanaStreak || 0) > 0).length;
    
    let totalStreak = 0;
    this.users.forEach(u => {
      totalStreak += (parseInt(u.sadhanaStreak, 10) || 1);
    });
    const avgStreak = total > 0 ? (totalStreak / total).toFixed(1) : '0';

    if (totalUsersEl) totalUsersEl.textContent = total;
    if (cloudUsersEl) cloudUsersEl.textContent = `${cloudCount} (${total > 0 ? Math.round((cloudCount / total) * 100) : 0}%)`;
    if (activeSadhakasEl) activeSadhakasEl.textContent = activeCount;
    if (avgStreakEl) avgStreakEl.textContent = `${avgStreak} Days`;

    if (typeof window.updateAdminGlobalStats === 'function') {
      window.updateAdminGlobalStats();
    }
  }

  // Render User Directory Table
  renderTable() {
    const tbody = document.getElementById('admin-users-tbody');
    const emptyState = document.getElementById('admin-empty-state');
    const countDisplay = document.getElementById('filtered-count-display');

    if (!tbody) return;
    tbody.innerHTML = '';

    if (countDisplay) {
      countDisplay.textContent = `Showing ${this.filteredUsers.length} of ${this.users.length} Seekers`;
    }

    if (this.filteredUsers.length === 0) {
      if (emptyState) emptyState.style.display = 'none'; // hand over to in-table row
      const pathFilter = document.getElementById('admin-filter-path')?.value || 'all';
      const sourceFilter = document.getElementById('admin-filter-source')?.value || 'all';
      const searchVal = document.getElementById('admin-search-input')?.value || '';
      
      let filterDesc = [];
      if (pathFilter !== 'all') filterDesc.push(`Wisdom Path: "${pathFilter}"`);
      if (sourceFilter !== 'all') filterDesc.push(`Source: "${sourceFilter === 'cloud' ? 'Supabase Cloud Only' : 'Local Vault'}"`);
      if (searchVal) filterDesc.push(`Search: "${searchVal}"`);
      
      const filterNote = filterDesc.length > 0 
        ? `वर्तमान फ़िल्टर (<strong>${filterDesc.join(', ')}</strong>) के अनुसार कोई साधक नहीं मिला। आपके पास कुल <strong>${this.users.length}</strong> साधक उपलब्ध हैं।`
        : 'वर्तमान में कोई साधक उपलब्ध नहीं है।';

      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 3rem 1.5rem; background: rgba(18, 6, 2, 0.65);">
            <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">📿</div>
            <div class="font-cinzel" style="font-size: 1.25rem; font-weight: 700; color: #fed7aa; margin-bottom: 0.45rem;">
              No Seekers Found for Active Filter
            </div>
            <p style="color: var(--text-secondary); font-size: 0.9rem; max-width: 520px; margin: 0 auto 1.35rem; line-height: 1.6;">
              ${filterNote}
            </p>
            <button type="button" class="btn btn-primary btn-sm" onclick="if(window.adminDashboard) window.adminDashboard.resetFilters()" style="margin: 0 auto; display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.5rem 1.25rem;">
              <span>🔄 Reset Filters • सभी साधक दिखाएं</span>
            </button>
          </td>
        </tr>
      `;
      return;
    } else {
      if (emptyState) emptyState.style.display = 'none';
    }

    this.filteredUsers.forEach((user, index) => {
      const tr = document.createElement('tr');
      const isCloud = user.source === 'cloud';

      tr.innerHTML = `
        <td>
          <div class="seeker-user-cell">
            <div class="seeker-avatar-mini">${user.avatar || '🪷'}</div>
            <div>
              <div class="seeker-user-name">${this.escapeHtml(user.name || 'Seeker')}</div>
              <div class="seeker-user-spiritual">${this.escapeHtml(user.spiritualName || '')}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="color: #fff; font-family: monospace; font-size: 0.85rem;">${this.escapeHtml(user.email || 'N/A')}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${this.escapeHtml(user.id || 'N/A')}</div>
        </td>
        <td>
          <span style="color: var(--gold-light); font-weight: 500;">${this.escapeHtml(user.path || 'Classical Yoga')}</span>
        </td>
        <td>
          <span style="font-size: 0.82rem; color: var(--text-secondary);">${this.escapeHtml(user.level || 'Sadhaka')}</span>
        </td>
        <td>
          <span style="display: inline-flex; align-items: center; gap: 0.35rem; font-weight: 700; color: #f59e0b;">
            <span>🔥</span>
            <span>${user.sadhanaStreak || 1}d</span>
          </span>
        </td>
        <td>
          <span style="font-size: 0.8rem; color: var(--text-muted);">${this.escapeHtml(user.joinedDate || 'Recent')}</span>
        </td>
        <td>
          <span class="seeker-badge-pill ${isCloud ? 'badge-source-cloud' : 'badge-source-local'}">
            <span>${isCloud ? '☁️ Cloud' : '🏛️ Vault'}</span>
          </span>
        </td>
        <td>
          <div style="display: flex; gap: 0.4rem;">
            <button class="table-action-btn" onclick="window.adminDashboard.viewUserDetails('${this.escapeHtml(user.email)}')">
              <span>👁️ View</span>
            </button>
            <button class="table-action-btn" onclick="window.adminDashboard.editUserModal('${this.escapeHtml(user.email)}')">
              <span>✏️ Edit</span>
            </button>
            <button class="table-action-btn btn-delete" onclick="window.adminDashboard.confirmDeleteUser('${this.escapeHtml(user.email)}')">
              <span>🗑️</span>
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Filter and search handlers
  applyFilters() {
    const searchVal = (document.getElementById('admin-search-input')?.value || '').toLowerCase().trim();
    const pathFilter = document.getElementById('admin-filter-path')?.value || 'all';
    const sourceFilter = document.getElementById('admin-filter-source')?.value || 'all';

    this.filteredUsers = this.users.filter(u => {
      const nameMatch = (u.name || '').toLowerCase().includes(searchVal);
      const emailMatch = (u.email || '').toLowerCase().includes(searchVal);
      const spiritualMatch = (u.spiritualName || '').toLowerCase().includes(searchVal);
      const idMatch = (u.id || '').toLowerCase().includes(searchVal);
      const matchesSearch = nameMatch || emailMatch || spiritualMatch || idMatch;

      const matchesPath = (pathFilter === 'all') || (u.path && u.path.toLowerCase().includes(pathFilter.toLowerCase()));
      const matchesSource = (sourceFilter === 'all') || (u.source === sourceFilter);

      return matchesSearch && matchesPath && matchesSource;
    });

    this.renderTable();
  }

  // Reset all filters and search input back to default
  resetFilters() {
    const searchInp = document.getElementById('admin-search-input');
    const pathFilter = document.getElementById('admin-filter-path');
    const sourceFilter = document.getElementById('admin-filter-source');

    if (searchInp) searchInp.value = '';
    if (pathFilter) pathFilter.value = 'all';
    if (sourceFilter) sourceFilter.value = 'all';

    this.applyFilters();
  }

  // View User Full Details Modal
  viewUserDetails(email) {
    const user = this.users.find(u => (u.email || '').toLowerCase() === email.toLowerCase());
    if (!user) return;

    const modal = document.getElementById('admin-user-details-modal');
    const content = document.getElementById('user-details-content');
    if (!modal || !content) return;

    content.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div style="font-size: 3.5rem; margin-bottom: 0.5rem;">${user.avatar || '🪷'}</div>
        <h3 class="font-cinzel" style="font-size: 1.6rem; color: #fff; margin-bottom: 0.25rem;">${this.escapeHtml(user.name)}</h3>
        <div style="font-family: var(--font-editorial); color: var(--gold-light); font-size: 1.15rem; font-style: italic;">
          ${this.escapeHtml(user.spiritualName || 'Sacred Seeker')}
        </div>
        <div style="margin-top: 0.5rem;">
          <span class="seeker-badge-pill ${user.source === 'cloud' ? 'badge-source-cloud' : 'badge-source-local'}">
            ${user.source === 'cloud' ? '☁️ Supabase Cloud Auth User' : '🏛️ Local Sanctum Vault User'}
          </span>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; background: rgba(0,0,0,0.25); padding: 1.25rem; border-radius: 16px; border: 1px solid var(--border-subtle);">
        <div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Email Address</div>
          <div style="font-weight: 600; color: #fff; word-break: break-all;">${this.escapeHtml(user.email || 'N/A')}</div>
        </div>
        <div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Seeker ID</div>
          <div style="font-family: monospace; font-size: 0.85rem; color: var(--gold-light);">${this.escapeHtml(user.id || 'N/A')}</div>
        </div>
        <div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Spiritual Path</div>
          <div style="color: #fff; font-weight: 500;">${this.escapeHtml(user.path || 'Classical Yoga')}</div>
        </div>
        <div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Seeker Level</div>
          <div style="color: var(--gold-light);">${this.escapeHtml(user.level || 'Sadhaka')}</div>
        </div>
        <div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Continuous Sadhana Streak</div>
          <div style="font-weight: 700; color: #f59e0b; font-size: 1.1rem;">🔥 ${user.sadhanaStreak || 1} Days</div>
        </div>
        <div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Initiation Date</div>
          <div style="color: var(--text-secondary);">${this.escapeHtml(user.joinedDate || 'Recently')}</div>
        </div>
      </div>

      <div style="background: rgba(230, 183, 71, 0.05); border-left: 3px solid var(--gold-primary); padding: 1rem 1.25rem; border-radius: 0 12px 12px 0; margin-bottom: 1.75rem;">
        <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--gold-light); font-weight: 700; margin-bottom: 0.35rem;">Sacred Intention / Sankalpa</div>
        <div style="font-family: var(--font-editorial); font-size: 1.05rem; color: var(--text-secondary); font-style: italic;">
          “${this.escapeHtml(user.intention || 'Devotion to the eternal truth and regular meditation.')}”
        </div>
      </div>

      <div style="display: flex; justify-content: flex-end; gap: 0.75rem; flex-wrap: wrap;">
        <button class="btn btn-outline btn-sm" onclick="window.adminDashboard.closeModal('admin-user-details-modal')">Close</button>
        <button class="btn btn-outline btn-sm" onclick="window.adminGenerateResetLink('${this.escapeHtml(user.email)}')" style="border-color: rgba(245, 158, 11, 0.45); color: var(--gold-light);">🔗 Email/Copy Reset Link</button>
        <button class="btn btn-primary btn-sm" onclick="window.adminDashboard.closeModal('admin-user-details-modal'); window.adminDashboard.editUserModal('${this.escapeHtml(user.email)}');">Edit Seeker</button>
      </div>
    `;

    modal.classList.add('is-active');
  }

  // Edit User Modal
  editUserModal(email) {
    const user = this.users.find(u => (u.email || '').toLowerCase() === email.toLowerCase());
    if (!user) return;

    const modal = document.getElementById('admin-edit-user-modal');
    if (!modal) return;

    document.getElementById('edit-user-email').value = user.email || '';
    document.getElementById('edit-user-name').value = user.name || '';
    document.getElementById('edit-user-spiritual-name').value = user.spiritualName || '';
    document.getElementById('edit-user-path').value = user.path || 'Advaita Vedanta';
    document.getElementById('edit-user-level').value = user.level || 'Beginning Seeker (Aarambha)';
    document.getElementById('edit-user-streak').value = user.sadhanaStreak || 1;
    document.getElementById('edit-user-intention').value = user.intention || '';

    const passInp = document.getElementById('edit-user-password');
    if (passInp) passInp.value = '';

    modal.classList.add('is-active');
  }

  // Save Edited User
  saveEditedUser(e) {
    if (e) e.preventDefault();
    const email = document.getElementById('edit-user-email').value.trim().toLowerCase();
    const name = document.getElementById('edit-user-name').value.trim();
    const spiritualName = document.getElementById('edit-user-spiritual-name').value.trim();
    const path = document.getElementById('edit-user-path').value;
    const level = document.getElementById('edit-user-level').value;
    const streak = parseInt(document.getElementById('edit-user-streak').value, 10) || 1;
    const intention = document.getElementById('edit-user-intention').value.trim();
    const newPassword = document.getElementById('edit-user-password')?.value?.trim();

    // 1. Update in local vault
    let updatedUsersList = [];
    try {
      const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
      let localUsers = localRaw ? JSON.parse(localRaw) : [];
      let found = false;

      localUsers = localUsers.map(u => {
        if ((u.email || '').toLowerCase() === email) {
          found = true;
          const updatedObj = {
            ...u,
            name,
            spiritualName: spiritualName || name,
            path,
            level,
            sadhanaStreak: streak,
            intention
          };
          if (newPassword) {
            updatedObj.password = newPassword;
          }
          return updatedObj;
        }
        return u;
      });

      if (!found) {
        localUsers.push({
          id: 'seeker-' + Date.now(),
          email,
          name,
          spiritualName: spiritualName || name,
          password: newPassword || 'seeker108',
          path,
          level,
          sadhanaStreak: streak,
          intention,
          joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        });
      }

      updatedUsersList = localUsers;
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(localUsers));
    } catch (err) {
      console.warn('Error saving to local vault:', err);
    }

    // Persist to server disk via /api/save-seekers
    if (updatedUsersList.length > 0) {
      try {
        fetch('/api/save-seekers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedUsersList)
        }).catch(() => {});
      } catch (e) {}
    }

    // 2. If Supabase is connected, update profile
    if (window.supabaseClient) {
      window.supabaseClient.from('profiles').upsert([
        {
          email,
          name,
          spiritual_name: spiritualName,
          path,
          level,
          sadhana_streak: streak,
          intention
        }
      ]).then(({ error }) => {
        if (error) console.warn('Supabase profile update note:', error.message);
      });
    }

    this.closeModal('admin-edit-user-modal');
    window.showToast?.(newPassword ? 'Seeker details and new passphrase updated successfully!' : 'Seeker details updated successfully!', 'success');
    this.loadAllUsers();
  }

  // Add New User Modal Open
  openAddUserModal() {
    window.adminOpenAddSeekerModal();
  }

  // Submit Add New User
  submitNewUser(e) {
    if (e) e.preventDefault();
    const name = document.getElementById('new-user-name').value.trim();
    const spiritualName = document.getElementById('new-user-spiritual-name').value.trim();
    const email = document.getElementById('new-user-email').value.trim().toLowerCase();
    const path = document.getElementById('new-user-path').value;
    const level = document.getElementById('new-user-level').value;
    const intention = document.getElementById('new-user-intention').value.trim();

    if (!name || !email) {
      window.showToast?.('Name and Sacred Email are required.', 'error');
      return;
    }

    const newSeeker = {
      id: 'seeker-' + Date.now(),
      name,
      spiritualName: spiritualName || name,
      email,
      password: 'seeker' + Math.floor(Math.random() * 9000 + 1000),
      path,
      level,
      avatar: '🪷',
      sadhanaStreak: 1,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      intention: intention || 'Seeking inner peace and direct non-dual realization.'
    };

    // Save to local vault
    try {
      const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
      const localUsers = localRaw ? JSON.parse(localRaw) : [];
      localUsers.push(newSeeker);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(localUsers));
      try {
        fetch('/api/save-seekers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localUsers)
        }).catch(() => {});
      } catch (e) {}
    } catch (e) {}

    // If Supabase is active
    if (window.supabaseClient) {
      window.supabaseClient.from('profiles').upsert([
        {
          id: newSeeker.id,
          email: newSeeker.email,
          name: newSeeker.name,
          path: newSeeker.path,
          level: newSeeker.level,
          avatar: newSeeker.avatar
        }
      ]).catch(() => {});
    }

    this.closeModal('admin-add-user-modal');
    window.showToast?.(`Seeker ${name} initiated into vault!`, 'success');
    this.loadAllUsers();
  }

  // Delete User with confirmation
  confirmDeleteUser(email) {
    if (confirm(`Are you sure you want to remove seeker with email: ${email}? This action cannot be reversed.`)) {
      try {
        const localRaw = localStorage.getItem(USERS_STORAGE_KEY);
        let localUsers = localRaw ? JSON.parse(localRaw) : [];
        localUsers = localUsers.filter(u => (u.email || '').toLowerCase() !== email.toLowerCase());
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(localUsers));
        try {
          fetch('/api/save-seekers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(localUsers)
          }).catch(() => {});
        } catch (e) {}
      } catch (e) {}

      if (window.supabaseClient) {
        window.supabaseClient.from('profiles').delete().eq('email', email).catch(() => {});
      }

      window.showToast?.('Seeker record successfully removed.', 'info');
      this.loadAllUsers();
    }
  }

  // Export Data to CSV
  exportUsersCSV() {
    if (this.users.length === 0) {
      window.showToast?.('No users to export.', 'error');
      return;
    }

    const headers = ['ID', 'Name', 'Spiritual Name', 'Email', 'Path', 'Level', 'Streak (Days)', 'Joined Date', 'Source', 'Intention'];
    const rows = this.users.map(u => [
      `"${u.id || ''}"`,
      `"${(u.name || '').replace(/"/g, '""')}"`,
      `"${(u.spiritualName || '').replace(/"/g, '""')}"`,
      `"${u.email || ''}"`,
      `"${u.path || ''}"`,
      `"${u.level || ''}"`,
      `"${u.sadhanaStreak || 1}"`,
      `"${u.joinedDate || ''}"`,
      `"${u.source || 'local'}"`,
      `"${(u.intention || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `guhyagyan_seekers_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.showToast?.('Seeker Directory CSV exported!', 'success');
  }

  // Close specific modal
  closeModal(modalId) {
    window.adminCloseModal(modalId);
  }

  // Setup DOM Event Listeners
  setupEventListeners() {
    const gateForm = document.getElementById('admin-gate-form');
    if (gateForm) {
      gateForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const codeInput = document.getElementById('admin-passcode-input');
        if (codeInput) this.loginAdmin(codeInput.value);
      });
    }

    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.logoutAdmin());
    }

    const searchInput = document.getElementById('admin-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => this.applyFilters());
    }

    const pathFilter = document.getElementById('admin-filter-path');
    if (pathFilter) {
      pathFilter.addEventListener('change', () => this.applyFilters());
    }

    const sourceFilter = document.getElementById('admin-filter-source');
    if (sourceFilter) {
      sourceFilter.addEventListener('change', () => this.applyFilters());
    }

    const refreshBtn = document.getElementById('admin-refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        window.showToast?.('Refreshing seeker directory...', 'info');
        this.loadAllUsers();
      });
    }

    const exportBtn = document.getElementById('admin-export-csv-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportUsersCSV());
    }

    const addSeekerBtn = document.getElementById('admin-add-seeker-btn');
    if (addSeekerBtn) {
      addSeekerBtn.addEventListener('click', () => this.openAddUserModal());
    }

    const editForm = document.getElementById('admin-edit-user-form');
    if (editForm) {
      editForm.addEventListener('submit', (e) => this.saveEditedUser(e));
    }

    const addForm = document.getElementById('admin-add-user-form');
    if (addForm) {
      addForm.addEventListener('submit', (e) => this.submitNewUser(e));
    }

    // Modal background click to close
    document.querySelectorAll('.admin-modal-backdrop, .admin-modal-close').forEach(el => {
      el.addEventListener('click', (e) => {
        const modal = e.target.closest('.admin-modal');
        if (modal) modal.classList.remove('is-active');
      });
    });
  }

  // Load Authorized Admin Team from Server
  async loadAuthorizedAdmins() {
    try {
      const res = await fetch('/api/authorized-admins');
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.authorizedAdmins)) {
          this.authorizedAdmins = data.authorizedAdmins;
        }
      }
    } catch (e) {
      console.warn('Failed to load authorized admins from server:', e);
    }

    if (!this.authorizedAdmins || this.authorizedAdmins.length === 0) {
      this.authorizedAdmins = [{
        email: 'vs0371223@gmail.com',
        name: 'Vikas',
        role: 'Super Admin (Owner)',
        status: 'Active',
        grantedAt: new Date().toISOString(),
        grantedBy: 'Primary Owner'
      }];
    }

    const badge = document.getElementById('tab-count-admins');
    if (badge) badge.textContent = this.authorizedAdmins.filter(a => a.status !== 'Revoked').length;

    this.renderPermissionsTable();
    this.populateGrantSeekerDropdown();
  }

  // Render Authorized Admin Personnel Table
  renderPermissionsTable() {
    const tbody = document.getElementById('admin-permissions-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const activeAdmins = this.authorizedAdmins.filter(a => a.status !== 'Revoked');
    if (activeAdmins.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">कोई अधिकृत व्यवस्थापक नहीं मिला।</td></tr>';
      return;
    }

    activeAdmins.forEach(adm => {
      const tr = document.createElement('tr');
      const isOwner = (adm.email || '').toLowerCase().trim() === 'vs0371223@gmail.com';
      const grantedDate = adm.grantedAt ? new Date(adm.grantedAt).toLocaleDateString('hi-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Permanent';

      tr.innerHTML = `
        <td>
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <div style="width: 32px; height: 32px; border-radius: 50%; background: rgba(245, 158, 11, 0.2); border: 1px solid var(--gold-primary); display: flex; align-items: center; justify-content: center; font-size: 1.1rem; flex-shrink: 0;">
              ${isOwner ? '👑' : '🛡️'}
            </div>
            <div>
              <div style="color: #fff; font-weight: 700; font-size: 0.92rem;">${this.escapeHtml(adm.name || 'Admin')}</div>
              <div style="font-size: 0.72rem; color: var(--gold-light);">${isOwner ? 'Master Sanctum Owner' : 'Authorized Personnel'}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="color: #fed7aa; font-family: monospace; font-size: 0.86rem;">${this.escapeHtml(adm.email || '')}</div>
        </td>
        <td>
          <span style="display: inline-block; padding: 0.2rem 0.6rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: ${isOwner ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.2)'}; color: ${isOwner ? '#fde68a' : '#bae6fd'}; border: 1px solid ${isOwner ? 'rgba(245, 158, 11, 0.6)' : 'rgba(56, 189, 248, 0.5)'};">
            ${this.escapeHtml(adm.role || 'Authorized Admin')}
          </span>
        </td>
        <td>
          <span style="display: inline-flex; align-items: center; gap: 0.35rem; color: #86efac; font-size: 0.8rem; font-weight: 600;">
            <span>🟢</span> <span>Active</span>
          </span>
        </td>
        <td>
          <span style="font-size: 0.82rem; color: var(--text-muted);">${grantedDate}</span>
        </td>
        <td>
          <span style="font-size: 0.82rem; color: var(--text-secondary);">${this.escapeHtml(adm.grantedBy || 'Vikas (Owner)')}</span>
        </td>
        <td style="text-align: right;">
          ${isOwner 
            ? '<span style="font-size: 0.76rem; color: #fde68a; font-weight: 700; opacity: 0.8;">🔒 Primary Owner</span>'
            : `<button class="table-action-btn btn-delete" onclick="window.adminDashboard.revokeAdminPermission('${this.escapeHtml(adm.email)}')" title="Revoke Admin Access" style="color: #fca5a5; border-color: rgba(239, 68, 68, 0.5); padding: 0.35rem 0.75rem;">
                <span>🚫 Revoke Access</span>
              </button>`
          }
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Populate Dropdown for Granting Permission
  populateGrantSeekerDropdown() {
    const sel = document.getElementById('grant-seeker-select');
    if (!sel) return;
    sel.innerHTML = '<option value="" selected>-- साधक सूची से चुनें (Select Seeker) --</option>';

    this.users.forEach(u => {
      const opt = document.createElement('option');
      opt.value = u.email || '';
      opt.textContent = `${u.name || 'Seeker'} (${u.email || 'No Email'})`;
      sel.appendChild(opt);
    });
  }

  // Grant Admin Permission
  async grantAdminPermission(email, name, role = 'Authorized Admin') {
    const targetEmail = (email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      alert('कृपया वैध ईमेल पता दर्ज करें।');
      return false;
    }

    try {
      const res = await fetch('/api/grant-admin-permission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, name: name || 'Admin', role })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (window.showToast) {
          window.showToast(`🛡️ ${targetEmail} को व्यवस्थापक (Admin) अनुमति प्रदान कर दी गई!`, 'success');
        }
        await this.loadAllUsers();
        await this.loadAuthorizedAdmins();
        if (typeof window.adminLoadBrajdhamManager === 'function') { window.adminLoadBrajdhamManager(); }
      if (typeof window.adminLoadBrajdhamManager === 'function') { await window.adminLoadBrajdhamManager(); }
        return true;
      } else {
        alert('त्रुटि: ' + (data.error || 'व्यवस्थापक अनुमति प्रदान नहीं की जा सकी।'));
        return false;
      }
    } catch (err) {
      alert('सर्वर से संपर्क नहीं हो सका: ' + err.message);
      return false;
    }
  }

  // Revoke Admin Permission
  async revokeAdminPermission(email) {
    const targetEmail = (email || '').trim().toLowerCase();
    if (targetEmail === 'vs0371223@gmail.com') {
      alert('⚠️ मुख्य व्यवस्थापक (विकास जी) की अनुमति निरस्त नहीं की जा सकती।');
      return false;
    }

    if (!confirm(`क्या आप सचमुच ${targetEmail} की व्यवस्थापक (Admin) अनुमति निरस्त करना चाहते हैं? निरस्त करने के बाद वे Admin Portal पर कोई कार्य नहीं कर सकेंगे।`)) {
      return false;
    }

    try {
      const res = await fetch('/api/revoke-admin-permission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (window.showToast) {
          window.showToast(`🚫 ${targetEmail} की व्यवस्थापक अनुमति निरस्त कर दी गई।`, 'info');
        }
        await this.loadAllUsers();
        await this.loadAuthorizedAdmins();
        if (typeof window.adminLoadBrajdhamManager === 'function') { window.adminLoadBrajdhamManager(); }
      if (typeof window.adminLoadBrajdhamManager === 'function') { await window.adminLoadBrajdhamManager(); }
        return true;
      } else {
        alert('त्रुटि: ' + (data.error || 'अनुमति निरस्त नहीं की जा सकी।'));
        return false;
      }
    } catch (err) {
      alert('सर्वर से संपर्क नहीं हो सका: ' + err.message);
      return false;
    }
  }


  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

// Global helper functions for authentication and passcodes
window.handleAdminLogin = function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const input = document.getElementById('admin-passcode-input');
  const rememberCheckbox = document.getElementById('admin-remember-device');
  const code = input ? input.value : '';
  const remember = rememberCheckbox ? rememberCheckbox.checked : true;

  if (window.adminDashboard) {
    return window.adminDashboard.loginAdmin(code, remember);
  }
  return false;
};

window.toggleAdminPasswordVisibility = function() {
  const inp = document.getElementById('admin-passcode-input');
  const btn = document.getElementById('admin-toggle-pwd-btn');
  if (!inp) return;
  if (inp.type === 'password') {
    inp.type = 'text';
    if (btn) btn.textContent = '🙈';
  } else {
    inp.type = 'password';
    if (btn) btn.textContent = '👁️';
  }
};

window.adminLogout = function() {
  if (window.adminDashboard) {
    window.adminDashboard.logoutAdmin();
  } else {
    try {
      sessionStorage.removeItem('guhyagyan_admin_session');
      localStorage.removeItem('guhyagyan_admin_session');
    } catch(e) {}
    window.location.reload();
  }
};

window.adminOpenChangePasscodeModal = function() {
  const modal = document.getElementById('admin-change-passcode-modal');
  if (modal) {
    modal.classList.add('is-active', 'active');
    modal.style.display = 'flex';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';
    modal.style.visibility = 'visible';
    const currentInput = document.getElementById('change-curr-passcode');
    if (currentInput) {
      currentInput.value = '';
      currentInput.focus();
    }
  }
};

window.adminCloseChangePasscodeModal = function() {
  const modal = document.getElementById('admin-change-passcode-modal');
  if (modal) {
    modal.classList.remove('is-active', 'active');
    modal.style.display = '';
    modal.style.opacity = '';
    modal.style.pointerEvents = '';
    modal.style.visibility = '';
  }
  const form = document.getElementById('admin-change-passcode-form');
  if (form) form.reset();
};

window.adminHandleChangePasscode = async function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const curr = (document.getElementById('change-curr-passcode')?.value || '').trim();
  const newPass = (document.getElementById('change-new-passcode')?.value || '').trim();
  const confirmPass = (document.getElementById('change-confirm-passcode')?.value || '').trim();

  if (!curr) {
    alert('❌ कृपया वर्तमान मास्टर सुरक्षा पासकोड दर्ज करें।');
    return;
  }
  if (!newPass || newPass.length < 4) {
    alert('❌ नया पासकोड कम से कम 4 अक्षरों का होना चाहिए।');
    return;
  }
  if (newPass !== confirmPass) {
    alert('❌ दोनों पासकोड मेल नहीं खाते! कृपया पुनः जाँच करें।');
    return;
  }

  try {
    const res = await fetch('/api/save-admin-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPasscode: curr, newPasscode: newPass, adminPasscode: newPass })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      try {
        localStorage.setItem('guhyagyan_custom_admin_passcode', newPass);
      } catch(e) {}
      if (window.adminDashboard) {
        window.adminDashboard.activePasscode = newPass;
      }
      window.adminCloseChangePasscodeModal();
      if (window.showToast) {
        window.showToast('🔑 मास्टर पासकोड सफलतापूर्वक बदल दिया गया है!', 'success');
      } else {
        alert('🔑 मास्टर पासकोड सफलतापूर्वक बदल दिया गया है!');
      }
    } else {
      alert('❌ ' + (data.error || 'पासकोड अपडेट करने में त्रुटि। कृपया वर्तमान पासकोड की पुष्टि करें।'));
    }
  } catch (err) {
    alert('सर्वर से संपर्क नहीं हो सका: ' + err.message);
  }
};

// ==========================================
// Live Class Notice & Cancellation Controls
// ==========================================
const NOTICE_STORAGE_KEY = 'gg_live_class_notice';

window.loadAdminNoticeForm = function() {
  let notice = null;
  try {
    const raw = localStorage.getItem(NOTICE_STORAGE_KEY);
    if (raw) notice = JSON.parse(raw);
  } catch (e) {}

  if (!notice) {
    notice = {
      status: 'active',
      title: "Today's Live Class is Cancelled / Postponed",
      message: "Priya Bhakton, kripya dhyan dein: Aaj shaam 8:30 PM ki 'Harinama Chintamani' live class anivarya kaaranon se sthagit (cancelled) rahegi. Agli class kal nirdharit samay par hogi. Hare Krishna!",
      resumesAt: 'Tomorrow at 8:30 PM – 9:00 PM IST'
    };
  }

  const statusSel = document.getElementById('notice-status-select');
  const titleInp = document.getElementById('notice-title-input');
  const msgInp = document.getElementById('notice-message-textarea');
  const resInp = document.getElementById('notice-resumes-input');
  const pill = document.getElementById('admin-notice-current-status-pill');
  const label = document.getElementById('admin-notice-status-label');

  if (statusSel) statusSel.value = notice.status || 'active';
  if (titleInp) titleInp.value = notice.title || '';
  if (msgInp) msgInp.value = notice.message || '';
  if (resInp) resInp.value = notice.resumesAt || '';

  if (label && pill) {
    if (notice.status === 'cancelled') {
      label.textContent = '⚠️ Class Cancelled Today';
      pill.style.background = 'rgba(239, 68, 68, 0.2)';
      pill.style.borderColor = 'rgba(239, 68, 68, 0.5)';
      pill.style.color = '#fca5a5';
    } else if (notice.status === 'rescheduled') {
      label.textContent = '⏰ Rescheduled / Time Changed';
      pill.style.background = 'rgba(245, 158, 11, 0.2)';
      pill.style.borderColor = 'rgba(245, 158, 11, 0.5)';
      pill.style.color = '#fde68a';
    } else {
      label.textContent = '✅ Class Active as Scheduled';
      pill.style.background = 'rgba(34, 197, 94, 0.16)';
      pill.style.borderColor = 'rgba(34, 197, 94, 0.45)';
      pill.style.color = '#86efac';
    }
  }

  window.updateNoticePreview();
};

window.setNoticePreset = function(preset) {
  const statusSel = document.getElementById('notice-status-select');
  const titleInp = document.getElementById('notice-title-input');
  const msgInp = document.getElementById('notice-message-textarea');
  const resInp = document.getElementById('notice-resumes-input');

  if (preset === 'cancelled') {
    if (statusSel) statusSel.value = 'cancelled';
    if (titleInp) titleInp.value = "⚠️ Important Notice: Today's Live Class is Cancelled";
    if (msgInp) msgInp.value = "Priya Bhakton, kripya dhyan dein: Aaj shaam 8:30 PM ki 'Harinama Chintamani' live class HG Vraj Kishor Das ji ke saath anivarya kaaranon se sthagit (cancelled) rahegi. Agli class kal apne nirdharit samay par hogi. Hare Krishna!";
    if (resInp) resInp.value = "Tomorrow at 8:30 PM – 9:00 PM IST (Zoom Live Class)";
    if (window.showToast) window.showToast("Cancellation preset loaded! Click 'Save & Broadcast Live' to publish.", 'info');
  } else if (preset === 'rescheduled') {
    if (statusSel) statusSel.value = 'rescheduled';
    if (titleInp) titleInp.value = "⏰ Today's Class Rescheduled to 9:00 PM IST";
    if (msgInp) msgInp.value = "Priya Bhakton, kripya dhyan dein: Aaj ki 'Harinama Chintamani' live class ka samay thoda badalkar shaam 9:00 PM kar diya gaya hai. Kripya naye samay par judein.";
    if (resInp) resInp.value = "Today at 9:00 PM IST (Special Adjusted Timing)";
    if (window.showToast) window.showToast("Rescheduled preset loaded! Click 'Save & Broadcast Live' to publish.", 'info');
  } else {
    if (statusSel) statusSel.value = 'active';
    if (titleInp) titleInp.value = "Class Running Normally as Scheduled";
    if (msgInp) msgInp.value = "Daily live class on 'Harinama Chintamani' with HG Vraj Kishor Das takes place Monday to Friday from 8:30 PM to 9:00 PM IST.";
    if (resInp) resInp.value = "Monday to Friday at 8:30 PM IST";
    if (window.showToast) window.showToast("Normal schedule preset loaded! Click 'Save & Broadcast Live' to restore.", 'info');
  }

  window.updateNoticePreview();
};

window.updateNoticePreview = function() {
  const statusSel = document.getElementById('notice-status-select');
  const titleInp = document.getElementById('notice-title-input');
  const msgInp = document.getElementById('notice-message-textarea');
  const resInp = document.getElementById('notice-resumes-input');
  const preview = document.getElementById('admin-notice-live-preview');

  if (!preview) return;

  const status = statusSel ? statusSel.value : 'active';
  const title = titleInp ? titleInp.value : '';
  const msg = msgInp ? msgInp.value : '';
  const res = resInp ? resInp.value : '';

  if (status === 'active') {
    preview.innerHTML = '<span style="color: #86efac;">✅ Class is running normally. No cancellation alerts will be displayed to visitors.</span>';
  } else {
    preview.innerHTML = `
      <div style="border-left: 3px solid #f59e0b; padding-left: 0.75rem; margin-top: 0.25rem;">
        <div style="font-weight: 700; color: ${status === 'cancelled' ? '#f87171' : '#fbbf24'};">${title || 'Notice'}</div>
        <div style="margin: 0.25rem 0; color: #e5e7eb;">${msg || ''}</div>
        <div style="font-size: 0.8rem; color: #fbbf24;">📅 Resumes: <strong>${res || 'TBD'}</strong></div>
      </div>
    `;
  }
};

window.saveClassNotice = function(e) {
  if (e && e.preventDefault) e.preventDefault();

  const statusSel = document.getElementById('notice-status-select');
  const titleInp = document.getElementById('notice-title-input');
  const msgInp = document.getElementById('notice-message-textarea');
  const resInp = document.getElementById('notice-resumes-input');

  const noticeData = {
    status: statusSel ? statusSel.value : 'active',
    title: titleInp ? titleInp.value.trim() : '',
    message: msgInp ? msgInp.value.trim() : '',
    resumesAt: resInp ? resInp.value.trim() : '',
    updatedAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify(noticeData));
  } catch (err) {}

  window.loadAdminNoticeForm();

  if (window.showToast) {
    if (noticeData.status === 'cancelled') {
      window.showToast('⚠️ Class Cancellation Notice broadcasted live across the website!', 'warning');
    } else if (noticeData.status === 'rescheduled') {
      window.showToast('⏰ Reschedule Notice broadcasted live across the website!', 'info');
    } else {
      window.showToast('✅ Live class status reset to normal schedule!', 'success');
    }
  } else {
    alert('Notice saved and broadcasted successfully!');
  }

  if (typeof window.updateAdminGlobalStats === 'function') {
    window.updateAdminGlobalStats();
  }
};

/* ========================================================
   Admin Module Tab Navigation & Synchronized Metrics Engine
   ======================================================== */
window.switchAdminTab = function(tabName) {
  const tabs = document.querySelectorAll('.admin-nav-tab');
  tabs.forEach(t => {
    if (t.getAttribute('data-target') === tabName) t.classList.add('active');
    else t.classList.remove('active');
  });

  const panels = {
    seekers: document.getElementById('admin-seekers-panel'),
    discourses: document.getElementById('admin-discourse-panel'),
    quizzes: document.getElementById('admin-quiz-panel'),
    broadcast: document.getElementById('admin-broadcast-panel'),
    permissions: document.getElementById('admin-permissions-panel'),
    brajdham: document.getElementById('admin-brajdham-panel')
  };

  if (tabName === 'all') {
    Object.values(panels).forEach(p => { 
      if (p) p.style.display = p.id === 'admin-broadcast-panel' ? 'grid' : 'block'; 
    });
  } else {
    Object.keys(panels).forEach(k => {
      if (panels[k]) {
        if (k === tabName) {
          panels[k].style.display = panels[k].id === 'admin-broadcast-panel' ? 'grid' : 'block';
          panels[k].scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          panels[k].style.display = 'none';
        }
      }
    });
  }
};

// Global Grant Admin Modal Handlers
window.adminOpenGrantModal = function() {
  const modal = document.getElementById('admin-grant-permission-modal');
  if (modal) {
    modal.classList.add('is-active', 'active');
    modal.style.display = 'flex';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';
    modal.style.visibility = 'visible';
    if (window.adminDashboard) {
      window.adminDashboard.populateGrantSeekerDropdown();
    }
    const emailInp = document.getElementById('grant-email-input');
    if (emailInp) emailInp.focus();
  }
};

window.adminCloseGrantModal = function() {
  const modal = document.getElementById('admin-grant-permission-modal');
  if (modal) {
    modal.classList.remove('is-active', 'active');
    modal.style.display = '';
    modal.style.opacity = '';
    modal.style.pointerEvents = '';
    modal.style.visibility = '';
  }
  const form = document.getElementById('admin-grant-form');
  if (form) form.reset();
};

window.adminOnGrantSeekerSelect = function(email) {
  if (!email) return;
  const emailInp = document.getElementById('grant-email-input');
  const nameInp = document.getElementById('grant-name-input');
  if (emailInp) emailInp.value = email;

  if (window.adminDashboard && window.adminDashboard.users) {
    const u = window.adminDashboard.users.find(x => (x.email || '').toLowerCase() === email.toLowerCase());
    if (u && nameInp) {
      nameInp.value = u.name || '';
    }
  }
};

window.adminHandleGrantPermission = async function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const email = (document.getElementById('grant-email-input')?.value || '').trim();
  const name = (document.getElementById('grant-name-input')?.value || '').trim();
  const role = (document.getElementById('grant-role-select')?.value || 'Authorized Admin').trim();

  if (!email) {
    alert('ईमेल आवश्यक है।');
    return;
  }

  if (window.adminDashboard) {
    const success = await window.adminDashboard.grantAdminPermission(email, name, role);
    if (success) {
      window.adminCloseGrantModal();
    }
  }
};


window.updateAdminGlobalStats = function() {
  // Total Seekers
  const totalUsersEl = document.getElementById('stat-total-users');
  const tabSeekers = document.getElementById('tab-count-seekers');
  if (totalUsersEl) {
    if (window.adminDashboard && window.adminDashboard.users && window.adminDashboard.users.length > 0) {
      totalUsersEl.textContent = window.adminDashboard.users.length;
      if (tabSeekers) tabSeekers.textContent = window.adminDashboard.users.length;
    } else {
      try {
        const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
        if (rawUsers) {
          const parsedU = JSON.parse(rawUsers);
          if (Array.isArray(parsedU) && parsedU.length > 0) {
            totalUsersEl.textContent = parsedU.length;
            if (tabSeekers) tabSeekers.textContent = parsedU.length;
          }
        } else {
          fetch('/api/seekers')
            .then(r => r.json())
            .then(list => {
              if (Array.isArray(list) && list.length > 0) {
                totalUsersEl.textContent = list.length;
                if (tabSeekers) tabSeekers.textContent = list.length;
              }
            }).catch(() => {});
        }
      } catch (e) {}
    }
  }

  // Total Discourses (Syncs from discourseManager OR guhya_discourses_v2)
  const discCountEl = document.getElementById('stat-total-discourses');
  const tabDiscourses = document.getElementById('tab-count-discourses');
  if (discCountEl) {
    if (window.discourseManager && Array.isArray(window.discourseManager.discourses) && window.discourseManager.discourses.length > 0) {
      discCountEl.textContent = window.discourseManager.discourses.length;
      if (tabDiscourses) tabDiscourses.textContent = window.discourseManager.discourses.length;
    } else {
      try {
        const rawDisc = localStorage.getItem('guhya_discourses_v2') || localStorage.getItem('guhyagyan_discourses_vault');
        if (rawDisc) {
          const parsedD = JSON.parse(rawDisc);
          if (Array.isArray(parsedD) && parsedD.length > 0) {
            discCountEl.textContent = parsedD.length;
            if (tabDiscourses) tabDiscourses.textContent = parsedD.length;
          }
        } else {
          // Preload from server if empty
          fetch('data/discourses.json?v=' + Date.now()).then(r => r.json()).then(list => {
            if (Array.isArray(list) && list.length > 0) {
              discCountEl.textContent = list.length;
              if (tabDiscourses) tabDiscourses.textContent = list.length;
            }
          }).catch(() => {});
        }
      } catch (e) {}
    }
  }

  // Quizzes & Submissions (Syncs from quizEngine OR guhyagyan_quizzes / guhyagyan_quiz_results)
  const quizCountEl = document.getElementById('stat-total-quizzes');
  const subCountEl = document.getElementById('stat-total-submissions');
  if (quizCountEl) {
    if (window.quizEngine && Array.isArray(window.quizEngine.quizzes) && window.quizEngine.quizzes.length > 0) {
      quizCountEl.textContent = window.quizEngine.quizzes.length;
    } else {
      try {
        const rawQ = localStorage.getItem('guhyagyan_quizzes') || localStorage.getItem('guhyagyan_quizzes_vault');
        if (rawQ) {
          const parsedQ = JSON.parse(rawQ);
          if (Array.isArray(parsedQ) && parsedQ.length > 0) quizCountEl.textContent = parsedQ.length;
        } else {
          fetch('data/quizzes.json?v=' + Date.now()).then(r => r.json()).then(list => {
            if (Array.isArray(list) && list.length > 0) quizCountEl.textContent = list.length;
          }).catch(() => {});
        }
      } catch (e) {}
    }
  }
  if (subCountEl) {
    if (window.quizEngine && Array.isArray(window.quizEngine.results)) {
      subCountEl.textContent = window.quizEngine.results.length;
    } else {
      try {
        const rawR = localStorage.getItem('guhyagyan_quiz_results') || localStorage.getItem('guhyagyan_quiz_results_vault');
        if (rawR) {
          const parsedR = JSON.parse(rawR);
          if (Array.isArray(parsedR)) subCountEl.textContent = parsedR.length;
        } else {
          fetch('data/quiz-results.json?v=' + Date.now()).then(r => r.json()).then(list => {
            if (Array.isArray(list)) subCountEl.textContent = list.length;
          }).catch(() => {});
        }
      } catch (e) {}
    }
  }

  // Live broadcast status
  const liveStatEl = document.getElementById('stat-live-status');
  if (liveStatEl) {
    try {
      const rawNotice = localStorage.getItem('gg_live_class_notice');
      if (rawNotice) {
        const parsed = JSON.parse(rawNotice);
        if (parsed.status === 'today_live') {
          liveStatEl.textContent = 'Live Today 🟢';
          liveStatEl.style.color = '#86efac';
        } else if (parsed.status === 'cancelled') {
          liveStatEl.textContent = 'Cancelled ⚠️';
          liveStatEl.style.color = '#fca5a5';
        } else if (parsed.status === 'rescheduled') {
          liveStatEl.textContent = 'Rescheduled ⏰';
          liveStatEl.style.color = '#fde68a';
        } else {
          liveStatEl.textContent = 'Active ●';
          liveStatEl.style.color = '#86efac';
        }
      }
    } catch (e) {}
  }

  // Tab Badge Counters
  const tabQuizzes = document.getElementById('tab-count-quizzes');

  if (tabSeekers) {
    const sCount = (window.adminDashboard && window.adminDashboard.users) ? window.adminDashboard.users.length : (totalUsersEl ? parseInt(totalUsersEl.textContent, 10) || 0 : 0);
    tabSeekers.textContent = sCount;
  }
  if (tabDiscourses) {
    const dCount = (window.discourseManager && window.discourseManager.discourses) ? window.discourseManager.discourses.length : (discCountEl ? parseInt(discCountEl.textContent, 10) || 0 : 0);
    tabDiscourses.textContent = dCount;
  }
  if (tabQuizzes) {
    const qCount = (window.quizEngine && window.quizEngine.quizzes) ? window.quizEngine.quizzes.length : (quizCountEl ? parseInt(quizCountEl.textContent, 10) || 3 : 3);
    const rCount = (window.quizEngine && window.quizEngine.results) ? window.quizEngine.results.length : (subCountEl ? parseInt(subCountEl.textContent, 10) || 0 : 0);
    tabQuizzes.textContent = `${qCount}Q / ${rCount}R`;
  }
};

// Global helper functions for instant modal opening and resilient controls
window.adminOpenAddSeekerModal = function() {
  const modal = document.getElementById('admin-add-user-modal');
  if (modal) {
    modal.classList.add('is-active', 'active');
    modal.style.display = 'flex';
    modal.style.opacity = '1';
    modal.style.pointerEvents = 'auto';
    modal.style.visibility = 'visible';
  }
};

window.adminCloseAddSeekerModal = function() {
  const modal = document.getElementById('admin-add-user-modal');
  if (modal) {
    modal.classList.remove('is-active', 'active');
    modal.style.display = '';
    modal.style.opacity = '';
    modal.style.pointerEvents = '';
    modal.style.visibility = '';
  }
  const form = document.getElementById('admin-add-user-form');
  if (form) form.reset();
};

window.adminCloseModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('is-active', 'active');
    modal.style.display = '';
    modal.style.opacity = '';
    modal.style.pointerEvents = '';
    modal.style.visibility = '';
  }
};

window.adminRefreshAllData = function() {
  if (window.adminDashboard) {
    if (typeof window.adminDashboard.resetFilters === 'function') {
      window.adminDashboard.resetFilters();
    }
    window.adminDashboard.loadAllUsers();
  }
  if (window.discourseManager) {
    if (typeof window.discourseManager.syncWithServer === 'function') {
      window.discourseManager.syncWithServer();
    }
    if (typeof window.discourseManager.renderAdminTable === 'function') {
      window.discourseManager.renderAdminTable('admin-discourses-tbody', 'admin-discourse-empty');
    }
  }
  if (window.quizEngine) {
    window.quizEngine.syncQuizzesWithServer();
    window.quizEngine.syncResultsWithServer();
    if (typeof window.quizEngine.refreshActiveViews === 'function') {
      window.quizEngine.refreshActiveViews();
    }
  }
  if (typeof window.updateAdminGlobalStats === 'function') {
    window.updateAdminGlobalStats();
  }
  if (typeof window.showToast === 'function') {
    window.showToast('✅ Admin dashboard data refreshed & filters reset!', 'success');
  }
};

window.adminExportSeekersCSV = function() {
  if (window.adminDashboard && typeof window.adminDashboard.exportUsersCSV === 'function') {
    window.adminDashboard.exportUsersCSV();
  } else {
    alert('Seeker data is loading, please try again in a moment.');
  }
};

// Periodic background check to keep counts synced
setInterval(() => {
  if (typeof window.updateAdminGlobalStats === 'function') {
    window.updateAdminGlobalStats();
  }
}, 2000);

// Admin action to generate & dispatch password reset link for any seeker
window.adminGenerateResetLink = async function(email) {
  if (!email) return;
  try {
    const origin = window.location.origin;
    const res = await fetch('/api/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, origin: origin })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to generate link');
    }
    
    // Copy to clipboard if available
    if (navigator.clipboard && data.resetUrl) {
      try { await navigator.clipboard.writeText(data.resetUrl); } catch(e) {}
    }
    
    if (window.showToast) {
      window.showToast('🔗 Reset Link copied to clipboard & dispatched!', 'success');
    }
    prompt('Password Reset Link (Copy to share with Seeker via WhatsApp / Email):', data.resetUrl);
  } catch(err) {
    alert('Error generating reset link: ' + err.message);
  }
};

// Instantiate immediately or upon DOM ready
function initAdminInstance() {
  if (!window.adminDashboard) {
    window.adminDashboard = new AdminDashboard();
  }
  if (typeof window.loadAdminNoticeForm === 'function') {
    window.loadAdminNoticeForm();
  }
  if (typeof window.updateAdminGlobalStats === 'function') {
    window.updateAdminGlobalStats();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminInstance);
} else {
  initAdminInstance();
}

})(window, document);


/* ========================================================
   Admin Dashboard: Brajdham Progress Card Editor & Records Manager
   ======================================================== */
window.adminBrajdhamState = {
  config: null
};

window.adminSwitchBrajdhamSubTab = function(sub) {
  ['builder', 'progress', 'sadhana', 'community'].forEach(k => {
    const btn = document.getElementById('admin-bd-sub-' + k);
    const box = document.getElementById('admin-bd-view-' + k);
    if (btn) btn.classList.toggle('active', k === sub);
    if (box) box.style.display = k === sub ? 'block' : 'none';
  });
};

window.adminLoadBrajdhamManager = async function() {
  if (!window.brajdhamHub) return;
  await window.brajdhamHub.loadAllData();
  window.adminBrajdhamState.config = JSON.parse(JSON.stringify(window.brajdhamHub.formConfig));
  window.adminRenderBrajdhamBuilder();
  window.adminRenderBrajdhamRecords();
  window.adminRenderBrajdhamCommunity();
};

window.adminSyncBrajdhamInputsToState = function() {
  const cfg = window.adminBrajdhamState.config;
  if (!cfg) return;

  const titleInp = document.getElementById('bd-cfg-title');
  const noteInp = document.getElementById('bd-cfg-note');
  const namesInp = document.getElementById('bd-cfg-names');
  const remEn = document.getElementById('bd-cfg-rem-enabled');
  const remTime = document.getElementById('bd-cfg-rem-time');
  const remTitle = document.getElementById('bd-cfg-rem-title');
  const remMsg = document.getElementById('bd-cfg-rem-msg');

  if (titleInp) cfg.formTitle = titleInp.value.trim() || 'Progress Card - Brajdham Bhakti Centre';
  if (noteInp) cfg.formNote = noteInp.value.trim();
  if (namesInp) {
    cfg.names = namesInp.value
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  const timeParts = (remTime && remTime.value ? remTime.value : '21:00').split(':');
  cfg.reminder = {
    enabled: remEn ? remEn.checked : true,
    hour: Number(timeParts[0]) || 21,
    minute: Number(timeParts[1]) || 0,
    title: remTitle ? remTitle.value.trim() : "Fill Today's Progress Card",
    message: remMsg ? remMsg.value.trim() : ''
  };

  const rows = document.querySelectorAll('#admin-bd-questions-editor .admin-bd-q-row');
  if (rows.length > 0) {
    cfg.questions = Array.from(rows).map((row, idx) => {
      const existing = cfg.questions[idx] || {};
      const qTitle = row.querySelector('.bd-edit-q-title').value.trim();
      const qRubric = row.querySelector('.bd-edit-q-rubric').value.trim();
      const qType = row.querySelector('.bd-edit-q-type').value;
      const qMax = Math.max(1, Math.min(20, Number(row.querySelector('.bd-edit-q-max').value) || 5));
      const qEnabled = row.querySelector('.bd-edit-q-enabled').checked;
      return {
        id: existing.id || ('q_' + Date.now() + '_' + idx),
        field: existing.field || ('custom_' + (idx + 1) + '_' + Date.now()),
        title: qTitle || ('Question ' + (idx + 1)),
        rubric: qRubric,
        type: qType,
        maxMarks: qMax,
        enabled: qEnabled
      };
    });
  }
};

window.adminUpdateBrajdhamQuestionStats = function() {
  const cfg = window.adminBrajdhamState.config;
  if (!cfg || !Array.isArray(cfg.questions)) return;
  const activeQs = cfg.questions.filter(q => q.enabled !== false);
  const maxMarks = activeQs.reduce((s, q) => s + (Number(q.maxMarks) || 5), 0);
  const qCountEl = document.getElementById('bd-cfg-q-count');
  const maxEl = document.getElementById('bd-cfg-max-marks');
  if (qCountEl) qCountEl.textContent = activeQs.length;
  if (maxEl) maxEl.textContent = maxMarks;
};

window.adminRenderBrajdhamBuilder = function() {
  const cfg = window.adminBrajdhamState.config;
  if (!cfg) return;

  const titleInp = document.getElementById('bd-cfg-title');
  const noteInp = document.getElementById('bd-cfg-note');
  const namesInp = document.getElementById('bd-cfg-names');
  const remEn = document.getElementById('bd-cfg-rem-enabled');
  const remTime = document.getElementById('bd-cfg-rem-time');
  const remTitle = document.getElementById('bd-cfg-rem-title');
  const remMsg = document.getElementById('bd-cfg-rem-msg');

  if (titleInp) titleInp.value = cfg.formTitle || '';
  if (noteInp) noteInp.value = cfg.formNote || '';
  if (namesInp) namesInp.value = Array.isArray(cfg.names) ? cfg.names.join('\n') : '';

  const rem = cfg.reminder || {};
  if (remEn) remEn.checked = rem.enabled !== false;
  if (remTime) {
    const hh = String(rem.hour !== undefined ? rem.hour : 21).padStart(2, '0');
    const mm = String(rem.minute !== undefined ? rem.minute : 0).padStart(2, '0');
    remTime.value = hh + ':' + mm;
  }
  if (remTitle) remTitle.value = rem.title || "Fill Today's Progress Card";
  if (remMsg) remMsg.value = rem.message || '';

  const editor = document.getElementById('admin-bd-questions-editor');
  if (editor) {
    const qs = Array.isArray(cfg.questions) ? cfg.questions : [];
    const esc = (s) => window.brajdhamHub ? window.brajdhamHub.escapeHtml(s) : String(s || '');
    editor.innerHTML = qs.map((q, idx) => `
      <div class="admin-bd-q-row" style="background: rgba(14, 5, 2, 0.78); border: 1px solid rgba(245, 158, 11, 0.25); border-radius: 14px; padding: 1rem 1.1rem;">
        <div style="display: grid; grid-template-columns: 1.5fr 2fr 0.9fr 0.6fr auto; gap: 0.7rem; align-items: end;">
          <div>
            <label class="form-label" style="font-size: 0.75rem;">Question Title</label>
            <input type="text" class="form-input bd-edit-q-title" value="${esc(q.title)}" style="background: rgba(10,4,1,0.95); font-size: 0.88rem;">
          </div>
          <div>
            <label class="form-label" style="font-size: 0.75rem;">Scoring Rubric / Note</label>
            <input type="text" class="form-input bd-edit-q-rubric" value="${esc(q.rubric || '')}" style="background: rgba(10,4,1,0.95); font-size: 0.84rem;">
          </div>
          <div>
            <label class="form-label" style="font-size: 0.75rem;">Input Type</label>
            <select class="form-input bd-edit-q-type" style="background: rgba(10,4,1,0.95); font-size: 0.84rem;">
              <option value="scale5" ${q.type === 'scale5' ? 'selected' : ''}>0–Max Scale</option>
              <option value="yesno5" ${q.type === 'yesno5' ? 'selected' : ''}>Yes / No</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size: 0.75rem;">Max Marks</label>
            <input type="number" class="form-input bd-edit-q-max" min="1" max="20" value="${Number(q.maxMarks) || 5}" style="background: rgba(10,4,1,0.95); font-size: 0.88rem;">
          </div>
          <div style="display: flex; align-items: center; gap: 0.35rem; padding-bottom: 0.2rem;">
            <label title="Show/Hide Question" style="display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.78rem; color: #fde68a; cursor: pointer; margin-right: 0.3rem;">
              <input type="checkbox" class="bd-edit-q-enabled" ${q.enabled !== false ? 'checked' : ''} style="accent-color: var(--gold-primary);">
              <span>On</span>
            </label>
            <button type="button" class="table-action-btn" onclick="window.adminMoveBrajdhamQuestion(${idx}, -1)" title="Move Up">&uarr;</button>
            <button type="button" class="table-action-btn" onclick="window.adminMoveBrajdhamQuestion(${idx}, 1)" title="Move Down">&darr;</button>
            <button type="button" class="table-action-btn btn-delete" onclick="window.adminDeleteBrajdhamQuestion(${idx})" title="Delete Question">&#128465;</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  window.adminUpdateBrajdhamQuestionStats();
};

window.adminAddBrajdhamQuestion = function() {
  window.adminSyncBrajdhamInputsToState();
  const cfg = window.adminBrajdhamState.config;
  const nextNum = cfg.questions.length + 4;
  cfg.questions.push({
    id: 'q_' + Date.now(),
    field: 'custom_' + Date.now(),
    title: nextNum + '. New Sadhana Parameter',
    rubric: 'Full adherence - 5 | Partial - 3 | None - 0',
    type: 'scale5',
    maxMarks: 5,
    enabled: true
  });
  window.adminRenderBrajdhamBuilder();
  if (window.showToast) window.showToast('New question added! Edit it and click "Save Form Live".', 'info');
};

window.adminDeleteBrajdhamQuestion = function(idx) {
  window.adminSyncBrajdhamInputsToState();
  const cfg = window.adminBrajdhamState.config;
  if (cfg.questions.length <= 1) {
    alert('At least 1 question is required in the Progress Card.');
    return;
  }
  cfg.questions.splice(idx, 1);
  window.adminRenderBrajdhamBuilder();
};

window.adminMoveBrajdhamQuestion = function(idx, dir) {
  window.adminSyncBrajdhamInputsToState();
  const qs = window.adminBrajdhamState.config.questions;
  const target = idx + dir;
  if (target < 0 || target >= qs.length) return;
  const tmp = qs[idx];
  qs[idx] = qs[target];
  qs[target] = tmp;
  window.adminRenderBrajdhamBuilder();
};

window.adminSaveBrajdhamConfig = async function() {
  window.adminSyncBrajdhamInputsToState();
  try {
    await window.brajdhamHub.saveFormConfig(window.adminBrajdhamState.config);
    window.adminUpdateBrajdhamQuestionStats();
    if (window.showToast) {
      window.showToast('Progress Card Form & Reminder settings published live!', 'success');
    }
  } catch (err) {
    alert('Error saving configuration: ' + err.message);
  }
};

window.adminResetBrajdhamForm = async function() {
  if (!confirm('Reset Progress Card questions, devotee list, and reminder settings back to Brajdham defaults?')) return;
  window.adminBrajdhamState.config = window.brajdhamHub.getDefaultFormConfig();
  window.adminRenderBrajdhamBuilder();
  await window.adminSaveBrajdhamConfig();
};

window.adminRenderBrajdhamRecords = function() {
  if (!window.brajdhamHub) return;
  const rec = window.brajdhamHub.records || { progressEntries: [], sadhanaEntries: [] };
  const pList = rec.progressEntries || [];
  const sList = rec.sadhanaEntries || [];
  const esc = (s) => window.brajdhamHub.escapeHtml(s);

  const pCountBadge = document.getElementById('admin-bd-prog-count');
  const sCountBadge = document.getElementById('admin-bd-sad-count');
  const tabCountBd = document.getElementById('tab-count-brajdham');
  if (pCountBadge) pCountBadge.textContent = pList.length;
  if (sCountBadge) sCountBadge.textContent = sList.length;
  if (tabCountBd) tabCountBd.textContent = pList.length;

  const pTbody = document.getElementById('admin-bd-progress-tbody');
  if (pTbody) {
    if (!pList.length) {
      pTbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 1.5rem; color: var(--text-muted);">No Daily Progress Cards submitted yet.</td></tr>';
    } else {
      pTbody.innerHTML = pList.map(p => `
        <tr>
          <td>${esc((p.dateTime || p.date || p.month || '').replace('T', ' '))}</td>
          <td><strong>${esc(p.name)}</strong></td>
          <td>${esc(p.category || 'Boys')}</td>
          <td style="color: var(--gold-light); font-weight: 700;">${p.totalScore !== undefined ? (p.totalScore + ' / ' + (p.maxScore || 65)) : ((p.avgRounds || 0) + ' rds')}</td>
          <td style="color: #86efac; font-weight: 700;">${p.percentage !== undefined ? (p.percentage + '%') : '—'}</td>
          <td style="text-align: right;">
            <button type="button" class="table-action-btn btn-delete" onclick="window.adminDeleteBrajdhamRecord('${esc(p.id)}', 'progress')">&#128465; Delete</button>
          </td>
        </tr>
      `).join('');
    }
  }

  const sTbody = document.getElementById('admin-bd-sadhana-tbody');
  if (sTbody) {
    if (!sList.length) {
      sTbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 1.5rem; color: var(--text-muted);">No Sadhana Logs submitted yet.</td></tr>';
    } else {
      sTbody.innerHTML = sList.map(s => `
        <tr>
          <td>${esc(s.date)}</td>
          <td><strong>${esc(s.name)}</strong></td>
          <td>${esc(s.wakeUpTime)}</td>
          <td style="color: var(--gold-light); font-weight: 700;">${s.japaRounds || 0}</td>
          <td>${s.readingMinutes || 0}m / ${s.hearingMinutes || 0}m</td>
          <td>${s.mangalaAarti ? '&#9989; Yes' : '&#10060; No'}</td>
          <td style="text-align: right;">
            <button type="button" class="table-action-btn btn-delete" onclick="window.adminDeleteBrajdhamRecord('${esc(s.id)}', 'sadhana')">&#128465; Delete</button>
          </td>
        </tr>
      `).join('');
    }
  }
};

window.adminDeleteBrajdhamRecord = async function(id, type) {
  if (!confirm('Delete this submission permanently?')) return;
  await window.brajdhamHub.deleteRecord(id, type);
  window.adminRenderBrajdhamRecords();
  if (window.showToast) window.showToast('Submission deleted.', 'info');
};

window.adminExportBrajdhamCSV = function() {
  const list = (window.brajdhamHub && window.brajdhamHub.records.progressEntries) || [];
  if (!list.length) {
    if (window.showToast) window.showToast('No Progress Card submissions to export yet.', 'info');
    return;
  }
  const headers = ['DateTime', 'Name', 'Category', 'TotalScore', 'MaxScore', 'Percentage'];
  const rows = list.map(p => [
    '"' + String(p.dateTime || p.date || '').replace(/"/g, '""') + '"',
    '"' + String(p.name || '').replace(/"/g, '""') + '"',
    '"' + String(p.category || 'Boys').replace(/"/g, '""') + '"',
    p.totalScore !== undefined ? p.totalScore : 0,
    p.maxScore || 65,
    p.percentage !== undefined ? p.percentage : 0
  ].join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Brajdham_Progress_Cards_' + new Date().toISOString().split('T')[0] + '.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

window.adminRenderBrajdhamCommunity = function() {
  if (!window.brajdhamHub) return;
  const comm = window.brajdhamHub.community || { bookDistributions: [], connectRequests: [], feedbackSubmissions: [], magazineArticles: [] };
  const esc = (s) => window.brajdhamHub.escapeHtml(s);
  const totalComm = (comm.bookDistributions?.length || 0) + (comm.connectRequests?.length || 0) + (comm.feedbackSubmissions?.length || 0) + (comm.magazineArticles?.length || 0);
  const commBadge = document.getElementById('admin-bd-comm-count');
  if (commBadge) commBadge.textContent = totalComm;

  function renderCards(hostId, items, type, formatFn) {
    const host = document.getElementById(hostId);
    if (!host) return;
    if (!items || !items.length) {
      host.innerHTML = '<div style="color:var(--text-muted);font-size:0.84rem;padding:0.75rem 0;">No submissions yet.</div>';
      return;
    }
    host.innerHTML = items.map(it => `
      <div style="padding:0.65rem 0.75rem;margin-bottom:0.55rem;border:1px solid rgba(245,158,11,0.2);border-radius:10px;background:rgba(10,4,1,0.6);display:flex;justify-content:space-between;align-items:flex-start;gap:0.6rem;">
        <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.45;">${formatFn(it)}</div>
        <button type="button" class="table-action-btn btn-delete" onclick="window.adminDeleteCommunitySubmission('${esc(it.id)}','${type}')">&#128465;</button>
      </div>
    `).join('');
  }

  renderCards('admin-bd-comm-books', comm.bookDistributions, 'book', it => `<strong style="color:#fff;">${esc(it.devotee)}</strong> &bull; ${esc(it.book)} (${esc(it.quantity)})<br>${esc(it.area)} &bull; ${esc(it.date)} &bull; INR ${esc(it.laxmi)}`);
  renderCards('admin-bd-comm-connect', comm.connectRequests, 'connect', it => `<strong style="color:#fff;">${esc(it.name)}</strong> (${esc(it.phone)})<br>${esc(it.city || '')} ${it.occupation ? '&bull; ' + esc(it.occupation) : ''}${it.referredBy ? '<br>Ref: ' + esc(it.referredBy) : ''}`);
  renderCards('admin-bd-comm-feedback', comm.feedbackSubmissions, 'feedback', it => `<strong style="color:#fde68a;">${esc(it.contact || 'Anonymous')}</strong> (${esc(it.submittedAt || '')})<br>${esc(it.message)}`);
  renderCards('admin-bd-comm-magazine', comm.magazineArticles, 'magazine', it => `<strong style="color:#fff;">${esc(it.title)}</strong> by ${esc(it.author)}<br>${esc((it.content || '').slice(0, 110))}...`);
};

window.adminDeleteCommunitySubmission = async function(id, type) {
  if (!confirm('Delete this submission permanently?')) return;
  await window.brajdhamHub.deleteCommunityEntry(id, type);
  window.adminRenderBrajdhamCommunity();
  if (window.showToast) window.showToast('Submission deleted.', 'info');
};
