/* 陈英俊 · 重生之人生导师 — 官网交互逻辑
 * Vanilla JS, no dependencies. Sections:
 *   1. helpers + markdown renderer
 *   2. nav / progress / scroll reveal
 *   3. compare tabs (AI 腔 vs 陈英俊)
 *   4. 45-dimension skill atlas (filter + search + dialog)
 *   5. 12 tone-calibration scenarios
 *   6. live chat: embedded SKILL.md prompt → DeepSeek (user's own key, browser-local)
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- helpers
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SKILL = window.CHEN_SKILL || null;
  const PROMPT = window.CHEN_SKILL_PROMPT || '';

  function inline(s) {
    return String(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  // Minimal, dependency-free Markdown renderer for SKILL.md fragments (headings, bold,
  // inline code, tables, lists, blockquotes, fenced code, hr, paragraphs).
  function renderMarkdown(md) {
    const src = String(md || '').replace(/\r\n/g, '\n');
    const lines = src.split('\n');
    let out = '';
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^```/.test(line)) {
        const code = [];
        i += 1;
        while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i += 1; }
        i += 1;
        out += '<pre><code>' + esc(code.join('\n')) + '</code></pre>';
        continue;
      }
      if (/^\s*$/.test(line)) { i += 1; continue; }
      if (/^---+$/.test(line.trim())) { out += '<hr />'; i += 1; continue; }
      let m = /^(#{1,4})\s+(.*)$/.exec(line);
      if (m) {
        const lv = Math.min(4, Math.max(2, m[1].length));
        out += '<h' + lv + '>' + inline(esc(m[2])) + '</h' + lv + '>';
        i += 1;
        continue;
      }
      if (/^\|/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
        const parseRow = (l) => {
          let s = l.trim();
          if (s.startsWith('|')) s = s.slice(1);
          if (s.endsWith('|')) s = s.slice(0, -1);
          return s.split('|').map((c) => inline(esc(c.trim())));
        };
        const header = parseRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(parseRow(lines[i])); i += 1; }
        out += '<table><thead><tr>' + header.map((c) => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
        continue;
      }
      if (/^>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i += 1; }
        out += '<blockquote>' + buf.map((l) => (l.trim() === '' ? '' : '<p>' + inline(esc(l)) + '</p>')).join('') + '</blockquote>';
        continue;
      }
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i += 1; }
        out += '<ul>' + items.map((t) => '<li>' + inline(esc(t)) + '</li>').join('') + '</ul>';
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i += 1; }
        out += '<ol>' + items.map((t) => '<li>' + inline(esc(t)) + '</li>').join('') + '</ol>';
        continue;
      }
      const para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,4}\s|>|\||```|---+$|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])) {
        para.push(lines[i]); i += 1;
      }
      if (para.length) { out += '<p>' + inline(esc(para.join(' '))) + '</p>'; continue; }
      out += '<p>' + inline(esc(line)) + '</p>';
      i += 1;
    }
    return out;
  }

  // ---------------------------------------------------------------- nav / progress / reveal
  const nav = $('#siteNav');
  const progress = $('#scrollProgress');
  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (nav) nav.classList.toggle('scrolled', y > 16);
    if (progress) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }
  }
  window.addEventListener('scroll', () => window.requestAnimationFrame(onScroll), { passive: true });
  onScroll();

  const navToggle = $('#navToggle');
  const mobileMenu = $('#mobileMenu');
  function closeMenu() {
    if (!mobileMenu || !navToggle) return;
    mobileMenu.hidden = true;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '打开导航菜单');
  }
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const open = mobileMenu.hidden;
      mobileMenu.hidden = !open;
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    });
    mobileMenu.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    document.addEventListener('click', (e) => { if (!mobileMenu.hidden && !e.target.closest('#mobileMenu') && !e.target.closest('#navToggle')) closeMenu(); });
  }

  // reveal-on-scroll (IntersectionObserver; respects reduced motion)
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // ---------------------------------------------------------------- compare (0.4)
  const compareTabs = $('#compareTabs');
  const compareGrid = $('#compareGrid');
  const compareNext = $('#compareNext');
  let compareIdx = 0;
  const comparisons = (SKILL && SKILL.comparisons) || [];

  function renderCompare() {
    if (!compareTabs || !compareGrid || !comparisons.length) return;
    compareTabs.innerHTML = comparisons.map((c, i) =>
      '<button class="compare-tab" type="button" role="tab" id="ctab-' + i + '" aria-controls="compareGrid" aria-selected="' + (i === compareIdx) + '" data-i="' + i + '"><span class="q-no">Q' + (i + 1) + '</span>' + esc(c.q) + '</button>'
    ).join('');
    const c = comparisons[compareIdx];
    const toParas = (t) => t.split(/\n{2,}/).map((p) => '<p>' + inline(esc(p)) + '</p>').join('');
    compareGrid.innerHTML =
      '<div class="compare-pane ai" role="tabpanel" aria-label="普通 AI 腔">' +
        '<div class="pane-label"><span class="dot"></span>普通 AI 腔 · 标准答案</div>' +
        '<p class="pane-question">' + esc(c.q) + '</p>' +
        '<div class="pane-body"><p>' + inline(esc(c.ai)) + '</p></div>' +
      '</div>' +
      '<div class="compare-pane chen" role="tabpanel" aria-label="陈英俊式回答">' +
        '<div class="pane-label"><span class="dot"></span>陈英俊式 · 他会这么说</div>' +
        '<p class="pane-question">' + esc(c.q) + '</p>' +
        '<div class="pane-body">' + toParas(c.chen) + '</div>' +
      '</div>';
    $$('.compare-tab', compareTabs).forEach((btn) => {
      btn.addEventListener('click', () => { compareIdx = Number(btn.dataset.i); renderCompare(); });
    });
  }
  if (compareNext) {
    compareNext.addEventListener('click', () => {
      compareIdx = (compareIdx + 1) % Math.max(1, comparisons.length);
      renderCompare();
      const active = $('#ctab-' + compareIdx);
      if (active) active.focus({ preventScroll: true });
    });
  }
  if (compareTabs) {
    compareTabs.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      compareIdx = (compareIdx + (e.key === 'ArrowRight' ? 1 : comparisons.length - 1)) % Math.max(1, comparisons.length);
      renderCompare();
      const active = $('#ctab-' + compareIdx);
      if (active) active.focus();
    });
  }

  // ---------------------------------------------------------------- formulas
  const formulasEl = $('#formulas');
  if (formulasEl && SKILL) {
    formulasEl.innerHTML = SKILL.formulas.map((f) =>
      '<div class="formula-row"><div class="f-title">' + esc(f.title) + '</div><div class="formula-steps">' +
        f.steps.map((s, i) => (i ? '<i aria-hidden="true">→</i>' : '') + '<span>' + esc(s) + '</span>').join('') +
      '</div></div>'
    ).join('');
  }

  // ---------------------------------------------------------------- atlas (45 dimensions)
  const DIMS = (SKILL && SKILL.dimensions) || [];
  const PARTS = (SKILL && SKILL.parts) || [];
  const atlasTabs = $('#atlasTabs');
  const atlasGrid = $('#atlasGrid');
  const atlasCount = $('#atlasCount');
  const atlasEmpty = $('#atlasEmpty');
  const atlasSearch = $('#atlasSearch');
  const atlasReset = $('#atlasReset');
  const state = { part: 'all', q: '' };
  let lastTrigger = null;

  function matches(d) {
    if (state.part !== 'all' && d.part !== state.part) return false;
    const q = state.q.trim().toLowerCase();
    if (!q) return true;
    const hay = [d.sid, d.name, d.subtitle, d.gist, d.partLabel, d.signal || '', d.action || '', d.caution || '', d.scene || '',
      (d.logic || []).join(' '), (d.principles || []).join(' ')].join(' ').toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  }

  function renderTabs() {
    if (!atlasTabs) return;
    const items = [{ key: 'all', label: '全部', cnt: DIMS.length }].concat(
      PARTS.map((p) => ({ key: p.key, label: p.label, cnt: DIMS.filter((d) => d.part === p.key).length }))
    );
    atlasTabs.innerHTML = items.map((it) =>
      '<button class="atlas-tab" type="button" role="tab" aria-selected="' + (state.part === it.key) + '" data-part="' + it.key + '">' + esc(it.label) + ' <span class="cnt">' + it.cnt + '</span></button>'
    ).join('');
    $$('.atlas-tab', atlasTabs).forEach((btn) => {
      btn.addEventListener('click', () => { state.part = btn.dataset.part; renderTabs(); renderAtlas(); });
    });
  }

  function renderAtlas() {
    if (!atlasGrid) return;
    const list = DIMS.filter(matches);
    atlasGrid.innerHTML = list.map((d) => {
      const gist = d.part === 'cross' ? (d.signal ? '先看信号：' + d.signal : d.gist) : d.gist;
      return '<button class="dim-card" type="button" data-id="' + d.id + '" aria-label="打开第 ' + d.id + ' 条：' + esc(d.name) + '">' +
        '<span class="top"><span class="dim-no">' + esc(d.sid.padStart(2, '0')) + '</span><span class="dim-part" data-part="' + esc(d.part) + '">' + esc(d.partLabel) + '</span></span>' +
        '<span class="dim-name">' + esc(d.name) + '</span>' +
        '<span class="dim-sub">' + esc(d.subtitle) + '</span>' +
        '<span class="dim-gist">' + esc(gist) + '</span>' +
        '<span class="more">翻开原文 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span>' +
      '</button>';
    }).join('');
    if (atlasEmpty) atlasEmpty.hidden = list.length !== 0;
    if (atlasCount) {
      const base = state.part === 'all' ? '全部 45 个维度' : (PARTS.find((p) => p.key === state.part) || {}).label + ' · ' + DIMS.filter((d) => d.part === state.part).length + ' 个维度';
      atlasCount.innerHTML = state.q.trim()
        ? '搜索「' + esc(state.q.trim()) + '」找到 <b>' + list.length + '</b> 条 · ' + base
        : '当前 <b>' + list.length + '</b> 个维度 · ' + base;
    }
    $$('.dim-card', atlasGrid).forEach((card) => {
      card.addEventListener('click', () => {
        lastTrigger = card;
        openDim(Number(card.dataset.id));
      });
    });
  }

  let searchTimer = null;
  if (atlasSearch) {
    atlasSearch.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => { state.q = atlasSearch.value || ''; renderAtlas(); }, 110);
    });
    atlasSearch.addEventListener('keydown', (e) => { if (e.key === 'Escape') { atlasSearch.value = ''; state.q = ''; renderAtlas(); } });
  }
  if (atlasReset) {
    atlasReset.addEventListener('click', () => {
      state.part = 'all'; state.q = '';
      if (atlasSearch) atlasSearch.value = '';
      renderTabs(); renderAtlas();
    });
  }

  // ---------------------------------------------------------------- dialog (dims + tone)
  const dialog = $('#skillDialog');
  const dialogKicker = $('#dialogKicker');
  const dialogTitle = $('#dialogTitle');
  const dialogSub = $('#dialogSub');
  const dialogBody = $('#dialogBody');
  const dialogHint = $('#dialogHint');
  const dialogNav = $('#dialogNav');
  const dialogPos = $('#dialogPos');
  const dialogPrev = $('#dialogPrev');
  const dialogNext = $('#dialogNext');
  const dialogClose = $('#dialogClose');
  let dialogMode = 'dim';
  let dialogDimId = 1;
  let dialogToneIdx = 0;

  function dimById(id) { return DIMS.find((d) => d.id === id) || DIMS[0]; }

  function dimBodyHtml(d) {
    if (d.part === 'cross') {
      return '<div class="struct-grid">' +
        '<div class="struct-item"><span class="k">先看什么信号</span><p>' + esc(d.signal) + '</p></div>' +
        '<div class="struct-item"><span class="k">怎么做</span><p>' + esc(d.action) + '</p></div>' +
        '<div class="struct-item"><span class="k">哪里不能照搬</span><p>' + esc(d.caution) + '</p></div>' +
      '</div>' +
      '<div class="md"><p style="color:var(--text-low);font-size:12.5px">第 ' + d.sid + ' 条属于「跨场景心法」：把陈英俊的判断方式拆成可复用的动作。它不是一个固定话术——先看信号，再决定用不用。</p></div>';
    }
    if (d.part === 'style') {
      const raw = (d.raw || '').split('\n').slice(1).join('\n');
      return '<div class="md">' + renderMarkdown(raw) + '</div>';
    }
    // social / romance: structured (原文场景 · 深层逻辑 · 可复用原则) + full original markdown
    let html = '';
    if (d.scene) html += '<div class="struct-item"><span class="k">原文场景</span><p>' + esc(d.scene) + '</p></div>';
    if (d.logic && d.logic.length) html += '<div class="struct-item"><span class="k">深层逻辑</span><ul class="dim-logic" style="margin-top:8px">' + d.logic.map((l) => '<li>' + inline(esc(l)) + '</li>').join('') + '</ul></div>';
    if (d.principles && d.principles.length) html += '<div class="struct-item"><span class="k">可复用原则</span><ol class="dim-principles" style="margin-top:8px">' + d.principles.map((p) => '<li>' + inline(esc(p)) + '</li>').join('') + '</ol></div>';
    if (d.raw) html += '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12.5px;color:var(--gold-300);padding:6px 0">查看 SKILL.md 原文 Markdown</summary><div class="md" style="margin-top:10px">' + renderMarkdown(d.raw) + '</div></details>';
    return html;
  }

  function renderDialog() {
    if (!dialog) return;
    if (dialogMode === 'tone') {
      const t = (SKILL.tone.sections || [])[dialogToneIdx];
      if (!t) return;
      dialogKicker.innerHTML = '<span>文字语气契约</span><span>·</span><span>先于所有策略</span>';
      dialogTitle.textContent = t.sid + ' ' + t.title;
      dialogSub.textContent = 'SKILL.md · 零、角色文字语气契约（最高优先级）';
      dialogBody.innerHTML = '<div class="md">' + renderMarkdown((t.raw || '').split('\n').slice(1).join('\n')) + '</div>';
      if (dialogNav) dialogNav.hidden = true;
      if (dialogHint) dialogHint.textContent = '节选自 SKILL.md · 文字语气契约';
    } else {
      const d = dimById(dialogDimId);
      dialogKicker.innerHTML = '<span class="dim-no">' + esc(d.sid.padStart(2, '0')) + '</span><span class="dim-part" data-part="' + esc(d.part) + '">' + esc(d.partLabel) + '</span><span>·</span><span>SKILL.md 原文</span>';
      dialogTitle.textContent = d.name;
      dialogSub.textContent = d.subtitle;
      dialogBody.innerHTML = dimBodyHtml(d);
      if (dialogNav) dialogNav.hidden = false;
      if (dialogPos) dialogPos.textContent = d.id + ' / ' + DIMS.length;
      if (dialogHint) dialogHint.textContent = '内容原文来自 SKILL.md · ← → 可切换';
    }
    dialogBody.scrollTop = 0;
  }

  function openDialog() {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    dialogBody.focus({ preventScroll: true });
  }
  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }
  function openDim(id) {
    dialogMode = 'dim';
    dialogDimId = id;
    renderDialog();
    openDialog();
  }
  function openTone(idx) {
    dialogMode = 'tone';
    dialogToneIdx = idx;
    renderDialog();
    openDialog();
  }
  function stepDim(delta) {
    if (dialogMode !== 'dim') return;
    const idx = DIMS.findIndex((d) => d.id === dialogDimId);
    const next = DIMS[(idx + delta + DIMS.length) % DIMS.length];
    if (next) { dialogDimId = next.id; renderDialog(); }
  }
  if (dialog) {
    dialog.addEventListener('close', () => {
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(); });
    document.addEventListener('keydown', (e) => {
      if (!dialog.open) return;
      if (e.key === 'ArrowLeft' && dialogMode === 'dim') { e.preventDefault(); stepDim(-1); }
      if (e.key === 'ArrowRight' && dialogMode === 'dim') { e.preventDefault(); stepDim(1); }
    });
  }
  if (dialogClose) dialogClose.addEventListener('click', closeDialog);
  if (dialogPrev) dialogPrev.addEventListener('click', () => stepDim(-1));
  if (dialogNext) dialogNext.addEventListener('click', () => stepDim(1));

  // tone chips
  const toneChips = $('#toneChips');
  if (toneChips && SKILL) {
    toneChips.innerHTML = (SKILL.tone.sections || []).map((t, i) =>
      '<button class="tone-chip" type="button" data-i="' + i + '"><span class="n">' + esc(t.sid) + '</span>' + esc(t.title) + '</button>'
    ).join('');
    $$('.tone-chip', toneChips).forEach((btn) => btn.addEventListener('click', () => { lastTrigger = btn; openTone(Number(btn.dataset.i)); }));
  }

  // ---------------------------------------------------------------- voice scenarios (12)
  const sceneList = $('#sceneList');
  const answerCard = $('#answerCard');
  const examples = (SKILL && SKILL.examples) || [];
  const SCENE_LABELS = ['抢功', '临下班加活', '朋友借钱', '被劝酒', '互相甩锅', '领导夸奖', '她回得慢', '请同事帮忙', '总被使唤', '冷战破冰', '父母催婚', '被问工资'];
  let sceneIdx = 0;

  function renderScenes() {
    if (!sceneList) return;
    sceneList.innerHTML = examples.map((ex, i) =>
      '<button class="scene-btn" type="button" data-i="' + i + '" aria-pressed="' + (i === sceneIdx) + '"><span class="idx">' + String(i + 1).padStart(2, '0') + '</span><span class="q">' + esc(SCENE_LABELS[i] || ex.tag) + '</span><span class="tag">' + esc(ex.tag) + '</span></button>'
    ).join('');
    $$('.scene-btn', sceneList).forEach((btn) => btn.addEventListener('click', () => { sceneIdx = Number(btn.dataset.i); renderAnswer(); }));
  }
  function renderAnswer() {
    if (!answerCard || !examples.length) return;
    const ex = examples[sceneIdx];
    const paras = String(ex.a || '').split(/\n{2,}/).map((p) => '<p>' + inline(esc(p)) + '</p>').join('');
    answerCard.innerHTML =
      '<div class="answer-head"><div class="answer-avatar answer-avatar-img" aria-hidden="true"><img src="images/avatar.jpg" alt="" /></div><div class="answer-who"><b>陈英俊</b><small>重生之人生导师 · 按文字语气契约现回</small></div><span class="answer-tag">' + esc(ex.tag) + '</span></div>' +
      '<p class="answer-q"><b>你问：</b>' + esc(ex.q) + '</p>' +
      '<div class="answer-body">' + paras + '</div>' +
      '<div class="answer-foot"><span class="tagline"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>合成标定样例 · 非原著原文</span>' +
      '<span class="answer-nav"><button class="icon-btn" type="button" data-step="-1" aria-label="上一个场景"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg></button><button class="icon-btn" type="button" data-step="1" aria-label="下一个场景"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button></span></div>';
    $$('.answer-nav .icon-btn', answerCard).forEach((btn) => btn.addEventListener('click', () => {
      sceneIdx = (sceneIdx + Number(btn.dataset.step) + examples.length) % examples.length;
      renderScenes(); renderAnswer();
    }));
    // keep pressed state in sync when stepped from the answer card
    $$('.scene-btn', sceneList).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === sceneIdx)));
  }

  // ---------------------------------------------------------------- copy buttons
  $$('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy || '';
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; }
      } catch (_) { ok = false; }
      if (!ok) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
        } catch (_) { ok = false; }
      }
      btn.classList.toggle('copied', ok);
      const old = btn.innerHTML;
      btn.innerHTML = ok
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
      window.setTimeout(() => { btn.innerHTML = old; btn.classList.remove('copied'); }, 1500);
    });
  });

  // ---------------------------------------------------------------- live chat
  const KEY_STORE = 'chenhanshen_ds_key_v1';
  const chatMessagesEl = $('#chatMessages');
  const chatInput = $('#chatInput');
  const chatSend = $('#chatSend');
  const chatChips = $('#chatChips');
  const chatKeyStatus = $('#chatKeyStatus');
  const chatKeyPanel = $('#chatKeyPanel');
  const chatKeyToggle = $('#chatKeyToggle');
  const chatKeyInput = $('#chatKeyInput');
  const chatKeySave = $('#chatKeySave');
  const chatKeyClear = $('#chatKeyClear');
  const chatClear = $('#chatClear');
  const GREETING = [
    '哟，来啦？坐下聊。老子陈英俊，港城人，现在东海财经学院读书。',
    '有啥事儿直说——感情上的、饭局上的、工作上的、被人欺负了，都能跟你掰扯两句。'
  ];
  let messages = [];
  let streaming = false;
  let abortCtrl = null;

  function readKey() { try { return localStorage.getItem(KEY_STORE) || ''; } catch (_) { return ''; } }
  function writeKey(v) { try { if (v) localStorage.setItem(KEY_STORE, v); else localStorage.removeItem(KEY_STORE); } catch (_) {} }
  function currentKey() { return readKey().trim(); }

  function setKeyUI(openPanel) {
    const key = currentKey();
    if (chatKeyStatus) {
      chatKeyStatus.textContent = key ? 'Key 已保存在本机浏览器' : '未设置 Key';
      chatKeyStatus.classList.toggle('ok', Boolean(key));
    }
    if (chatKeyToggle) {
      chatKeyToggle.textContent = key ? '更换 Key' : '设置 Key';
      chatKeyToggle.setAttribute('aria-expanded', String(Boolean(openPanel)));
    }
    if (chatKeyPanel) chatKeyPanel.hidden = !openPanel;
    if (chatKeyInput && openPanel) chatKeyInput.placeholder = key ? '已保存 · 粘贴新 Key 可替换' : '粘贴你的 DeepSeek API Key（sk-…）';
  }

  function chatBubbleHtml(role, text) {
    if (role === 'assistant') return String(text || '').split(/\n{2,}/).map((p) => '<p>' + inline(esc(p)) + '</p>').join('');
    return esc(text || '');
  }
  function appendMsgEl(role, content, extraClass) {
    const wrap = document.createElement('div');
    wrap.className = 'chat-msg ' + role + (extraClass ? ' ' + extraClass : '');
    wrap.innerHTML = '<div class="m-avatar" aria-hidden="true">' + (role === 'assistant' ? '<img src="images/avatar.jpg" alt="" />' : '你') + '</div><div class="chat-bubble"></div>';
    const bubble = wrap.querySelector('.chat-bubble');
    if (role === 'assistant') bubble.innerHTML = chatBubbleHtml('assistant', content);
    else bubble.textContent = content;
    chatMessagesEl.appendChild(wrap);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    return bubble;
  }
  function renderChat() {
    if (!chatMessagesEl) return;
    chatMessagesEl.innerHTML = '';
    messages.forEach((m) => appendMsgEl(m.role, m.content));
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }
  function resetChat() {
    messages = GREETING.map((t) => ({ role: 'assistant', content: t }));
    renderChat();
  }

  function openKeyPanel(focusInput) {
    setKeyUI(true);
    if (focusInput && chatKeyInput) chatKeyInput.focus();
  }

  const errMessage = (status, detail) => {
    if (status === 401) return 'DeepSeek 说这个 Key 不对或已失效。检查一下 Key（sk- 开头那串），或者换一个可用的。';
    if (status === 402) return 'DeepSeek 账户余额不足，去 platform.deepseek.com 充点值再来。';
    if (status === 429) return '请求太密了，歇口气再试。';
    if (status === 403) return '这个 Key 没有调用权限（DeepSeek 403）。';
    if (status === 400) return 'DeepSeek 说请求格式有问题（400）：' + (detail || '').slice(0, 160);
    if (status >= 500) return 'DeepSeek 服务端打了个盹（' + status + '），等会儿再试。';
    return 'DeepSeek 返回 ' + status + '：' + (detail || '未知错误').slice(0, 160);
  };

  async function sendText(raw) {
    const text = String(raw == null ? (chatInput ? chatInput.value : '') : raw).trim();
    if (!text || streaming) return;
    const key = currentKey();
    if (!key) {
      openKeyPanel(true);
      if (chatKeyStatus) { chatKeyStatus.textContent = '先填一个 DeepSeek Key 才能开聊'; chatKeyStatus.classList.remove('ok'); }
      return;
    }
    if (chatInput && raw == null) { chatInput.value = ''; autosize(); }
    messages.push({ role: 'user', content: text });
    appendMsgEl('user', text);
    const bubble = appendMsgEl('assistant', '', 'typing');
    const apiMessages = [{ role: 'system', content: PROMPT }].concat(
      messages.slice(-16).map((m) => ({ role: m.role, content: m.content }))
    );
    streaming = true;
    if (chatSend) chatSend.disabled = true;
    abortCtrl = ('AbortController' in window) ? new AbortController() : null;
    let reply = '';
    try {
      const resp = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key, Accept: 'text/event-stream' },
        body: JSON.stringify({ model: 'deepseek-chat', messages: apiMessages, temperature: 0.95, max_tokens: 1500, stream: true }),
        signal: abortCtrl ? abortCtrl.signal : undefined,
      });
      if (!resp.ok) {
        let detail = '';
        try { const j = await resp.json(); detail = (j && j.error && j.error.message) || ''; } catch (_) { try { detail = (await resp.text()).slice(0, 200); } catch (__) {} }
        throw new Error(errMessage(resp.status, detail));
      }
      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += dec.decode(chunk.value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const data = t.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const obj = JSON.parse(data);
            const delta = obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content;
            if (delta) {
              if (!reply) bubble.classList.remove('typing');
              reply += delta;
              bubble.innerHTML = chatBubbleHtml('assistant', reply);
              chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
            }
          } catch (_) { /* ignore malformed keep-alive chunks */ }
        }
      }
      if (!reply) {
        bubble.classList.remove('typing');
        bubble.textContent = '（他没接话。再问一次试试？）';
        messages.push({ role: 'assistant', content: '（没有回复）' });
      } else {
        bubble.classList.remove('typing');
        bubble.innerHTML = chatBubbleHtml('assistant', reply);
        messages.push({ role: 'assistant', content: reply });
      }
    } catch (error) {
      bubble.classList.remove('typing');
      if (error && error.name === 'AbortError') {
        bubble.textContent = '（你清空了对话）';
      } else {
        const msg = (error && error.message) ? error.message : String(error);
        const friendly = /Failed to fetch|NetworkError|Load failed|fetch/i.test(msg)
          ? '连不上 DeepSeek。可能是网络问题，或浏览器拦了跨域请求；检查网络后再试。'
          : msg;
        bubble.innerHTML = '<span>' + esc(friendly) + '</span>';
        bubble.parentElement.classList.add('error');
        if (reply) messages.push({ role: 'assistant', content: reply });
      }
    } finally {
      streaming = false;
      abortCtrl = null;
      if (chatSend) chatSend.disabled = false;
    }
  }

  function autosize() {
    if (!chatInput) return;
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(140, Math.max(46, chatInput.scrollHeight)) + 'px';
  }

  if (chatMessagesEl) {
    resetChat();
    const chips = [examples[1], examples[3], examples[6], examples[10]].filter(Boolean);
    if (chatChips) {
      chatChips.innerHTML = chips.map((ex) => '<button class="chat-chip" type="button" data-q="' + esc(ex.q) + '">' + esc(ex.q.length > 22 ? ex.q.slice(0, 21) + '…' : ex.q) + '</button>').join('');
      $$('.chat-chip', chatChips).forEach((btn) => btn.addEventListener('click', () => sendText(btn.dataset.q)));
    }
    if (chatSend) chatSend.addEventListener('click', () => sendText());
    if (chatInput) {
      chatInput.addEventListener('input', autosize);
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); sendText(); }
      });
    }
    if (chatClear) {
      chatClear.addEventListener('click', () => {
        if (abortCtrl) { try { abortCtrl.abort(); } catch (_) {} }
        resetChat();
      });
    }
    if (chatKeyToggle && chatKeyPanel) {
      chatKeyToggle.addEventListener('click', () => setKeyUI(chatKeyPanel.hidden));
    }
    if (chatKeySave) {
      chatKeySave.addEventListener('click', () => {
        const v = (chatKeyInput && chatKeyInput.value || '').trim();
        if (!v) { if (chatKeyStatus) { chatKeyStatus.textContent = '把 Key 粘进来再保存'; chatKeyStatus.classList.remove('ok'); } if (chatKeyInput) chatKeyInput.focus(); return; }
        writeKey(v);
        if (chatKeyInput) chatKeyInput.value = '';
        setKeyUI(false);
        if (chatKeyStatus) { chatKeyStatus.textContent = 'Key 已保存在本机浏览器'; chatKeyStatus.classList.add('ok'); }
        if (chatInput) chatInput.focus();
      });
    }
    if (chatKeyClear) {
      chatKeyClear.addEventListener('click', () => {
        writeKey('');
        if (chatKeyInput) chatKeyInput.value = '';
        setKeyUI(true);
      });
    }
    setKeyUI(!currentKey());
  }

  // ---------------------------------------------------------------- boot
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  renderTabs();
  renderAtlas();
  renderCompare();
  renderScenes();
  renderAnswer();
  if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(onScroll);
})();
