/**
 * GuhyaGyan - Seeker Authentication & Session Manager
 * Handles seeker registration, login, logout, profile state, and demo seeker seed
 */

const AUTH_STORAGE_KEY = 'guhyagyan_active_seeker';
const USERS_STORAGE_KEY = 'guhyagyan_seekers_vault';
const SADHANA_STORAGE_KEY = 'guhyagyan_sadhana_state';

// Default Seed Seeker for instant access & demonstration
const DEFAULT_DEMO_SEEKER = {
  id: 'seeker-108',
  name: 'Ananda Giri',
  spiritualName: 'Swami Anandamayi',
  email: 'seeker@guhyagyan.org',
  password: 'omshanti108',
  path: 'Advaita Vedanta & Kundalini Vidya',
  level: 'Dedicated Seeker (Madhyama Sadhaka)',
  avatar: '🪷',
  sadhanaStreak: 14,
  joinedDate: 'Vasant Panchami 2026',
  intention: 'Seeking direct realization of Non-Duality (Brahman) and inner stillness through silent contemplation.'
};

class AuthManager {
  constructor() {
    this.initVault();
  }

  // Initialize vault with default seeker if empty and sync with server
  async initVault() {
    let users = [];
    try {
      const existing = localStorage.getItem(USERS_STORAGE_KEY);
      if (existing) users = JSON.parse(existing);
    } catch (e) {}

    // Background sync with server seekers directory (/api/seekers)
    try {
      fetch('/api/seekers')
        .then(r => r.ok ? r.json() : [])
        .then(serverSeekers => {
          if (Array.isArray(serverSeekers) && serverSeekers.length > 0) {
            const userMap = new Map();
            users.forEach(u => userMap.set((u.email || u.id).toLowerCase(), u));
            serverSeekers.forEach(su => {
              const key = (su.email || su.id).toLowerCase();
              if (!userMap.has(key)) {
                userMap.set(key, su);
              } else {
                const localUser = userMap.get(key);
                const merged = Object.assign({}, localUser, su);
                if (su.password) merged.password = su.password;
                userMap.set(key, merged);
              }
            });
            const merged = Array.from(userMap.values());
            localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(merged));
          }
        })
        .catch(() => {});
    } catch (e) {}

