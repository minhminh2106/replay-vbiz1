'use strict';

// ── Section config ────────────────────────────────────────────────────────
const sections = {
  home:        { title: 'Home',         bc: 'Overview',     tabs: ['Overview', 'Announcements', 'Calendar'] },
  mentor:      { title: 'Mentor',       bc: 'Find Mentors', tabs: ['All Mentors', 'My Sessions', 'Saved', 'Reviews'] },
  career:      { title: 'Career World', bc: 'Game',          tabs: [] },
  internship:  { title: 'Internship',   bc: 'Listings',     tabs: ['Open Listings', 'My Applications', 'Saved', 'Deadlines'] },
  dashboard:   { title: 'Dashboard',    bc: 'My Progress',  tabs: ['Overview', 'Skills', 'Activity Log', 'Reports'] },
  achievement: { title: 'Achievement',  bc: 'My Badges',    tabs: ['All Badges', 'Earned', 'In Progress', 'Leaderboard'] },
};
let currentSection = 'home';

// ── Navigation ────────────────────────────────────────────────────────────
function switchSection(key, btn) {
  currentSection = key;
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('sec-' + key).classList.add('active');
  const cfg = sections[key];
  document.getElementById('topbar-title').textContent = cfg.title;
  document.getElementById('topbar-bc').textContent = cfg.bc;

  const contentEl = document.querySelector('.content');
  const tabRow = document.getElementById('tab-row');
  if (key === 'career') {
    contentEl.classList.add('game-active');
    tabRow.style.display = 'none';
  } else {
    contentEl.classList.remove('game-active');
    tabRow.style.display = '';
    buildTabs(key, cfg.tabs, 0);
    document.querySelectorAll(`#sec-${key} .sub-panel`).forEach(p => p.classList.remove('active'));
    const firstPanel = document.getElementById(`${key}-0`);
    if (firstPanel) firstPanel.classList.add('active');
    // clear search on section change
    const searchEl = document.querySelector('.topbar-search');
    if (searchEl) { searchEl.value = ''; handleSearch(''); }
  }
  if (window.innerWidth < 800) closeSidebar();
}

function buildTabs(key, tabs, activeIdx) {
  document.getElementById('tab-row').innerHTML = tabs
    .map((t, i) => `<button class="tab-btn${i === activeIdx ? ' active' : ''}" onclick="switchSubTab('${key}',${i})">${t}</button>`)
    .join('');
}

function switchSubTab(key, idx) {
  buildTabs(key, sections[key].tabs, idx);
  document.querySelectorAll(`#sec-${key} .sub-panel`).forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`${key}-${idx}`);
  if (target) target.classList.add('active');
  if (key === 'career' && idx === 2) initQuiz();
}

// ── Sidebar ───────────────────────────────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('overlay').classList.remove('open');
}

// ── Filter chips (actually filters cards/rows by data-tags) ───────────────
function toggleChip(el) {
  const row = el.closest('.filter-row');
  const allChip = row.querySelector('[data-filter="all"]');

  if (el.dataset.filter === 'all') {
    row.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('on'));
    el.classList.add('on');
  } else {
    if (allChip) allChip.classList.remove('on');
    el.classList.toggle('on');
    const anyOn = [...row.querySelectorAll('.filter-chip:not([data-filter="all"])')].some(c => c.classList.contains('on'));
    if (!anyOn && allChip) allChip.classList.add('on');
  }
  applyFilters(row);
}

function applyFilters(filterRow) {
  const activeFilters = [...filterRow.querySelectorAll('.filter-chip.on')].map(c => c.dataset.filter);
  const isAll = activeFilters.includes('all') || activeFilters.length === 0;
  const panel = filterRow.closest('.sub-panel');
  if (!panel) return;
  panel.querySelectorAll('[data-tags]').forEach(item => {
    if (isAll) { item.style.display = ''; return; }
    const tags = item.dataset.tags.split(',');
    item.style.display = activeFilters.some(f => tags.includes(f)) ? '' : 'none';
  });
}

