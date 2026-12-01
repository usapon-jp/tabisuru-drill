// 位置を答える図。名前札と枠は、図の上に重ねるネイティブのボタン。
(() => {
  const organArt = `<path d="M149 48V61L126 65Q110 67 107 83L98 132L108 144L118 112L121 173Q160 188 199 173L202 112L212 144L222 132L213 83Q210 67 194 65L171 61V48" fill="#fce1c9" stroke="#9b6954" stroke-width="2"/>
    <circle cx="160" cy="34" r="22" fill="#fce1c9" stroke="#9b6954" stroke-width="2"/>
    <path d="M160 64V86m0-4l-19 14m19-14l18 13" fill="none" stroke="#98635d" stroke-width="3" stroke-linecap="round"/>
    <path d="M148 76C137 74 125 88 124 111Q124 123 139 121Q151 121 153 108L154 87Q155 77 148 76Z" fill="#edaaad" stroke="#ac5d6a" stroke-width="2"/>
    <path d="M171 76C182 76 194 90 194 109Q194 120 185 120L179 117Q177 106 169 101L166 86Q165 77 171 76Z" fill="#edaaad" stroke="#ac5d6a" stroke-width="2"/>
    <path d="M157 97C150 103 153 113 158 118C163 124 174 127 181 127C181 117 178 106 173 101C170 97 164 95 157 97Z" fill="#ba4e68" stroke="#803349" stroke-width="2"/>
    <path d="M176 134C183 126 192 126 194 136C196 147 189 157 179 159C169 162 162 157 158 153C155 151 152 152 148 154L146 149C151 144 156 143 163 147C172 152 177 145 176 134Z" fill="#eac175" stroke="#9e7636" stroke-width="2"/>
    <g fill="none" stroke="#694e54" stroke-width="1.6" stroke-linecap="round"><path d="M44 42H95L112 68L136 93M112 68H196L183 93M276 105H218L168 112M44 154H102L184 143"/></g>
    <g fill="#694e54"><circle cx="136" cy="93" r="2.7"/><circle cx="183" cy="93" r="2.7"/><circle cx="168" cy="112" r="2.7"/><circle cx="184" cy="143" r="2.7"/></g>
    <g fill="#614831" text-anchor="middle" font-size="13" font-weight="700"><text x="112" y="200">体の右</text><text x="208" y="200">体の左</text></g>`;
  const horizonArt = `<rect width="320" height="143" rx="14" fill="#e1ebfb"/>
    <path d="M48 97Q160 -37 272 97" fill="none" stroke="#526a91" stroke-width="2" stroke-dasharray="5 6"/>
    <path d="M152 24L161 30L151 35" fill="none" stroke="#526a91" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M0 97H320V143H0Z" fill="#d7e9cf"/><path d="M0 97H320" stroke="#618364" stroke-width="2"/>
    <g fill="#303c55" text-anchor="middle" font-size="16" font-weight="700"><text x="48" y="122">東の方</text><text x="160" y="122">南</text><text x="272" y="122">西の方</text></g>`;
  const phases = {
    new: ['新月', ''],
    waxing: ['右半分が明るい月', 'M16 2a14 14 0 0 1 0 28z'],
    full: ['満月', 'M16 2a14 14 0 1 1 0 28a14 14 0 1 1 0-28z'],
    waning: ['左半分が明るい月', 'M16 2a14 14 0 0 0 0 28z'],
    crescent: ['右が細く明るい月', 'M16 2a14 14 0 0 1 0 28Q29 16 16 2z']
  };
  const moon = (key, attrs = '') => `<svg ${attrs} viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#34415e"/><path d="${phases[key][1]}" fill="#ffe299"/><circle cx="16" cy="16" r="14" fill="none" stroke="#34415e"/></svg>`;
  const organ = {
    width: 320, height: 212, art: organArt, label: '人を正面から見た図。図の右が体の左です。左上の枠からは二本の線がのびています。',
    slots: [['lung', 44, 42, '左上の枠。胸の左右にある一対の臓器'], ['heart', 276, 105, '右の枠。胸の中央から体の左寄りにある臓器'], ['stomach', 44, 154, '左下の枠。おなかの上のほうで体の左側にある袋のような臓器']],
    tiles: [['stomach', '胃'], ['lung', '肺'], ['heart', '心臓']]
  };
  // 順序や文の役割を並べる問題は、上から下へ読める札の一覧を使う。
  function rows(label, entries) {
    const height = entries.length * 56 + 10;
    return {
      width: 320, height, label, layout: 'rows',
      art: `<rect width="320" height="${height}" rx="14" fill="#f4ead7"/>`,
      slots: entries.map(([id, caption], i) => [id, 246, 33 + i * 56, caption]),
      captions: entries.map(([, caption]) => caption),
      tiles: entries.map(([id, , tile]) => [id, tile])
    };
  }
  const diagrams = {
    organs: organ,
    'cloud-formation': rows('空気が上昇してから雲ができるまでの順番を、上から入れる表。', [
      ['expands', '① 上昇した空気', '膨張する'],
      ['cools', '② そのつぎ', '冷える'],
      ['condenses', '③ さいご', '水滴になる']
    ]),
    'meiji-events': rows('明治時代の出来事を古い順に、上から入れる表。', [
      ['prefectures', '① もっとも古い', '廃藩置県'],
      ['tax', '② そのあと', '地租改正'],
      ['diet', '③ もっとも新しい', '帝国議会']
    ]),
    'unification-order': rows('上から、活やくした順に三人の人物名を入れる表。', [
      ['nobunaga', '1人目', '織田信長'],
      ['hideyoshi', '2人目', '豊臣秀吉'],
      ['ieyasu', '3人目', '徳川家康']
    ]),
    'food-route': rows('口から入った食べ物が通る場所を、上から順に入れる表。', [
      ['esophagus', '① 口のつぎ', '食道'],
      ['stomach', '② そのつぎ', '胃'],
      ['small-intestine', '③ そのつぎ', '小腸']
    ]),
    'operation-order': rows('計算する順番を、上から順に入れる表。', [
      ['parentheses', '① はじめ', 'かっこの中'],
      ['multiply', '② つぎ', 'かけ算'],
      ['subtract', '③ さいご', 'ひき算']
    ]),
    'sentence-roles': rows('文の中の役わりに合う言葉を入れる表。', [
      ['subject', '主語（だれが）', 'ねこが'],
      ['predicate', '述語（どうする）', '歩く'],
      ['modifier', '「歩く」様子を表す', 'ゆっくり']
    ]),
    'organ-jobs': {
      width: 320, height: 182, art: '<rect width="320" height="182" rx="14" fill="#fae9e1"/>',
      label: '三つのはたらきに合わせて臓器を選びます。',
      slots: [
        ['heart', 262, 34, '血液を送り出す'],
        ['lung', 262, 91, '空気から酸素を取り入れる'],
        ['stomach', 262, 148, '消化液と混ぜて消化を進める']
      ],
      captions: ['血液を送り出す', '空気から酸素を取り入れる', '消化液と混ぜて消化を進める'],
      tiles: organ.tiles
    },
    horizon: {
      width: 320, height: 143, art: horizonArt, label: '東京で南の空を通る月の模式図。左が東の方、右が西の方。点線は月が動いて見える向きです。',
      slots: [['rise', 48, 76, '東の方の地平線'], ['set', 272, 76, '西の方の地平線']],
      tiles: [['set', 'しずむ'], ['rise', '出る']]
    },
    phases: {
      width: 320, height: 112, label: '月の形と順番の模式図。時間は左から右へ。新月、空欄、満月、空欄の順です。',
      note: '西が右になるように向きをそろえた図だよ。空では明るい部分がかたむくことがあるよ。',
      art: `<rect width="320" height="112" rx="14" fill="#e1ebfb"/>
        ${moon('new', 'x="15" y="27" width="39" height="39"')}${moon('full', 'x="171" y="27" width="39" height="39"')}
        <path d="M59 46h15m-4-4l4 4-4 4M143 46h16m-4-4l4 4-4 4M216 46h14m-4-4l4 4-4 4" fill="none" stroke="#526a91" stroke-width="2"/>
        <g fill="#303c55" text-anchor="middle" font-size="16" font-weight="700"><text x="35" y="93">新月</text><text x="191" y="93">満月</text></g>`,
      slots: [['waxing', 107, 46, '新月と満月の間'], ['waning', 266, 46, '満月のあと']],
      tiles: ['waning', 'crescent', 'waxing'].map((key) => [key, phases[key][0], moon(key)])
    }
  };
  const hints = {
    map: '<div class="course-figures"><svg viewBox="0 0 244 105" role="img" aria-label="北を上にした地図。学校から見て公園は右上です。"><rect x="2" y="2" width="240" height="101" rx="12" fill="#f4e9c6"/><path d="M0 64H244M93 0V105" stroke="#fffaf0" stroke-width="11"/><path d="M27 51V26m0 0l-6 8m6-8l6 8" fill="none" stroke="#78533a" stroke-width="2.5"/><rect x="147" y="13" width="65" height="40" rx="9" fill="#c7dfac"/><rect x="37" y="72" width="45" height="24" rx="5" fill="#edb2a4"/><g text-anchor="middle" fill="#543c2e" font-size="14" font-weight="700"><text x="27" y="23">北</text><text x="180" y="38">公園</text><text x="59" y="89">学校</text></g></svg></div>',
    pentagon: '<div class="course-figures"><svg viewBox="0 0 180 106" role="img" aria-label="五角形が一つの頂点から引いた線で三つの三角形に分かれています"><path d="M90 9L148 44L125 98H55L32 44Z" fill="#e8d9ec" stroke="#735680" stroke-width="2.5"/><path d="M90 9L55 98m35-89l35 89" stroke="#735680" stroke-width="2" stroke-dasharray="4 3"/></svg></div>',
    'rice-sequence': '<div class="course-figures" role="img" aria-label="左は縄のもようがある土器。右は稲のほ。"><svg viewBox="0 0 300 99" aria-hidden="true"><path d="M32 17h77l-8 15q20 58-30 58T41 32z" fill="#d99d72" stroke="#78533a" stroke-width="3"/><path d="M37 20l11 11 10-11 10 11 10-11 10 11 10-11 6 8" fill="none" stroke="#78533a" stroke-width="3"/><path d="M219 86q7-47 39-67m-38 66q-7-38-29-50" fill="none" stroke="#6c823d" stroke-width="4"/><path d="M229 45l-4-14m11 5l-2-15m11 8l2-15m-18 34l15-2m-7-9l15-3m-43 25l-13-3m7-4l-9-10" stroke="#b4933c" stroke-width="6" stroke-linecap="round"/></svg></div>',
    'pizza': '<div class="fraction-diagram" role="img" aria-label="八つに等しく分けたピザのうち三切れに色がついています"><span></span></div>',
    'corner': '<div class="course-figures"><svg viewBox="0 0 260 115" role="img" aria-label="たて8センチ、横10センチの長方形の右上から、たて3センチ、横4センチの長方形を切り取った図"><path d="M51 94V17H146V46H209V94Z" fill="#e6c9ee" stroke="#735680" stroke-width="2"/><path d="M146 17H209V46" fill="none" stroke="#735680" stroke-width="2" stroke-dasharray="4 4"/><g text-anchor="middle" fill="#47314d" font-size="14"><text x="28" y="62">8cm</text><text x="130" y="111">10cm</text><text x="177" y="14">4cm</text><text x="230" y="37">3cm</text></g></svg></div>'
  };

  function markup(key, state, esc) {
    const d = diagrams[key];
    return `<div class="placement" data-placement>
      <p class="place-instruction">札をえらんで枠をタップ。ドラッグでも置けるよ。</p>
      <div class="place-board place-board-${key}${d.layout ? ` place-board-${d.layout}` : ''}" style="aspect-ratio:${d.width}/${d.height}">
        <svg viewBox="0 0 ${d.width} ${d.height}" role="img" aria-label="${d.label}">${d.art}</svg>
        ${d.slots.map(([id, x, y, label], i) => `<button type="button" class="place-slot" data-slot="${id}" data-label="${esc(label)}" style="left:${x / d.width * 100}%;top:${y / d.height * 100}%"></button>
        ${d.captions ? `<span class="place-caption" aria-hidden="true" style="top:${y / d.height * 100}%">${d.captions[i]}</span>` : ''}`).join('')}
      </div>
      ${d.note ? `<p class="place-note">${esc(d.note)}</p>` : ''}
      <div class="place-tiles" role="group" aria-label="置く札">${state.order.map((id) => {
        const [, name, art] = d.tiles.find(([value]) => value === id);
        return `<button type="button" class="place-tile" data-tile="${id}" aria-label="${name}" aria-pressed="false">${art || name}</button>`;
      }).join('')}</div><div class="sr-only" data-place-message role="status"></div>
    </div>`;
  }
  const contents = (key, id) => diagrams[key].tiles.find(([value]) => value === id);
  let drag = null, suppressClick = false;
  function startDrag(event, root, canDrag) {
    suppressClick = false;
    const tile = event.target.closest('[data-tile], [data-slot][data-move]');
    if (!tile || !canDrag || tile.disabled || event.button !== 0 || !event.isPrimary) return;
    const id = tile.dataset.tile || tile.dataset.move;
    tile.setPointerCapture(event.pointerId);
    drag = { tile, id, root, pointer: event.pointerId, x: event.clientX, y: event.clientY };
  }
  function moveDrag(event) {
    if (drag?.pointer !== event.pointerId) return;
    if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
    if (!drag.ghost) {
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'place-ghost';
      drag.ghost.setAttribute('aria-hidden', 'true');
      drag.ghost.innerHTML = drag.tile.querySelector('svg')?.outerHTML || drag.tile.textContent.trim();
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = (event.clientY - 44) + 'px';
    drag.root.querySelectorAll('.is-target').forEach((slot) => slot.classList.remove('is-target'));
    target(event)?.classList.add('is-target');
  }
  function target(event) {
    const near = (y) => document.elementFromPoint(event.clientX, y)?.closest('[data-slot]:not(:disabled)');
    const slot = near(event.clientY) || near(event.clientY - 36);
    return drag.root.contains(slot) ? slot : null;
  }
  function endDrag(event, place) {
    if (drag?.pointer !== event.pointerId) return;
    if (drag.ghost) {
      const slot = event.type === 'pointerup' && target(event);
      if (slot) place(drag.id, slot.dataset.slot);
      suppressClick = event.type === 'pointerup';
    }
    cancelDrag();
  }
  function cancelDrag() {
    drag?.ghost?.remove();
    drag?.root.querySelectorAll('.is-target').forEach((slot) => slot.classList.remove('is-target'));
    drag = null;
  }
  function cancelDragClick(event) {
    if (!suppressClick || event.detail === 0 || !event.target.closest('[data-tile], [data-slot]')) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }
  window.PD_DIAGRAMS = { diagrams, hints, markup, contents, startDrag, moveDrag, endDrag, cancelDrag, cancelDragClick };
})();