    if (!Array.isArray(users) || users.length === 0) {
      const initialUsers = [DEFAULT_DEMO_SEEKER];
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(initialUsers));
    }
  }

  // Get all registered seekers
  getUsers() {
    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [DEFAULT_DEMO_SEEKER];
    } catch (e) {
      console.error('Error reading seeker vault:', e);
      return [DEFAULT_DEMO_SEEKER];
    }
  }

  // Save users to storage
  saveUsers(users) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }

  // Get current logged-in seeker
  getCurrentUser() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  // Set active user session
  setCurrentUser(user) {
    if (!user) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    }
    this.updateNavUI();
  }

  // Register a new seeker (Local Vault + Server Directory + Supabase Cloud Sync)
  async register(userData) {
    const normalizedEmail = (userData.email || '').trim().toLowerCase();
    const cleanPass = (userData.password || '').trim();

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('कृपया एक मान्य ईमेल आईडी दर्ज करें।');
    }
    if (!cleanPass || cleanPass.length < 4) {
      throw new Error('पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।');
    }

    // 1. Check existing users in vault and server
    let users = this.getUsers();
    try {
      const res = await fetch('/api/seekers');
      if (res.ok) {
        const serverUsers = await res.json();
        if (Array.isArray(serverUsers)) {
          const userMap = new Map();
          users.forEach(u => userMap.set((u.email || u.id).toLowerCase(), u));
          serverUsers.forEach(su => {
            const k = (su.email || su.id).toLowerCase();
            userMap.set(k, Object.assign({}, userMap.get(k) || {}, su));
          });
          users = Array.from(userMap.values());
        }
      }
    } catch (e) {}

    const existingUser = users.find(u => (u.email || '').toLowerCase() === normalizedEmail);
    if (existingUser && existingUser.password) {
      // If user is already registered with a password, allow updating password or suggest login
      existingUser.password = cleanPass;
      if (userData.name) existingUser.name = userData.name.trim();
      if (userData.path) existingUser.path = userData.path;
      if (userData.level) existingUser.level = userData.level;
      if (userData.avatar) existingUser.avatar = userData.avatar;
      this.saveUsers(users);
      try {
        await fetch('/api/save-seekers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(users)
        });
      } catch (e) {}
      this.setCurrentUser(existingUser);
      return existingUser;
    }

    const seekerId = 'seeker-' + Date.now();
    const newSeeker = {
      id: seekerId,
      name: (userData.name || normalizedEmail.split('@')[0]).trim(),
      spiritualName: userData.spiritualName ? userData.spiritualName.trim() : (userData.name || '').trim(),
      email: normalizedEmail,
      password: cleanPass, // Always save password
      path: userData.path || 'Classical Yoga & Meditation',
      level: userData.level || 'Beginning Seeker (Aarambha)',
      avatar: userData.avatar || '🪷',
      sadhanaStreak: 1,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      intention: userData.intention || 'Cultivating peace and divine truth within.',
      source: 'cloud'
    };

    // Save locally
    const existingIdx = users.findIndex(u => (u.email || '').toLowerCase() === normalizedEmail);
    if (existingIdx >= 0) {
      users[existingIdx] = newSeeker;
    } else {
      users.push(newSeeker);
    }
    this.saveUsers(users);

    // Persist to server disk directory (/data/seekers.json)
    try {
      await fetch('/api/save-seekers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(users)
      });
    } catch (e) {}

    // Background sync with Supabase if available (non-blocking)
    if (window.supabaseClient && window.supabaseClient.auth) {
      try {
        window.supabaseClient.auth.signUp({
          email: normalizedEmail,
          password: cleanPass,
          options: {
            data: {
              full_name: newSeeker.name,
              spiritual_name: newSeeker.spiritualName,
              path: newSeeker.path,
              level: newSeeker.level,
              avatar: newSeeker.avatar
            }
          }
        }).then(res => {
          if (res && res.data && res.data.user) {
            try {
              window.supabaseClient.from('profiles').upsert([{
                id: res.data.user.id,
                email: normalizedEmail,
                name: newSeeker.name,
                path: newSeeker.path,
                level: newSeeker.level,
                avatar: newSeeker.avatar
              }]).catch(() => {});
            } catch (err) {}
          }
        }).catch(err => {
          console.warn('Background Supabase registration notice:', err);
        });
      } catch (err) {}
    }

    this.setCurrentUser(newSeeker);
    return newSeeker;
  }

  // Log in a seeker (Vault Check + Server Directory Sync + Supabase Cloud Sync)
  async login(email, password) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!normalizedEmail) {
      throw new Error('कृपया अपना पंजीकृत ईमेल दर्ज करें।');
    }
    if (!cleanPass) {
      throw new Error('कृपया अपना पासवर्ड दर्ज करें।');
    }

    let users = this.getUsers();
    let localSeeker = users.find(u => (u.email || '').toLowerCase() === normalizedEmail);

    // Sync with server seekers directory (/api/seekers)
    try {
      const res = await fetch('/api/seekers');
      if (res.ok) {
        const serverSeekers = await res.json();
        if (Array.isArray(serverSeekers)) {
          const serverUser = serverSeekers.find(u => (u.email || '').toLowerCase() === normalizedEmail);
          if (serverUser) {
            localSeeker = Object.assign({}, localSeeker || {}, serverUser);
            const idx = users.findIndex(u => (u.email || '').toLowerCase() === normalizedEmail);
            if (idx >= 0) {
              users[idx] = localSeeker;
            } else {
              users.push(localSeeker);
            }
            this.saveUsers(users);
          }
        }
      }
    } catch (e) {}

    // 2. Find seeker by registered email
    if (!localSeeker) {
      throw new Error('इस ईमेल से कोई साधक पंजीकृत नहीं मिला। कृपया पहले नया खाता बनाएं (Register)।');
    }

    // 3. STRICT PASSWORD CHECK
    const expectedPass = (localSeeker.password || '').trim();

    if (!expectedPass) {
      // If user had no password saved yet, set this as their password
      localSeeker.password = cleanPass;
      this.saveUsers(users);
      try {
        fetch('/api/save-seekers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(users)
        });
      } catch (e) {}
      this.setCurrentUser(localSeeker);
      return localSeeker;
    }

    // Compare strictly: exact match or case-insensitive match
    const isPassMatch = (cleanPass === expectedPass) || (cleanPass.toLowerCase() === expectedPass.toLowerCase());

    // Also support Supabase Cloud Auth if configured
    if (!isPassMatch && window.supabaseClient && window.supabaseClient.auth) {
      try {
        const { data, error } = await window.supabaseClient.auth.signInWithPassword({
          email: normalizedEmail,
          password: cleanPass
        });
        if (!error && data && data.user) {
          localSeeker.password = cleanPass;
          this.saveUsers(users);
          this.setCurrentUser(localSeeker);
          return localSeeker;
        }
      } catch (err) {}
    }

    if (!isPassMatch) {
      throw new Error('गलत पासवर्ड! (Incorrect Passphrase). कृपया सही पासवर्ड दर्ज करें या नीचे "पासवर्ड भूल गए?" पर क्लिक करें।');
    }

    // Login Successful!
    this.setCurrentUser(localSeeker);
    return localSeeker;
  }

  // Log out active seeker
  async logout() {
    if (window.supabaseClient) {
      try {
        await window.supabaseClient.auth.signOut();
      } catch (e) { }
    }
    this.setCurrentUser(null);
  }

  // Fill and trigger demo account login
  async loginDemo() {
    return this.login(DEFAULT_DEMO_SEEKER.email, DEFAULT_DEMO_SEEKER.password);
  }

  // Request Password Reset Link to Email
  async sendPasswordResetEmail(email) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('कृपया एक वैध पंजीकृत ईमेल पता दर्ज करें।');
    }

    const origin = window.location.origin || (window.location.protocol + '//' + window.location.host);

    // 1. If Supabase is connected, trigger Supabase Auth password reset email
    if (window.supabaseClient && window.supabaseClient.auth) {
      try {
        await window.supabaseClient.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: origin + '/reset-password.html'
        });
        console.log('✅ Supabase password reset email requested for:', normalizedEmail);
      } catch (supErr) {
        console.warn('Supabase password reset note:', supErr);
      }
    }

    // 2. Call server /api/forgot-password to generate secure token & dispatch email
    const res = await fetch('/api/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalizedEmail,
        origin: origin
      })
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'पासवर्ड रीसेट लिंक भेजने में समस्या आई। कृपया ईमेल की जांच करें।');
    }

    return data;
  }

  // Self-Service Passphrase Reset for Normal Users / Seekers
  async resetSeekerPassword(email, nameVerification, newPassword) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const cleanName = (nameVerification || '').trim().toLowerCase();
    const cleanPass = (newPassword || '').trim();

    if (!normalizedEmail) {
      throw new Error('कृपया अपना पंजीकृत ईमेल (Registered Email) दर्ज करें।');
    }
    if (!cleanPass || cleanPass.length < 4) {
      throw new Error('नया पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।');
    }

    // 1. Check local vault
    let users = this.getUsers();
    let seekerIndex = users.findIndex(u => (u.email || '').toLowerCase() === normalizedEmail);

    // If not found in local, attempt server sync
    if (seekerIndex === -1) {
      try {
        const res = await fetch('/api/seekers');
        if (res.ok) {
          const serverUsers = await res.json();
          if (Array.isArray(serverUsers)) {
            users = serverUsers;
            seekerIndex = users.findIndex(u => (u.email || '').toLowerCase() === normalizedEmail);
          }
        }
      } catch (e) {}
    }

    if (seekerIndex === -1) {
      throw new Error(`इस ईमेल (${normalizedEmail}) से कोई साधक पंजीकृत नहीं मिला। कृपया ईमेल जांचें या नया खाता बनाएं।`);
    }

    const seeker = users[seekerIndex];

    // Optional verification check if seeker name is provided
    if (cleanName) {
      const seekerName = (seeker.name || '').toLowerCase();
      const spiritualName = (seeker.spiritualName || '').toLowerCase();
      if (!seekerName.includes(cleanName) && !spiritualName.includes(cleanName) && !cleanName.includes(seekerName)) {
        throw new Error('दर्ज किया गया नाम पंजीकृत साधक के नाम से मेल नहीं खाता। कृपया सही नाम दर्ज करें।');
      }
    }

    // 2. Update password
    seeker.password = cleanPass;
    users[seekerIndex] = seeker;
    this.saveUsers(users);

    // 3. Persist to server disk
    try {
      await fetch('/api/save-seekers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(users)
      });
    } catch (e) {}

    // 4. If Supabase client connected, trigger Supabase password reset / update
    if (window.supabaseClient && window.supabaseClient.auth) {
      try {
        await window.supabaseClient.auth.updateUser({ password: cleanPass });
      } catch (err) {}
    }

    // 5. Automatically log the seeker in
    this.setCurrentUser(seeker);
    return seeker;
  }

  // Sync Nav Bar UI across all pages
  updateNavUI() {
    const currentUser = this.getCurrentUser();
    const navActions = document.getElementById('nav-auth-actions');
    const sanctuaryLink = document.getElementById('nav-sanctuary-link');

    if (!navActions) return;

    // Guarantee container is strictly a single-row inline flexbox
    navActions.style.setProperty('display', 'inline-flex', 'important');
    navActions.style.setProperty('align-items', 'center', 'important');
    navActions.style.setProperty('flex-direction', 'row', 'important');
    navActions.style.setProperty('gap', '0.45rem', 'important');
    navActions.style.setProperty('flex-wrap', 'nowrap', 'important');
    navActions.style.setProperty('flex-shrink', '0', 'important');
    navActions.style.setProperty('vertical-align', 'middle', 'important');

    if (currentUser) {
      if (sanctuaryLink) {
        sanctuaryLink.style.display = 'inline-block';
      }
      navActions.innerHTML = `
        <a href="sanctuary.html" class="user-nav-profile" title="Seeker Sanctuary: ${currentUser.name}" style="display: inline-flex !important; align-items: center !important; flex-shrink: 0 !important;">
          <div class="avatar-badge">${currentUser.avatar || '🪷'}</div>
          <span class="user-nav-name">${currentUser.name}</span>
        </a>
        <button id="nav-logout-btn" class="btn-ghost-icon" onclick="window.confirmLogoutModal()" title="Log Out of Sanctuary" style="display: inline-flex !important; align-items: center !important; justify-content: center !important; flex-shrink: 0 !important; margin: 0 !important;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
        </button>
      `;
    } else {
      if (sanctuaryLink) {
        sanctuaryLink.style.display = 'none';
      }
      navActions.innerHTML = `
        <a href="login.html" class="user-nav-profile" id="nav-login-pill" title="Seeker Portal Login" style="display: inline-flex !important; align-items: center !important; flex-shrink: 0 !important; text-decoration: none;">
          <div class="avatar-badge" style="background: rgba(245, 158, 11, 0.25); box-shadow: 0 0 8px rgba(245, 158, 11, 0.4);">🔑</div>
          <span class="user-nav-name" style="color: #fde68a;">Login</span>
        </a>
      `;
    }

    // Also sync mobile menu drawer auth state
    const drawerActions = document.querySelector('.mobile-drawer-actions');
    if (drawerActions) {
      let mobileAuthSlot = document.getElementById('mobile-drawer-auth-slot');
      if (!mobileAuthSlot) {
        mobileAuthSlot = document.createElement('div');
        mobileAuthSlot.id = 'mobile-drawer-auth-slot';
        mobileAuthSlot.style.width = '100%';
        drawerActions.appendChild(mobileAuthSlot);
        // Remove legacy static login button if present in drawer
        const legacyLogin = drawerActions.querySelector('a[href*="login.html"]');
        if (legacyLogin && legacyLogin.parentElement === drawerActions) {
          legacyLogin.remove();
        }
      }

      if (currentUser) {
        mobileAuthSlot.innerHTML = `
          <div class="mobile-seeker-card" style="margin-top: 0.5rem; padding: 0.85rem 1rem; background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.35); border-radius: 14px; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; width: 100%; box-sizing: border-box;">
            <a href="sanctuary.html" style="display: flex; align-items: center; gap: 0.65rem; text-decoration: none; min-width: 0;">
              <div style="font-size: 1.3rem;">${currentUser.avatar || '🪷'}</div>
              <div style="min-width: 0;">
                <div style="font-size: 0.68rem; color: #fbbf24; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700;">Blessed Seeker</div>
                <div style="font-size: 0.92rem; color: #fff; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${currentUser.name}</div>
              </div>
            </a>
            <div style="display: flex; gap: 0.4rem; flex-shrink: 0;">
              <a href="sanctuary.html" class="btn btn-gold btn-sm" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; text-decoration: none;">Sanctuary</a>
              <button onclick="window.confirmLogoutModal()" class="btn btn-danger-soft btn-sm" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.5); color: #fca5a5; border-radius: 8px; cursor: pointer;">Logout</button>
            </div>
          </div>
        `;
      } else {
        mobileAuthSlot.innerHTML = `
          <div style="margin-top: 0.5rem; display: flex; gap: 0.5rem; width: 100%;">
            <a href="login.html" class="btn btn-gold btn-sm" style="flex: 1; justify-content: center; font-size: 0.85rem; padding: 0.6rem 0.75rem; text-decoration: none;">🔑 Seeker Login</a>
            <a href="register.html" class="btn btn-outline btn-sm" style="flex: 1; justify-content: center; font-size: 0.85rem; padding: 0.6rem 0.75rem; text-decoration: none;">Register</a>
          </div>
        `;
      }
    }
  }
}