// ── Search (filters items in the active sub-panel) ────────────────────────
function handleSearch(query) {
  query = (query || '').trim().toLowerCase();
  const activeSubPanel = document.querySelector('.tab-panel.active .sub-panel.active');
  if (!activeSubPanel) return;
  const sel = [
    '.mentor-card', '.intern-row', '.app-row', '.session-row', '.review-card',
    '.career-dir-card', '.sim-card', '.saved-row', '.announce-card', '.report-card',
    '.badge-dir-card', '.lb-row', '.skill-deep-card', '.log-row', '.cal-event-row', '.deadline-row',
  ].join(',');
  activeSubPanel.querySelectorAll(sel).forEach(item => {
    item.style.display = !query || item.textContent.toLowerCase().includes(query) ? '' : 'none';
  });
}

// ── Toast notifications ───────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

// ── Interactive actions ───────────────────────────────────────────────────
function handleApply(btn, label) {
  if (btn.dataset.applied) { showToast('Already applied!', 'info'); return; }
  btn.dataset.applied = '1';
  btn.textContent = 'Applied ✓';
  btn.style.background = 'rgba(0,212,170,0.15)';
  btn.style.color = '#00D4AA';
  btn.style.cursor = 'default';
  showToast(`Application sent: ${label}`, 'success');
}

function handleBook(btn, name) {
  if (btn.dataset.booked) { showToast('Already booked!', 'info'); return; }
  btn.dataset.booked = '1';
  btn.textContent = 'Booked ✓';
  btn.style.background = 'rgba(0,212,170,0.15)';
  btn.style.color = '#00D4AA';
  btn.style.cursor = 'default';
  showToast(`Session booked with ${name}!`, 'success');
}

function handleWithdraw(btn, label) {
  if (!confirm(`Withdraw application for "${label}"?`)) return;
  const row = btn.closest('.app-row');
  if (row) fadeRemove(row);
  showToast(`Application withdrawn: ${label}`, 'error');
}

function handleRemove(btn) {
  const row = btn.closest('.saved-row, .intern-row, .deadline-row, .announce-card');
  if (row) fadeRemove(row);
}

function fadeRemove(el) {
  el.style.transition = 'opacity 0.25s, transform 0.25s';
  el.style.opacity = '0';
  el.style.transform = 'translateX(16px)';
  setTimeout(() => el.remove(), 250);
}

function handleSimStart(btn, title) {
  btn.textContent = 'Loading…';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = 'Start →';
    btn.disabled = false;
    showToast(`Starting simulation: ${title}`, 'info');
  }, 800);
}

// ── Notification dropdown ─────────────────────────────────────────────────
function toggleNotifications() {
  document.getElementById('notif-panel').classList.toggle('open');
}

