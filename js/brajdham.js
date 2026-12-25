/**
 * Brajdham Bhakti Centre Native Hub Module
 * Integrates Sadhana Card, Progress Card, Annual Reports (2022-2026),
 * Morning Attendance, Arjuna Group, Wednesday Sessions, Boys Seva Chart,
 * Girls Program, Book Distribution, Magazine, Connect & Feedback natively.
 */

(function () {
  const STORAGE_KEY = 'guhyagyan_brajdham_records_v1';

  const OFFICIAL_LINKS = [
    // Sadhana & Progress
    {
      id: 'sadhana-card',
      category: 'sadhana',
      icon: '📿',
      title: 'Sadhana Card',
      subtitle: 'Daily Japa, Mangala Aarti & Reading Log',
      sectionId: 'sadhana-card'
    },
    {
      id: 'progress-card',
      category: 'sadhana',
      icon: '📈',
      title: 'Progress Card',
      subtitle: 'Daily Score Sheet & Live Weekly Leaderboard',
      sectionId: 'progress-card'
    },
    {
      id: 'recognition-board',
      category: 'recognition',
      icon: '🏆',
      title: 'Recognition Board',
      subtitle: 'Honoring Dedicated Seekers & Toppers',
      hubTab: 'arjuna'
    },
    {
      id: 'certificates',
      category: 'recognition',
      icon: '📜',
      title: 'Certificates',
      subtitle: 'Course & Program Completion Certificates',
      hubTab: 'arjuna'
    },
    // Annual Reports
    {
      id: 'report-2026',
      category: 'reports',
      year: '2026',
      icon: '📊',
      title: '2026 - Annual Report',
      subtitle: 'Live Yearly Progress & Metrics (2,337+ Entries)',
      sectionId: 'annual-reports',
      reportYear: '2026'
    },
    {
      id: 'report-2025',
      category: 'reports',
      year: '2025',
      icon: '📋',
      title: '2025 - Annual Report',
      subtitle: 'Annual Progress Summary & Archive (2025)',
      sectionId: 'annual-reports',
      reportYear: '2025'
    },
    {
      id: 'report-2024',
      category: 'reports',
      year: '2024',
      icon: '📋',
      title: '2024 - Annual Report',
      subtitle: '2024–2025 Progress Archive (1,538 Entries)',
      sectionId: 'annual-reports',
      reportYear: '2024'
    },
    {
      id: 'report-2023',
      category: 'reports',
      year: '2023',
      icon: '📋',
      title: '2023 - Annual Report',
      subtitle: 'Wednesday Quiz & Historical Overview',
      sectionId: 'annual-reports',
      reportYear: '2023'
    },
    {
      id: 'report-2022',
      category: 'reports',
      year: '2022',
      icon: '📋',
      title: '2022 - Annual Report',
      subtitle: 'All 13 Annual Award Tables (52 Weeks)',
      sectionId: 'annual-reports',
      reportYear: '2022'
    },
    // Morning Programs & Seva
    {
      id: 'boys-morning',
      category: 'programs',
      icon: '🌅',
      title: 'Morning Program & Attendance',
      subtitle: '93 Registered Seekers • 5:30 AM Japa & 9 PM Reading',
      hubTab: 'attendance'
    },
    {
      id: 'girls-morning',
      category: 'programs',
      icon: '🪷',
      title: 'Girls - Morning Program',
      subtitle: 'Classes, Speakers, Bhagavad Gita Topics & Prasadam',
      hubTab: 'seva-girls'
    },
    {
      id: 'arjuna-group',
      category: 'programs',
      icon: '🏹',
      title: 'Arjuna Group',
      subtitle: '30-Day 16 Rounds & Daily Card Qualifier Circle',
      hubTab: 'arjuna'
    },
    {
      id: 'wednesday-sessions',
      category: 'programs',
      icon: '🕉️',
      title: 'Wednesday Sessions',
      subtitle: 'Recorded Gita Classes & Quiz Leaderboard',
      hubTab: 'wednesday'
    },
    {
      id: 'boys-seva-chart',
      category: 'programs',
      icon: '🙏',
      title: 'Boys Seva Chart',
      subtitle: 'Mangala, Narsimha, Tulsi & Deity Worship Roster',
      hubTab: 'seva-girls'
    },
    // Community & Publications
    {
      id: 'book-distribution',
      category: 'community',
      icon: '📚',
      title: 'Book Distribution',
      subtitle: 'Outreach Log & Submit Distribution Details',
      hubTab: 'books'
    },
    {
      id: 'magazine',
      category: 'community',
      icon: '📰',
      title: 'Brajdham Magazine',
      subtitle: 'Devotee Articles, Reflections & Submit Article',
      hubTab: 'magazine'
    },
    {
      id: 'feedback-form',
      category: 'community',
      icon: '✍️',
      title: 'Anonymous Feedback Form',
      subtitle: 'Share Suggestions, Complaints & Improvements',
      hubTab: 'connect-feedback'
    },
    {
      id: 'connect-with-us',
      category: 'community',
      icon: '🤝',
      title: 'Connect with us',
      subtitle: 'Join ISKCON Aligarh / Brajdham Bhakti Centre',
      hubTab: 'connect-feedback'
    }
  ];

  const FORM_CONFIG_KEY = 'guhyagyan_brajdham_form_config_v1';

  const DEFAULT_FORM_CONFIG = {
    formTitle: 'Progress Card - Brajdham Bhakti Centre',
    formNote: 'Note: Only rounds chanted on Japa Mala (beads) should be counted (not counter/fingers).',
    names: [
      'Vikas', 'Charu', 'HG Divya Dham Prabhu', 'HG Hemangi Priya Mataji',
      'HG Mayapur Lila Mataji', 'HG Mohini Radha Mataji', 'HG Prema Vinodini Mataji',
      'HG Radha Mohan Prabhu', 'HG Shivanand Prabhu', 'HG Vraj Kishor Prabhu',
      'Jyoti', 'Prashant', 'Sangeeta'
    ],
    categories: ['Boys', 'Girls'],
    reminder: {
      enabled: true,
      hour: 21,
      minute: 0,
      title: "Fill Today's Progress Card",
      message: "Hare Krishna! It is 9:00 PM — time to fill out your daily Brajdham Progress Card. Record your Japa rounds, reading, and morning program now."
    },
    questions: [
      { id: 'q4', field: 'getUp', title: '4. Get up', rubric: 'By 4:30am - 5 | 4:31–4:45am - 4 | 4:46–5am - 3 | 5:01–5:15am - 2 | 5:16–5:30am - 1 | After 5:31am - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q5', field: 'prevNightSleep', title: '5. Previous Night Sleep time', rubric: 'By 10pm - 5 | 10:01–10:15pm - 4 | 10:16–10:30pm - 3 | 10:31–10:45pm - 2 | 10:46–11pm - 1 | After 11:01pm - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q6', field: 'daySleep', title: '6. Day Sleeping time', rubric: 'Below 45mins - 5 | 46–60mins - 4 | 61–75mins - 3 | 76–90mins - 2 | 91–105mins - 1 | >106mins - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q7', field: 'takingBath', title: '7. Taking Bath', rubric: 'If Yes - 5 | If No - 0', type: 'yesno5', maxMarks: 5, enabled: true },
      { id: 'q8', field: 'japaAttendance', title: '8. Japa Attendance', rubric: 'Telegram Video / Morning Program - 5 | Else - 0', type: 'yesno5', maxMarks: 5, enabled: true },
      { id: 'q9', field: 'roundsBy730am', title: '9. Rounds Chanted by 7:30am', rubric: '16+ rounds - 5 | 12–15 - 4 | 8–11 - 3 | 4–7 - 2 | 1–3 - 1 | No rounds - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q10', field: 'totalRoundsDay', title: '10. Total Rounds chanted in the day', rubric: '16+ rounds - 5 | 12–15 - 4 | 8–11 - 3 | 4–7 - 2 | 1–3 - 1 | No rounds - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q11', field: 'completion16Time', title: '11. 16 rounds Completion time', rubric: '7:30am - 5 | By 9am - 4 | By 12pm - 3 | By 3pm - 2 | By 6pm - 1 | After 6pm / Not done - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q12', field: 'prabhupadaBookReading', title: '12. Prabhupad Book Reading', rubric: '>31mins - 5 | 21–30mins - 4 | 16–20mins - 3 | 11–15mins - 2 | 5–10mins - 1 | <5mins - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q13', field: 'lectureHearing', title: '13. Lecture Hearing', rubric: '>31mins - 5 | 21–30mins - 4 | 16–20mins - 3 | 11–15mins - 2 | 5–10mins - 1 | <5mins - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q14', field: 'selfStudyJobHours', title: '14. Self Study / Job Hours', rubric: '>5hrs - 5 | 4–5hrs - 4 | 3–4hrs - 3 | 2–3hrs - 2 | 1–2hrs - 1 | <1hr - 0', type: 'scale5', maxMarks: 5, enabled: true },
      { id: 'q15', field: 'filledSameDay', title: '15. Filled on same day', rubric: 'Yes - 5 | No - 0', type: 'yesno5', maxMarks: 5, enabled: true },
      { id: 'q16', field: 'attended9pmRamayan', title: '16. 9PM Ramayan Discussion', rubric: 'At least 15 mins: Yes - 5 | No - 0', type: 'yesno5', maxMarks: 5, enabled: true }
    ]
  };

  class BrajdhamHubManager {
    constructor() {
      this.records = { sadhanaEntries: [], progressEntries: [] };
      this.formConfig = JSON.parse(JSON.stringify(DEFAULT_FORM_CONFIG));
      this.siteData = null;
      this.community = { bookDistributions: [], connectRequests: [], feedbackSubmissions: [], magazineArticles: [] };
      this.seekers = [];
      this.quizResults = [];
      this.discourses = [];
      this.activeReportYear = '2026';
    }

    getDefaultFormConfig() {
      return JSON.parse(JSON.stringify(DEFAULT_FORM_CONFIG));
    }

    async loadFormConfig() {
      try {
        const localCfg = localStorage.getItem(FORM_CONFIG_KEY);
        if (localCfg) {
          const parsed = JSON.parse(localCfg);
          if (parsed && Array.isArray(parsed.questions)) {
            this.formConfig = parsed;
          }
        }
      } catch (e) {}

      try {
        const res = await fetch('/api/brajdham/form-config?v=' + Date.now());
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.questions)) {
            this.formConfig = data;
            try { localStorage.setItem(FORM_CONFIG_KEY, JSON.stringify(data)); } catch (e) {}
          }
        }
      } catch (e) {}

      return this.formConfig;
    }

    async saveFormConfig(config) {
      this.formConfig = config;
      try { localStorage.setItem(FORM_CONFIG_KEY, JSON.stringify(config)); } catch (e) {}

      const res = await fetch('/api/brajdham/form-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save Progress Card configuration.');
      }
      return await res.json();
    }

    async deleteRecord(id, type = 'progress') {
      const res = await fetch('/api/brajdham/delete-record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type })
      });
      if (type === 'sadhana') {
        this.records.sadhanaEntries = (this.records.sadhanaEntries || []).filter(x => x.id !== id);
      } else {
        this.records.progressEntries = (this.records.progressEntries || []).filter(x => x.id !== id);
      }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records)); } catch (e) {}
      return res.ok;
    }

    getCurrentUser() {
      try {
        if (window.authManager && typeof window.authManager.getCurrentUser === 'function') {
          return window.authManager.getCurrentUser();
        }
      } catch (e) {}
      return null;
    }

    async loadAllData() {
      // Load local fallback first
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.sadhanaEntries)) {
            this.records = parsed;
          }
        }
      } catch (e) {}

      // Fetch fresh data from server
      try {
        const [recRes, seekRes, quizRes, discRes, cfgRes, siteRes] = await Promise.all([
          fetch('/api/brajdham/records?v=' + Date.now()).catch(() => null),
          fetch('/api/seekers?v=' + Date.now()).catch(() => null),
          fetch('data/quiz-results.json?v=' + Date.now()).catch(() => null),
          fetch('data/discourses.json?v=' + Date.now()).catch(() => null),
          fetch('/api/brajdham/form-config?v=' + Date.now()).catch(() => null),
          fetch('/api/brajdham/site-data?v=' + Date.now()).catch(() => null)
        ]);

        if (siteRes && siteRes.ok) {
          const sd = await siteRes.json();
          if (sd && sd.siteData) {
            this.siteData = sd.siteData;
            this.community = sd.community || { bookDistributions: [], connectRequests: [], feedbackSubmissions: [], magazineArticles: [] };
          }
        } else {
          try {
            const fallbackRes = await fetch('data/brajdham-site-data.json?v=' + Date.now());
            if (fallbackRes.ok) this.siteData = await fallbackRes.json();
          } catch (e) {}
        }

        if (cfgRes && cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cfg && Array.isArray(cfg.questions)) {
            this.formConfig = cfg;
            try { localStorage.setItem(FORM_CONFIG_KEY, JSON.stringify(cfg)); } catch (e) {}
          }
        }

        if (recRes && recRes.ok) {
          const serverRec = await recRes.json();
          if (serverRec && Array.isArray(serverRec.sadhanaEntries)) {
            this.records = serverRec;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records)); } catch (e) {}
          }
        }
        if (seekRes && seekRes.ok) {
          this.seekers = await seekRes.json();
        }
        if (quizRes && quizRes.ok) {
          this.quizResults = await quizRes.json();
        }
        if (discRes && discRes.ok) {
          this.discourses = await discRes.json();
        }
      } catch (e) {
        console.warn('Brajdham data sync warning:', e);
      }

      return this.records;
    }

    async saveSadhanaEntry(payload) {
      const entry = {
        id: 'sad-' + Date.now(),
        name: (payload.name || '').trim(),
        email: (payload.email || '').trim().toLowerCase(),
        date: payload.date || new Date().toISOString().split('T')[0],
        wakeUpTime: payload.wakeUpTime || '04:30',
        japaRounds: Number(payload.japaRounds) || 0,
        mangalaAarti: !!payload.mangalaAarti,
        morningProgram: !!payload.morningProgram,
        readingMinutes: Number(payload.readingMinutes) || 0,
        hearingMinutes: Number(payload.hearingMinutes) || 0,
        bookName: (payload.bookName || 'Harinama Chintamani / Bhagavad Gita').trim(),
        sevaNotes: (payload.sevaNotes || '').trim(),
        savedAt: new Date().toISOString()
      };

      try {
        const res = await fetch('/api/brajdham/sadhana', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.entry) {
            this.records.sadhanaEntries.unshift(data.entry);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records)); } catch (e) {}
            return data.entry;
          }
        }
      } catch (e) {
        console.warn('Server unavailable, saved locally:', e);
      }

      this.records.sadhanaEntries.unshift(entry);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records)); } catch (e) {}
      return entry;
    }

    async saveProgressEntry(payload) {
      const dateTimeVal = payload.dateTime || new Date().toISOString().slice(0, 16);
      const dateOnly = dateTimeVal.slice(0, 10);

      let scoreSum = 0;
      let maxScore = 0;
      if (payload.scores && typeof payload.scores === 'object' && payload.maxScore) {
        scoreSum = Object.values(payload.scores).reduce((s, v) => s + (Number(v) || 0), 0);
        maxScore = Number(payload.maxScore) || 65;
      } else {
        scoreSum = Number(payload.totalScore) || 0;
        maxScore = Number(payload.maxScore) || 65;
      }

      const entry = {
        id: 'prog-' + Date.now(),
        name: (payload.name || '').trim(),
        email: (payload.email || '').trim().toLowerCase(),
        category: payload.category || 'Boys',
        dateTime: dateTimeVal,
        date: dateOnly,
        month: dateOnly.slice(0, 7),
        scores: payload.scores || {},
        totalScore: scoreSum,
        maxScore: maxScore,
        percentage: maxScore > 0 ? Math.round((scoreSum / maxScore) * 1000) / 10 : 0,
        savedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem('gg_progress_filled_' + dateOnly, 'true');
      } catch (e) {}

      try {
        const res = await fetch('/api/brajdham/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.entry) {
            this.records.progressEntries.unshift(data.entry);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records)); } catch (e) {}
            return data.entry;
          }
        }
      } catch (e) {}

      this.records.progressEntries.unshift(entry);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records)); } catch (e) {}
      return entry;
    }

    computeSeekerStats(email) {
      const cleanEmail = (email || '').trim().toLowerCase();
      const entries = cleanEmail
        ? this.records.sadhanaEntries.filter(e => !e.email || e.email.toLowerCase() === cleanEmail)
        : this.records.sadhanaEntries;

      const totalDays = entries.length;
      const totalRounds = entries.reduce((sum, e) => sum + (Number(e.japaRounds) || 0), 0);
      const totalReadingMins = entries.reduce((sum, e) => sum + (Number(e.readingMinutes) || 0), 0);
      const totalHearingMins = entries.reduce((sum, e) => sum + (Number(e.hearingMinutes) || 0), 0);
      const mangalaCount = entries.filter(e => e.mangalaAarti).length;
      const morningCount = entries.filter(e => e.morningProgram).length;

      return {
        entries,
        totalDays,
        totalRounds,
        avgRounds: totalDays ? (totalRounds / totalDays).toFixed(1) : '0.0',
        avgReadingMins: totalDays ? Math.round(totalReadingMins / totalDays) : 0,
        avgHearingMins: totalDays ? Math.round(totalHearingMins / totalDays) : 0,
        mangalaPct: totalDays ? Math.round((mangalaCount / totalDays) * 100) : 0,
        morningPct: totalDays ? Math.round((morningCount / totalDays) * 100) : 0
      };
    }

    computeAnnualStats(year) {
      const yr = String(year || '2026');
      const yearSadhana = this.records.sadhanaEntries.filter(e => (e.date || '').startsWith(yr));
      const yearProgress = this.records.progressEntries.filter(p => (p.month || '').startsWith(yr));
      const yearQuiz = Array.isArray(this.quizResults)
        ? this.quizResults.filter(q => ((q.date || q.timestamp || '') + '').includes(yr))
        : [];

      const totalRounds = yearSadhana.reduce((s, e) => s + (Number(e.japaRounds) || 0), 0);
      const totalBooks = yearProgress.reduce((s, p) => s + (Number(p.booksDistributed) || 0), 0);
      const totalSevaHrs = yearProgress.reduce((s, p) => s + (Number(p.sevaHours) || 0), 0);

      return {
        year: yr,
        activeSeekers: Array.isArray(this.seekers) ? this.seekers.length : 0,
        sadhanaLogsCount: yearSadhana.length,
        totalRounds,
        progressReportsCount: yearProgress.length,
        totalBooks,
        totalSevaHrs: totalSevaHrs.toFixed(1),
        quizCompletions: yearQuiz.length,
        totalDiscourses: Array.isArray(this.discourses) ? this.discourses.length : 0
      };
    }

    async submitCommunityForm(type, payload) {
      const res = await fetch('/api/brajdham/community-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, data: payload })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to submit form.');
      }
      const data = await res.json();
      if (data && data.community) {
        this.community = data.community;
      }
      return data;
    }

    async deleteCommunityEntry(id, type) {
      const res = await fetch('/api/brajdham/community-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type })
      });
      if (res.ok && this.community) {
        if (type === 'book') this.community.bookDistributions = (this.community.bookDistributions || []).filter(x => x.id !== id);
        if (type === 'connect') this.community.connectRequests = (this.community.connectRequests || []).filter(x => x.id !== id);
        if (type === 'feedback') this.community.feedbackSubmissions = (this.community.feedbackSubmissions || []).filter(x => x.id !== id);
        if (type === 'magazine') this.community.magazineArticles = (this.community.magazineArticles || []).filter(x => x.id !== id);
      }
      return res.ok;
    }

    getOfficialLinks() {
      return OFFICIAL_LINKS;
    }

    escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  window.brajdhamHub = new BrajdhamHubManager();
})();