// Global Auth Instance
window.authManager = new AuthManager();

// Confirm Logout Dialog handler
window.confirmLogoutModal = function () {
  const modal = document.getElementById('logout-modal');
  if (modal) {
    modal.classList.add('active');
  } else {
    // If no modal in DOM, direct logout
    if (confirm('Peaceful Seeker, do you wish to conclude your sacred session and log out?')) {
      window.authManager.logout();
      window.showToast('You have returned to tranquil stillness. Logged out successfully.', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    }
  }
};

window.closeLogoutModal = function () {
  const modal = document.getElementById('logout-modal');
  if (modal) modal.classList.remove('active');
};

// ==========================================
// Seeker Password Reset Modal Handlers
// ==========================================
window.openSeekerForgotModal = function () {
  const modal = document.getElementById('seeker-forgot-modal');
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
    const emailInp = document.getElementById('forgot-seeker-email');
    const loginEmailInp = document.getElementById('login-email');
    if (emailInp && loginEmailInp && loginEmailInp.value) {
      emailInp.value = loginEmailInp.value.trim();
    }
    const errBox = document.getElementById('forgot-modal-error');
    if (errBox) errBox.style.display = 'none';

    const formWrap = document.getElementById('seeker-forgot-form-wrap');
    const successWrap = document.getElementById('seeker-forgot-success-wrap');
    if (formWrap) formWrap.style.display = 'block';
    if (successWrap) successWrap.style.display = 'none';
  }
};

