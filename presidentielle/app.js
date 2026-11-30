/* Scrutin 2027 — logique de la maquette (vanilla JS, sans dépendance).
   Même principe que CinéDeck : un écran, un objet, un geste. */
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
    box: '<path d="M4 7h16v13H4z"/><path d="M4 7l8 6 8-6"/>',
    grid: '<rect x="4" y="4" width="7" height="9" rx="1"/><rect x="13" y="4" width="7" height="9" rx="1"/><rect x="4" y="15" width="7" height="5" rx="1"/><rect x="13" y="15" width="7" height="5" rx="1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    token: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    skip: '<path d="M4 6v12l8-6zM12 6v12l8-6z"/>'
  };
  const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

  /* ───────── État ───────── */
  const KEY = 'scrutin-demo-v1';
  const START = { owned: {}, tokens: 10, featured: 'mix' };
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.owned) return Object.assign({}, START, s); } catch (e) { /* stockage indisponible */ }
    return JSON.parse(JSON.stringify(START));
  }
  let state = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignoré */ } };
  const count = id => state.owned[id] || 0;
  const isOwned = id => count(id) > 0;

  /* ───────── Boosters : un mixte + un par parti ───────── */
  const BOOSTERS = [{ id: 'mix', name: 'Tous les partis', sub: 'Booster mixte', color: '#2b2a33', ink: '#fff', pool: CARDS.map(c => c.id) }]
    .concat(PARTIES.map(p => ({ id: p.id, name: p.name, sub: 'Collection du parti', color: p.color, ink: p.ink, pool: p.slots.filter(Boolean) })));
  const boosterById = new Map(BOOSTERS.map(b => [b.id, b]));
    const WEIGHTS = { commune: 62, peu: 28, rare: 8, ultra: 2 };
  const DEMO_BOOST = { commune: 1, peu: 1, rare: 2, ultra: 4 }; // la maquette montre plus souvent les cartes rares

  function drawOne(pool, minRank = 1, taken = []) {
    const byR = {};
    const free = pool.filter(id => !taken.includes(id) && rank(byId.get(id)) >= minRank);
    (free.length ? free : pool.filter(id => rank(byId.get(id)) >= minRank)).forEach(id => { const c = byId.get(id); (byR[c.rarity] = byR[c.rarity] || []).push(id); });
    const rs = Object.keys(byR);
    let r = Math.random() * rs.reduce((s, k) => s + WEIGHTS[k] * DEMO_BOOST[k], 0);
    const pick = rs.find(k => (r -= WEIGHTS[k] * DEMO_BOOST[k]) <= 0) || rs[0];
    const list = byR[pick];
    return list[Math.floor(Math.random() * list.length)];
  }
  const packSize = b => b.id === 'mix' ? 5 : 3;
  function drawPack(b) {
    const out = [], n = packSize(b);
    for (let i = 0; i < n - 1; i++) out.push(drawOne(b.pool, 1, out));
    out.push(drawOne(b.pool, 2, out)); // la dernière carte est au moins peu commune ; pas de doublon dans un même booster
    return out.sort((a, z) => rank(byId.get(a)) - rank(byId.get(z)));
  }

  /* ───────── Cartes ───────── */
  const initials = name => { const w = name.split(' '); return (w[0][0] + (w[1] || w[0])[0]).toUpperCase(); };
  const rarMark = r => `<span class="rmark r-${r}" aria-hidden="true">${RARITIES[r].mark}</span>`;
  function cardHTML(c, o = {}) {
    const p = partyById.get(c.party), R = RARITIES[c.rarity], tag = o.tag || 'button';
    return `<${tag} class="card r-${c.rarity} ${o.compact ? 'compact' : ''} ${o.cls || ''}" data-id="${c.id}" ${tag === 'button' ? 'type="button"' : ''}
        style="--pc:${p.color};--pi:${p.ink}" aria-label="${esc(c.name)}, ${esc(p.short)}, ${R.label}">
      <span class="c-band"><span>${esc(p.short)}</span>${rarMark(c.rarity)}</span>
      <span class="c-art ${c.photo ? 'has-photo' : ''}"><span class="c-mono">${esc(initials(c.name))}</span>${c.photo ? `<img src="${esc(c.photo.file)}" alt="Portrait de ${esc(c.name)}" loading="lazy" decoding="async" style="object-position:${esc(c.photo.focus || '50% 25%')}" onerror="this.remove()">` : ''}</span>
      <span class="c-cap"><span class="c-name">${esc(c.name)}</span><span class="c-role">${esc(c.role)}</span><span class="c-place">${esc(c.place)}</span></span>
      ${c.candidate ? '<span class="c-badge">2027</span>' : ''}
      <span class="c-foil"></span>
      ${o.isNew ? '<span class="c-new">Nouveau</span>' : ''}
      ${o.count > 1 ? `<span class="c-count">×${o.count}</span>` : ''}
    </${tag}>`;
  }
  const cardBack = () => `<span class="card-back"><span class="cb-urn"></span><span class="cb-name">Scrutin</span></span>`;
  const rarLine = r => `<span class="rar-line r-${r}">${rarMark(r)}${RARITIES[r].label}</span>`;
  function envelopeHTML(b, cls = '') {
    return `<span class="env ${cls}" style="--pc:${b.color};--pi:${b.ink}">
      <span class="env-body"><span class="env-stamp">2027</span><span class="env-name">${esc(b.name)}</span><span class="env-sub">${esc(b.sub)}</span><span class="env-band"></span></span>
      <span class="env-flap"></span></span>`;
  }

  /* ───────── Navigation ───────── */
  const ROUTES = [
    { id: 'booster', label: 'Boosters', icon: 'box' },
    { id: 'collection', label: 'Collection', icon: 'grid' },
    { id: 'infos', label: 'Règles et sources', icon: 'info' }
  ];
  const parseRoute = () => { const [r, arg] = location.hash.slice(1).split('/'); return ROUTES.some(x => x.id === r) ? { r, arg } : { r: 'booster' }; };
  function renderChrome() {
    const { r } = parseRoute();
    $('#navbar').innerHTML = ROUTES.map(x => `<a href="#${x.id}" aria-label="${x.label}" title="${x.label}" ${x.id === r ? 'aria-current="page"' : ''}>${icon(x.icon)}</a>`).join('');
    $('#purse').innerHTML = `${icon('token')}${state.tokens}`;
    $('#purse').title = plural(state.tokens, 'jeton');
  }
  function render() {
    renderChrome();
    const { r, arg } = parseRoute();
    $('#view').innerHTML = r === 'collection' ? (arg && partyById.has(arg) ? viewParty(partyById.get(arg)) : viewCollection()) : r === 'infos' ? viewInfos() : viewHome();
    window.scrollTo(0, 0);
  }

  /* Accueil : un booster, un bouton */
  function viewHome() {
    const b = boosterById.get(state.featured) || BOOSTERS[0];
    const ultras = b.pool.map(id => byId.get(id)).filter(c => c.rarity === 'ultra');
    return `<section class="home" style="--pc:${b.color}">
      <div class="env-row">
        <button class="circle-btn" type="button" data-step="-1" aria-label="Booster précédent">${icon('left')}</button>
        <button class="env-btn" type="button" data-open="${b.id}" aria-label="Ouvrir un booster ${esc(b.name)}">${envelopeHTML(b)}</button>
        <button class="circle-btn" type="button" data-step="1" aria-label="Booster suivant">${icon('right')}</button>
      </div>
      <div class="home-title"><h1>${esc(b.name)}</h1><p class="sub">${packSize(b)} cartes · ${b.id === 'mix' ? `${PARTIES.length} partis` : `${b.pool.length} élus à trouver`}</p></div>
      <div class="dots" aria-hidden="true">${BOOSTERS.map(x => `<i class="${x.id === b.id ? 'on' : ''}" style="--pc:${x.color}"></i>`).join('')}</div>
      <button class="btn btn-ink btn-wide" type="button" data-open="${b.id}">Ouvrir <span class="price">${icon('token')}1</span></button>
      <button class="link-btn" type="button" data-drawer="odds">Chances d'obtention · ${plural(ultras.length, 'ultra rare')}</button>
    </section>`;
  }

  /* Collection : une ligne par parti, puis un classeur de six cases */
  function viewCollection() {
    const total = CARDS.length, have = CARDS.filter(c => isOwned(c.id)).length;
    return `<section class="coll">
      <h1 class="page-title">Collection</h1>
      <p class="sub">${have} / ${total} élus · ${PARTIES.length} partis, présentés par ordre alphabétique</p>
      <ul class="parties">${PARTIES.map(p => {
        const ids = p.slots.filter(Boolean), n = ids.filter(isOwned).length;
        return `<li><a class="party-row" href="#collection/${p.id}" style="--pc:${p.color}">
          <span class="chip"></span><span class="pr-name">${esc(p.name)}</span>
          <span class="pr-count">${n}/${ids.length}</span><span class="pr-bar"><i style="width:${ids.length ? n / ids.length * 100 : 0}%"></i></span>
        </a></li>`;
      }).join('')}</ul>
    </section>`;
  }
  function viewParty(p) {
    const ids = p.slots.filter(Boolean);
    return `<section class="coll party" style="--pc:${p.color}">
      <a class="link-btn back" href="#collection">${icon('left')}Collection</a>
      <h1 class="page-title">${esc(p.name)}</h1>
      <p class="sub">${ids.filter(isOwned).length} / ${ids.length} obtenues</p>
      <div class="binder">${p.slots.map((id, i) => {
        if (!id) return `<div class="slot empty" title="Aucun élu vérifié pour cet emplacement"><b>À compléter</b><small>${RARITIES[SLOTS[i]].label}</small></div>`;
        const c = byId.get(id);
        return isOwned(id) ? cardHTML(c, { compact: true, count: count(id) })
          : `<button class="slot" type="button" data-locked="${id}" aria-label="Carte ${pad(c.no)} non obtenue">${rarMark(c.rarity)}<b>${pad(c.no)}</b></button>`;
      }).join('')}</div>
      <button class="btn btn-ink" type="button" data-open="${p.id}">Ouvrir un booster ${esc(p.short)}</button>
    </section>`;
  }

  /* Règles et sources */
  function viewInfos() {
    const used = [...new Set(CARDS.map(c => c.src))].filter(k => SRC[k].url);
    const toCheck = CARDS.filter(c => c.checked !== 'source').length;
    return `<section class="infos">
      <h1 class="page-title">Règles du jeu</h1>
      <div class="block"><h2>Neutralité</h2>
        <p>Chaque parti a la même collection : une ultra rare, une rare, deux peu communes, deux communes. Les partis sont présentés par ordre alphabétique. Les cartes n'indiquent que des faits : nom, fonction, territoire. Les parcours se limitent à la formation et aux mandats. Chaque candidat a exactement trois mesures de programme, avec leur source ; une mesure relevée par un comparateur plutôt que dans un document du candidat est marquée « source secondaire ».</p>
        <p>Pas de logo. Les photos viennent de Wikimedia Commons, sous licence libre et créditées ; sans photo libre, la carte affiche un monogramme.</p></div>
      <div class="block"><h2>Raretés</h2><ul class="dlist">${RARITY_ORDER.slice().reverse().map(r => `<li>${rarLine(r)}<span>${RARITIES[r].desc}</span></li>`).join('')}</ul></div>
      <div class="block"><h2>Sources</h2>
        <p>Vérifié le ${CHECKED_ON}. ${plural(toCheck, 'carte')} reposent sur un mandat antérieur à 2026 et sont marquées « à reconfirmer ».</p>
        <ul class="src">${used.map(k => `<li><a href="${SRC[k].url}" target="_blank" rel="noopener">${esc(SRC[k].label)}${icon('external')}</a></li>`).join('')}</ul></div>
      ${CARDS.some(c => c.photo) ? `<div class="block"><h2>Crédits photo</h2><ul class="src">${CARDS.filter(c => c.photo).map(c => `<li><a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.name)} : ${esc(c.photo.author)}, ${esc(c.photo.license)}${icon('external')}</a></li>`).join('')}</ul></div>` : ''}
      <div class="block demo"><h2>Démo</h2><div class="row">
        <button class="btn btn-sm" type="button" data-demo="tokens">+ 10 jetons</button>
        <button class="btn btn-sm" type="button" data-demo="all">Tout obtenir</button>
        <button class="btn btn-sm" type="button" data-demo="reset">Réinitialiser</button></div></div>
    </section>`;
  }

  /* ───────── Fiche ───────── */
  const sheet = $('#sheet');
  function openCard(id) {
    const c = byId.get(id), p = partyById.get(c.party), s = SRC[c.src];
    sheet.innerHTML = `<div class="sheet-panel" style="--pc:${p.color}">
      <div class="sheet-bar"><span></span><button class="circle-btn" type="button" data-close aria-label="Fermer">${icon('close')}</button></div>
      <div class="detail">
        ${cardHTML(c, { tag: 'div', cls: 'hero-card' })}
        ${rarLine(c.rarity)}
        <h2>${esc(c.name)}</h2>
        <dl class="facts">
          <div><dt>Parti</dt><dd>${esc(p.name)}</dd></div>
          <div><dt>Fonction</dt><dd>${esc(c.role)}</dd></div>
          <div><dt>Territoire</dt><dd>${esc(c.place)}</dd></div>
          ${c.candidate ? `<div><dt>Présidentielle</dt><dd>${esc(c.candidate)}</dd></div>` : ''}
          <div><dt>Exemplaires</dt><dd>${count(id)}</dd></div>
        </dl>
        ${c.program ? `<section class="prog"><h3>Programme 2027 <small>${c.program.length} mesures</small></h3><ol>${c.program.map(m => `<li><p>${esc(m.text)}</p><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.label)}${m.primary ? '' : ' · source secondaire'}${icon('external')}</a></li>`).join('')}</ol></section>` : ''}
        <section class="bio"><h3>Parcours</h3>${c.bio ? `<p class="born">Naissance : ${esc(c.bio.born)}</p><ul>${c.bio.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul><a href="${esc(c.bio.src)}" target="_blank" rel="noopener">Wikipédia, lu le ${CHECKED_ON}${icon('external')}</a>` : '<p class="born">Biographie à compléter : aucune source vérifiée trouvée.</p>'}</section>
        ${c.photo ? `<p class="srcline">Photo : <a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.photo.author)}, ${esc(c.photo.license)}, via Wikimedia Commons</a></p>` : ''}
        <p class="srcline ${c.checked}">${c.checked === 'source'
          ? `Source : ${s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)} · vérifié le ${CHECKED_ON}`
          : 'Mandat antérieur à 2026, à reconfirmer avant publication.'}</p>
      </div></div>`;
    sheet.hidden = false; document.body.classList.add('no-scroll');
  }
  function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; document.body.classList.remove('no-scroll'); render(); }

  /* ───────── Tiroir ───────── */
  const drawer = $('#drawer');
  function openDrawer(k) {
    let html = '';
    if (k === 'odds') {
      html = `<h3>Chances d'obtention</h3><ul class="dlist">${RARITY_ORDER.slice().reverse().map(r => `<li>${rarLine(r)}<span>${RARITIES[r].odds}</span></li>`).join('')}</ul>
        <p class="note">Par carte. Booster mixte : 5 cartes ; booster de parti : 3 cartes. La dernière carte est au moins peu commune, jamais deux fois la même carte dans un booster. La démo augmente ces taux pour montrer les cartes rares.</p>`;
    }
    drawer.innerHTML = `<div class="drawer" role="dialog" aria-modal="true"><div class="grip"></div>${html}<button class="btn btn-sm" type="button" data-drawer-close>Fermer</button></div>`;
    drawer.hidden = false;
  }
  const closeDrawer = () => { drawer.hidden = true; drawer.innerHTML = ''; };

  /* ───────── Ouverture : une carte à la fois ───────── */
  const stage = $('#stage');
  const run = { b: null, pulls: [], before: null, i: 0, flipped: false, timer: 0 };
  function openBooster(id) {
    const b = boosterById.get(id);
    if (state.tokens < 1) { toast('Plus de jetons. Ajoutez-en depuis Règles et sources.'); return; }
    closeDrawer(); if (!sheet.hidden) { sheet.hidden = true; sheet.innerHTML = ''; }
    Object.assign(run, { b, pulls: [], before: null, i: 0, flipped: false });
    stage.hidden = false; document.body.classList.add('no-scroll');
    stage.style.setProperty('--pc', b.color);
    stage.innerHTML = `<div class="st-light"></div><div class="st-fx" id="fx"></div>
      <button class="circle-btn st-close" type="button" data-stage-close aria-label="Fermer">${icon('close')}</button>
      <div class="st-inner" id="st-inner"><div class="st-step">
        <span class="caps">${esc(b.sub)}</span><p class="st-name">${esc(b.name)}</p>
        <button class="env-btn st-env" type="button" data-tear aria-label="Ouvrir l'enveloppe">${envelopeHTML(b)}</button>
        <p class="hint">Touchez l'enveloppe pour l'ouvrir</p>
      </div></div>`;
    $('[data-tear]', stage).focus({ preventScroll: true });
  }
  async function tear() {
    const btn = $('[data-tear]', stage);
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    state.tokens -= 1; run.pulls = drawPack(run.b); run.before = new Set(Object.keys(state.owned).filter(isOwned));
    save(); renderChrome();
    $('.hint', stage).textContent = ' ';
    $('.env', btn).classList.add('opening');
    await wait(1100);
    if (!stage.hidden) showReveal(0);
  }
  function showReveal(i) {
    run.i = i; run.flipped = false;
    const c = byId.get(run.pulls[i]);
    $('#st-inner', stage).innerHTML = `<div class="reveal">
      <span class="reveal-count">${i + 1} / ${run.pulls.length}</span>
      <div class="flip r-${c.rarity} ${rank(c) >= 3 ? 'tease' : ''}"><span class="flip-inner"><span class="face face-back">${cardBack()}</span><span class="face face-front"></span></span></div>
      ${rarLine(c.rarity)}<p class="hint">&nbsp;</p></div>`;
    if (!$('.st-skip', stage)) stage.insertAdjacentHTML('beforeend', `<button class="link-btn st-skip" type="button" data-skip>Passer ${icon('skip')}</button>`);
    clearTimeout(run.timer);
    run.timer = setTimeout(flip, reduced() ? 0 : (rank(c) >= 3 ? 1300 : 650));
  }
  function flip() {
    if (run.flipped || stage.hidden) return;
    clearTimeout(run.timer); run.flipped = true;
    const id = run.pulls[run.i], c = byId.get(id);
    const isNew = !run.before.has(id) && !run.pulls.slice(0, run.i).includes(id);
    state.owned[id] = count(id) + 1; save();
    const f = $('.flip', stage);
    $('.face-front', f).innerHTML = cardHTML(c, { tag: 'div', isNew });
    f.classList.add('flipped');
    $('.reveal .rar-line', stage).classList.add('show');
    $('.reveal .hint', stage).textContent = run.i < run.pulls.length - 1 ? 'Touchez pour la carte suivante' : 'Touchez pour terminer';
    if (rank(c) >= 3) setTimeout(() => confetti(rank(c) === 4 ? 90 : 40), reduced() ? 0 : 380);
  }
  function advance() {
    if (!run.flipped) return flip();
    if (run.i < run.pulls.length - 1) {
      const f = $('.flip', stage);
      if (f && !reduced()) { f.classList.add('leave'); setTimeout(() => showReveal(run.i + 1), 300); } else showReveal(run.i + 1);
    } else summary();
  }
  function summary() {
    clearTimeout(run.timer);
    // « Passer » : on crédite les cartes pas encore retournées
    for (let k = run.flipped ? run.i + 1 : run.i; k < run.pulls.length; k++) state.owned[run.pulls[k]] = count(run.pulls[k]) + 1;
    save();
    const fresh = [...new Set(run.pulls)].filter(id => !run.before.has(id));
    const sk = $('.st-skip', stage); if (sk) sk.remove();
    $('#st-inner', stage).innerHTML = `<div class="st-step">
      <span class="caps">${esc(run.b.name)}</span>
      <p class="st-name">${fresh.length ? plural(fresh.length, 'nouvel élu', 'nouveaux élus') : 'Que des doublons'}</p>
      <div class="summary">${run.pulls.map((id, k) => cardHTML(byId.get(id), { compact: true, isNew: fresh.includes(id) && run.pulls.indexOf(id) === k })).join('')}</div>
      <div class="st-actions"><button class="btn btn-light" type="button" data-stage-close>Terminer</button>
      <button class="link-btn" type="button" data-open="${run.b.id}">Ouvrir un autre booster</button></div></div>`;
    renderChrome();
  }
  function closeStage(rerender = true) {
    clearTimeout(run.timer); stage.hidden = true; stage.innerHTML = '';
    document.body.classList.remove('no-scroll'); if (rerender) render();
  }
  function confetti(n) {
    const box = $('#fx', stage); if (!box || reduced()) return;
    const cols = ['#2a3f8f', '#ffffff', '#d6333f', run.b.color];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.background = cols[i % cols.length];
      s.style.animationDelay = (Math.random() * .6) + 's';
      s.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
      s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      box.appendChild(s); setTimeout(() => s.remove(), 3200);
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
    if ((el = q('[data-stage-close]'))) return closeStage();
    if ((el = q('[data-open]'))) { if (!stage.hidden) closeStage(false); return openBooster(el.dataset.open); }
    if (!stage.hidden) {
      if (q('[data-tear]')) return tear();
      if (q('[data-skip]')) return summary();
      if ((el = q('.summary .card[data-id]'))) { const id = el.dataset.id; closeStage(false); render(); return openCard(id); }
      if (q('.reveal')) return advance();
      return;
    }
    if ((el = q('[data-step]'))) {
      const i = BOOSTERS.findIndex(b => b.id === state.featured), n = BOOSTERS.length;
      state.featured = BOOSTERS[(Math.max(0, i) + Number(el.dataset.step) + n) % n].id; save(); return render();
    }
    if (q('[data-close]') || (e.target === sheet)) return closeSheet();
    if ((el = q('button.card[data-id]'))) return openCard(el.dataset.id);
    if ((el = q('[data-locked]'))) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return toast('À trouver dans un booster de ce parti ou dans le booster mixte.'); }
    if ((el = q('[data-drawer]'))) return openDrawer(el.dataset.drawer);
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
    if (stage.hidden && sheet.hidden && parseRoute().r === 'booster' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) $(`[data-step="${e.key === 'ArrowLeft' ? -1 : 1}"]`).click();
  });
  window.addEventListener('hashchange', render);
  render();
})();
