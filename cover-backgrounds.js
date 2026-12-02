(() => {
  const J = window.PD_JOURNEY;
  const Avatar = window.PD_AVATAR;
  const catalog = {
    snow: { name: '雪景色', image: 'home_hero_background.png', cost: 0 },
    garden: { name: '植物の国', image: 'home_hero_garden.jpg', cost: 2, stars: 50 },
    moon: { name: '月と星の国', image: 'home_hero_moon.jpg', cost: 4, stars: 100 },
    observatory: { name: '星空の観測所', image: 'home_hero_observatory.jpg', cost: 3, stars: 150 },
    castle_town: { name: '城下町', image: 'home_hero_castle_town.jpg', cost: 3, stars: 200 },
    autumn_trail: { name: '紅葉の山道', image: 'home_hero_autumn_trail.jpg', cost: 4, stars: 250 },
    cherry_walk: { name: '桜の並木', image: 'home_hero_cherry_walk.jpg', cost: 4, stars: 300 },
    summer_festival: { name: '夏まつりの夜', image: 'home_hero_summer_festival.jpg', cost: 5, stars: 400 },
    undersea: { name: '深海のさんぽ', image: 'home_hero_undersea.jpg', cost: 5, stars: 400 },
    rice_terraces: { name: '棚田の里', image: 'home_hero_rice_terraces.jpg', cost: 4, stars: 250 },
    rainbow_path: { name: '雨あがりの虹', image: 'home_hero_rainbow_path.jpg', cost: 4, stars: 300 }
  };

  const known = (key) => Object.hasOwn(catalog, key);
  const ticketCost = 2;
  const starFree = (wallet, key) => !!catalog[key].stars && wallet.stars >= catalog[key].stars;
  const owns = (wallet, key) => key === 'snow' || wallet.purchased.includes(key) || starFree(wallet, key);
  const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  function clean(saved) {
    const dates = Array.isArray(saved?.dates) ? saved.dates : [];
    const purchased = Array.isArray(saved?.purchased)
      ? [...new Set(saved.purchased.filter(key => typeof key === 'string' && known(key) && key !== 'snow'))]
      : [];
    return {
      dates: [...new Set(dates.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))],
      purchased,
      selected: purchased.includes(saved?.selected) || (known(saved?.selected) && starFree({ stars: count(saved?.stars) }, saved.selected)) ? saved.selected : 'snow',
      earned: count(saved?.earned),
      bonus: count(saved?.bonus),
      welcomed: typeof saved?.welcomed === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.welcomed) ? saved.welcomed : '',
      stars: count(saved?.stars),
      tickets: count(saved?.tickets),
      used: Array.isArray(saved?.used) ? [...new Set(saved.used.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))] : []
    };
  }
  function sync(profile) {
    const earned = Object.entries(profile.journey).filter(([, day]) => J.hasSeal(day)).map(([date]) => date);
    profile.cover.dates = [...new Set([...profile.cover.dates, ...earned])];
    // コインは増える一方（以前の「シール日数」より少なくならない）
    profile.cover.earned = Math.max(profile.cover.earned, profile.cover.dates.length, J.coinsEarned(profile));
    profile.cover.stars = Math.max(profile.cover.stars, profile.stars || 0);
  }
  const spent = (wallet) => wallet.purchased.reduce((sum, key) => sum + (starFree(wallet, key) ? 0 : catalog[key].cost), 0) + wallet.tickets * ticketCost;
  const balance = (wallet) => Math.max(0, wallet.earned + wallet.bonus - spent(wallet));
  const ticketsLeft = (wallet) => Math.max(0, wallet.tickets - wallet.used.length);
  // 3日以上あいて戻ってきた日に、おかえりボーナスをコイン1枚（その日1回だけ）
  function welcomeBack(profile, key, previousDay) {
    const wallet = profile.cover;
    if (!previousDay || wallet.welcomed === key) return false;
    if ((J.dateOf(key) - J.dateOf(previousDay)) / 86400000 < 3) return false;
    wallet.bonus++;
    wallet.welcomed = key;
    return true;
  }
  function buyTicket(wallet) {
    if (balance(wallet) < ticketCost || ticketsLeft(wallet) >= 3) return false;
    wallet.tickets++;
    return true;
  }
  function useTickets(wallet, days) {
    if (!days.length || ticketsLeft(wallet) < days.length) return false;
    wallet.used.push(...days);
    return true;
  }
  function streakRow(profile, key) {
    const wallet = profile.cover;
    const n = J.streak(profile, key);
    const left = ticketsLeft(wallet);
    const can = balance(wallet) >= ticketCost && left < 3;
    return `<div class="streak-row"><strong>🔥 れんぞく ${n}日</strong><span><img class="omamori-icon" src="img/omamori_ticket.png" alt="" width="64" height="64"> おまもり ${left}まい</span>
      <button class="tool" data-ticket-buy ${can ? '' : 'disabled'}>${ticketCost}コインで交換</button></div>
      <p class="streak-note">1日休んでも、おまもりが自動でつないでくれるよ（最大2日・3まいまで）</p>`;
  }
  function select(wallet, key) {
    if (!known(key)) return false;
    if (!owns(wallet, key)) {
      if (balance(wallet) < catalog[key].cost) return false;
      wallet.purchased.push(key);
    }
    wallet.selected = key;
    return true;
  }

  function art(key, avatar, preview = false) {
    const snow = key === 'snow';
    return `<div class="hero-art cover-${key}"${preview ? ' aria-hidden="true"' : ''}>
      <img class="hero-backdrop" src="img/${catalog[key].image}" alt="${snow && !preview ? 'たびするドリル' : ''}" width="358" height="338" decoding="async">
      ${snow ? '' : '<div class="cover-lettering">たびする<br>ドリル</div>'}
      ${Avatar.portrait(avatar, '', 'portrait-cover')}
    </div>`;
  }

  function picker(profile, key) {
    const { cover: wallet, avatar } = profile;
    const item = catalog[key];
    const coins = balance(wallet);
    const owned = owns(wallet, key);
    const active = wallet.selected === key;
    const enough = coins >= item.cost;
    const action = active ? 'いまの背景' : owned ? 'この背景にする' : enough ? `${item.cost}コインで交換して使う` : `あと${item.cost - coins}コイン`;
    return `<div class="background-picker">
      <div class="background-heading"><h2 id="background-title">表紙の背景</h2><strong><i class="travel-coin" aria-hidden="true"></i>${coins}コイン</strong></div>
      ${art(key, avatar, true)}
      <div class="background-options" role="group" aria-label="背景をえらぶ">
        ${Object.entries(catalog).map(([id, option]) => `<button data-background-option="${id}" aria-pressed="${id === key}">
          <img src="img/${option.image}" alt="" width="358" height="338">
          <span>${option.name}</span><small>${id === wallet.selected ? '使用中' : owns(wallet, id) ? '交換ずみ' : option.stars ? `${option.cost}コイン / ★${option.stars}` : `${option.cost}コイン`}</small>
        </button>`).join('')}
      </div>
      <p class="background-note">コインは、5分とく・正解10問ごと・復習・クエスト全達成で（1日3枚まで）。背景に書いてある数の★を集めると、コインなしで ひらくよ。</p>
      <div class="acts"><button class="tool" data-close>もどる</button><button class="go" data-background-apply ${active || (!owned && !enough) ? 'disabled' : ''}>${action}</button></div>
    </div>`;
  }
  window.PD_COVER_BACKGROUNDS = { clean, sync, balance, select, known, art, picker, buyTicket, welcomeBack, useTickets, ticketsLeft, streakRow };
})();
