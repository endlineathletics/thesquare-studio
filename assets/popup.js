/* ============================================================
   첫 화면 팝업 (2026-12-15)
   - 관리프로그램 「소식 › 홈페이지 팝업」에서 올린 이미지를 GET api?action=popups 로 받아 띄운다
     (오늘이 기간 안인 것만, 순서대로 — thesquare-admin square/site_popups.py).
   - layout: 'side' 나란히(PC 한 줄 · 폰은 옆으로 밀기) / 'stack' 겹쳐 쌓기(맨 위부터 닫기 · 폰도 다음 것이 같은 크기로).
   - [확인했어요] = 그 팝업만 닫기(폰 나란히는 전부), 「오늘 하루 보지 않기」 = 전부 닫고 오늘은 다시 안 띄움(localStorage).
   - API 가 안 되거나 팝업이 없으면 아무것도 안 함.
   ============================================================ */
(function () {
  const API = (window.BOOKING && window.BOOKING.api) || 'https://thesquare-admin-production.up.railway.app/api/site';
  const KEY = 'sqPopupSkip';
  const MOBILE = window.matchMedia('(max-width:640px)');
  if (!window.fetch) return;

  function today() {
    const d = new Date(Date.now() + 9 * 3600 * 1000);   // 한국 날짜 (관리프로그램 기간도 KST)
    return d.toISOString().slice(0, 10);
  }
  function skipped() { try { return localStorage.getItem(KEY) === today(); } catch (e) { return false; } }
  function skipToday() { try { localStorage.setItem(KEY, today()); } catch (e) {} }
  if (skipped()) return;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function pic(it) {
    const img = el('img');
    img.src = it.img; img.alt = it.alt || '공지'; img.width = it.w; img.height = it.h;
    if (!it.link) return img;
    const a = el('a');
    a.href = it.link;
    if (/^https:\/\//.test(it.link)) { a.target = '_blank'; a.rel = 'noopener'; }
    a.appendChild(img);
    return a;
  }
  function buttons(box, onOk, onSkip) {
    const ok = el('button', 'pp-cta', '확인했어요'); ok.type = 'button'; ok.addEventListener('click', onOk);
    const sk = el('button', 'pp-skip', '오늘 하루 보지 않기'); sk.type = 'button'; sk.addEventListener('click', onSkip);
    box.appendChild(ok); box.appendChild(sk);
    return ok;
  }
  // PC 카드 폭 — 이미지가 화면 높이에 들어가게 (버튼 칸 ≈ 110px, 위아래 여백 48px), 최대 360px
  function cardW(it) {
    const r = it.w && it.h ? it.w / it.h : 0.8;
    return Math.max(220, Math.min(360, Math.floor((window.innerHeight - 170) * r)));
  }

  function show(layout, items) {
    const root = el('div', 'pp pp-' + layout);
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '공지');
    const oldOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    let cards = [];
    function closeAll() {
      root.remove();
      document.documentElement.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
    }
    function skipAll() { skipToday(); closeAll(); }
    function live() { return cards.filter(c => c.isConnected); }
    function closeCard(c) {
      c.remove();
      if (!live().length) return closeAll();
      place();
    }
    function onKey(e) {
      if (e.key !== 'Escape') return;
      const l = live();
      if (layout === 'stack' && l.length) closeCard(l[0]); else closeAll();
    }
    // 겹쳐 쌓기 자리 — PC: 1번이 맨 위, 뒤 카드는 오른쪽 위로 50·46px 씩 / 폰: 맨 위는 꽉 찬 창, 바로 뒤 하나만 살짝 보임
    function place() {
      if (layout !== 'stack') return;
      const l = live(), n = l.length;
      l.forEach((c, i) => {
        c.style.zIndex = String(100 - i);
        const w = cardW(c._it);
        c.style.width = w + 'px';
        const dx = (i - (n - 1) / 2) * 50, dy = -(i - (n - 1) / 2) * 46;
        c.style.removeProperty('transform');
        c.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
        c.classList.toggle('back', i === 1);
        c.classList.toggle('hide', i > 1);
      });
      // 폰: 뒤 카드는 양옆 14px 안쪽이라 그림이 낮아짐 — 맨 위 카드보다 28px 위로 머리가 보이게 높이 차이만큼 더 올림
      if (MOBILE.matches && n > 1) {
        const d = l[0].offsetHeight - l[1].offsetHeight + 28;
        l[1].style.setProperty('transform', 'translateY(' + (-d) + 'px)', 'important');
      }
    }

    if (layout === 'stack') {
      items.forEach(it => {
        const c = el('div', 'pp-card'); c._it = it;
        const x = el('button', 'pp-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '닫기');
        x.addEventListener('click', () => closeCard(c));
        c.appendChild(pic(it)); c.appendChild(x);
        buttons(c, () => closeCard(c), skipAll);
        cards.push(c); root.appendChild(c);
      });
    } else {
      // PC 한 줄
      const row = el('div', 'pp-row');
      items.forEach(it => {
        const c = el('div', 'pp-card'); c._it = it; c.style.width = cardW(it) + 'px';
        const x = el('button', 'pp-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '닫기');
        x.addEventListener('click', () => closeCard(c));
        c.appendChild(pic(it)); c.appendChild(x);
        buttons(c, () => closeCard(c), skipAll);
        cards.push(c); row.appendChild(c);
      });
      root.appendChild(row);
      // 폰 — 아래 창 하나에서 옆으로 밀기, 버튼은 한 번에 모두
      const sheet = el('div', 'pp-sheet');
      const track = el('div', 'pp-track' + (items.length === 1 ? ' one' : ''));
      items.forEach(it => { const s = el('div'); s.appendChild(pic(it)); track.appendChild(s); });
      sheet.appendChild(track);
      if (items.length > 1) {
        const hint = el('p', 'pp-hint', '1 / ' + items.length + ' · 옆으로 밀어서 다음 공지');
        sheet.appendChild(hint);
        track.addEventListener('scroll', () => {
          const k = Math.round(track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth) * (items.length - 1));
          hint.textContent = (k + 1) + ' / ' + items.length + ' · 옆으로 밀어서 다음 공지';
        }, { passive: true });
      }
      buttons(sheet, closeAll, skipAll);
      root.appendChild(sheet);
    }
    // 바깥(어두운 곳)을 누르면 모두 닫기
    root.addEventListener('click', e => { if (e.target === root || e.target.classList.contains('pp-row')) closeAll(); });
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    document.body.appendChild(root);
    place();
    const first = root.querySelector(MOBILE.matches ? (layout === 'stack' ? '.pp-card .pp-cta' : '.pp-sheet .pp-cta') : '.pp-card .pp-cta');
    if (first) first.focus({ preventScroll: true });
  }

  function load(src) {
    return new Promise(res => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src; });
  }
  fetch(API + '?action=popups').then(r => r.json()).then(r => {
    if (!r || !r.ok || !Array.isArray(r.items) || !r.items.length || skipped()) return;
    const items = r.items.filter(it => it && typeof it.img === 'string' && /^https?:\/\//.test(it.img)).slice(0, 6);
    // 그림을 다 받은 뒤 띄움 — 못 받은 그림은 뺌
    return Promise.all(items.map(it => load(it.img))).then(ok => {
      const got = items.filter((_, i) => ok[i]);
      if (got.length) show(r.layout === 'stack' ? 'stack' : 'side', got);
    });
  }).catch(() => {});
})();
