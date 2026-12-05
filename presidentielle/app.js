/* Scrutin 2027 — logique de la maquette (vanilla JS, sans dépendance).
   Un seul booster, qui mélange tous les partis ; un classeur par parti. */
(() => {
  'use strict';
  const { CHECKED_ON, RARITIES, RARITY_ORDER, PARTIES, CARDS } = window.SCRUTIN;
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
    right: '<path d="M9 5l7 7-7 7"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="m12 2.5 2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    skip: '<path d="M4 6v12l8-6zM12 6v12l8-6z"/>'
  };
  const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

  /* ───────── État ───────── */
  const KEY = 'scrutin-demo-v3';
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
  const WEIGHTS = Object.fromEntries(RARITY_ORDER.map(r => [r, RARITIES[r].weight]));
  const DEMO_BOOST = { commune: 1, peu: 1, rare: 2, ultra: 3, legend: 8 }; // la maquette montre plus souvent les cartes rares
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
  function drawPack(forceLegend) {
    const out = [];
    for (let i = 0; i < PACK_SIZE - 1; i++) out.push(drawOne(1, out));
    out.push(forceLegend ? drawOne(5, out) : drawOne(2, out)); // la dernière carte est au moins peu commune ; pas de doublon dans un booster
    return out.sort((a, z) => rank(byId.get(a)) - rank(byId.get(z)));
  }

  /* ───────── Cartes ───────── */
  const initials = name => { const w = name.split(' '); return (w[0][0] + (w[1] || w[0])[0]).toUpperCase(); };
  const gems = r => `<span class="gems r-${r}" aria-hidden="true">${r === 'legend' ? icon('star') : r === 'ultra' ? icon('bolt') : '<i></i>'.repeat(RARITIES[r].rank)}</span>`;
  const BASE_OF = c => c.atk - c.why.scope;
  const roleOf = c => c.kind === 'mayor' ? (c.rarity === 'peu' ? 'Maire' : c.role) : c.role;
  const SIL = '<span class="c-sil" aria-hidden="true"><svg viewBox="0 0 100 120"><circle cx="50" cy="40" r="19"/><path d="M14 120c0-26 16-42 36-42s36 16 36 42"/></svg></span>';
  window.__SIL = SIL;
  /* Précharger les photos d'un booster pour qu'elles soient prêtes au retournement */
  const preloaded = new Map();
  function preload(ids) {
    return Promise.all(ids.map(id => { const c = byId.get(id); if (!c || !c.photo) return null;
      if (!preloaded.has(c.photo.file)) { const im = new Image(); im.decoding = 'async'; im.src = c.photo.file; preloaded.set(c.photo.file, (im.decode ? im.decode() : Promise.resolve()).catch(() => {})); }
      return preloaded.get(c.photo.file); }));
  }
  function cardHTML(c, o = {}) {
    const p = partyById.get(c.party), R = RARITIES[c.rarity], tag = o.tag || 'button';
    return `<${tag} class="card r-${c.rarity} ${o.compact ? 'compact' : ''} ${o.cls || ''}" data-id="${c.id}" ${tag === 'button' ? 'type="button"' : ''}
        style="--pc:${p.color}" aria-label="${esc(c.name)}, ${esc(p.short)}, ${R.label}">
      <span class="c-art${c.photo ? '' : ' no-photo'}">
        ${c.photo ? `<img src="${esc(c.photo.file)}" alt="" ${tag === 'button' ? 'loading="lazy"' : ''} decoding="sync" style="object-position:${esc(c.photo.focus || '50% 20%')}" onerror="this.parentNode.classList.add('no-photo');this.parentNode.insertAdjacentHTML('beforeend',window.__SIL);this.remove()">` : SIL}
      </span>
      <span class="c-top"><span class="c-party">${esc(c.label || p.short)}</span>${gems(c.rarity)}</span>
      <span class="c-cap">${c.rarity === 'legend' ? '<span class="c-kicker">Présidentielle 2027</span>' : ''}<span class="c-name">${esc(c.name)}</span><span class="c-role">${esc(c.rarity === 'legend' ? 'Candidat·e à l\'Élysée' : roleOf(c))}</span><span class="c-place">${esc(c.rarity === 'legend' ? p.name : c.place)}</span></span>
      <span class="c-stats"><span><small>ATQ</small>${c.atk}</span><span><small>DEF</small>${c.def}</span></span>
      ${c.candidate && c.rarity !== 'legend' ? '<span class="c-badge">Candidat·e 2027</span>' : ''}
      ${c.rarity === 'legend' ? '<span class="c-tri"><i></i><i></i><i></i></span>' : ''}
      <span class="c-plate">${R.label}</span>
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
        <span class="pack-meta">${PACK_SIZE} cartes · ${CARDS.length} à collectionner</span>
      </span>
      <span class="pack-shine"></span>
    </span>`;

  /* ───────── Navigation ───────── */
  const ROUTES = [
    { id: 'booster', label: 'Accueil', icon: 'pack' },
    { id: 'collection', label: 'Collection', icon: 'grid' },
    { id: 'infos', label: 'Sources', icon: 'info' }
  ];
  const parseRoute = () => { const [r, arg] = location.hash.slice(1).split('/'); return ROUTES.some(x => x.id === r) ? { r, arg } : { r: 'booster' }; };
  const TITLES = { booster: 'Accueil', collection: 'Collection', infos: 'Règles et sources' };
  function renderChrome() {
    const { r, arg } = parseRoute();
    const party = r === 'collection' && arg && partyById.get(arg);
    $('#tn-left').innerHTML = party ? `<a class="tn-back" href="#collection">${icon('left')}<span>Collection</span></a>` : `<a class="tn-seal" href="#booster" aria-label="Scrutin, accueil"><i></i></a>`;
    $('#tn-title').textContent = party ? party.name : TITLES[r];
    $('#navbar').innerHTML = ROUTES.map(x => `<a href="#${x.id}" ${x.id === r ? 'aria-current="page"' : ''}>${icon(x.icon)}<span>${x.label}</span></a>`).join('');
    $('#purse').innerHTML = `${icon('pack')}<b>${state.tokens}</b>`;
    $('#purse').title = plural(state.tokens, 'booster') + ' disponible' + (state.tokens > 1 ? 's' : '');
  }
  let lastRoute = null;
  const ORDER = { booster: 0, collection: 1, infos: 2 };
  function navDir(a, b) {
    if (!a) return 'none';
    if (a.r === b.r) return b.arg && !a.arg ? 'push' : !b.arg && a.arg ? 'pop' : 'none';
    return ORDER[b.r] > ORDER[a.r] ? 'tab-fwd' : 'tab-back';
  }
  function paint() {
    renderChrome();
    const { r, arg } = parseRoute();
    $('#view').innerHTML = r === 'collection' ? (arg && partyById.has(arg) ? viewParty(partyById.get(arg)) : viewCollection()) : r === 'infos' ? viewInfos() : viewHome();
    window.scrollTo(0, 0); onScroll(); motionIn();
  }
  function render() {
    const next = parseRoute(), dir = navDir(lastRoute, next); lastRoute = next;
    if (dir !== 'none' && document.startViewTransition && !reduced()) {
      document.documentElement.dataset.nav = dir;
      const t = document.startViewTransition(paint);
      t.finished.finally(() => { delete document.documentElement.dataset.nav; });
    } else paint();
  }
  /* Motion : apparition en cascade, compteurs, défilement du titre */
  function motionIn() {
    const view = $('#view'); let k = 0;
    view.querySelectorAll('.large-title, .rise-me, .row, .binder > *, .b-title, .block, .home > *, .summary-card, .party-head').forEach(el => {
      const r = el.getBoundingClientRect(); if (r.top > innerHeight + 40) return;
      el.style.setProperty('--i', Math.min(k++, 16)); el.classList.add('rise');
    });
    if (reduced()) return;
    view.querySelectorAll('[data-count]').forEach(el => {
      const to = +el.dataset.count, t0 = performance.now(), d = 900;
      const step = now => { const x = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - x, 3); el.textContent = Math.round(to * e).toLocaleString('fr-FR'); if (x < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
    });
  }
  function onScroll() { document.body.classList.toggle('scrolled', scrollY > 30); }
  addEventListener('scroll', onScroll, { passive: true });
  const progress = p => { const ids = p.slots.filter(s => typeof s === 'string'); return { n: ids.filter(isOwned).length, t: ids.length }; };

  /* Accueil : le booster, un bouton, la progression par parti */
  const sigle = p => p.short.length <= 4 ? p.short : p.short.includes(' ') ? p.short.split(/\s+/).map(w => w[0]).join('').toUpperCase() : p.short.slice(0, 3).toUpperCase();
  function viewHome() {
    const owned = CARDS.filter(c => isOwned(c.id)), have = owned.length;
    const tok = state.tokens;
    return `<section class="home home2">
      <header class="large-title"><small>Présidentielle 2027</small><h1>Accueil</h1></header>

      <article class="hero-pack rise-me">
        <div class="hp-text">
          <span class="hp-kicker"><i></i>Booster officiel</span>
          <h2>Présidentielle<br><em>2027</em></h2>
          <p>${PACK_SIZE} cartes, tous partis confondus. Au moins une peu commune.</p>
          <div class="hp-actions">
            <button class="btn hp-open" type="button" data-open>${icon('pack')}Ouvrir</button>
            <span class="hp-tokens"><b>${tok}</b> ${tok > 1 ? 'disponibles' : 'disponible'}</span>
          </div>
          <button class="hp-odds" type="button" data-drawer="odds">Chances d'obtention ${icon('right')}</button>
        </div>
        <button class="pack-btn hp-pack" type="button" data-open aria-label="Ouvrir un booster">${packHTML()}</button>
      </article>

      <a class="home-prog rise-me" href="#collection">
        <span class="hpg-top"><span>Votre collection</span><b><span data-count="${have}">${have}</span><small> / ${CARDS.length}</small></b>${icon('right')}</span>
        <span class="hc-bar"><i style="width:${have / CARDS.length * 100}%"></i></span>
      </a>
    </section>`;
  }

  /* Collection : une tuile par parti, puis un classeur de six cases */
  function viewCollection() {
    const have = CARDS.filter(c => isOwned(c.id)).length;
    return `<section class="coll">
      <header class="large-title"><small>${PARTIES.length - 1} partis, puis les autres étiquettes</small><h1>Collection</h1></header>
      <div class="summary-card"><span class="sc-num"><b data-count="${have}">${have}</b><small>/ ${CARDS.length} cartes</small></span><span class="hc-bar"><i style="width:${have / CARDS.length * 100}%"></i></span></div>
      <div class="list">${PARTIES.map(p => {
        const g = progress(p), done = g.t && g.n === g.t;
        return `<a class="row ${done ? 'done' : ''}" href="#collection/${p.id}" style="--pc:${p.color}">
          <span class="r-badge">${esc(sigle(p))}</span>
          <span class="r-main"><b>${esc(p.name)}</b><small>${g.n} sur ${g.t} · ${plural(p.counts.mayors, 'maire')}${p.missing.length ? ` · ${p.missing.length} à compléter` : ''}</small></span>
          <span class="r-ring" style="--v:${g.t ? g.n / g.t : 0}"><b>${g.t ? Math.round(g.n / g.t * 100) : 0}<small>%</small></b></span>${icon('right', 'r-chev')}
        </a>`;
      }).join('')}</div>
    </section>`;
  }
  function slotHTML(s) {
    if (typeof s === 'object') return `<div class="slot empty"><b>À compléter</b><small>${RARITIES[s.empty].label}</small></div>`;
    const c = byId.get(s);
    return isOwned(s) ? cardHTML(c, { compact: true, count: count(s) })
      : `<button class="slot r-${c.rarity}" type="button" data-locked="${s}" aria-label="Carte ${pad(c.no)} non obtenue">${gems(c.rarity)}<b>${pad(c.no)}</b>${c.kind === 'mayor' ? `<small>${esc(c.place)}</small>` : ''}</button>`;
  }
  function viewParty(p) {
    const g = progress(p);
    const figs = p.slots.slice(0, p.counts.figures), mayors = p.slots.slice(p.counts.figures);
    return `<section class="coll party" style="--pc:${p.color}">
      <header class="large-title"><small>Collection · ${esc(p.short)}</small><h1>${esc(p.name)}</h1></header>
      <header class="party-head"><span class="ph-sigle">${esc(p.short)}</span><h1>${esc(p.name)}</h1><p>${g.n} / ${g.t} obtenues</p><span class="ph-bar"><i style="width:${g.t ? g.n / g.t * 100 : 0}%"></i></span></header>
      ${figs.length ? `<h2 class="b-title">Têtes d'affiche<small>${figs.length}</small></h2><div class="binder">${figs.map(slotHTML).join('')}</div>` : ''}
      ${mayors.length ? `<h2 class="b-title">Maires<small>${mayors.length} · élus en mars 2026</small></h2><div class="binder">${mayors.map(slotHTML).join('')}</div>` : ''}
    </section>`;
  }

  /* Règles et sources */
  function viewInfos() {
    const uniq = list => [...new Map(list.filter(s => s && s.url).map(s => [s.url, s])).values()];
    const figSrc = uniq(CARDS.filter(c => c.kind !== 'mayor').map(c => c.source));
    const mayorSrc = uniq(CARDS.filter(c => c.kind === 'mayor').map(c => c.source));
    const quotes = CARDS.filter(c => c.quote);
    const photos = CARDS.filter(c => c.photo && (c.kind !== 'legend' || c.photo !== (CARDS.find(x => x.id === c.person) || {}).photo));
    const li = s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}${icon('external')}</a></li>`;
    return `<section class="infos">
      <header class="large-title"><small>Vérifié le ${CHECKED_ON} · ${CARDS.length} cartes</small><h1>Sources</h1></header>
      <div class="block"><h2>Neutralité</h2>
        <p>Chaque parti a les mêmes emplacements : son candidat, uniquement en légendaire, puis une ultra rare, trois rares et deux peu communes pour les personnalités de son camp. Un emplacement sans personne vérifiée reste « À compléter ». Les partis sont présentés par ordre alphabétique.</p>
        <p>Les maires des villes de plus de 20 000 habitants et des chefs-lieux sont rangés selon le parti ou la nuance indiqués par la source ; ceux des autres étiquettes sont dans « Divers ». Leur nombre par parti reflète les résultats de mars 2026.</p>
        <p>Les cartes n'indiquent que des faits : nom, fonction, territoire. La seule citation est la déclaration de candidature de chaque candidat, mot pour mot et sourcée. Les parcours se limitent à la formation et aux mandats. Chaque candidat a trois mesures de programme sourcées, jouées comme actions.</p>
        <p>Pas de logo : les drapeaux de parti sont une simple couleur et un sigle. Les photos viennent de Wikimedia Commons, sous licence libre et créditées ; sinon, la carte affiche des initiales.</p></div>
      <div class="block"><h2>Points d'attaque et de défense</h2>
        <p>Même formule pour tout le monde, à partir de faits publics. Attaque : base de la rareté (commune 40, peu commune 55, rare 68, ultra rare 80, légendaire 88), plus la portée du territoire (jusqu'à +10 selon la population pour un maire ; +10 pour une fonction nationale ou un candidat, +6 sinon). Défense : même base, plus 1 point par tranche de 4 ans depuis le premier mandat connu dans Wikidata (+10 au plus) ; sans cette donnée, +5 pour un maire réélu en 2026.</p>
        <p>Les actions sont des faits sourcés : les mesures du programme pour les candidats, la fonction pour les personnalités, l'élection de mars 2026 pour les maires. Toutes les actions d'une carte valent son attaque. Ces points ne jugent ni les idées ni le bilan.</p></div>
      <div class="block"><h2>Raretés</h2><ul class="dlist">${RARITY_ORDER.slice().reverse().map(r => `<li>${rarLine(r)}<span>${RARITIES[r].desc}</span></li>`).join('')}</ul></div>
      <div class="block"><h2>Citations des légendaires</h2><ul class="src">${quotes.map(c => `<li><a href="${esc(c.quote.url)}" target="_blank" rel="noopener">${esc(c.name)} : ${esc(c.quote.label)}${icon('external')}</a></li>`).join('')}</ul></div>
      <div class="block"><h2>Sources des personnalités</h2><ul class="src">${figSrc.map(li).join('')}</ul></div>
      <details class="block"><summary><h2>Sources des maires</h2><small>${mayorSrc.length} pages</small></summary><ul class="src">${mayorSrc.map(li).join('')}</ul></details>
      ${photos.length ? `<details class="block"><summary><h2>Crédits photo</h2><small>${photos.length} photos</small></summary><ul class="src">${photos.map(c => `<li><a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.name)} : ${esc(c.photo.author)}, ${esc(c.photo.license)}${icon('external')}</a></li>`).join('')}</ul></details>` : ''}
      <div class="block"><h2>Démo</h2><div class="row">
        <button class="btn btn-ghost" type="button" data-demo="tokens">+ 10 boosters</button>
        <button class="btn btn-ghost" type="button" data-demo="legend">Voir une légendaire</button>
        <button class="btn btn-ghost" type="button" data-demo="all">Tout obtenir</button>
        <button class="btn btn-ghost" type="button" data-demo="reset">Réinitialiser</button></div></div>
    </section>`;
  }

  /* ───────── Fiche ───────── */
  const sheet = $('#sheet');
  function openCard(id) {
    const c = byId.get(id), p = partyById.get(c.party), s = c.source || {};
    sheet.innerHTML = `<div class="sheet-panel" style="--pc:${p.color}"><span class="grabber" aria-hidden="true"></span>
      <button class="icon-btn sheet-close" type="button" data-close aria-label="Fermer">${icon('close')}</button>
      <div class="detail">
        ${cardHTML(c, { tag: 'div', cls: 'hero-card' })}
        <p class="swipe-hint">Glissez la carte pour voir la suivante</p>
        <div class="d-head">${rarLine(c.rarity)}<h2>${esc(c.name)}</h2><p>${esc(c.kind === 'mayor' ? 'Maire de ' + c.place : c.role + ' · ' + c.place)}</p></div>
        ${c.quote ? `<figure class="quote"><blockquote>« ${esc(c.quote.text)} »</blockquote><figcaption><a href="${esc(c.quote.url)}" target="_blank" rel="noopener">${esc(c.quote.label)}${icon('external')}</a></figcaption></figure>` : ''}
        <dl class="stats">
          <div class="stat"><dt>ATTAQUE</dt><b>${c.atk}</b><span class="bar"><i style="width:${c.atk}%"></i></span><small>${RARITIES[c.rarity].label} (${BASE_OF(c)}) + ${c.kind === 'mayor' ? `taille de la commune (+${c.why.scope})` : `portée ${c.why.scope === 10 ? 'nationale' : 'locale ou régionale'} (+${c.why.scope})`}</small></div>
          <div class="stat"><dt>DÉFENSE</dt><b>${c.def}</b><span class="bar"><i style="width:${c.def}%"></i></span><small>${RARITIES[c.rarity].label} (${BASE_OF(c)}) + ${c.why.first ? `ancienneté, premier mandat en ${c.why.first} (+${c.why.anchor})` : c.reelu ? 'réélection en 2026 (+5)' : 'premier mandat (+0)'}</small></div>
        </dl>
        <section class="panel moves"><h3>Actions<small>${plural(c.moves.length, 'action')}</small></h3><ol>${c.moves.map(m => `<li><p>${esc(m.name)}</p><em>${esc(m.kind)}${m.src ? ` · <a href="${esc(m.src.url)}" target="_blank" rel="noopener">${esc(m.src.label)}${m.src.primary ? '' : ' · source secondaire'}</a>` : ''}</em><b>${c.atk}</b></li>`).join('')}</ol></section>
        <dl class="facts">
          <div><dt>${c.party === 'div' ? 'Étiquette' : 'Parti'}</dt><dd>${esc(c.party === 'div' ? c.label : p.name)}</dd></div>
          ${c.kind === 'mayor' ? `<div><dt>Commune</dt><dd>${esc(c.place)}${c.dept && c.dept !== c.place ? ` (${esc(c.dept)})` : ''}</dd></div>${c.pop ? `<div><dt>Population</dt><dd>${c.pop.toLocaleString('fr-FR')} hab.</dd></div>` : ''}` : ''}
          ${c.candidate ? `<div><dt>Présidentielle</dt><dd>${esc(c.candidate)}</dd></div>` : ''}
          <div><dt>Exemplaires</dt><dd>${count(id)}</dd></div>
        </dl>
        ${c.kind === 'mayor' && !c.bio ? '' : `<section class="panel bio"><h3>Parcours</h3>${c.bio ? `<p class="born">Naissance : ${esc(c.bio.born)}</p><ul>${c.bio.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul><a href="${esc(c.bio.src)}" target="_blank" rel="noopener">Wikipédia, lu le ${CHECKED_ON}${icon('external')}</a>` : '<p class="born">Biographie à compléter : aucune source vérifiée trouvée.</p>'}</section>`}
        ${c.photo ? `<p class="srcline">Photo : <a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.photo.author)}, ${esc(c.photo.license)}, via Wikimedia Commons</a></p>` : ''}
        <p class="srcline">${c.kind === 'mayor' ? 'Élection' : 'Fonction'} : ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label || '')} · vérifié le ${CHECKED_ON}</p>
      </div></div>`;
    sheet.hidden = false; sheet.scrollTop = 0; document.body.classList.add('no-scroll');
  }
  function closeSheet() {
    if (sheet.hidden || sheet.classList.contains('closing')) return;
    const done = () => { sheet.classList.remove('closing', 'vt'); sheet.hidden = true; sheet.innerHTML = ''; document.body.classList.remove('no-scroll'); paint(); };
    if (reduced()) return done();
    sheet.classList.add('closing'); setTimeout(done, 340);
  }
  /* Ouverture avec morphing de la vignette vers la grande carte */
  function openCardFrom(el, id) {
    if (!document.startViewTransition || reduced()) return openCard(id);
    el.style.viewTransitionName = 'hero'; document.documentElement.dataset.nav = 'sheet';
    const t = document.startViewTransition(() => { el.style.viewTransitionName = ''; openCard(id); sheet.classList.add('vt'); const h = $('.hero-card', sheet); if (h) h.style.viewTransitionName = 'hero'; });
    t.finished.finally(() => { const h = $('.hero-card', sheet); if (h) h.style.viewTransitionName = ''; delete document.documentElement.dataset.nav; });
  }
  /* Glisser la fiche vers le bas pour la fermer */
  (() => {
    let y0 = null, dy = 0, panel = null;
    const start = y => { if (sheet.hidden || sheet.scrollTop > 0) return; panel = $('.sheet-panel', sheet); y0 = y; dy = 0; };
    const move = (y, e) => { if (y0 === null || !panel) return; dy = Math.max(0, y - y0); if (dy > 4 && e.cancelable) e.preventDefault(); panel.style.transition = 'none'; panel.style.transform = `translateY(${dy}px)`; sheet.style.setProperty('--dim', String(Math.max(0, 1 - dy / 500))); };
    const end = () => { if (y0 === null || !panel) return; y0 = null; panel.style.transition = ''; if (dy > 110) closeSheet(); else { panel.style.transform = ''; sheet.style.removeProperty('--dim'); } };
    sheet.addEventListener('touchstart', e => start(e.touches[0].clientY), { passive: true });
    sheet.addEventListener('touchmove', e => move(e.touches[0].clientY, e), { passive: false });
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('mousedown', e => { if (e.target.closest('.grabber, .hero-card')) start(e.clientY); });
    addEventListener('mousemove', e => move(e.clientY, e)); addEventListener('mouseup', end);
  })();

  /* Inclinaison holographique de la carte en grand */
  document.addEventListener('pointermove', e => {
    const pk = e.target.closest ? e.target.closest('.home .pack-btn') : null;
    if (pk && !reduced()) { const r = pk.getBoundingClientRect(); pk.style.setProperty('--tx', (((e.clientX - r.left) / r.width - .5) * 16).toFixed(1) + 'deg'); pk.style.setProperty('--ty', ((.5 - (e.clientY - r.top) / r.height) * 12).toFixed(1) + 'deg'); }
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
      <p class="note">Par carte. ${PACK_SIZE} cartes par booster, tous partis confondus. La dernière est au moins peu commune, jamais deux fois la même carte dans un booster. La démo augmente ces taux pour montrer les cartes rares et légendaires.</p>
      <button class="btn btn-ghost" type="button" data-drawer-close>Fermer</button></div>`;
    drawer.hidden = false;
  }
  const closeDrawer = () => { drawer.hidden = true; drawer.innerHTML = ''; };

  /* ───────── Ouverture : une carte à la fois ───────── */
  const stage = $('#stage');
  const run = { pulls: [], before: null, i: 0, flipped: false, timer: 0, seq: 0, legend: false, force: false };
  function openBooster(forceLegend = false) {
    if (state.tokens < 1) { toast('Plus de boosters. Ajoutez-en depuis Sources, rubrique Démo.'); return; }
    closeDrawer(); if (!sheet.hidden) { sheet.hidden = true; sheet.innerHTML = ''; }
    Object.assign(run, { pulls: [], before: null, i: 0, flipped: false, legend: false, force: forceLegend });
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
    state.tokens -= 1; run.pulls = drawPack(run.force); preload(run.pulls); state.recent = [...new Set([...run.pulls.slice().reverse(), ...(state.recent || [])])].slice(0, 20); run.before = new Set(Object.keys(state.owned).filter(isOwned));
    save(); renderChrome();
    $('.hint', stage).textContent = ' ';
    $('.pack', btn).classList.add('opening');
    await wait(1000);
    if (!stage.hidden) showReveal(0);
  }
  function showReveal(i) {
    run.i = i; run.flipped = false; run.legend = false; run.seq++;
    stage.classList.remove('legend-mode');
    const c = byId.get(run.pulls[i]);
    stage.style.setProperty('--pc', partyById.get(c.party).color);
    if (c.rarity === 'legend') return legendReveal(c);
    $('#st-inner', stage).innerHTML = `<div class="reveal">
      <span class="pips">${run.pulls.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('')}</span>
      <div class="flip r-${c.rarity} ${rank(c) >= 3 ? 'tease' : ''}"><span class="flip-inner"><span class="face face-back">${cardBack()}</span><span class="face face-front">${cardHTML(c, { tag: 'div', isNew: !run.before.has(c.id) })}</span></span></div>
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
    if (!$('.face-front .card', f)) $('.face-front', f).innerHTML = cardHTML(c, { tag: 'div', isNew: !run.before.has(id) });
    f.classList.add('flipped');
    $('.reveal .rar-line', stage).classList.add('show');
    $('.reveal .hint', stage).textContent = run.i < run.pulls.length - 1 ? 'Touchez pour continuer' : 'Touchez pour voir le résumé';
    if (c.rarity === 'legend') { legendFinish(); return; }
  }
  function advance() {
    if (run.legend && !run.flipped) return legendSkip();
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
    run.seq++; run.legend = false; stage.classList.remove('legend-mode');
    stage.style.removeProperty('--pc');
    $('#st-inner', stage).innerHTML = `<div class="st-step">
      <p class="st-title">${fresh.length ? plural(fresh.length, 'nouvelle carte', 'nouvelles cartes') : 'Que des doublons'}</p>
      <div class="summary">${run.pulls.map(id => cardHTML(byId.get(id), { compact: true, isNew: fresh.includes(id) })).join('')}</div>
      <div class="st-actions"><button class="btn btn-main" type="button" data-open>Ouvrir un autre booster</button>
      <button class="link-btn" type="button" data-stage-close>Terminer</button></div></div>`;
    renderChrome();
  }
  function closeStage(rerender = true) {
    clearTimeout(run.timer); run.seq++; run.legend = false; stage.classList.remove('legend-mode'); stage.hidden = true; stage.innerHTML = '';
    document.body.classList.remove('no-scroll'); if (rerender) render();
  }
  function burst(n, palette) {
    const box = $('#fx', stage); if (!box || reduced()) return;
    const cols = palette || ['#ffffff', '#ffd76a', '#9be7ff', '#ff9bd2', getComputedStyle(stage).getPropertyValue('--pc') || '#fff'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
      s.style.background = cols[i % cols.length];
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      s.style.animationDelay = Math.random() * .15 + 's';
      box.appendChild(s); setTimeout(() => s.remove(), 1600);
    }
  }


  /* ───────── Révélation légendaire ─────────
     1. la carte, de dos, devant les grilles de l'Élysée, de nuit ;
     2. la caméra se rapproche, le drapeau du parti se lève derrière la carte ;
     3. la déclaration de candidature s'écrit à l'écran, avec sa source ;
     4. éclair blanc, le drapeau tricolore remplit l'écran et la carte se retourne.
     Un toucher passe directement à la fin. */
  const waveFlag = (inner, n = 18) => `<span class="wflag" style="--n:${n}">${Array.from({ length: n }, (_, k) => `<i style="--k:${k}"><b>${inner}</b></i>`).join('')}</span>`;
  const elyseeSVG = () => `<svg class="ely" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070f"/><stop offset="1" stop-color="#1a2140"/></linearGradient>
      <linearGradient id="g-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc6b4"/><stop offset="1" stop-color="#8d8573"/></linearGradient>
      <linearGradient id="g-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a40"/><stop offset="1" stop-color="#121216"/></linearGradient>
      <radialGradient id="g-lamp"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>
      <linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b8862b"/></linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#g-sky)"/>
    <g fill="#fff" opacity=".7"><circle cx="40" cy="30" r=".8"/><circle cx="120" cy="18" r=".6"/><circle cx="300" cy="26" r=".9"/><circle cx="360" cy="52" r=".6"/><circle cx="210" cy="12" r=".7"/><circle cx="80" cy="64" r=".5"/></g>
    <g class="ely-house">
      <rect x="40" y="118" width="320" height="96" fill="url(#g-stone)" opacity=".42"/>
      <rect x="34" y="110" width="332" height="10" fill="#6d6659" opacity=".6"/>
      <path d="M150 110 L200 82 L250 110 Z" fill="#b9b09d" opacity=".55"/>
      <rect x="150" y="110" width="100" height="104" fill="#d8cfbd" opacity=".5"/>
      ${[160, 176, 192, 208, 224, 240].map(x => `<rect x="${x - 3}" y="122" width="6" height="88" fill="#efe8da" opacity=".45"/>`).join('')}
      ${[56, 80, 104, 128, 272, 296, 320, 344].map(x => `<rect x="${x - 6}" y="128" width="12" height="20" rx="1" fill="#ffd98a" opacity=".55"/><rect x="${x - 6}" y="166" width="12" height="22" rx="1" fill="#ffd98a" opacity=".42"/>`).join('')}
      <rect x="190" y="176" width="20" height="38" fill="#ffcf73" opacity=".7"/>
      <line x1="200" y1="82" x2="200" y2="58" stroke="#ddd" stroke-width="1.2"/>
      <rect x="200" y="58" width="5" height="10" fill="#1f3f9c"/><rect x="205" y="58" width="5" height="10" fill="#fff"/><rect x="210" y="58" width="5" height="10" fill="#d6283c"/>
    </g>
    <rect x="0" y="214" width="400" height="86" fill="url(#g-ground)"/>
    <g class="ely-gate">
      <rect x="0" y="196" width="118" height="104" fill="#3e3a33"/><rect x="282" y="196" width="118" height="104" fill="#3e3a33"/>
      <rect x="0" y="192" width="118" height="6" fill="#5b554a"/><rect x="282" y="192" width="118" height="6" fill="#5b554a"/>
      <rect x="104" y="150" width="30" height="150" fill="#d9d0bd"/><rect x="266" y="150" width="30" height="150" fill="#d9d0bd"/>
      <rect x="100" y="144" width="38" height="10" fill="#efe7d6"/><rect x="262" y="144" width="38" height="10" fill="#efe7d6"/>
      <circle cx="119" cy="132" r="22" fill="url(#g-lamp)"/><circle cx="281" cy="132" r="22" fill="url(#g-lamp)"/>
      <rect x="114" y="124" width="10" height="20" rx="2" fill="#2a2620"/><rect x="276" y="124" width="10" height="20" rx="2" fill="#2a2620"/>
      <rect x="116" y="127" width="6" height="12" fill="#ffe2a0"/><rect x="278" y="127" width="6" height="12" fill="#ffe2a0"/>
      ${Array.from({ length: 17 }, (_, k) => { const x = 140 + k * 7.5; const top = 176 - Math.round(Math.sin(k / 16 * Math.PI) * 14); return `<line x1="${x}" y1="${top}" x2="${x}" y2="300" stroke="#1b1b1f" stroke-width="2.2"/><path d="M${x - 2} ${top} L${x} ${top - 6} L${x + 2} ${top} Z" fill="url(#g-gold)"/>`; }).join('')}
      <rect x="134" y="226" width="132" height="4" fill="#1b1b1f"/><rect x="134" y="268" width="132" height="4" fill="#1b1b1f"/>
      <path d="M134 190 Q200 150 266 190" fill="none" stroke="url(#g-gold)" stroke-width="2.4"/>
      <circle cx="200" cy="160" r="7" fill="none" stroke="url(#g-gold)" stroke-width="2"/>
    </g>
  </svg>`;
  async function legendReveal(c) {
    const p = partyById.get(c.party), seq = run.seq, alive = () => seq === run.seq && !stage.hidden;
    run.legend = true;
    stage.classList.add('legend-mode');
    const pips = `<span class="pips">${run.pulls.map((_, k) => `<i class="${k < run.i ? 'done' : k === run.i ? 'on' : ''}"></i>`).join('')}</span>`;
    $('#st-inner', stage).innerHTML = `<div class="reveal lg" style="--pc:${p.color};--pink:${p.ink}">
      ${pips}
      <div class="lg-scene p0">
        <div class="lg-world">${elyseeSVG()}</div>
        <div class="lg-tri">${waveFlag('<span class="tri"><i></i><i></i><i></i></span>', 22)}</div>
        <div class="lg-urn" aria-hidden="true">
          <div class="urn-ballot" style="--bc:${p.color}"><small>Bulletin de vote</small><em>${esc(p.short)}</em></div>
          <div class="urn-box"><span class="urn-lid"><i></i></span><span class="urn-glass"><b></b><b></b><b></b><b class="urn-new" style="--bc:${p.color}"></b><span class="urn-tag">Élection présidentielle 2027</span></span><span class="urn-base"></span></div>
        </div>
        <div class="lg-flash"></div>
        <figure class="lg-quote"><blockquote></blockquote><figcaption></figcaption></figure>
        <p class="lg-place">Palais de l'Élysée · Paris</p>
        <div class="lg-card"><div class="flip r-legend"><span class="flip-inner"><span class="face face-back">${cardBack()}</span><span class="face face-front">${cardHTML(c, { tag: 'div', isNew: !run.before.has(c.id) })}</span></span></div></div>
      </div>
      ${rarLine(c.rarity)}<p class="hint">Touchez pour passer</p></div>`;
    if (!$('.st-skip', stage)) stage.insertAdjacentHTML('beforeend', `<button class="link-btn st-skip" type="button" data-skip>Tout révéler ${icon('skip')}</button>`);
    if (reduced()) return legendSkip();
    const scene = $('.lg-scene', stage), set = k => scene.className = 'lg-scene ' + k;
    await wait(300); if (!alive()) return; set('p1');               // plan large devant les grilles
    await wait(1500); if (!alive()) return; set('p1 p2');            // la caméra avance, drapeau du parti
    await wait(3500); if (!alive()) return; set('p1 p2 p3');         // citation
    const q = c.quote || { text: '', label: '' };
    const bq = $('.lg-quote blockquote', scene), cap = $('.lg-quote figcaption', scene);
    const full = `« ${q.text} »`;
    bq.textContent = full; cap.textContent = '';
    await wait(Math.min(4800, 2600 + full.length * 18)); if (!alive()) return;
    legendSkip();
  }
  function legendSkip() {
    const scene = $('.lg-scene', stage); if (!scene || run.flipped) return;
    run.seq++;
    const c = byId.get(run.pulls[run.i]), q = c.quote;
    if (q) { $('.lg-quote blockquote', scene).textContent = `« ${q.text} »`; $('.lg-quote figcaption', scene).textContent = ''; }
    scene.className = 'lg-scene p1 p2 p3 p4';
    setTimeout(flip, reduced() ? 0 : 420);
  }
  function legendFinish() {
    const scene = $('.lg-scene', stage); if (!scene) return;
    scene.classList.add('p5');
    $('.reveal .hint', stage).textContent = run.i < run.pulls.length - 1 ? 'Touchez pour continuer' : 'Touchez pour voir le résumé';
  }

  /* ───────── Toasts ───────── */
  addEventListener('pointerout', e => { const pk = e.target.closest && e.target.closest('.home .pack-btn'); if (pk && !pk.contains(e.relatedTarget)) { pk.style.removeProperty('--tx'); pk.style.removeProperty('--ty'); } });
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
  }

  /* ───────── Swipe : la carte suit le doigt ───────── */
  let swallowClick = false;
  function swipeable(getEl, onSwipe, opts = {}) {
    let x0 = null, y0 = 0, dx = 0, el = null, horiz = null;
    const down = e => { el = getEl(e); if (!el) return; x0 = e.clientX; y0 = e.clientY; dx = 0; horiz = null; };
    const move = e => {
      if (x0 === null || !el) return;
      dx = e.clientX - x0; const dy = e.clientY - y0;
      if (horiz === null && Math.hypot(dx, dy) > 8) horiz = Math.abs(dx) > Math.abs(dy);
      if (!horiz) return;
      if (e.cancelable) e.preventDefault();
      el.style.transition = 'none';
      el.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
      el.style.opacity = String(Math.max(.35, 1 - Math.abs(dx) / 600));
    };
    const up = () => {
      if (x0 === null || !el) return;
      const target = el, d = dx, h = horiz; x0 = null; el = null;
      if (!h) return;
      swallowClick = true; setTimeout(() => { swallowClick = false; }, 60);
      const far = Math.abs(d) > (opts.threshold || 70);
      target.style.transition = 'transform .32s cubic-bezier(.22,1,.36,1), opacity .32s';
      if (far && onSwipe(d < 0 ? 1 : -1, target) !== false) {
        target.style.transform = `translateX(${d < 0 ? -140 : 140}vw) rotate(${d < 0 ? -18 : 18}deg)`; target.style.opacity = '0';
      } else { target.style.transform = ''; target.style.opacity = ''; }
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  /* Ouverture du booster : glisser la carte pour passer à la suivante */
  swipeable(e => (!stage.hidden && (!run.legend || run.flipped) && e.target.closest('.reveal .flip')) || null, (dir, el) => {
    if (!run.flipped) { el.style.transform = ''; el.style.opacity = ''; flip(); return false; }
    setTimeout(() => { if (run.i < run.pulls.length - 1) showReveal(run.i + 1); else summary(); }, 200);
  });
  /* Fiche carte : glisser à gauche ou à droite pour voir la carte suivante ou précédente */
  swipeable(e => (!sheet.hidden && e.target.closest('.sheet .hero-card')) || null, (dir, el) => {
    const ids = [...document.querySelectorAll('#view button.card[data-id]')].map(b => b.dataset.id);
    const cur = el.dataset.id, k = ids.indexOf(cur), next = ids[k + dir];
    if (k < 0 || !next) return false;
    setTimeout(() => { openCard(next); const h = $('.hero-card', sheet); if (h && !reduced()) h.animate([{ transform: `translateX(${dir * 60}vw) rotate(${dir * 8}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }); }, 160);
  });

  /* ───────── Événements ───────── */
  document.addEventListener('click', e => {
    if (swallowClick) { swallowClick = false; return; }
    const q = s => e.target.closest(s);
    let el;
    if (q('button, a, .card') && navigator.vibrate) try { navigator.vibrate(6); } catch (_) {}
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
    if ((el = q('button.card[data-id]'))) return openCardFrom(el, el.dataset.id);
    if ((el = q('[data-locked]'))) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return toast('Pas encore obtenue. Ouvrez des boosters pour la trouver.'); }
    if (q('[data-drawer]')) return openDrawer();
    if (q('[data-drawer-close]') || e.target === drawer) return closeDrawer();
    if ((el = q('[data-demo]'))) {
      const k = el.dataset.demo;
      if (k === 'tokens') state.tokens += 10;
      if (k === 'legend') { state.tokens += 1; save(); return openBooster(true); }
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
  (() => {
    const sp = $('#splash'); if (!sp) return;
    let seen = false; try { seen = sessionStorage.getItem('scrutin-splash') === '1'; sessionStorage.setItem('scrutin-splash', '1'); } catch (_) {}
    if (seen || reduced()) { sp.remove(); return; }
    sp.classList.add('play'); setTimeout(() => sp.classList.add('out'), 1500); setTimeout(() => sp.remove(), 2200);
  })();
})();
