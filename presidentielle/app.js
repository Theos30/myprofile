/* Scrutin 2027 — logique de la maquette (vanilla JS, sans dépendance).
   Un seul booster, qui mélange tous les partis ; un classeur par parti. */
(() => {
  'use strict';
  const { CHECKED_ON, RARITIES, RARITY_ORDER, SLOTS, SRC, PARTIES, CARDS } = window.SCRUTIN;
  const byId = new Map(CARDS.map(c => [c.id, c]));
  const partyById = new Map(PARTIES.map(p => [p.id, p]));
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? 0 : ms));
  const rank = c => RARITIES[c.rarity].rank;
  const pad = n => String(n).padStart(2, '0');
  const plural = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;

  const ICONS = {
    pack: '<path d="M7 3h10l1 3-1 15H7L6 6z"/><path d="M6.5 6h11"/>',
    grid: '<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="9" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/><rect x="13" y="15" width="7" height="5" rx="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    skip: '<path d="M4 6v12l8-6zM12 6v12l8-6z"/>'
  };
  const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

  /* ───────── État ───────── */
  const KEY = 'scrutin-demo-v2';
  const START = { owned: {}, tokens: 10 };
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.owned) return Object.assign({}, START, s); } catch (e) { /* stockage indisponible */ }
    return JSON.parse(JSON.stringify(START));
  }
  let state = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignoré */ } };
  const count = id => state.owned[id] || 0;
  const isOwned = id => count(id) > 0;

  /* ───────── Un seul booster : 5 cartes, tous partis confondus ───────── */
  const PACK_SIZE = 5;
  const WEIGHTS = { commune: 62, peu: 28, rare: 8, ultra: 2 };
  const DEMO_BOOST = { commune: 1, peu: 1, rare: 2, ultra: 4 }; // la maquette montre plus souvent les cartes rares
  const POOL = CARDS.map(c => c.id);
  function drawOne(minRank, taken) {
    const byR = {};
    POOL.filter(id => !taken.includes(id) && rank(byId.get(id)) >= minRank).forEach(id => (byR[byId.get(id).rarity] = byR[byId.get(id).rarity] || []).push(id));
    const rs = Object.keys(byR);
    let r = Math.random() * rs.reduce((s, k) => s + WEIGHTS[k] * DEMO_BOOST[k], 0);
    const pick = rs.find(k => (r -= WEIGHTS[k] * DEMO_BOOST[k]) <= 0) || rs[0];
    const list = byR[pick];
    return list[Math.floor(Math.random() * list.length)];
  }
  function drawPack() {
    const out = [];
    for (let i = 0; i < PACK_SIZE - 1; i++) out.push(drawOne(1, out));
    out.push(drawOne(2, out)); // la dernière carte est au moins peu commune ; pas de doublon dans un booster
    return out.sort((a, z) => rank(byId.get(a)) - rank(byId.get(z)));
  }

  /* ───────── Cartes ───────── */
  const initials = name => { const w = name.split(' '); return (w[0][0] + (w[1] || w[0])[0]).toUpperCase(); };
  const gems = r => `<span class="gems r-${r}" aria-hidden="true">${r === 'ultra' ? icon('bolt') : '<i></i>'.repeat(RARITIES[r].rank)}</span>`;
  function cardHTML(c, o = {}) {
    const p = partyById.get(c.party), R = RARITIES[c.rarity], tag = o.tag || 'button';
    return `<${tag} class="card r-${c.rarity} ${o.compact ? 'compact' : ''} ${o.cls || ''}" data-id="${c.id}" ${tag === 'button' ? 'type="button"' : ''}
        style="--pc:${p.color}" aria-label="${esc(c.name)}, ${esc(p.short)}, ${R.label}">
      <span class="c-art">
        <span class="c-mono">${esc(initials(c.name))}</span>
        ${c.photo ? `<img src="${esc(c.photo.file)}" alt="" loading="lazy" decoding="async" style="object-position:${esc(c.photo.focus || '50% 20%')}" onerror="this.remove()">` : ''}
      </span>
      <span class="c-top"><span class="c-party">${esc(p.short)}</span>${gems(c.rarity)}</span>
      <span class="c-cap"><span class="c-name">${esc(c.name)}</span><span class="c-role">${esc(c.role)}</span><span class="c-place">${esc(c.place)}</span></span>
      ${c.candidate ? '<span class="c-badge">Candidat·e 2027</span>' : ''}
      <span class="c-foil"></span>
      ${o.isNew ? '<span class="c-new">Nouveau</span>' : ''}
      ${o.count > 1 ? `<span class="c-count">×${o.count}</span>` : ''}
    </${tag}>`;
  }
  const cardBack = () => `<span class="card-back"><span class="cb-mark">27</span><span class="cb-name">Scrutin</span></span>`;
  const rarLine = r => `<span class="rar-line r-${r}">${gems(r)}${RARITIES[r].label}</span>`;
  const packHTML = (cls = '') => `<span class="pack ${cls}">
      <span class="pack-tear"></span>
      <span class="pack-body">
        <span class="pack-kicker">Présidentielle</span>
        <span class="pack-year">2027</span>
        <span class="pack-stripes">${PARTIES.map(p => `<i style="background:${p.color}"></i>`).join('')}</span>
        <span class="pack-meta">${PACK_SIZE} cartes · ${PARTIES.length} partis</span>
      </span>
      <span class="pack-shine"></span>
    </span>`;

  /* ───────── Navigation ───────── */
  const ROUTES = [
    { id: 'booster', label: 'Booster', icon: 'pack' },
    { id: 'collection', label: 'Collection', icon: 'grid' },
    { id: 'infos', label: 'Sources', icon: 'info' }
  ];
  const parseRoute = () => { const [r, arg] = location.hash.slice(1).split('/'); return ROUTES.some(x => x.id === r) ? { r, arg } : { r: 'booster' }; };
  function renderChrome() {
    const { r } = parseRoute();
    $('#navbar').innerHTML = ROUTES.map(x => `<a href="#${x.id}" ${x.id === r ? 'aria-current="page"' : ''}>${icon(x.icon)}<span>${x.label}</span></a>`).join('');
    $('#purse').innerHTML = `${icon('pack')}<b>${state.tokens}</b>`;
    $('#purse').title = plural(state.tokens, 'booster') + ' disponible' + (state.tokens > 1 ? 's' : '');
  }
  function render() {
    renderChrome();
    const { r, arg } = parseRoute();
    $('#view').innerHTML = r === 'collection' ? (arg && partyById.has(arg) ? viewParty(partyById.get(arg)) : viewCollection()) : r === 'infos' ? viewInfos() : viewHome();
    window.scrollTo(0, 0);
  }
  const progress = p => { const ids = p.slots.filter(Boolean); return { n: ids.filter(isOwned).length, t: ids.length }; };

  /* Accueil : le booster, un bouton, la progression par parti */
  function viewHome() {
    const have = CARDS.filter(c => isOwned(c.id)).length;
    return `<section class="home">
      <button class="pack-btn" type="button" data-open aria-label="Ouvrir un booster">${packHTML()}</button>
      <div class="home-cta">
        <button class="btn btn-main" type="button" data-open>Ouvrir un booster</button>
        <button class="link-btn" type="button" data-drawer="odds">Chances d'obtention</button>
      </div>
      <div class="home-coll">
        <div class="hc-head"><span>Collection</span><b>${have}<small> / ${CARDS.length}</small></b></div>
        <div class="chips">${PARTIES.map(p => { const g = progress(p); return `<a class="chip" href="#collection/${p.id}" style="--pc:${p.color}"><i style="--v:${g.t ? g.n / g.t : 0}"></i>${esc(p.short)}<small>${g.n}/${g.t}</small></a>`; }).join('')}</div>
      </div>
    </section>`;
  }

  /* Collection : une tuile par parti, puis un classeur de six cases */
  function viewCollection() {
    const have = CARDS.filter(c => isOwned(c.id)).length;
    return `<section class="coll">
      <header class="page-head"><h1>Collection</h1><p>${have} / ${CARDS.length} élus · ${PARTIES.length} partis, par ordre alphabétique</p></header>
      <div class="tiles">${PARTIES.map(p => {
        const g = progress(p), done = g.t && g.n === g.t;
        return `<a class="tile ${done ? 'done' : ''}" href="#collection/${p.id}" style="--pc:${p.color}">
          <span class="ring" style="--v:${g.t ? g.n / g.t : 0}"><b>${g.n}</b></span>
          <span class="t-name">${esc(p.name)}</span><span class="t-sub">${g.n} sur ${g.t}${p.missing.length ? ` · ${p.missing.length} à compléter` : ''}</span>
        </a>`;
      }).join('')}</div>
    </section>`;
  }
  function viewParty(p) {
    const g = progress(p);
    return `<section class="coll party" style="--pc:${p.color}">
      <a class="back" href="#collection">${icon('left')}Collection</a>
      <header class="party-head"><span class="ph-sigle">${esc(p.short)}</span><h1>${esc(p.name)}</h1><p>${g.n} / ${g.t} obtenues</p><span class="ph-bar"><i style="width:${g.t ? g.n / g.t * 100 : 0}%"></i></span></header>
      <div class="binder">${p.slots.map((id, i) => {
        if (!id) return `<div class="slot empty"><b>À compléter</b><small>${RARITIES[SLOTS[i]].label}</small></div>`;
        const c = byId.get(id);
        return isOwned(id) ? cardHTML(c, { compact: true, count: count(id) })
          : `<button class="slot" type="button" data-locked="${id}" aria-label="Carte ${pad(c.no)} non obtenue">${gems(c.rarity)}<b>${pad(c.no)}</b></button>`;
      }).join('')}</div>
    </section>`;
  }

  /* Règles et sources */
  function viewInfos() {
    const used = [...new Set(CARDS.map(c => c.src))].filter(k => SRC[k].url);
    const toCheck = CARDS.filter(c => c.checked !== 'source').length;
    const photos = CARDS.filter(c => c.photo);
    return `<section class="infos">
      <header class="page-head"><h1>Règles et sources</h1><p>Vérifié le ${CHECKED_ON}</p></header>
      <div class="block"><h2>Neutralité</h2>
        <p>Chaque parti a la même collection : une ultra rare, une rare, deux peu communes, deux communes. Les partis sont présentés par ordre alphabétique. Les cartes n'indiquent que des faits : nom, fonction, territoire. Les parcours se limitent à la formation et aux mandats. Chaque candidat a exactement trois mesures de programme, avec leur source ; une mesure relevée par un comparateur plutôt que dans un document du candidat est marquée « source secondaire ».</p>
        <p>Pas de logo. Les photos viennent de Wikimedia Commons, sous licence libre et créditées ; sans photo libre, la carte affiche des initiales.</p></div>
      <div class="block"><h2>Raretés</h2><ul class="dlist">${RARITY_ORDER.slice().reverse().map(r => `<li>${rarLine(r)}<span>${RARITIES[r].desc}</span></li>`).join('')}</ul></div>
      <div class="block"><h2>Sources des fonctions</h2>
        <p>${plural(toCheck, 'carte')} reposent sur un mandat antérieur à 2026 et sont marquées « à reconfirmer ».</p>
        <ul class="src">${used.map(k => `<li><a href="${SRC[k].url}" target="_blank" rel="noopener">${esc(SRC[k].label)}${icon('external')}</a></li>`).join('')}</ul></div>
      ${photos.length ? `<div class="block"><h2>Crédits photo</h2><ul class="src">${photos.map(c => `<li><a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.name)} : ${esc(c.photo.author)}, ${esc(c.photo.license)}${icon('external')}</a></li>`).join('')}</ul></div>` : ''}
      <div class="block"><h2>Démo</h2><div class="row">
        <button class="btn btn-ghost" type="button" data-demo="tokens">+ 10 boosters</button>
        <button class="btn btn-ghost" type="button" data-demo="all">Tout obtenir</button>
        <button class="btn btn-ghost" type="button" data-demo="reset">Réinitialiser</button></div></div>
    </section>`;
  }

  /* ───────── Fiche ───────── */
  const sheet = $('#sheet');
  function openCard(id) {
    const c = byId.get(id), p = partyById.get(c.party), s = SRC[c.src];
    sheet.innerHTML = `<div class="sheet-panel" style="--pc:${p.color}">
      <button class="icon-btn sheet-close" type="button" data-close aria-label="Fermer">${icon('close')}</button>
      <div class="detail">
        ${cardHTML(c, { tag: 'div', cls: 'hero-card' })}
        <div class="d-head">${rarLine(c.rarity)}<h2>${esc(c.name)}</h2><p>${esc(c.role)} · ${esc(c.place)}</p></div>
        <dl class="facts">
          <div><dt>Parti</dt><dd>${esc(p.name)}</dd></div>
          ${c.candidate ? `<div><dt>Présidentielle</dt><dd>${esc(c.candidate)}</dd></div>` : ''}
          <div><dt>Exemplaires</dt><dd>${count(id)}</dd></div>
        </dl>
        ${c.program ? `<section class="panel prog"><h3>Programme 2027<small>${c.program.length} mesures</small></h3><ol>${c.program.map(m => `<li><p>${esc(m.text)}</p><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.label)}${m.primary ? '' : ' · source secondaire'}${icon('external')}</a></li>`).join('')}</ol></section>` : ''}
        <section class="panel bio"><h3>Parcours</h3>${c.bio ? `<p class="born">Naissance : ${esc(c.bio.born)}</p><ul>${c.bio.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul><a href="${esc(c.bio.src)}" target="_blank" rel="noopener">Wikipédia, lu le ${CHECKED_ON}${icon('external')}</a>` : '<p class="born">Biographie à compléter : aucune source vérifiée trouvée.</p>'}</section>
        ${c.photo ? `<p class="srcline">Photo : <a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.photo.author)}, ${esc(c.photo.license)}, via Wikimedia Commons</a></p>` : ''}
        <p class="srcline ${c.checked}">${c.checked === 'source'
          ? `Fonction : ${s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)} · vérifié le ${CHECKED_ON}`
          : 'Fonction : mandat antérieur à 2026, à reconfirmer avant publication.'}</p>
      </div></div>`;
    sheet.hidden = false; sheet.scrollTop = 0; document.body.classList.add('no-scroll');
  }
  function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; document.body.classList.remove('no-scroll'); render(); }

  /* Inclinaison holographique de la carte en grand */
  document.addEventListener('pointermove', e => {
    const el = e.target.closest ? e.target.closest('.hero-card, .flip.flipped .card') : null;
    if (!el || reduced()) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((x - .5) * 12).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });

  /* ───────── Tiroir ───────── */
  const drawer = $('#drawer');
  function openDrawer() {
    drawer.innerHTML = `<div class="drawer" role="dialog" aria-modal="true"><div class="grip"></div><h3>Chances d'obtention</h3>
      <ul class="dlist">${RARITY_ORDER.slice().reverse().map(r => `<li>${rarLine(r)}<span>${RARITIES[r].odds}</span></li>`).join('')}</ul>
      <p class="note">Par carte. ${PACK_SIZE} cartes par booster, tous partis confondus. La dernière est au moins peu commune, jamais deux fois la même carte dans un booster. La démo augmente ces taux pour montrer les cartes rares.</p>
      <button class="btn btn-ghost" type="button" data-drawer-close>Fermer</button></div>`;
    drawer.hidden = false;
  }
  const closeDrawer = () => { drawer.hidden = true; drawer.innerHTML = ''; };

  /* ───────── Ouverture : une carte à la fois ───────── */
  const stage = $('#stage');
  const run = { pulls: [], before: null, i: 0, flipped: false, timer: 0 };
  function openBooster() {
    if (state.tokens < 1) { toast('Plus de boosters. Ajoutez-en depuis Sources, rubrique Démo.'); return; }
    closeDrawer(); if (!sheet.hidden) { sheet.hidden = true; sheet.innerHTML = ''; }
    Object.assign(run, { pulls: [], before: null, i: 0, flipped: false });
    stage.hidden = false; document.body.classList.add('no-scroll');
    stage.style.removeProperty('--pc');
    stage.innerHTML = `<div class="st-glow"></div><div class="st-fx" id="fx"></div>
      <button class="icon-btn st-close" type="button" data-stage-close aria-label="Fermer">${icon('close')}</button>
      <div class="st-inner" id="st-inner"><div class="st-step">
        <button class="pack-btn st-pack" type="button" data-tear aria-label="Déchirer le booster">${packHTML()}</button>
        <p class="hint">Touchez pour déchirer</p>
      </div></div>`;
    $('[data-tear]', stage).focus({ preventScroll: true });
  }
  async function tear() {
    const btn = $('[data-tear]', stage);
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    state.tokens -= 1; run.pulls = drawPack(); run.before = new Set(Object.keys(state.owned).filter(isOwned));
    save(); renderChrome();
    $('.hint', stage).textContent = ' ';
    $('.pack', btn).classList.add('opening');
    await wait(1000);
    if (!stage.hidden) showReveal(0);
  }
  function showReveal(i) {
    run.i = i; run.flipped = false;
    const c = byId.get(run.pulls[i]);
    stage.style.setProperty('--pc', partyById.get(c.party).color);
    $('#st-inner', stage).innerHTML = `<div class="reveal">
      <span class="pips">${run.pulls.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('')}</span>
      <div class="flip r-${c.rarity} ${rank(c) >= 3 ? 'tease' : ''}"><span class="flip-inner"><span class="face face-back">${cardBack()}</span><span class="face face-front"></span></span></div>
      ${rarLine(c.rarity)}<p class="hint">&nbsp;</p></div>`;
    if (!$('.st-skip', stage)) stage.insertAdjacentHTML('beforeend', `<button class="link-btn st-skip" type="button" data-skip>Tout révéler ${icon('skip')}</button>`);
    clearTimeout(run.timer);
    run.timer = setTimeout(flip, reduced() ? 0 : (rank(c) >= 3 ? 1300 : 600));
  }
  function flip() {
    if (run.flipped || stage.hidden) return;
    clearTimeout(run.timer); run.flipped = true;
    const id = run.pulls[run.i], c = byId.get(id);
    state.owned[id] = count(id) + 1; save();
    const f = $('.flip', stage);
    $('.face-front', f).innerHTML = cardHTML(c, { tag: 'div', isNew: !run.before.has(id) });
    f.classList.add('flipped');
    $('.reveal .rar-line', stage).classList.add('show');
    $('.reveal .hint', stage).textContent = run.i < run.pulls.length - 1 ? 'Touchez pour continuer' : 'Touchez pour voir le résumé';
    if (rank(c) >= 3) setTimeout(() => burst(rank(c) === 4 ? 120 : 50), reduced() ? 0 : 350);
  }
  function advance() {
    if (!run.flipped) return flip();
    if (run.i < run.pulls.length - 1) {
      const f = $('.flip', stage);
      if (f && !reduced()) { f.classList.add('leave'); setTimeout(() => showReveal(run.i + 1), 280); } else showReveal(run.i + 1);
    } else summary();
  }
  function summary() {
    clearTimeout(run.timer);
    for (let k = run.flipped ? run.i + 1 : run.i; k < run.pulls.length; k++) state.owned[run.pulls[k]] = count(run.pulls[k]) + 1;
    save();
    const fresh = run.pulls.filter(id => !run.before.has(id));
    const sk = $('.st-skip', stage); if (sk) sk.remove();
    stage.style.removeProperty('--pc');
    $('#st-inner', stage).innerHTML = `<div class="st-step">
      <p class="st-title">${fresh.length ? plural(fresh.length, 'nouvel élu', 'nouveaux élus') : 'Que des doublons'}</p>
      <div class="summary">${run.pulls.map(id => cardHTML(byId.get(id), { compact: true, isNew: fresh.includes(id) })).join('')}</div>
      <div class="st-actions"><button class="btn btn-main" type="button" data-open>Ouvrir un autre booster</button>
      <button class="link-btn" type="button" data-stage-close>Terminer</button></div></div>`;
    renderChrome();
  }
  function closeStage(rerender = true) {
    clearTimeout(run.timer); stage.hidden = true; stage.innerHTML = '';
    document.body.classList.remove('no-scroll'); if (rerender) render();
  }
  function burst(n) {
    const box = $('#fx', stage); if (!box || reduced()) return;
    const cols = ['#ffffff', '#ffd76a', '#9be7ff', '#ff9bd2', getComputedStyle(stage).getPropertyValue('--pc') || '#fff'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
      s.style.background = cols[i % cols.length];
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      s.style.animationDelay = Math.random() * .15 + 's';
      box.appendChild(s); setTimeout(() => s.remove(), 1600);
    }
  }

  /* ───────── Toasts ───────── */
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
  }

  /* ───────── Événements ───────── */
  document.addEventListener('click', e => {
    const q = s => e.target.closest(s);
    let el;
    if (q('[data-stage-close]')) return closeStage();
    if (q('[data-open]')) { if (!stage.hidden) closeStage(false); return openBooster(); }
    if (!stage.hidden) {
      if (q('[data-tear]')) return tear();
      if (q('[data-skip]')) return summary();
      if ((el = q('.summary .card[data-id]'))) { const id = el.dataset.id; closeStage(false); render(); return openCard(id); }
      if (q('.reveal')) return advance();
      return;
    }
    if (q('[data-close]') || e.target === sheet) return closeSheet();
    if ((el = q('button.card[data-id]'))) return openCard(el.dataset.id);
    if ((el = q('[data-locked]'))) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return toast('Pas encore obtenue. Ouvrez des boosters pour la trouver.'); }
    if (q('[data-drawer]')) return openDrawer();
    if (q('[data-drawer-close]') || e.target === drawer) return closeDrawer();
    if ((el = q('[data-demo]'))) {
      const k = el.dataset.demo;
      if (k === 'tokens') state.tokens += 10;
      if (k === 'all') CARDS.forEach(c => { if (!isOwned(c.id)) state.owned[c.id] = 1; });
      if (k === 'reset') state = JSON.parse(JSON.stringify(START));
      save(); render(); toast(k === 'reset' ? 'Collection réinitialisée.' : 'C\'est fait.');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!stage.hidden) return closeStage(); if (!sheet.hidden) return closeSheet(); if (!drawer.hidden) return closeDrawer(); }
    if (!stage.hidden && (e.key === ' ' || e.key === 'Enter') && $('.reveal', stage)) { e.preventDefault(); advance(); }
  });
  window.addEventListener('hashchange', render);
  render();
})();
