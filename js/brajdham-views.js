/**
 * Brajdham Bhakti Centre Native UI Views
 * Renders Weekly Progress Leaderboard, 2022-2026 Annual Reports,
 * Community Hub Modules, Inline Video Player, Certificates & Forms locally.
 */
(function () {
  function esc(s) {
    return window.brajdhamHub ? window.brajdhamHub.escapeHtml(s) : String(s || '');
  }

  function renderTable(headers, rows, emptyMsg) {
    if (!rows || !rows.length) {
      return '<div style="padding:1.25rem;text-align:center;color:var(--text-muted);font-size:0.86rem;">' + esc(emptyMsg || 'No records found.') + '</div>';
    }
    var th = headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('');
    var tr = rows.map(function (r) {
      return '<tr>' + r.map(function (cell) { return '<td>' + cell + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="bd-table-wrap"><table class="bd-table"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table></div>';
  }

  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  window.renderWeeklyLeaderboard = function () {
    var tbody = document.getElementById('bd-weekly-leaderboard-tbody');
    if (!tbody || !window.brajdhamHub) return;
    var sd = window.brajdhamHub.siteData || {};
    var rows = Array.isArray(sd.weeklyLeaderboard) ? sd.weeklyLeaderboard.slice(0, 25) : [];

    // Blend in live progress entries submitted locally
    var liveMap = {};
    (window.brajdhamHub.records.progressEntries || []).forEach(function (p) {
      var nm = (p.name || '').trim();
      if (!nm) return;
      if (!liveMap[nm]) liveMap[nm] = { count: 0, pctSum: 0 };
      liveMap[nm].count += 1;
      liveMap[nm].pctSum += Number(p.percentage || 0);
    });

    if (!rows.length && Object.keys(liveMap).length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No weekly data available yet.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map(function (r) {
      var extra = liveMap[r.name] ? ' <span style="font-size:0.72rem;color:#86efac;">(+' + liveMap[r.name].count + ' live)</span>' : '';
      return '<tr>' +
        '<td><strong style="color:var(--gold-light);">#' + esc(r.rank) + '</strong></td>' +
        '<td><strong>' + esc(r.name) + '</strong>' + extra + '</td>' +
        '<td><span style="color:#86efac;font-weight:700;">' + esc(r.weightedPct) + '</span></td>' +
        '<td>' + esc(r.daysFilled) + ' / 7</td>' +
        '<td>' + esc(r.morningJapaDays) + ' days</td>' +
      '</tr>';
    }).join('');
  };

  function filterAndRenderEntriesTable(containerId, entries, maxRows) {
    var host = document.getElementById(containerId);
    if (!host) return;
    var q = (document.getElementById('bd-rep-search-inp')?.value || '').trim().toLowerCase();
    var filtered = entries.filter(function (e) {
      if (!q) return true;
      return (e.name || '').toLowerCase().includes(q) || (e.category || '').toLowerCase().includes(q) || (e.date || '').toLowerCase().includes(q);
    }).slice(0, maxRows || 60);

    var rows = filtered.map(function (e) {
      return [
        esc(e.date + (e.day ? ' (' + e.day.slice(0, 3) + ')' : '')),
        '<strong>' + esc(e.name) + '</strong>',
        esc(e.category),
        '<strong style="color:var(--gold-light);">' + esc(e.totalScore) + '</strong>',
        '<span style="color:#86efac;font-weight:700;">' + esc(e.percentage) + '%</span>'
      ];
    });
    host.innerHTML = renderTable(['Date', 'Seeker', 'Wing', 'Score', '%'], rows, 'No matching progress card entries.');
  }

  window.renderAnnualReportNative = function (year) {
    var yr = String(year || '2026');
    var hub = window.brajdhamHub;
    var sd = (hub && hub.siteData) || {};
    var reports = sd.annualReports || {};
    var container = document.getElementById('bd-native-report-view');
    if (!container) return;

    var localProg = (hub.records && hub.records.progressEntries) || [];
    var localSad = (hub.records && hub.records.sadhanaEntries) || [];

    if (yr === '2026') {
      var r26 = reports.y2026 || {};
      var combinedTotal = (r26.totalSubmissions || 0) + localProg.length;
      setText('rep-kpi1-label', '2026 Progress Submissions');
      setText('rep-kpi1-val', combinedTotal.toLocaleString());
      setText('rep-kpi1-sub', (r26.boysCount || 0) + ' Boys • ' + (r26.girlsCount || 0) + ' Girls');
      setText('rep-kpi2-label', 'Active 2026 Seekers');
      setText('rep-kpi2-val', r26.uniqueSeekers || 0);
      setText('rep-kpi2-sub', 'Tracked in Brajdham');
      setText('rep-kpi3-label', 'Average Score %');
      setText('rep-kpi3-val', (r26.avgPercentage || 0) + '%');
      setText('rep-kpi3-sub', 'Across 2026 Cards');
      setText('rep-kpi4-label', 'Local Vault Entries');
      setText('rep-kpi4-val', localProg.length + localSad.length);
      setText('rep-kpi4-sub', localProg.length + ' Progress • ' + localSad.length + ' Sadhana');

      var topRows = (r26.topSeekers || []).map(function (s, idx) {
        return [
          '<strong style="color:var(--gold-light);">#' + (idx + 1) + '</strong>',
          '<strong>' + esc(s.name) + '</strong>',
          esc(s.category || '—'),
          esc(s.days),
          '<span style="color:#86efac;font-weight:700;">' + esc(s.avgPct) + '%</span>',
          esc(s.maxPct) + '%'
        ];
      });

      var monthCards = (r26.monthlyStats || []).map(function (m) {
        return '<div class="bd-kpi-card" style="padding:0.75rem;">' +
          '<div class="bd-kpi-label">' + esc(m.month) + '</div>' +
          '<div class="bd-kpi-val" style="font-size:1.35rem;">' + esc(m.entries) + ' cards</div>' +
          '<div class="bd-kpi-sub">Avg ' + esc(m.avgPct) + '%</div>' +
        '</div>';
      }).join('');

      var mergedRecent = localProg.map(function (p) {
        return { date: p.date || '', day: 'Live', name: p.name, category: p.category || 'Boys', totalScore: p.totalScore || 0, percentage: p.percentage || 0 };
      }).concat(r26.recentEntries || []);

      container.innerHTML =
        (monthCards ? '<div class="sacred-card" style="margin-bottom:1.25rem;"><h3 class="font-cinzel" style="color:#fff;font-size:1.15rem;margin-bottom:0.85rem;">2026 Monthly Submissions Overview</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0.7rem;">' + monthCards + '</div></div>' : '') +
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.15rem;margin-bottom:0.85rem;">2026 Seeker Consistency Standings</h3>' +
            renderTable(['Rank', 'Devotee', 'Wing', 'Days', 'Avg %', 'Best %'], topRows, 'No 2026 rankings available.') +
          '</div>' +
          '<div class="sacred-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.85rem;">' +
              '<h3 class="font-cinzel" style="color:#fff;font-size:1.15rem;margin:0;">Recent 2026 Card Submissions</h3>' +
              '<input type="text" id="bd-rep-search-inp" class="form-input" placeholder="Search name/date..." style="max-width:200px;padding:0.4rem 0.7rem;background:rgba(10,4,1,0.9);">' +
            '</div>' +
            '<div id="bd-rep-entries-host"></div>' +
          '</div>' +
        '</div>';

      var srch = document.getElementById('bd-rep-search-inp');
      if (srch) srch.addEventListener('input', function () { filterAndRenderEntriesTable('bd-rep-entries-host', mergedRecent, 50); });
      filterAndRenderEntriesTable('bd-rep-entries-host', mergedRecent, 50);
      return;
    }

    if (yr === '2024' || yr === '2025') {
      var r24 = reports.y2024 || {};
      setText('rep-kpi1-label', yr + ' Archived Submissions');
      setText('rep-kpi1-val', (r24.totalSubmissions || 0).toLocaleString());
      setText('rep-kpi1-sub', (r24.boysCount || 0) + ' Boys • ' + (r24.girlsCount || 0) + ' Girls');
      setText('rep-kpi2-label', 'Seekers Recorded');
      setText('rep-kpi2-val', r24.uniqueSeekers || 0);
      setText('rep-kpi2-sub', '2024–2025 Progress Cycle');
      setText('rep-kpi3-label', 'Average Score %');
      setText('rep-kpi3-val', (r24.avgPercentage || 0) + '%');
      setText('rep-kpi3-sub', 'Out of 60 Daily Marks');
      setText('rep-kpi4-label', 'Archive Status');
      setText('rep-kpi4-val', 'Synced');
      setText('rep-kpi4-sub', 'Hosted Locally');

      var top24 = (r24.topSeekers || []).map(function (s, idx) {
        return [
          '<strong style="color:var(--gold-light);">#' + (idx + 1) + '</strong>',
          '<strong>' + esc(s.name) + '</strong>',
          esc(s.category || '—'),
          esc(s.days),
          '<span style="color:#86efac;font-weight:700;">' + esc(s.avgPct) + '%</span>',
          esc(s.maxPct) + '%'
        ];
      });

      container.innerHTML =
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.15rem;margin-bottom:0.85rem;">2024–2025 Top Seekers Archive</h3>' +
            renderTable(['Rank', 'Devotee', 'Wing', 'Days', 'Avg %', 'Best %'], top24, 'No 2024 data available.') +
          '</div>' +
          '<div class="sacred-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.85rem;">' +
              '<h3 class="font-cinzel" style="color:#fff;font-size:1.15rem;margin:0;">2024–2025 Historical Card Log</h3>' +
              '<input type="text" id="bd-rep-search-inp" class="form-input" placeholder="Search devotee..." style="max-width:200px;padding:0.4rem 0.7rem;background:rgba(10,4,1,0.9);">' +
            '</div>' +
            '<div id="bd-rep-entries-host"></div>' +
          '</div>' +
        '</div>';

      var srch24 = document.getElementById('bd-rep-search-inp');
      if (srch24) srch24.addEventListener('input', function () { filterAndRenderEntriesTable('bd-rep-entries-host', r24.recentEntries || [], 50); });
      filterAndRenderEntriesTable('bd-rep-entries-host', r24.recentEntries || [], 50);
      return;
    }

    if (yr === '2023') {
      var wed = sd.wednesdaySessions || {};
      var qRes = wed.quizResults || [];
      setText('rep-kpi1-label', '2023 Program Focus');
      setText('rep-kpi1-val', '52 Weeks');
      setText('rep-kpi1-sub', 'Morning Program + Gita Circle');
      setText('rep-kpi2-label', 'Wednesday Recorded Classes');
      setText('rep-kpi2-val', (wed.videos || []).length);
      setText('rep-kpi2-sub', 'Bhagavad Gita Series');
      setText('rep-kpi3-label', 'Quiz Participants');
      setText('rep-kpi3-val', qRes.length);
      setText('rep-kpi3-sub', 'Sessions 1–4 Assessment');
      setText('rep-kpi4-label', 'Girls Program Sessions');
      setText('rep-kpi4-val', (sd.girlsProgram || []).length);
      setText('rep-kpi4-sub', 'Classes Archived');

      var qRows = qRes.map(function (q, idx) {
        return ['<strong style="color:var(--gold-light);">#' + (idx + 1) + '</strong>', '<strong>' + esc(q.name) + '</strong>', '<span style="color:#86efac;font-weight:700;">' + esc(q.score) + '</span>', esc(q.timestamp)];
      });

      container.innerHTML =
        '<div class="sacred-card">' +
          '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.4rem;">2023 Brajdham Archive: Wednesday Classes &amp; Gita Quiz Results</h3>' +
          '<p style="color:var(--text-secondary);font-size:0.86rem;margin-bottom:1rem;">Recorded Wednesday Gita classes launched in July 2023 alongside Sunday Girls Program classes and Morning Program attendance tracking.</p>' +
          renderTable(['#', 'Devotee Name', 'Quiz Score', 'Submitted On'], qRows, 'No 2023 quiz results recorded.') +
        '</div>';
      return;
    }

    if (yr === '2022') {
      var r22 = reports.y2022 || {};
      var tables = r22.tables || [];
      setText('rep-kpi1-label', '2022 Evaluation Period');
      setText('rep-kpi1-val', '364 Days');
      setText('rep-kpi1-sub', '26 Dec 2021 – 24 Dec 2022');
      setText('rep-kpi2-label', 'Annual Topper');
      setText('rep-kpi2-val', '79.15%');
      setText('rep-kpi2-sub', 'Aakansha (Rank #1 Overall)');
      setText('rep-kpi3-label', 'Most Days Filled');
      setText('rep-kpi3-val', '351 Days');
      setText('rep-kpi3-sub', 'Aakansha • 347 Dhananjay');
      setText('rep-kpi4-label', 'Award Categories');
      setText('rep-kpi4-val', tables.length);
      setText('rep-kpi4-sub', 'Complete 52-Week Honours');

      container.innerHTML = '<div class="bd-grid-2">' + tables.map(function (t) {
        var formattedRows = (t.rows || []).map(function (row) {
          return row.map(function (c, i) {
            return i === 0 ? '<strong style="color:var(--gold-light);">' + esc(c) + '</strong>' : (i === row.length - 1 ? '<span style="color:#86efac;font-weight:700;">' + esc(c) + '</span>' : esc(c));
          });
        });
        return '<div class="sacred-card">' +
          '<h3 class="font-cinzel" style="color:#fff;font-size:1.05rem;margin-bottom:0.85rem;">' + esc(t.title) + '</h3>' +
          renderTable(t.headers || ['Rank', 'Name', 'Score'], formattedRows, 'No entries.') +
        '</div>';
      }).join('') + '</div>';
    }
  };

  window.switchHubModule = function (modName) {
    document.querySelectorAll('#bd-hub-sub-pills .bd-sub-pill').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-hub') === modName);
    });
    var panel = document.getElementById('bd-native-hub-panel');
    if (!panel || !window.brajdhamHub) return;
    var sd = window.brajdhamHub.siteData || {};
    var comm = window.brajdhamHub.community || {};

    if (modName === 'overview') {
      var leadRows = (sd.leadership || []).map(function (l) {
        return ['<strong style="color:var(--gold-light);">' + esc(l.department) + '</strong>', esc(l.devotee)];
      });
      var mpRows = (sd.morningSessions || []).map(function (m) {
        return [esc(m.date), esc(m.topic), esc(m.prasadam), '<strong style="color:#86efac;">' + esc(m.attendees) + '</strong>'];
      });
      panel.innerHTML =
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">Brajdham Bhakti Centre Leadership &amp; Seva Directory</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Parent Temple: ISKCON Aligarh &bull; Daily 5:30 AM Japa, 7:15 AM Darshan, Class &amp; Prasadam</p>' +
            renderTable(['Department / Seva Role', 'Devotee Incharge'], leadRows, 'Directory loading...') +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">Morning Program Sessions &amp; Prasadam Archive</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Daily Vaishnava Sadachar, Bhagavad-gita &amp; Srimad Bhagavatam morning gatherings</p>' +
            renderTable(['Date', 'Class / Lecture Topic', 'Prasadam', 'Devotees'], mpRows, 'No sessions.') +
          '</div>' +
        '</div>';
      return;
    }

    if (modName === 'attendance') {
      var att = sd.attendance || {};
      var perfRows = (att.perfectAttendance || []).map(function (x) { return ['<strong>' + esc(x.name) + '</strong>', '<span style="color:#86efac;font-weight:700;">' + esc(x.rate) + '</span>']; });
      var highRows = (att.highAttendance || []).map(function (x) { return ['<strong>' + esc(x.name) + '</strong>', '<span style="color:var(--gold-light);font-weight:700;">' + esc(x.rate) + '</span>']; });
      var rateRows = (att.devoteeRates || []).map(function (x) { return ['<strong>' + esc(x.name) + '</strong>', esc(x.present), esc(x.held), '<span style="color:#86efac;font-weight:700;">' + esc(x.rate) + '</span>']; });
      var japaRows = (att.japaTop20 || []).map(function (x, i) { return ['<strong style="color:var(--gold-light);">#' + (i + 1) + '</strong>', esc(x.name), '<strong>' + esc(x.days) + ' days</strong>']; });
      var readRows = (att.readingTop20 || []).map(function (x, i) { return ['<strong style="color:var(--gold-light);">#' + (i + 1) + '</strong>', esc(x.name), '<strong>' + esc(x.days) + ' days</strong>']; });

      panel.innerHTML =
        '<div class="bd-kpi-grid">' +
          '<div class="bd-kpi-card"><div class="bd-kpi-label">Registered Devotees</div><div class="bd-kpi-val">' + esc(att.registeredDevotees || 93) + '</div><div class="bd-kpi-sub">Active Brajdham Roster</div></div>' +
          '<div class="bd-kpi-card"><div class="bd-kpi-label">Weekly Peak Attendance</div><div class="bd-kpi-val">' + esc(att.weekPeak || 26) + '</div><div class="bd-kpi-sub">Lowest: ' + esc(att.weekLow || 19) + '</div></div>' +
          '<div class="bd-kpi-card"><div class="bd-kpi-label">Weekly Average</div><div class="bd-kpi-val">' + esc(att.weekAvg || 22.1) + '</div><div class="bd-kpi-sub">' + esc(att.cycleLabel || '') + '</div></div>' +
          '<div class="bd-kpi-card"><div class="bd-kpi-label">Latest Day Attendance</div><div class="bd-kpi-val">' + esc(att.weekLatest || 26) + '</div><div class="bd-kpi-sub">5:30 AM Morning Japa</div></div>' +
        '</div>' +
        '<div class="bd-grid-2" style="margin-bottom:1.25rem;">' +
          '<div class="sacred-card"><h3 class="font-cinzel" style="color:#fff;font-size:1.1rem;margin-bottom:0.75rem;">100% &amp; 85%–95% Morning Attendance Honour Roll</h3>' +
            renderTable(['Devotee', '100% Perfect Attendance'], perfRows, 'None') +
            '<div style="margin-top:1rem;">' + renderTable(['Devotee', '85%–95% Attendance Tier'], highRows, 'None') + '</div>' +
          '</div>' +
          '<div class="sacred-card"><h3 class="font-cinzel" style="color:#fff;font-size:1.1rem;margin-bottom:0.75rem;">Cycle Attendance Rates (44 Days Recorded)</h3>' +
            renderTable(['Devotee Name', 'Present', 'Held', 'Rate'], rateRows, 'No rate data.') +
          '</div>' +
        '</div>' +
        '<div class="bd-grid-2">' +
          '<div class="sacred-card"><h3 class="font-cinzel" style="color:#fff;font-size:1.1rem;margin-bottom:0.75rem;">Top 5:30 AM Morning Japa Participants</h3>' + renderTable(['Rank', 'Devotee', 'Total Days'], japaRows, 'No data') + '</div>' +
          '<div class="sacred-card"><h3 class="font-cinzel" style="color:#fff;font-size:1.1rem;margin-bottom:0.75rem;">Top 9:00 PM Book Reading Participants</h3>' + renderTable(['Rank', 'Devotee', 'Total Days'], readRows, 'No data') + '</div>' +
        '</div>';
      return;
    }

    if (modName === 'arjuna') {
      var arj = sd.arjunaGroup || {};
      var certs = sd.certificates || [];
      var y26 = (sd.annualReports && sd.annualReports.y2026 && sd.annualReports.y2026.topSeekers) || [];
      var qualifiers = y26.filter(function (s) { return s.days >= 25 && s.avgPct >= 55; });
      var qRows = qualifiers.map(function (q, i) {
        return ['<strong style="color:var(--gold-light);">#' + (i + 1) + '</strong>', '<strong>' + esc(q.name) + '</strong>', esc(q.category), esc(q.days) + ' days', '<span style="color:#86efac;font-weight:700;">' + esc(q.avgPct) + '%</span>'];
      });

      panel.innerHTML =
        '<div class="bd-grid-2" style="margin-bottom:1.25rem;">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.25rem;margin-bottom:0.4rem;">&#127993; ' + esc(arj.title || 'Arjuna Group') + '</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.88rem;line-height:1.55;margin-bottom:1rem;">' + esc(arj.description || '') + '</p>' +
            '<div style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.3);border-radius:12px;padding:1rem;margin-bottom:1rem;">' +
              '<div style="color:var(--gold-light);font-weight:700;font-size:0.88rem;margin-bottom:0.5rem;">Two Compulsory 30-Day Conditions:</div>' +
              '<ul style="margin:0;padding-left:1.25rem;color:#fde68a;font-size:0.86rem;line-height:1.6;">' +
                (arj.conditions || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') +
              '</ul>' +
            '</div>' +
            '<p style="color:var(--text-muted);font-size:0.82rem;margin:0;">' + esc(arj.note || '') + '</p>' +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.75rem;">&#127942; Recognition Board &amp; Qualifying Top Performers</h3>' +
            renderTable(['Rank', 'Devotee', 'Wing', 'Days Filled', 'Avg %'], qRows, 'Submit Progress Cards for 30+ consecutive days to qualify dynamically.') +
          '</div>' +
        '</div>' +
        '<div class="sacred-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">' +
            '<div><h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.2rem;">&#128220; Brajdham Bhakti Centre Certificates Showcase</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.83rem;margin:0;">Preview and print course &amp; sadhana completion certificates natively</p></div>' +
            '<input type="text" id="bd-cert-name-inp" class="form-input" placeholder="Enter your name for preview..." value="' + esc((window.brajdhamHub.getCurrentUser()?.name) || 'Vikas') + '" style="max-width:240px;padding:0.45rem 0.75rem;background:rgba(10,4,1,0.9);">' +
          '</div>' +
          '<div class="bd-portal-cards-grid">' +
            certs.map(function (c) {
              return '<div class="bd-portal-card">' +
                '<div><div style="font-size:1.6rem;margin-bottom:0.35rem;">&#128220;</div><h4 class="font-cinzel" style="color:#fff;font-size:1rem;margin-bottom:0.25rem;">' + esc(c.title) + '</h4>' +
                '<div style="color:var(--gold-light);font-size:0.78rem;margin-bottom:0.3rem;">' + esc(c.track) + '</div>' +
                '<p style="color:var(--text-secondary);font-size:0.8rem;margin:0;">' + esc(c.criteria) + '</p></div>' +
                '<button type="button" class="btn btn-primary btn-sm" onclick="window.previewBrajdhamCertificate(\'' + esc(c.title).replace(/'/g, "\\'") + '\')">Preview &amp; Print Certificate</button>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div id="bd-cert-preview-box" style="display:none;margin-top:1.5rem;padding:2rem;border:2px solid var(--gold-primary);border-radius:16px;background:radial-gradient(circle,rgba(245,158,11,0.12),rgba(14,7,2,0.98));text-align:center;"></div>' +
        '</div>';
      return;
    }

    if (modName === 'wednesday') {
      var wed = sd.wednesdaySessions || {};
      var vids = wed.videos || [];
      var qRes = wed.quizResults || [];
      var qRows = qRes.map(function (q, i) {
        return ['<strong style="color:var(--gold-light);">#' + (i + 1) + '</strong>', '<strong>' + esc(q.name) + '</strong>', '<span style="color:#86efac;font-weight:700;">' + esc(q.score) + '</span>', esc(q.timestamp)];
      });
      panel.innerHTML =
        '<div id="bd-wed-player-card" class="sacred-card" style="display:none;margin-bottom:1.25rem;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;flex-wrap:wrap;gap:0.5rem;">' +
            '<h3 class="font-cinzel" id="bd-wed-player-title" style="color:#fff;font-size:1.15rem;margin:0;">Wednesday Class</h3>' +
            '<button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById(\'bd-wed-player-card\').style.display=\'none\'">Close Player &#10005;</button>' +
          '</div>' +
          '<div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;border:1px solid rgba(245,158,11,0.3);">' +
            '<iframe id="bd-wed-iframe" src="about:blank" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allow="autoplay; encrypted-media" allowfullscreen></iframe>' +
          '</div>' +
        '</div>' +
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">Recorded Wednesday Gita Sessions</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Click any session to watch directly inside Guhya Gyan</p>' +
            '<div style="display:flex;flex-direction:column;gap:0.65rem;">' +
              vids.map(function (v) {
                return '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.75rem 0.9rem;border:1px solid rgba(245,158,11,0.22);border-radius:12px;background:rgba(10,4,1,0.65);">' +
                  '<div><div style="color:var(--gold-light);font-size:0.78rem;font-weight:700;">' + esc(v.session) + ' &bull; ' + esc(v.date) + '</div>' +
                  '<div style="color:#fff;font-size:0.9rem;font-weight:600;">' + esc(v.topic) + '</div></div>' +
                  '<button type="button" class="btn btn-primary btn-sm" onclick="window.playWednesdayVideo(\'' + esc(v.youtubeId) + '\', \'' + esc(v.session + ': ' + v.topic).replace(/'/g, "\\'") + '\')">&#9654; Watch</button>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">Wednesday Gita Quiz Leaderboard</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Sessions 1 to 4 Assessment Scores</p>' +
            renderTable(['Rank', 'Devotee', 'Score', 'Date'], qRows, 'No quiz results.') +
          '</div>' +
        '</div>';
      return;
    }

    if (modName === 'seva-girls') {
      var sevaRows = (sd.boysSevaChart || []).map(function (s) {
        return [esc(s.date + ' (' + (s.day || '').slice(0, 3) + ')'), esc(s.mangalAarti), esc(s.narsimhaAarti), esc(s.tulsiAarti), esc(s.deityWorship)];
      });
      var girlRows = (sd.girlsProgram || []).map(function (g) {
        return [esc(g.date), esc(g.speaker || '—'), esc(g.topic || '—'), esc(g.prasadam || '—'), '<strong style="color:#86efac;">' + esc(g.attendance || '—') + '</strong>'];
      });
      panel.innerHTML =
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">&#128591; Boys Seva Duty Roster</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Mangala Aarti, Narsimha Aarti, Tulsi Aarti &amp; Deity Worship schedule</p>' +
            renderTable(['Date', 'Mangala Aarti', 'Narsimha Aarti', 'Tulsi Aarti', 'Deity Worship'], sevaRows, 'No seva roster rows.') +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">&#129719; Girls Morning Program Archive</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Classes, speakers, Bhagavad-gita &amp; Bhagavatam topics &amp; prasadam</p>' +
            renderTable(['Date', 'Speaker', 'Topic', 'Prasadam', 'Att.'], girlRows, 'No girls program rows.') +
          '</div>' +
        '</div>';
      return;
    }

    if (modName === 'books') {
      var allBooks = (comm.bookDistributions || []).concat(sd.bookDistributionHistory || []);
      var bookRows = allBooks.map(function (b) {
        return [esc(b.date || b.distributionDate || ''), '<strong>' + esc(b.devotee || b.name) + '</strong>', esc(b.book || b.bookName), '<strong style="color:var(--gold-light);">' + esc(b.quantity) + '</strong>', esc(b.area)];
      });
      panel.innerHTML =
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.25rem;margin-bottom:0.35rem;">&#128218; Submit Book Distribution Details</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Devotees should fill this form after distributing transcendental books</p>' +
            '<form onsubmit="window.handleBookDistSubmit(event)">' +
              '<div class="form-group"><label class="form-label">Devotee Name *</label><input type="text" id="bd-book-devotee" class="form-input" required placeholder="Your Name" style="background:rgba(10,4,1,0.9);"></div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">Book Name *</label><select id="bd-book-name" class="form-input" style="background:rgba(10,4,1,0.95);"><option>Bhagavad Gita - Hindi</option><option>Bhagavad Gita - English</option><option>Prabhupad books</option></select></div>' +
                '<div class="form-group"><label class="form-label">Quantity *</label><input type="number" id="bd-book-qty" class="form-input" min="1" required value="1" style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">Area / Locality *</label><input type="text" id="bd-book-area" class="form-input" required placeholder="e.g. Railway Road, Naurangabad" style="background:rgba(10,4,1,0.9);"></div>' +
                '<div class="form-group"><label class="form-label">Distribution Date *</label><input type="date" id="bd-book-date" class="form-input" required value="' + new Date().toISOString().split('T')[0] + '" style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">Laxmi Collected (INR) *</label><input type="number" id="bd-book-laxmi" class="form-input" min="0" required value="0" style="background:rgba(10,4,1,0.9);"></div>' +
                '<div class="form-group"><label class="form-label">Remarks</label><input type="text" id="bd-book-remarks" class="form-input" placeholder="Optional notes" style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;font-weight:700;">Submit Book Distribution Entry</button>' +
            '</form>' +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.2rem;margin-bottom:0.35rem;">Book Distribution Outreach Log</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Combined historical &amp; live Brajdham book scores</p>' +
            renderTable(['Date', 'Devotee', 'Book', 'Qty', 'Area'], bookRows, 'No book entries yet.') +
          '</div>' +
        '</div>';
      return;
    }

    if (modName === 'magazine') {
      var arts = (comm.magazineArticles || []).concat(sd.magazineArticles || []);
      panel.innerHTML =
        '<div class="bd-grid-2">' +
          '<div style="display:flex;flex-direction:column;gap:1rem;">' +
            arts.map(function (a) {
              return '<div class="sacred-card">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">' +
                  '<span style="color:var(--gold-light);font-size:0.78rem;font-weight:700;">' + esc(a.category || 'Devotional Reflection') + '</span>' +
                  '<span style="color:var(--text-muted);font-size:0.76rem;">' + esc(a.date || a.submittedAt || '') + '</span>' +
                '</div>' +
                '<h3 class="font-cinzel" style="color:#fff;font-size:1.15rem;margin-bottom:0.35rem;">' + esc(a.title) + '</h3>' +
                '<div style="color:#fed7aa;font-size:0.8rem;margin-bottom:0.65rem;">By ' + esc(a.author || 'Brajdham Devotee') + '</div>' +
                '<p style="color:var(--text-secondary);font-size:0.88rem;line-height:1.6;margin:0;">' + esc(a.content || a.excerpt) + '</p>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.25rem;margin-bottom:0.35rem;">&#128240; Submit Article to Brajdham Magazine</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Share your realizations, Gita reflections, or outreach stories directly in the magazine</p>' +
            '<form onsubmit="window.handleMagazineSubmit(event)">' +
              '<div class="form-group"><label class="form-label">Article Title *</label><input type="text" id="bd-mag-title" class="form-input" required placeholder="e.g. Lessons from Kartik Deepotsava" style="background:rgba(10,4,1,0.9);"></div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">Author Name *</label><input type="text" id="bd-mag-author" class="form-input" required placeholder="Your Name" style="background:rgba(10,4,1,0.9);"></div>' +
                '<div class="form-group"><label class="form-label">Category</label><input type="text" id="bd-mag-cat" class="form-input" value="Devotee Reflection" style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<div class="form-group"><label class="form-label">Article Content *</label><textarea id="bd-mag-content" class="form-input" rows="5" required placeholder="Write your reflection..." style="background:rgba(10,4,1,0.9);"></textarea></div>' +
              '<button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;font-weight:700;">Publish to Brajdham Magazine</button>' +
            '</form>' +
          '</div>' +
        '</div>';
      return;
    }

    if (modName === 'connect-feedback') {
      panel.innerHTML =
        '<div class="bd-grid-2">' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.25rem;margin-bottom:0.3rem;">&#129309; Connect With Us (ISKCON Aligarh / Brajdham)</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;margin-bottom:1rem;">Join Youth classes, Morning Program, or Gita study circles — saved directly on this website</p>' +
            '<form onsubmit="window.handleConnectSubmit(event)">' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">Name *</label><input type="text" id="bd-conn-name" class="form-input" required style="background:rgba(10,4,1,0.9);"></div>' +
                '<div class="form-group"><label class="form-label">Phone Number *</label><input type="tel" id="bd-conn-phone" class="form-input" required style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">Age</label><input type="text" id="bd-conn-age" class="form-input" style="background:rgba(10,4,1,0.9);"></div>' +
                '<div class="form-group"><label class="form-label">Occupation / Student Class</label><input type="text" id="bd-conn-occ" class="form-input" placeholder="If student, mention class" style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">' +
                '<div class="form-group"><label class="form-label">City</label><input type="text" id="bd-conn-city" class="form-input" value="Aligarh" style="background:rgba(10,4,1,0.9);"></div>' +
                '<div class="form-group"><label class="form-label">Referred By</label><input type="text" id="bd-conn-ref" class="form-input" placeholder="Brajdham / ISKCON devotee name" style="background:rgba(10,4,1,0.9);"></div>' +
              '</div>' +
              '<div class="form-group"><label class="form-label">Address</label><input type="text" id="bd-conn-addr" class="form-input" style="background:rgba(10,4,1,0.9);"></div>' +
              '<div class="form-group"><label class="form-label">Remarks</label><textarea id="bd-conn-remarks" class="form-input" rows="2" placeholder="Any details you want to share" style="background:rgba(10,4,1,0.9);"></textarea></div>' +
              '<button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;font-weight:700;">Submit Connect Form</button>' +
            '</form>' +
          '</div>' +
          '<div class="sacred-card">' +
            '<h3 class="font-cinzel" style="color:#fff;font-size:1.25rem;margin-bottom:0.3rem;">&#9997;&#65039; Anonymous Suggestion, Complaint &amp; Feedback Form</h3>' +
            '<p style="color:var(--text-secondary);font-size:0.84rem;line-height:1.55;margin-bottom:1rem;">Hare Krishna! Share your spiritual questions, complaints, or suggestions to improve Brajdham Bhakti Centre without revealing your name. Mention contact details only if you want a reply.</p>' +
            '<form onsubmit="window.handleFeedbackSubmit(event)">' +
              '<div class="form-group"><label class="form-label">Your Complaint, Suggestion or Feedback *</label><textarea id="bd-fb-msg" class="form-input" rows="5" required placeholder="Write your message here..." style="background:rgba(10,4,1,0.9);"></textarea></div>' +
              '<div class="form-group"><label class="form-label">Name / Phone / Email (Optional)</label><input type="text" id="bd-fb-contact" class="form-input" placeholder="Leave blank to remain anonymous" style="background:rgba(10,4,1,0.9);"></div>' +
              '<button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;font-weight:700;">Submit Feedback Anonymously</button>' +
            '</form>' +
          '</div>' +
        '</div>';
    }
  };

  window.playWednesdayVideo = function (ytId, title) {
    var card = document.getElementById('bd-wed-player-card');
    var tEl = document.getElementById('bd-wed-player-title');
    var ifr = document.getElementById('bd-wed-iframe');
    if (tEl) tEl.textContent = title;
    if (ifr) ifr.src = 'https://www.youtube.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1';
    if (card) {
      card.style.display = 'block';
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  window.previewBrajdhamCertificate = function (certTitle) {
    var box = document.getElementById('bd-cert-preview-box');
    var name = (document.getElementById('bd-cert-name-inp')?.value || 'Devoted Seeker').trim();
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML =
      '<div style="font-size:0.85rem;color:var(--gold-light);letter-spacing:0.15em;text-transform:uppercase;margin-bottom:0.5rem;">Brajdham Bhakti Centre &bull; ISKCON Aligarh</div>' +
      '<h2 class="font-cinzel" style="font-size:1.75rem;color:#fff;margin-bottom:0.5rem;">Certificate of Spiritual Excellence</h2>' +
      '<p style="color:var(--text-secondary);margin-bottom:0.75rem;">This honorary certificate is presented to</p>' +
      '<div class="font-cinzel gold-gradient-text" style="font-size:2rem;font-weight:700;margin-bottom:0.75rem;">' + esc(name) + '</div>' +
      '<p style="color:#fde68a;font-size:1rem;margin-bottom:1.25rem;">For dedicated completion &amp; consistency in <strong>' + esc(certTitle) + '</strong></p>' +
      '<div style="display:flex;justify-content:center;gap:1rem;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="window.print()">&#128424;&#65039; Print / Save PDF</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById(\'bd-cert-preview-box\').style.display=\'none\'">Close</button>' +
      '</div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  window.handleBookDistSubmit = async function (e) {
    e.preventDefault();
    await window.brajdhamHub.submitCommunityForm('book', {
      devotee: document.getElementById('bd-book-devotee').value.trim(),
      book: document.getElementById('bd-book-name').value,
      quantity: Number(document.getElementById('bd-book-qty').value) || 1,
      area: document.getElementById('bd-book-area').value.trim(),
      date: document.getElementById('bd-book-date').value,
      laxmi: Number(document.getElementById('bd-book-laxmi').value) || 0,
      remarks: document.getElementById('bd-book-remarks').value.trim()
    });
    if (window.showToast) window.showToast('Book Distribution entry saved!', 'success');
    window.switchHubModule('books');
  };

  window.handleMagazineSubmit = async function (e) {
    e.preventDefault();
    await window.brajdhamHub.submitCommunityForm('magazine', {
      title: document.getElementById('bd-mag-title').value.trim(),
      author: document.getElementById('bd-mag-author').value.trim(),
      category: document.getElementById('bd-mag-cat').value.trim(),
      content: document.getElementById('bd-mag-content').value.trim()
    });
    if (window.showToast) window.showToast('Article published to Brajdham Magazine!', 'success');
    window.switchHubModule('magazine');
  };

  window.handleConnectSubmit = async function (e) {
    e.preventDefault();
    await window.brajdhamHub.submitCommunityForm('connect', {
      name: document.getElementById('bd-conn-name').value.trim(),
      phone: document.getElementById('bd-conn-phone').value.trim(),
      age: document.getElementById('bd-conn-age').value.trim(),
      occupation: document.getElementById('bd-conn-occ').value.trim(),
      city: document.getElementById('bd-conn-city').value.trim(),
      referredBy: document.getElementById('bd-conn-ref').value.trim(),
      address: document.getElementById('bd-conn-addr').value.trim(),
      remarks: document.getElementById('bd-conn-remarks').value.trim()
    });
    if (window.showToast) window.showToast('Hare Krishna! Your Connect request has been saved.', 'success');
    e.target.reset();
  };

  window.handleFeedbackSubmit = async function (e) {
    e.preventDefault();
    await window.brajdhamHub.submitCommunityForm('feedback', {
      message: document.getElementById('bd-fb-msg').value.trim(),
      contact: document.getElementById('bd-fb-contact').value.trim() || 'Anonymous'
    });
    if (window.showToast) window.showToast('Feedback submitted safely!', 'success');
    e.target.reset();
  };
})();

