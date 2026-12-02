// 埴輪のきせかえ。旅のおみやげとマフラーは別々に記録する。
(() => {
  const J = window.PD_JOURNEY;
  const looks = {
    plain: { name: 'いつもの埴輪', image: 'avatar_plain', place: 'はじまりの姿' },
    sprout: { name: 'ふたばのぼうし', image: 'avatar_sprout', place: '植物の国', how: '理科の問題に10問正解する', correct: ['sci', 10] },
    heian: { name: '十二単', image: 'avatar_heian', place: '平安の都', how: '「かな文字と宮廷の文学」の駅か「国風文化」をクリアする', junior: '「律令国家と貴族」をクリアする' },
    star: { name: '星あかりのぼうし', image: 'avatar_star', place: '5分クエスト', how: '好きな教科を5分といて、クエストシールを1枚集める' },
    traveler: { name: '旅びとの笠', image: 'avatar_traveler', place: 'たびの手帳', how: 'トロフィー「たびの手帳」をもらう', trophy: 'visits', count: ['おとずれた日', '日'] },
    lab_coat: { name: '理科の白衣', image: 'avatar_lab_coat', place: '理科の実験室', how: '理科の問題に30問正解する', correct: ['sci', 30] },
    abacus_hat: { name: 'そろばん帽', image: 'avatar_abacus_hat', place: '算数の国', how: '算数の問題に20問正解する', correct: ['math', 20] },
    brush_scroll: { name: '筆と巻物', image: 'avatar_brush_scroll', place: '国語の国', how: '国語の問題に20問正解する', correct: ['lang', 20] },
    festival_happi: { name: 'お祭りのはっぴ', image: 'avatar_festival_happi', place: '夏まつり', how: 'トロフィー「クエストたんけん隊」をもらう', trophy: 'quests', count: ['クエストを全部達成した日', '日'] },
    archaeologist: { name: '発掘探検服', image: 'avatar_archaeologist', place: '発掘の旅', how: 'トロフィー「歴史の案内人」をもらう', trophy: 'history', count: ['クリアした歴史の単元', 'つ'] },
    raincoat: { name: '雨がっぱ', image: 'avatar_raincoat', place: '雨あがりの道', how: 'おまもりで、休んだ日の連続記録をつなぐ', rescue: 1 }
  };
  const scarves = { none: 'なし', red: 'あか', green: 'みどり' };
  const registrationScarf = 'red';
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
  // 問題idに依存せず、教科ごとの正解数で解放する（sync で判定）。
  const correct = () => '';
  const passed = (avatar, unitId) => heianUnits.has(unitId) ? unlock(avatar, 'heian') : '';
  const souvenirs = Object.entries(looks).filter(([key]) => key !== 'plain');
  const collection = (avatar) => ({ owned: avatar.earned.length, total: souvenirs.length });
  const rescued = (profile) => (profile.cover?.used || []).length;
  function sync(profile) {
    const unlocked = [];
    if (!owns(profile.avatar, 'star') && J.earnedStudySeal(profile)) unlocked.push(unlock(profile.avatar, 'star'));
    for (const [key, look] of souvenirs) {
      if (owns(profile.avatar, key)) continue;
      if ((look.trophy && J.trophy(profile, look.trophy).earned) ||
        (look.correct && J.subjectCorrect(profile, look.correct[0]) >= look.correct[1]) ||
        (look.rescue && rescued(profile) >= look.rescue)) unlocked.push(unlock(profile.avatar, key));
    }
    return unlocked.filter(Boolean);
  }
  const trophyLinks = (avatar) => Object.fromEntries(souvenirs.filter(([, look]) => look.trophy)
    .map(([key, look]) => [look.trophy, { key, name: owns(avatar, key) ? `${look.name}を着てみる` : 'おみやげを見る' }]));
  function hint(profile, key) {
    const look = looks[key];
    if (key === 'star') return `きょうは ${J.studyMinutes(profile, J.dayKey(new Date()))}/5分`;
    if (look.correct) {
      const [subject, goal] = look.correct;
      return `${{ sci: '理科', math: '算数', lang: '国語' }[subject]}の正解 ${Math.min(goal, J.subjectCorrect(profile, subject))}/${goal}問`;
    }
    if (look.trophy) {
      const trophy = J.trophy(profile, look.trophy);
      const [label, unit] = look.count;
      return `${label} ${Math.min(trophy.goal, trophy.progress)}/${trophy.goal}${unit}`;
    }
    if (look.rescue) return `おまもりを使った日 ${Math.min(look.rescue, rescued(profile))}/${look.rescue}日`;
    return '';
  }

  function portrait(avatar, color = '', size = '', hidden = false) {
    const { outfit, scarf } = avatar;
    const style = color ? ` style="--avatar-bg:${color}"` : '';
    return `<span class="haniwa-portrait ${size} outfit-${outfit}${hidden ? ' portrait-locked' : ''}"${style}><img src="img/${looks[outfit].image}.png" alt="" width="360" height="360">${hidden ? '<span class="portrait-question" aria-hidden="true">?</span>' : scarf === 'none' ? '' : `<span class="haniwa-scarf scarf-${scarf}" aria-hidden="true"></span>`}</span>`;
  }

  function picker(profile, draft) {
    const { outfit, scarf } = draft;
    const look = looks[outfit];
    const owned = owns(profile.avatar, outfit);
    const requirement = profile.grade === 'j' && look.junior ? look.junior : look.how;
    const how = requirement ? `${requirement}ともらえるよ` : '手に入れ方は準備中';
    const count = collection(profile.avatar);
    const remaining = count.total - count.owned;
    const progress = owned ? '' : hint(profile, outfit);
    return `<div class="outfit-picker">
      <h2 id="outfit-title">埴輪のきせかえ</h2>
      <div class="outfit-collection"><span>たびのおみやげ <strong>${count.owned}/${count.total}</strong></span><span>${remaining ? `あと${remaining}つ` : 'ぜんぶみつけた！'}</span></div>
      <div class="outfit-preview">${portrait(draft, '', 'portrait-large', !owned)}</div>
      <p class="outfit-selected" aria-live="polite">
        <strong>${owned ? look.name : 'まだ見つけていないおみやげ'}</strong>
        <small>${owned ? look.place : how}</small>
        ${progress ? `<small class="outfit-progress">${progress}</small>` : ''}
      </p>
      <div class="outfit-options" role="group" aria-label="たびのおみやげ">
        ${Object.entries(looks).map(([key, item], index) => {
          const visible = owns(profile.avatar, key);
          return `<button data-try-outfit="${key}" aria-pressed="${outfit === key}" ${visible ? '' : `aria-label="おみやげ ${index}　手に入れ方を見る"`}>
            ${portrait({ outfit: key, scarf: 'none' }, '', 'portrait-option', !visible)}<span>${visible ? item.name : 'ヒント'}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="outfit-scarves" role="group" aria-label="マフラー">
        <strong>マフラー</strong>${Object.entries(scarves).map(([key, name]) => `<button class="tool" data-try-scarf="${key}" ${key === registrationScarf ? 'aria-describedby="registration-scarf-note"' : ''} aria-pressed="${scarf === key}">${name}</button>`).join('')}
      </div>
      <p class="registration-scarf-note" id="registration-scarf-note">あかいマフラーは登録記念のおみやげ</p>
      <div class="acts outfit-actions"><button class="tool" data-close>もどる</button><button class="go" data-apply-outfit ${owned ? '' : 'disabled'}>このすがたにする</button></div>
    </div>`;
  }

  window.PD_AVATAR = { looks, clean, correct, passed, registrationScarf, collection, sync, trophyLinks, portrait, picker, owns, knownLook, knownScarf };
})();