// ── Dynamic calendar ──────────────────────────────────────────────────────
function buildCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = now.getDate();

  // sprinkle some demo event days
  const eventColors = {};
  [3, 8, 15].forEach(d => { if (d <= daysInMonth) eventColors[d] = 'rose'; });
  [12, 22].forEach(d => { if (d <= daysInMonth) eventColors[d] = 'sky'; });
  [18, 25].forEach(d => { if (d <= daysInMonth) eventColors[d] = 'mist'; });

  const calGrid = document.querySelector('.cal-grid');
  if (!calGrid) return;

  let html = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
    .map(d => `<div class="cal-header">${d}</div>`).join('');

  for (let i = 0; i < firstDay; i++) {
    html += `<div class="cal-day" style="opacity:.35"></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d === today;
    const evt = eventColors[d];
    const cls = ['cal-day', isToday ? 'today' : '', evt ? 'has-event' : ''].filter(Boolean).join(' ');
    html += `<div class="${cls}"><div class="day-num">${d}</div>${evt ? `<div class="cal-event-dot" style="background:var(--${evt})"></div>` : ''}</div>`;
  }

  calGrid.innerHTML = html;
  const titleEl = calGrid.closest('.section-box')?.querySelector('.section-box-title');
  if (titleEl) titleEl.textContent = `${monthNames[month]} ${year}`;
}

// ── Career Quiz ───────────────────────────────────────────────────────────
const quizData = [
  { q: 'What kind of work energizes you most?', opts: ['Building & creating things', 'Analysing data & finding patterns', 'Leading people & projects', 'Helping & communicating with others'] },
  { q: 'Which environment suits you best?', opts: ['Fast-paced startup or tech company', 'Corporate or financial institution', 'Creative agency or design studio', 'Hospital, school, or public service'] },
  { q: 'What skill do you want to develop most?', opts: ['Coding & technical skills', 'Business strategy & finance', 'Design & visual thinking', 'People management & leadership'] },
  { q: 'How do you prefer to work?', opts: ['Independently on complex problems', 'In small, collaborative teams', 'Managing others & setting direction', 'Directly with clients or customers'] },
  { q: 'What motivates you most in a career?', opts: ['Innovation & building new things', 'Financial reward & stability', 'Creative expression & impact', 'Helping society & making a difference'] },
];
const quizResults = {
  0: { title: 'Technology & Engineering', icon: '💻', desc: "You're drawn to building, problem-solving, and technical challenges. Careers in software, AI, data science, or product management would suit you well." },
  1: { title: 'Business & Finance',       icon: '📊', desc: "You're analytical, strategic, and motivated by results. Consider investment banking, consulting, data analytics, or operations management." },
  2: { title: 'Creative & Design',        icon: '🎨', desc: 'You think visually and love crafting experiences. UX design, branding, content strategy, and creative direction align with your strengths.' },
  3: { title: 'Leadership & People',      icon: '🤝', desc: 'You thrive when working with and through others. HR, management consulting, education, public policy, or social enterprise may be your path.' },
};
let quizAnswers = [];

function initQuiz() {
  quizAnswers = [];
  renderQuiz(0);
}

function renderQuiz(idx) {
  const prog = document.getElementById('quiz-progress');
  const container = document.getElementById('quiz-content');
  if (!container) return;

  if (idx >= quizData.length) {
    const tally = [0, 0, 0, 0];
    quizAnswers.forEach(a => tally[a]++);
    const winner = tally.indexOf(Math.max(...tally));
    const r = quizResults[winner];
    if (prog) prog.style.width = '100%';
    container.innerHTML = `
      <div class="quiz-result">
        <div class="quiz-result-icon">${r.icon}</div>
        <div class="quiz-result-title">${r.title}</div>
        <p class="quiz-result-desc">${r.desc}</p>
        <button class="btn-sm" onclick="initQuiz()">Retake Quiz</button>
        &nbsp;&nbsp;
        <button class="btn-sm outline" onclick="switchSubTab('career',0)">Explore Paths →</button>
      </div>`;
    return;
  }

  const q = quizData[idx];
  if (prog) prog.style.width = `${((idx + 1) / quizData.length) * 100}%`;
  container.innerHTML = `
    <div class="quiz-step">Question ${idx + 1} of ${quizData.length}</div>
    <div class="quiz-q">${q.q}</div>
    <div class="quiz-options">
      ${q.opts.map((o, i) => `<button class="quiz-opt" onclick="answerQuiz(${idx},${i})">${o}</button>`).join('')}
    </div>`;
}

function answerQuiz(qIdx, optIdx) {
  quizAnswers.push(optIdx);
  renderQuiz(qIdx + 1);
}

// ── Init ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  switchSection('home', document.querySelector('.nav-item'));
  buildCalendar();

  document.querySelector('.topbar-search')
    ?.addEventListener('input', e => handleSearch(e.target.value));

  document.addEventListener('click', e => {
    if (!e.target.closest('.notif-wrap')) {
      document.getElementById('notif-panel')?.classList.remove('open');
    }
  });
});
