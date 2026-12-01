(() => {
  const J = window.PD_JOURNEY;
  const Avatar = window.PD_AVATAR;
  const catalog = {
    snow: { name: '雪景色', image: 'home_hero_background.png', cost: 0 },
    garden: { name: '植物の国', image: 'home_hero_garden.jpg', cost: 2 },
    moon: { name: '月と星の国', image: 'home_hero_moon.jpg', cost: 4 }
  };

  const known = (key) => Object.hasOwn(catalog, key);
  const owns = (wallet, key) => key === 'snow' || wallet.purchased.includes(key);
  function clean(saved) {
    const dates = Array.isArray(saved?.dates) ? saved.dates : [];
    const purchased = Array.isArray(saved?.purchased)
      ? [...new Set(saved.purchased.filter(key => typeof key === 'string' && known(key) && key !== 'snow'))]
      : [];
    return {
      dates: [...new Set(dates.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))],
      purchased,
      selected: purchased.includes(saved?.selected) ? saved.selected : 'snow'
    };
  }
  function sync(profile) {
    const earned = Object.entries(profile.journey).filter(([, day]) => J.hasSeal(day)).map(([date]) => date);
    profile.cover.dates = [...new Set([...profile.cover.dates, ...earned])];
  }
  const balance = (wallet) => Math.max(0, wallet.dates.length - wallet.purchased.reduce((sum, key) => sum + catalog[key].cost, 0));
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
          <span>${option.name}</span><small>${id === wallet.selected ? '使用中' : owns(wallet, id) ? '交換ずみ' : `${option.cost}コイン`}</small>
        </button>`).join('')}
      </div>
      <p class="background-note">好きな教科を合計5分で、1日1コイン。</p>
      <div class="acts"><button class="tool" data-close>もどる</button><button class="go" data-background-apply ${active || (!owned && !enough) ? 'disabled' : ''}>${action}</button></div>
    </div>`;
  }
  window.PD_COVER_BACKGROUNDS = { clean, sync, balance, select, known, art, picker };
})();
