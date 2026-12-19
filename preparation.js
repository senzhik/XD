const examSessions = {
  Astana: ['2027-02-07', '2027-02-28'],
  Kostanay: ['2027-02-07'], Aktau: ['2027-02-07'],
  Kokshetau: ['2027-02-07'], Oskemen: ['2027-02-07'],
  Almaty: ['2027-02-14', '2027-02-21'], Shymkent: ['2027-02-14'],
  Kyzylorda: ['2027-02-14'], Taraz: ['2027-02-14'], Turkestan: ['2027-02-14'],
  Atyrau: ['2027-02-21'], Karagandy: ['2027-02-21'], Oral: ['2027-02-21'],
  Pavlodar: ['2027-02-28'], Semey: ['2027-02-28'], Aktobe: ['2027-02-28']
};
const defaultDeadline = '2027-02-01T00:00:00+05:00';
function readPreparation(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
let examSettings = readPreparation('clarity-exam', null);
function validExam(value) {
  return value && Object.hasOwn(examSessions, value.city) &&
    examSessions[value.city].includes(value.date) &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.time);
}
if (!validExam(examSettings)) examSettings = null;
let januaryPlan = readPreparation('clarity-january-2027', {});
if (!januaryPlan || typeof januaryPlan !== 'object' || Array.isArray(januaryPlan)) januaryPlan = {};
if (!Number.isInteger(januaryPlan.start) || januaryPlan.start < 1 || januaryPlan.start > 31) januaryPlan.start = 1;
if (!Array.isArray(januaryPlan.completed)) januaryPlan.completed = [];
januaryPlan.completed = [...new Set(januaryPlan.completed.filter(day => Number.isInteger(day) && day >= 1 && day <= 31))];
function savePreparation(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
function examTarget() {
  return Date.parse(examSettings ? `${examSettings.date}T${examSettings.time}:00+05:00` : defaultDeadline);
}
function displayDate(date) {
  return new Date(`${date}T00:00:00+05:00`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Almaty'
  });
}
function examLabel() {
  return examSettings
    ? `${examSettings.city} · ${displayDate(examSettings.date)} · ${examSettings.time} (UTC+5)`
    : 'Preparation target · 1 February 2027 · 00:00 (UTC+5)';
}
function examDialog() {
  return `<dialog id="exam-dialog" aria-labelledby="exam-title">
    <form id="exam-form">
      <div class="row"><h2 id="exam-title">Set my exam</h2><button type="button" class="secondary" data-close-exam aria-label="Close exam settings">✕</button></div>
      <p>Choose your session and enter the start time from your exam invitation. All cities use Kazakhstan time (UTC+5).</p>
      <label for="exam-city">City</label>
      <select id="exam-city" name="city">${Object.keys(examSessions).sort().map(city => `<option${city === examSettings?.city ? ' selected' : ''}>${city}</option>`).join('')}</select>
      <label for="exam-date">Exam date</label><select id="exam-date" name="date"></select>
      <label for="exam-time">Start time (UTC+5)</label><input id="exam-time" name="time" type="time" required value="${examSettings?.time ?? ''}">
      <p class="muted">Session dates follow the NUET 2027 dates and cities notice. Confirm your session with your invitation.</p>
      <div class="actions"><button type="submit">Save exam</button><button type="button" class="secondary" data-default-exam>Use 1 February target</button></div>
      <p id="exam-message" role="status"></p>
    </form>
  </dialog>`;
}
const januaryWeeks = [
  ['1–7 January', 'Find your starting point', 'Take a diagnostic, learn the core concepts and practise the basics.'],
  ['8–14 January', 'Build your weaker skills', 'Work through the remaining topics and revisit your incorrect answers.'],
  ['15–21 January', 'Practise with a timer', 'Use short timed sets, then explain and review every mistake.'],
  ['22–31 January', 'Mock, review, repeat', 'Alternate practice papers with focused revision and a lighter final day.']
];
function januarySessions() {
  const lessonSession = (topic, timed = false) => ({
    title: topic.name,
    detail: timed ? 'Spend 15 minutes on the topic handout or exercise, then 20 minutes checking your reasoning and revisiting errors.' : 'Read the theory and worked example, answer the exercise, then spend 15 minutes on the topic handout or your own reasoning notes.',
    href: `#topic/${topic.id}`, action: timed ? 'Start timed practice' : 'Open lesson', minutes: '35 min'
  });
  const review = {
    title: 'Review your weaker topics',
    detail: 'Open My Progress, choose a topic marked Needs revision and retry it. Write down why the correct answer follows.',
    href: '#progress', action: 'Choose a topic to review', minutes: '30 min'
  };
  const paper = number => ({
    title: `CTPS Mock ${number} · Timed practice`,
    detail: 'Work on the question paper for 30 minutes, then spend 15 minutes reviewing the attempted questions. Record any unfinished questions for your next session.',
    href: resourceFiles.mocks.find(([label]) => label === `Mock ${number} · Question paper`)[1],
    action: 'Open question paper', minutes: '45 min', external: true
  });
  return [
    { title: 'Find your starting point', detail: 'Take the 7-minute introductory mock, review the explanations and write down two topics to work on.', href: '#mocks', action: 'Take the diagnostic', minutes: '30 min' },
    ...allTopics.slice(0, 6).map(topic => lessonSession(topic)),
    ...allTopics.slice(6).map(topic => lessonSession(topic)),
    ...allTopics.slice(0, 6).map(topic => lessonSession(topic, true)),
    review, paper(1), review, paper(2), review, paper(3), review, paper(4), review, paper(5),
    { title: 'Your final January review', detail: 'Revisit your reasoning notes, retry two difficult questions and check your exam date, start time and travel arrangements.', href: '#progress', action: 'Open your progress', minutes: '30 min' }
  ];
}
function januaryMarkup() {
  const sessions = januarySessions();
  const remaining = sessions.map((_, i) => i + 1).filter(day => day >= januaryPlan.start);
  const next = remaining.find(day => !januaryPlan.completed.includes(day));
  const day = next ?? 31;
  const session = sessions[day - 1];
  const count = remaining.filter(day => januaryPlan.completed.includes(day)).length;
  const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  const januaryNow = today.startsWith('2027-01');
  return `<section class="january-plan" aria-labelledby="january-title">
    <div class="section-heading"><div><span class="eyebrow">YOUR JANUARY PLAN · 2027</span><h2 id="january-title">A little practice, every day.</h2></div><span class="muted">30–45 minutes per session</span></div>
    <div class="plan-layout"><div class="today-session">
      <span class="pill">${next ? `${januaryNow ? 'Today’s session' : 'Next session'} · ${day} January` : 'January plan completed'}</span>
      <h3>${next ? session.title : 'You made time for clearer thinking.'}</h3>
      <p>${next ? session.detail : 'Keep revisiting your weaker topics as your exam approaches.'}</p>
      ${next ? `<div class="actions"><a class="button" href="${session.href}"${session.external ? ' target="_blank" rel="noopener"' : ''}>${session.action} ↗</a><button class="secondary" data-complete-session="${day}">Mark session complete</button></div><p class="muted">${session.minutes} · Mark complete after practice and review.</p>` : '<a class="button" href="#progress">Review your progress →</a>'}
    </div><div class="plan-summary">
      <label for="january-start">Start my plan on</label><select id="january-start">${Array.from({length: 31}, (_, i) => `<option value="${i + 1}"${i + 1 === januaryPlan.start ? ' selected' : ''}>${i + 1} January</option>`).join('')}</select>
      <p>Starting later? Begin with the session for that date and continue at your own pace.</p>
      <strong>${count} / ${remaining.length} sessions completed</strong><progress value="${count}" max="${remaining.length}" aria-label="January sessions completed"></progress>
      ${januaryPlan.completed.length ? '<button class="text-button" data-undo-session>Undo last completion</button>' : ''}
      <p id="plan-message" class="muted" role="status">Saved in this browser.</p>
    </div></div>
    <div class="week-grid">${januaryWeeks.map(([dates, title, detail]) => `<div class="week-card"><span class="eyebrow">${dates}</span><h3>${title}</h3><p>${detail}</p></div>`).join('')}</div>
  </section>`;
}
function refreshExamDisplay() {
  document.querySelectorAll('[data-exam-label]').forEach(el => el.textContent = examLabel());
  document.querySelectorAll('[data-countdown]').forEach(el => el.textContent = countdownText());
  document.querySelectorAll('[data-open-exam]').forEach(el => el.textContent = examSettings ? 'Edit my exam' : 'Set my exam');
}
function setExamDates(city, selected) {
  const field = document.querySelector('#exam-date');
  field.innerHTML = examSessions[city].map(date => `<option value="${date}"${date === selected ? ' selected' : ''}>${displayDate(date)}</option>`).join('');
}
document.addEventListener('click', event => {
  if (event.target.closest('[data-open-exam]')) {
    document.querySelector('#exam-dialog')?.remove();
    document.body.insertAdjacentHTML('beforeend', examDialog());
    setExamDates(document.querySelector('#exam-city').value, examSettings?.date);
    document.querySelector('#exam-dialog').showModal();
  }
  if (event.target.closest('[data-close-exam]')) document.querySelector('#exam-dialog').close();
  if (event.target.closest('[data-default-exam]')) {
    examSettings = null;
    const stored = savePreparation('clarity-exam', null);
    refreshExamDisplay();
    if (stored) document.querySelector('#exam-dialog').close();
    else document.querySelector('#exam-message').textContent = 'Target updated for this visit. Browser storage is unavailable.';
  }
  const complete = event.target.closest('[data-complete-session]');
  if (complete || event.target.closest('[data-undo-session]')) {
    if (complete) januaryPlan.completed.push(Number(complete.dataset.completeSession));
    else januaryPlan.completed.pop();
    const stored = savePreparation('clarity-january-2027', januaryPlan);
    home();
    document.querySelector('#plan-message').textContent = stored ? 'Plan updated and saved.' : 'Plan updated for this visit. Browser storage is unavailable.';
  }
});
document.addEventListener('change', event => {
  if (event.target.id === 'exam-city') setExamDates(event.target.value);
  if (event.target.id === 'january-start') {
    januaryPlan.start = Number(event.target.value);
    const stored = savePreparation('clarity-january-2027', januaryPlan);
    home();
    if (!stored) document.querySelector('#plan-message').textContent = 'Plan updated for this visit. Browser storage is unavailable.';
  }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'exam-form') return;
  event.preventDefault();
  const fields = new FormData(event.target);
  const value = Object.fromEntries(fields);
  if (!validExam(value)) return;
  examSettings = value;
  const stored = savePreparation('clarity-exam', value);
  refreshExamDisplay();
  if (stored) document.querySelector('#exam-dialog').close();
  else document.querySelector('#exam-message').textContent = 'Exam updated for this visit. Browser storage is unavailable.';
});
