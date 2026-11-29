// 表紙の実際のボタンを囲んで案内する。
(() => {
  const steps = [
    ['[data-start="sci"]', '理科からたんけん', '身近なふしぎを、ドリルでといてみよう。'],
    ['[data-go="soc"]', '社会へ出かけよう', '歴史の時代をえらんだり、地理や公民をといたりできるよ。'],
    ['.mini', 'きろくと復習', '集めた星を見たり、まちがえた問題をとき直したりできるよ。'],
    ['.journey-links', 'たびの手帳', '毎日シールがもらえるよ。クエストやトロフィーものぞいてね。']
  ];

  function open(onClose) {
    const tour = document.createElement('dialog');
    tour.className = 'cover-tour';
    tour.setAttribute('aria-labelledby', 'tour-title');
    tour.setAttribute('aria-describedby', 'tour-copy');
    tour.innerHTML = `<div class="tour-spot" aria-hidden="true"></div>
      <div class="tour-card">
        <div class="tour-control"><span class="tour-count" aria-live="polite"></span><button class="tool" data-tour-close>とばす</button></div>
        <h2 id="tour-title"></h2><p id="tour-copy"></p>
        <div class="tour-actions"><button class="tool" data-tour-back>もどる</button><button class="go" data-tour-next>つぎへ ›</button></div>
      </div>`;
    const find = (selector) => tour.querySelector(selector);
    const spot = find('.tour-spot');
    const card = find('.tour-card');
    const back = find('[data-tour-back]');
    const next = find('[data-tour-next]');
    const resume = document.activeElement;
    let index = 0;
    function position() {
      const rect = document.querySelector(steps[index][0]).getBoundingClientRect();
      const maxHeight = document.documentElement.clientHeight;
      spot.style.cssText = `left:${rect.left - 4}px;top:${rect.top - 4}px;width:${rect.width + 8}px;height:${rect.height + 8}px`;
      card.classList.toggle('tour-above', maxHeight - rect.bottom < card.offsetHeight + 22);
    }
    function draw() {
      const [selector, title, copy] = steps[index];
      find('#tour-title').textContent = title;
      find('#tour-copy').textContent = copy;
      find('.tour-count').textContent = `${index + 1} / ${steps.length}`;
      back.disabled = index === 0;
      next.textContent = index === steps.length - 1 ? 'たびをはじめる' : 'つぎへ ›';
      const target = document.querySelector(selector);
      const rect = target.getBoundingClientRect();
      if (rect.top < 12 || rect.bottom > document.documentElement.clientHeight - 12) {
        target.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
      position();
      next.focus({ preventScroll: true });
    }
    tour.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-tour-close') || (button === next && index === steps.length - 1)) return tour.close();
      index += button === back ? -1 : 1;
      draw();
    });
    const resize = new ResizeObserver(position);
    resize.observe(document.querySelector('#main'));
    resize.observe(card);
    tour.addEventListener('close', () => {
      resize.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position);
      tour.remove();
      if (resume instanceof HTMLElement && resume.isConnected && resume !== document.body) resume.focus();
      else {
        window.scrollTo(0, 0);
        document.querySelector('[data-start="sci"]').focus({ preventScroll: true });
      }
      onClose();
    }, { once: true });
    document.body.append(tour);
    tour.showModal();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, { passive: true });
    draw();
  }
  window.PD_TUTORIAL = { open };
})();
