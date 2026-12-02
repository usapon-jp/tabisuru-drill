// たびの手帳。学習の記録と一緒に、プロフィールごとに保存する。
(() => {
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const monthKey = (d) => dayKey(d).slice(0, 7);
  const dayName = (key) => {
    const [, month, date] = key.split('-');
    return `${Number(month)}月${Number(date)}日`;
  };
  const empty = { visits: 0, rounds: 0, studyMs: 0, answered: 0, correct: 0, science: 0, perfect: 0, review: 0, sci: 0, math: 0, lang: 0 };
  const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  function clean(value) {
    return Object.fromEntries(Object.entries(value || {}).filter(([key, day]) => (
      /^\d{4}-\d{2}-\d{2}$/.test(key) && day && typeof day === 'object'
    )).map(([key, day]) => [
      key, Object.fromEntries(Object.keys(empty).map((field) => [field, count(day[field])]))
    ]));
  }
  function visit(profile, key) {
    const day = profile.journey[key] ||= { ...empty };
    if (day.visits) return false;
    day.visits = 1;
    return true;
  }

  const studyGoal = 5 * 60000;
  const hasSeal = (day = empty) => day.studyMs >= studyGoal;
  const variations = [
    [['answered', 3, '3問とく'], ['rounds', 1, 'ドリルを1回さいごまで']],
    [['answered', 5, '5問とく'], ['correct', 2, '2問せいかいする']],
    [['correct', 1, '1問せいかいする'], ['rounds', 1, 'ドリルを1回さいごまで']],
    [['answered', 4, '4問とく'], ['correct', 2, '2問せいかいする']],
    [['answered', 3, '3問とく'], ['correct', 3, '3問せいかいする']],
    [['answered', 5, '5問とく'], ['rounds', 1, 'ドリルを1回さいごまで']],
    [['correct', 2, '2問せいかいする'], ['perfect', 1, 'ノーミスで1回クリア']]
  ];
  function quests(key, day = empty) {
    const [year, month, date] = key.split('-').map(Number);
    const weekday = new Date(year, month - 1, date).getDay();
    const choices = variations[weekday].map(([field, goal, name]) => ({
      name, goal, progress: Math.min(goal, day[field])
    }));
    return [{ name: '好きな教科を合計5分', goal: 5, progress: Math.min(5, Math.floor(day.studyMs / 60000)), unit: '分' }, ...choices];
  }
  const done = (row) => row.progress === row.goal;
  function tally(profile) {
    const days = Object.entries(profile.journey);
    const total = (id) => days.reduce((sum, [, day]) => sum + day[id], 0);
    const legacyHistory = Object.values(profile.unit).filter((unit) => unit?.pass).length;
    const courseHistory = window.PD_CURRICULUM?.historyUnitsPassed(profile.course, profile.grade) || 0;
    return [
      ['🥾', 'たびの一歩', 'ドリルを1回さいごまで', total('rounds'), 1, 'first-round'],
      ['🔍', '理科のたんけん家', '理科を3回さいごまで', total('science'), 3, 'science'],
      ['📜', '歴史の案内人', '歴史の単元を2つクリア', Math.max(legacyHistory, courseHistory), 2, 'history'],
      ['⭐', '星あつめ名人', '星を30こ集める', count(profile.stars), 30, 'stars'],
      ['🎖️', 'ぜんぶせいかい', '全問せいかいを1回', total('perfect'), 1, 'perfect'],
      ['🍀', 'たびの手帳', 'おとずれた日が7日', days.filter(([, day]) => day.visits).length, 7, 'visits'],
      ['🚩', 'クエストたんけん隊', '3つのクエストを達成した日が3日', days.filter(([key, day]) => quests(key, day).every(done)).length, 3, 'quests']
    ];
  }

  // 1日のコイン：5分シール1 + 正解10問ごと1 + 復習1回 + クエスト全達成1（1日3枚まで）
  const dayCoins = (key, day) => Math.min(3, (hasSeal(day) ? 1 : 0) + Math.floor(day.correct / 10) + (day.review > 0 ? 1 : 0) + (quests(key, day).every(done) ? 1 : 0));
  const coinsEarned = (profile) => Object.entries(profile.journey).reduce((sum, [key, day]) => sum + dayCoins(key, day), 0);
  const lastVisitBefore = (profile, key) => Object.entries(profile.journey).filter(([day, d]) => day < key && d.visits).map(([day]) => day).sort().pop() || '';
  const active = (day) => !!day && day.answered > 0;
  const dateOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
  const back = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() - n); return dayKey(d); };
  // 連続記録：ドリルを1問でも解いた日（おまもりチケットで埋めた日も続きとして数える）
  function streak(profile, key) {
    const used = profile.cover?.used || [];
    const ok = (day) => active(profile.journey[day]) || used.includes(day);
    let n = 0, day = ok(key) ? key : back(key, 1);
    while (ok(day)) { if (active(profile.journey[day])) n++; day = back(day, 1); }
    return n;
  }
  // 昨日までに休んだ日（最大2日）。前に続きがあるときだけ返す。
  function missedDays(profile, key) {
    const used = profile.cover?.used || [];
    const ok = (day) => active(profile.journey[day]) || used.includes(day);
    if (ok(key)) return [];
    const list = [];
    let day = back(key, 1);
    while (!ok(day) && list.length < 3) { list.push(day); day = back(day, 1); }
    return ok(day) && list.length <= 2 ? list : [];
  }
  const earned = (profile) => tally(profile).filter((item) => item[3] >= item[4]).map((item) => item[1]);
  function trophy(profile, id) {
    const [, , , progress, goal] = tally(profile).find((item) => item[5] === id);
    return { progress, goal, earned: progress >= goal };
  }
  const earnedStudySeal = (profile) => Object.values(profile.journey).some(hasSeal);
  const studyMinutes = (profile, key) => Math.min(5, Math.floor((profile.journey[key]?.studyMs || 0) / 60000));
  function study(profile, start, now) {
    const end = Math.min(now, start + 60000);
    if (end <= start) return false;
    const key = dayKey(new Date(start));
    const nextDay = new Date(start);
    nextDay.setHours(24, 0, 0, 0);
    visit(profile, key);
    profile.journey[key].studyMs += Math.min(end, nextDay.getTime()) - start;
    if (end > nextDay.getTime()) {
      const nextKey = dayKey(nextDay);
      visit(profile, nextKey);
      profile.journey[nextKey].studyMs += end - nextDay.getTime();
    }
    return true;
  }
  // 教科ごとの正解数は 理科(sci)・算数(math)・国語(lang) だけ数える
  function answer(profile, key, correct, subject) {
    visit(profile, key);
    const day = profile.journey[key];
    day.answered++;
    if (correct) { day.correct++; if (['sci', 'math', 'lang'].includes(subject)) day[subject]++; }
  }
  const subjectCorrect = (profile, subject) => Object.values(profile.journey).reduce((sum, day) => sum + day[subject], 0);
  const sciCorrect = (profile) => subjectCorrect(profile, 'sci');
  function record(profile, key, run) {
    visit(profile, key);
    const day = profile.journey[key];
    day.rounds++;
    if (run.s === 'sci') day.science++;
    if (run.mode === 'review' || run.course?.review) day.review++;
    if (run.ok === run.items.length) day.perfect++;
  }

  function home(profile, key, collection, coins, extra = '') {
    const rows = quests(key, profile.journey[key]);
    const count = rows.filter(done).length;
    return `<section class="journey-card daily-card" aria-labelledby="daily-title">
      <div class="journey-head"><h2 id="daily-title">きょうのクエスト</h2><span>${count}/${rows.length} 達成</span></div>
      <ul class="quest-list">${rows.map((row) => `<li class="${done(row) ? 'quest-done' : ''}"><span aria-hidden="true">${done(row) ? '✓' : '○'}</span><span>${row.name}</span><strong>${row.progress}/${row.goal}${row.unit || ''}</strong></li>`).join('')}</ul>
      <p class="daily-note">${hasSeal(profile.journey[key]) ? '★ クエストシールとコイン1枚をもらったよ！' : '好きな教科を5分とくと ★ シールとコイン'}</p>
      ${extra}
      <div class="journey-links">
        <button data-journey="calendar"><span aria-hidden="true">🍃</span>たびの手帳</button>
        <button data-journey="trophies"><span aria-hidden="true">🏆</span>トロフィー</button>
        <button data-collection-open><span aria-hidden="true">🎁</span>おみやげ <small>${collection.owned}/${collection.total}</small></button>
      </div>
      <button class="background-link" data-background-open><span>🖼 表紙の背景</span><strong><i class="travel-coin" aria-hidden="true"></i><span data-background-balance>${coins}</span>コイン</strong></button>
    </section>`;
  }

  function calendar(profile, key, month, selected) {
    const [year, m] = month.split('-').map(Number);
    const first = new Date(year, m - 1, 1);
    const days = new Date(year, m, 0).getDate();
    const logged = Object.values(profile.journey).filter((day) => day.visits).length;
    const current = profile.journey[selected] || empty;
    const cells = Array(first.getDay()).fill('<span></span>');
    for (let i = 1; i <= days; i++) {
      const date = `${month}-${pad(i)}`;
      const day = profile.journey[date] || empty;
      const quest = hasSeal(day);
      const status = (profile.cover?.used || []).includes(date) ? 'おまもりでつないだ日' : quest ? '5分のシールを獲得' : day.answered ? 'ドリルをといた日' : day.visits ? 'おとずれた日' : '';
      cells.push(`<button data-journey-day="${date}" aria-label="${dayName(date)}${status ? ' ' + status : ''}" aria-pressed="${date === selected}" ${date > key ? 'disabled' : ''}>${i}<small aria-hidden="true">${(profile.cover?.used || []).includes(date) ? '<img class="omamori-icon" src="img/omamori_ticket.png" alt="" width="64" height="64">' : quest ? '★' : day.answered ? '✿' : day.visits ? '🍃' : ''}</small></button>`);
    }
    return `<div class="journey-card calendar">
      <div class="journey-head">
        <button class="tool" data-journey-month="-1" aria-label="前の月">‹</button>
        <h2>${year}年${m}月</h2>
        <button class="tool" data-journey-month="1" aria-label="次の月" ${month >= key.slice(0, 7) ? 'disabled' : ''}>›</button>
      </div>
      <p class="calendar-login">🍃 ${profile.journey[key]?.visits ? 'きょうのシールをもらったよ！' : 'おとずれた日にシールを1まい'} <strong>${logged}まい</strong></p>
      <div class="calendar-grid">${[...'日月火水木金土'].map((name) => `<span>${name}</span>`).join('')}${cells.join('')}</div>
      <p class="calendar-legend">🍃 おとずれた日　✿ ドリル　★ 5分のシール　<img class="omamori-icon" src="img/omamori_ticket.png" alt="" width="64" height="64"> おまもり</p>
      <div class="calendar-day" aria-live="polite"><strong>${dayName(selected)}</strong><span>${current.answered}問 といた ・ ${current.correct}問 せいかい ・ ${Math.floor(current.studyMs / 60000)}分</span></div>
    </div>`;
  }

  function trophies(profile, souvenirLinks) {
    const list = tally(profile);
    return `<section class="journey-card trophy-card">
      <div class="journey-head"><h2>トロフィー</h2><span>${list.filter((item) => item[3] >= item[4]).length}/${list.length}</span></div>
      <ul class="trophy-list">${list.map(([icon, name, condition, progress, goal, id]) => {
        const link = souvenirLinks[id];
        return `<li class="${progress >= goal ? 'earned' : ''}">
          <span class="trophy-icon" aria-hidden="true">${progress >= goal ? icon : '◇'}</span>
          <div><strong>${name}</strong><small>${condition}</small>
          ${link ? `<button class="link trophy-souvenir" data-outfit-open="${link.key}">🎁 ${link.name}</button>` : ''}</div>
          <span>${progress >= goal ? '達成' : `${progress}/${goal}`}</span>
        </li>`;
      }).join('')}</ul>
    </section>`;
  }

  window.PD_JOURNEY = { clean, dayKey, monthKey, visit, study, answer, record, hasSeal, dateOf, lastVisitBefore, dayCoins, coinsEarned, streak, missedDays, sciCorrect, subjectCorrect, earned, earnedStudySeal, studyMinutes, trophy, home, calendar, trophies };
})();