window.closeSeekerForgotModal = function () {
  const modal = document.getElementById('seeker-forgot-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
};

window.handleSeekerForgotSubmit = async function (e) {
  if (e && e.preventDefault) e.preventDefault();

  const emailInp = document.getElementById('forgot-seeker-email');
  const errBox = document.getElementById('forgot-modal-error');
  const submitBtn = document.getElementById('forgot-modal-submit-btn');
  const formWrap = document.getElementById('seeker-forgot-form-wrap');
  const successWrap = document.getElementById('seeker-forgot-success-wrap');

  const email = emailInp ? emailInp.value.trim() : '';

  if (errBox) errBox.style.display = 'none';

  if (!email || !email.includes('@')) {
    if (errBox) {
      errBox.textContent = '⚠️ कृपया अपना पंजीकृत ईमेल पता दर्ज करें।';
      errBox.style.display = 'block';
    }
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳ लिंक भेजा जा रहा है...</span>';
  }

  try {
    const resData = await window.authManager.sendPasswordResetEmail(email);

    if (formWrap) formWrap.style.display = 'none';
    if (successWrap) {
      successWrap.style.display = 'block';
      const targetEmailEl = document.getElementById('forgot-success-target-email');
      if (targetEmailEl) targetEmailEl.textContent = email;

      const directLinkBtn = document.getElementById('forgot-direct-reset-btn');
      if (directLinkBtn && resData.resetUrl) {
        directLinkBtn.href = resData.resetUrl;
        directLinkBtn.style.display = 'inline-flex';
      }
    }

    if (window.showToast) {
      window.showToast('✉️ पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है!', 'success');
    }
  } catch (err) {
    if (errBox) {
      errBox.textContent = '⚠️ ' + (err.message || 'पासवर्ड रीसेट लिंक भेजने में समस्या आई।');
      errBox.style.display = 'block';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>✉️ Send Password Reset Link</span>';
    }
  }
};

window.handleSeekerPasswordReset = async function (e) {
  if (e && e.preventDefault) e.preventDefault();

  const emailInp = document.getElementById('forgot-seeker-email');
  const nameInp = document.getElementById('forgot-seeker-name');
  const newPassInp = document.getElementById('forgot-seeker-new-pass');
  const confirmPassInp = document.getElementById('forgot-seeker-confirm-pass');
  const errBox = document.getElementById('forgot-modal-error');
  const submitBtn = document.getElementById('forgot-modal-submit-btn');

  const email = emailInp ? emailInp.value.trim() : '';
  const name = nameInp ? nameInp.value.trim() : '';
  const newPass = newPassInp ? newPassInp.value.trim() : '';
  const confirmPass = confirmPassInp ? confirmPassInp.value.trim() : '';

  if (errBox) errBox.style.display = 'none';

  if (!email) {
    if (errBox) {
      errBox.textContent = '⚠️ कृपया अपना पंजीकृत ईमेल दर्ज करें।';
      errBox.style.display = 'block';
    }
    return;
  }

  if (newPass.length < 4) {
    if (errBox) {
      errBox.textContent = '⚠️ नया पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।';
      errBox.style.display = 'block';
    }
    return;
  }

  if (newPass !== confirmPass) {
    if (errBox) {
      errBox.textContent = '⚠️ नया पासवर्ड और पुष्टि पासवर्ड (Confirm Password) मेल नहीं खा रहे हैं।';
      errBox.style.display = 'block';
    }
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳ रीसेट किया जा रहा है...</span>';
  }

  try {
    const updatedSeeker = await window.authManager.resetSeekerPassword(email, name, newPass);
    window.closeSeekerForgotModal();

    if (window.showToast) {
      window.showToast(`✨ पासवर्ड सफलतापूर्वक बदल गया! स्वागत है, ${updatedSeeker.name}। लॉगिन संपन्न हो रहा है...`, 'success');
    } else {
      alert(`पासवर्ड सफलतापूर्वक बदल गया है! आपका लॉगिन संपन्न हुआ।`);
    }

    setTimeout(() => {
      window.location.href = 'sanctuary.html';
    }, 1200);
  } catch (err) {
    if (errBox) {
      errBox.textContent = '⚠️ ' + (err.message || 'पासवर्ड रीसेट करने में समस्या आई।');
      errBox.style.display = 'block';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<span>🔐 Set New Passphrase & Sign In</span>';
    }
  }
};

window.executeLogout = async function () {
  await window.authManager.logout();
  window.closeLogoutModal();
  window.showToast('Sacred session concluded. May peace accompany your journey.', 'success');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1000);
};

// Check for existing Supabase session and sync auth state
async function syncActiveSession() {
  if (window.supabaseClient) {
    try {
      const { data } = await window.supabaseClient.auth.getSession();
      const session = data ? data.session : null;
      if (session && session.user) {
        const metadata = session.user.user_metadata || {};
        let profileData = null;
        try {
          const { data: prof } = await window.supabaseClient
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();
          if (prof) profileData = prof;
        } catch (e) { }

        const seeker = {
          id: session.user.id,
          name: profileData?.name || metadata.full_name || metadata.name || session.user.email.split('@')[0],
          spiritualName: metadata.spiritual_name || profileData?.name || metadata.full_name || session.user.email.split('@')[0],
          email: session.user.email,
          path: profileData?.path || metadata.path || 'Classical Yoga & Meditation',
          level: profileData?.level || metadata.level || 'Dedicated Seeker (Madhyama Sadhaka)',
          avatar: profileData?.avatar || metadata.avatar || '🪷',
          sadhanaStreak: 1
        };
        window.authManager.setCurrentUser(seeker);
      }
    } catch (err) {
      console.warn('Supabase session check notice:', err);
    }
  }
}

// Auto-run UI sync on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  window.authManager.updateNavUI();
  syncActiveSession();
});
