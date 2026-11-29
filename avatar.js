// 埴輪のきせかえ。旅のおみやげとマフラーは別々に記録する。
(() => {
  const looks = {
    plain: { name: 'いつもの埴輪', image: 'avatar_plain', place: 'はじまりの姿' },
    sprout: { name: 'ふたばのぼうし', image: 'avatar_sprout', place: '植物の国', how: '植物の問題に1問正解する' },
    heian: { name: '十二単', image: 'avatar_heian', place: '平安の都', how: '「国風文化」をクリアする', junior: '「律令国家と貴族」をクリアする' }
  };
  const scarves = { none: 'なし', red: 'あか', green: 'みどり' };
  // 出題の並びや文面の変更で、別の問題が報酬対象になるのを防ぐ。
  const plantQuestions = new Set(['sci-0-1', 'sci-0-7', 'sci-1-5', 'sci-2-1', 'j-sci-0-2', 'j-sci-1-4', 'j-sci-2-10']);
  const heianUnits = new Set(['heian2', 'j-kodai2']);
  const owns = (avatar, key) => key === 'plain' || avatar.earned.includes(key);
  const knownLook = (key) => Object.hasOwn(looks, key);
  const knownScarf = (key) => Object.hasOwn(scarves, key);

  function clean(saved, units) {
    const source = saved && typeof saved === 'object' ? saved : {};
    const earned = Object.keys(looks).filter((key) => key !== 'plain' && (
      (Array.isArray(source.earned) && source.earned.includes(key)) ||
      (key === 'heian' && [...heianUnits].some((id) => units?.[id]?.pass === true))
    ));
    return {
      earned,
      outfit: earned.includes(source.outfit) ? source.outfit : 'plain',
      scarf: knownScarf(source.scarf) ? source.scarf : 'none'
    };
  }

  function unlock(avatar, key) {
    if (owns(avatar, key)) return '';
    avatar.earned.push(key);
    return key;
  }
  const correct = (avatar, questionId) => plantQuestions.has(questionId) ? unlock(avatar, 'sprout') : '';
  const passed = (avatar, unitId) => heianUnits.has(unitId) ? unlock(avatar, 'heian') : '';

  function portrait(avatar, color = '', size = '') {
    const { outfit, scarf } = avatar;
    const style = color ? ` style="--avatar-bg:${color}"` : '';
    return `<span class="haniwa-portrait ${size} outfit-${outfit}"${style}><img src="img/${looks[outfit].image}.png" alt="" width="360" height="360">${scarf === 'none' ? '' : `<span class="haniwa-scarf scarf-${scarf}" aria-hidden="true"></span>`}</span>`;
  }

  function picker(profile, draft) {
    const { outfit, scarf } = draft;
    const look = looks[outfit];
    const owned = owns(profile.avatar, outfit);
    const requirement = profile.grade === 'j' && look.junior ? look.junior : look.how;
    return `<div class="outfit-picker">
      <h2 id="outfit-title">埴輪のきせかえ</h2>
      <div class="outfit-preview">${portrait(draft, '', 'portrait-large')}</div>
      <p class="outfit-selected" aria-live="polite"><strong>${look.name}</strong><small>${look.place}${owned ? '' : ` ・ ${requirement}ともらえるよ`}</small></p>
      <div class="outfit-options" role="group" aria-label="旅のおみやげ">
        ${Object.entries(looks).map(([key, item]) => `<button data-try-outfit="${key}" aria-pressed="${outfit === key}">
          ${portrait({ outfit: key, scarf: 'none' }, '', 'portrait-option')}<span>${item.name}</span><small>${owns(profile.avatar, key) ? 'えらべる' : 'ためし着'}</small></button>`).join('')}
      </div>
      <div class="outfit-scarves" role="group" aria-label="マフラー">
        <strong>マフラー</strong>${Object.entries(scarves).map(([key, name]) => `<button class="tool" data-try-scarf="${key}" aria-pressed="${scarf === key}">${name}</button>`).join('')}
      </div>
      <div class="acts outfit-actions"><button class="tool" data-close>もどる</button><button class="go" data-apply-outfit ${owned ? '' : 'disabled'}>このすがたにする</button></div>
    </div>`;
  }

  window.PD_AVATAR = { looks, clean, correct, passed, portrait, picker, owns, knownLook, knownScarf };
})();
