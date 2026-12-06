/* TCG Présidentielle 2027 — interface (v2). Vanilla JS, s'appuie sur engine.js (window.TCG)
   et sur les données vérifiées de la v1 (window.SCRUTIN). Aucune transaction réelle : tout est en démonstration. */
(() => {
  'use strict';
  const T = window.TCG, S = window.SCRUTIN;
  const IMG = window.IMG_BASE || '';
  const V1_URL = window.V1_URL || '../presidentielle/index.html';
  const CAT = T.buildCatalog(S.CARDS);
  const byId = new Map(CAT.map(c => [c.id, c]));
  const NEUTRE = { id: 'neutre', name: 'Coups politiques', short: 'Coup politique', color: '#c9a55a' };
  const partyById = new Map(S.PARTIES.map(p => [p.id, p]).concat([['neutre', NEUTRE]]));
  const partyOf = c => partyById.get(c.party) || NEUTRE;
  const RANK = r => T.RARITIES.indexOf(r);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? 0 : ms));
  const fmt = n => n.toLocaleString('fr-FR');
  const SHORT = { 'action-493': '49.3', 'action-censure': 'Censure', 'action-sondage': 'Sondage', 'action-meeting': 'Meeting', 'action-ralliement': 'Ralliement', 'action-500': '500' };

  const ICONS = {
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/>',
    grid: '<rect x="4" y="4" width="7" height="9" rx="1.5"/><rect x="13" y="4" width="7" height="9" rx="1.5"/><rect x="4" y="15" width="7" height="5" rx="1.5"/><rect x="13" y="15" width="7" height="5" rx="1.5"/>',
    debate: '<path d="M12 3v9"/><rect x="9" y="3" width="6" height="9" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8 21h8"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    pack: '<path d="M7 3h10l1 3-1 15H7L6 6z"/><path d="M6.5 6h11"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.8l-5.5 2.9 1.2-6.1-4.5-4.2 6.1-.8z"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>'
  };
  const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

  /* Ornements des cadres */
  const FLEURON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1.8 2.6 2.6 5.2 1.4 8.2L12 12l-1.4-2.8C9.4 6.2 10.2 3.6 12 1zM12 12c-1.6-2.6-4.6-3.4-6.6-1.8-1.6 1.3-1.2 3.6.6 4 1.3.3 2-.6 1.7-1.5.9.3 2.6.1 4.3-.7zM12 12c1.6-2.6 4.6-3.4 6.6-1.8 1.6 1.3 1.2 3.6-.6 4-1.3.3-2-.6-1.7-1.5-.9.3-2.6.1-4.3-.7zM8 12.6h8v1.6H8zM11.2 14.2h1.6V20l-.8 2-.8-2z"/></svg>';
  const HEMI = (() => { let d = ''; [[9, 7], [13, 10], [17, 13], [21, 16]].forEach(([r, n]) => { for (let i = 0; i < n; i++) { const a = Math.PI * i / (n - 1); d += `<circle cx="${(24 - Math.cos(a) * r).toFixed(1)}" cy="${(23 - Math.sin(a) * r).toFixed(1)}" r="1.05"/>`; } }); return `<svg viewBox="0 0 48 25" aria-hidden="true">${d}</svg>`; })();
  const SIL = '<span class="tc-sil" aria-hidden="true"><svg viewBox="0 0 100 120"><circle cx="50" cy="40" r="19"/><path d="M14 120c0-26 16-42 36-42s36 16 36 42"/></svg></span>';
  window.__SIL2 = SIL;

  /* ───────── État du joueur (démonstration, stocké dans ce navigateur) ───────── */
  const KEY = 'tcg-presidentielle-2027-v2';
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const fresh = () => ({ owned: {}, pity: 0, boosters: 3, gold: 300, xp: 0, tokens: 3, createdAt: Date.now() - 5 * 864e5, trades: { n: 0 }, parrainages: 0,
    wish: [], offers: [], deck: null, match: null, stats: { w: 0, l: 0, d: 0 }, pass: false, backs: ['classique'], back: 'classique', ch: null, day: null, opened: 0 });
  let state;
  try { state = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { state = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* stockage indisponible */ } };
  const owned = id => state.owned[id] || 0;
  const level = () => 1 + Math.floor(state.xp / 300);
  function daily() {
    const d = dayKey(); if (state.day === d) return;
    state.day = d; state.boosters = Math.min(state.boosters + (state.pass ? 3 : 2), 12); state.tokens = Math.max(state.tokens, 3);
    state.trades = { n: 0 }; state.ch = { opened: 0, played: 0, won: 0, claimed: [] }; save();
  }
  daily();
  const CHALLENGES = [
    { id: 'open', label: 'Ouvrir 2 boosters', key: 'opened', goal: 2, gold: 50 },
    { id: 'play', label: 'Jouer un Grand Débat', key: 'played', goal: 1, gold: 75 },
    { id: 'win', label: 'Remporter un Grand Débat', key: 'won', goal: 1, gold: 120 }
  ];

  /* ───────── Cartes ───────── */
  const photoHTML = (c, lazy) => c.photo
    ? `<img src="${esc(IMG + c.photo.file)}" alt="" ${lazy ? 'loading="lazy"' : ''} decoding="async" style="object-position:${esc(c.photo.focus || '50% 22%')}" onerror="this.parentNode.insertAdjacentHTML('beforeend',window.__SIL2);this.remove()">`
    : SIL;
  function frameDeco(c) {
    if (c.frame === 'ELYSEE_FLEUR_DE_LYS') return `<span class="fl fl1">${FLEURON}</span><span class="fl fl2">${FLEURON}</span><span class="tc-tri"><i></i><i></i><i></i></span>`;
    if (c.frame === 'ASSEMBLEE_NATIONALE') return `<span class="tc-hemi">${HEMI}</span>`;
    if (c.frame === 'MAIRIE') return '<span class="tc-sash"><i></i><i></i><i></i></span>';
    return '';
  }
  function cardHTML(c, o = {}) {
    const p = partyOf(c), w = o.w || 160, tag = o.tag || 'button', act = c.type === 'ACTION';
    const role = c.type === 'PRESIDENTIEL' ? 'Candidat·e à l\'Élysée' : act ? c.text : c.role;
    const place = c.type === 'PRESIDENTIEL' ? p.name : c.place;
    return `<${tag} class="tc f-${c.frame} r-${c.rarity}${w < 130 ? ' sm' : ''} ${o.cls || ''}" data-id="${c.id}" style="--w:${w}px;--pc:${p.color}" ${tag === 'button' ? 'type="button"' : ''} aria-label="${esc(c.name)}, ${esc(T.RARITY_LABEL[c.rarity])}">
      <span class="tc-in">
        ${act ? `<span class="tc-medal"><span class="tm-ring"></span><b>${esc(SHORT[c.id] || c.name)}</b></span>` : `<span class="tc-art">${photoHTML(c, o.lazy)}</span>`}
        ${frameDeco(c)}
        <span class="tc-head"><span class="tc-cost" title="Coût en influence">${c.cost}</span><span class="tc-party">${esc(act ? 'Coup politique' : (c.label || p.short))}</span></span>
        <span class="tc-cap"><span class="tc-name">${esc(c.name)}</span><span class="tc-role">${esc(role)}</span>${act ? '' : `<span class="tc-place">${esc(place)}</span>`}
          <span class="tc-foot">${act ? '' : `<span class="tc-stats">ATQ <b>${c.atk}</b> · DEF <b>${c.def}</b></span>`}<span class="tc-gems">${'<i></i>'.repeat(RANK(c.rarity) + 1)}</span></span></span>
      </span>
      ${o.isNew ? '<span class="tc-new">Nouvelle !</span>' : ''}${o.count > 1 ? `<span class="tc-count">×${o.count}</span>` : ''}
    </${tag}>`;
  }
  const backHTML = () => `<span class="tc-back back-${esc(state.back)}"><span class="tb-seal">27</span><span class="tb-word">Présidentielle</span></span>`;
  const sortCards = (a, b) => RANK(b.rarity) - RANK(a.rarity) || a.name.localeCompare(b.name, 'fr');

  /* ───────── Navigation ───────── */
  const ROUTES = [
    { id: 'accueil', label: 'Accueil', icon: 'home' },
    { id: 'collection', label: 'Collection', icon: 'grid' },
    { id: 'debat', label: 'Débat', icon: 'debate' },
    { id: 'echanges', label: 'Échanges', icon: 'swap' },
    { id: 'sources', label: 'Sources', icon: 'info' }
  ];
  const TITLES = { accueil: 'Accueil', collection: 'Collection', debat: 'Le Grand Débat', echanges: 'Échanges et boutique', sources: 'Règles et sources' };
  const route = () => { const [r, arg] = decodeURIComponent(location.hash.slice(1)).split('/'); return ROUTES.some(x => x.id === r) ? { r, arg } : { r: 'accueil' }; };
  let ui = { q: '', rar: null, type: null, sel: null, seg: 'echanges', deckDraft: null };

  function chrome() {
    const { r, arg } = route();
    const sub = r === 'collection' && arg ? (partyById.get(arg) || {}).name : r === 'debat' && arg === 'deck' ? 'Mon deck' : null;
    $('#tn-left').innerHTML = sub ? `<a class="tn-back" href="#${r}">${icon('left')}<span>${r === 'debat' ? 'Débat' : 'Collection'}</span></a>` : '<span class="tn-seal"><i></i></span>';
    $('#tn-title').textContent = sub || TITLES[r];
    $('#tn-right').innerHTML = `<span class="pill">${icon('coin')}<b>${fmt(state.gold)}</b></span>`;
    $('#navbar').innerHTML = ROUTES.map(x => `<a href="#${x.id}" ${x.id === r ? 'aria-current="page"' : ''}>${icon(x.icon)}<span>${x.label}</span></a>`).join('');
  }
  function paint() {
    chrome();
    const { r, arg } = route();
    const v = r === 'collection' ? (arg ? viewParty(arg) : viewCollection()) : r === 'debat' ? (arg === 'deck' ? viewDeck() : viewDebate())
      : r === 'echanges' ? viewTrade() : r === 'sources' ? viewSources() : viewHome();
    $('#view').innerHTML = v; $('#view').dataset.route = r;
  }
  let last = null;
  function render(keepScroll) {
    const r = route().r, changed = last !== null && last !== r; last = r;
    const go = () => { paint(); if (!keepScroll) scrollTo(0, 0); };
    if (changed && document.startViewTransition && !reduced()) document.startViewTransition(go); else go();
  }
  addEventListener('hashchange', () => { ui.sel = null; render(); });

  /* ───────── Accueil ───────── */
  function totals() {
    const all = CAT.length, got = CAT.filter(c => owned(c.id) > 0).length;
    return { all, got, pct: Math.round(got / all * 100) };
  }
  function viewHome() {
    const lv = level(), xpIn = state.xp % 300, t = totals(), left = T.PITY_LIMIT - state.pity;
    return `<section class="home">
      <div class="player">
        <span class="lv"><small>Niv.</small><b>${lv}</b></span>
        <span class="xp"><span class="xp-top"><b>Niveau ${lv}</b><small>${xpIn} / 300 XP</small></span><span class="bar"><i style="width:${xpIn / 3}%"></i></span></span>
        <span class="pstat">${icon('coin')}<b>${fmt(state.gold)}</b><small>or</small></span>
        <span class="pstat">${icon('pack')}<b>${state.boosters}</b><small>boosters</small></span>
      </div>
      <button class="hero-pack" id="open-pack" type="button" ${state.boosters ? '' : 'aria-disabled="true"'}>
        <span class="hp-guil"></span>
        <span class="hp-txt"><span class="hp-kick">Saison 1 · Les déclarations</span><span class="hp-title">Booster officiel</span><span class="hp-sub">5 cartes · ${fmt(CAT.length)} à collectionner</span>
          <span class="hp-cta">${state.boosters ? 'Ouvrir un booster' : 'Plus de booster aujourd\'hui'}</span></span>
        <span class="hp-pack"><span class="hp-seal">27</span><span class="hp-tri"><i></i><i></i><i></i></span></span>
      </button>
      <details class="panel odds"><summary><span>Probabilités par emplacement</span><small>Garantie légendaire dans ${left} booster${left > 1 ? 's' : ''}</small></summary>
        <table><thead><tr><th>Carte</th>${T.RARITIES.map(r => `<th>${T.RARITY_LABEL[r]}</th>`).join('')}</tr></thead><tbody>
        ${T.SLOT_TABLES.map((tb, i) => `<tr><td>${i < 3 ? (i + 1) : i + 1}</td>${T.RARITIES.map(r => { const x = tb.find(e => e[0] === r); return `<td>${x ? x[1] + ' %' : '—'}</td>`; }).join('')}</tr>`).join('')}
        </tbody></table>
        <p class="note">Au ${T.PITY_LIMIT}<sup>e</sup> booster sans légendaire, la 5<sup>e</sup> carte est forcément légendaire, de préférence une que vous n'avez pas. Pas de doublon dans un même booster.</p>
      </details>
      <div class="panel">
        <h2 class="ph">Défis du jour <small>renouvelés chaque jour</small></h2>
        ${CHALLENGES.map(ch => { const v = Math.min(ch.goal, state.ch[ch.key]), done = v >= ch.goal, got = state.ch.claimed.includes(ch.id);
          return `<div class="chal ${done ? 'done' : ''}"><span class="ch-txt"><b>${ch.label}</b><span class="bar"><i style="width:${v / ch.goal * 100}%"></i></span></span>
            ${got ? `<span class="ch-ok">${icon('check')}Reçu</span>` : `<button class="btn sm ${done ? 'gold' : 'ghost'}" data-claim="${ch.id}" ${done ? '' : 'disabled'}>+${ch.gold} or</button>`}</div>`; }).join('')}
      </div>
      <a class="panel coll-link" href="#collection"><span><b>Collection</b><small>${t.got} / ${t.all} cartes</small></span><span class="ring" style="--p:${t.pct}"><b>${t.pct}%</b></span>${icon('right')}</a>
    </section>`;
  }

  /* ───────── Collection ───────── */
  const GROUPS = () => S.PARTIES.filter(p => CAT.some(c => c.party === p.id)).concat([NEUTRE]);
  function viewCollection() {
    const t = totals();
    const chips = (list, key, lab) => list.map(v => `<button class="chip ${ui[key] === v ? 'on' : ''}" data-filter="${key}" data-v="${v}">${esc(lab(v))}</button>`).join('');
    const q = ui.q.trim().toLowerCase();
    const filtering = q || ui.rar || ui.type;
    let body;
    if (filtering) {
      const res = CAT.filter(c => (!q || (c.name + ' ' + (c.place || '') + ' ' + (c.role || '')).toLowerCase().includes(q)) && (!ui.rar || c.rarity === ui.rar) && (!ui.type || c.type === ui.type)).sort(sortCards);
      body = `<p class="count">${res.length} carte${res.length > 1 ? 's' : ''}${res.length > 60 ? ' · 60 premières affichées' : ''}</p><div class="cgrid">${res.slice(0, 60).map(c => cardHTML(c, { w: 108, lazy: true, cls: owned(c.id) ? '' : 'locked', count: owned(c.id) })).join('')}</div>`;
    } else {
      body = `<div class="list">${GROUPS().map(p => { const mine = CAT.filter(c => c.party === p.id), got = mine.filter(c => owned(c.id)).length, pct = Math.round(got / mine.length * 100);
        return `<a class="row" href="#collection/${p.id}"><span class="sw" style="--pc:${p.color}"></span><span class="rw"><b>${esc(p.name)}</b><span class="bar thin"><i style="width:${pct}%"></i></span></span><span class="rn">${got}/${mine.length}<small>${pct} %</small></span>${icon('right')}</a>`; }).join('')}</div>`;
    }
    return `<section class="coll">
      <div class="panel gprog"><span><b>${t.got}</b> / ${t.all} cartes</span><span class="bar"><i style="width:${t.pct}%"></i></span><small>${t.pct} % de la collection</small></div>
      <label class="search">${icon('search')}<input id="q" type="search" placeholder="Nom, ville, fonction…" value="${esc(ui.q)}" autocomplete="off"></label>
      <div class="chips">${chips(T.RARITIES, 'rar', r => T.RARITY_LABEL[r])}</div>
      <div class="chips">${chips(['PRESIDENTIEL', 'DEPUTE', 'MAIRE', 'ACTION'], 'type', t => T.TYPE_LABEL[t])}</div>
      <div id="cres">${body}</div>
    </section>`;
  }
  function viewParty(pid) {
    const p = partyById.get(pid); if (!p) return viewCollection();
    const mine = CAT.filter(c => c.party === pid).sort(sortCards), got = mine.filter(c => owned(c.id)).length;
    return `<section class="coll"><div class="panel gprog" style="--pc:${p.color}"><span><b>${got}</b> / ${mine.length} cartes</span><span class="bar"><i style="width:${got / mine.length * 100}%"></i></span><small>Tri par rareté puis par nom</small></div>
      <div class="cgrid">${mine.map(c => cardHTML(c, { w: 108, lazy: true, cls: owned(c.id) ? '' : 'locked', count: owned(c.id) })).join('')}</div></section>`;
  }

  /* ───────── Fiche carte ───────── */
  const srcOf = c => typeof c.src === 'string' ? S.SRC[c.src] : c.src;
  function openSheet(id) {
    const c = byId.get(id); if (!c) return;
    const p = partyOf(c), src = srcOf(c), n = owned(id), wished = state.wish.includes(id);
    const sheet = $('#sheet');
    sheet.innerHTML = `<div class="sh-back" data-close></div><div class="sh-body">
      <button class="sh-x" data-close aria-label="Fermer">${icon('close')}</button>
      <div class="sh-card">${cardHTML(c, { w: 236, tag: 'div' })}</div>
      <h2>${esc(c.name)}</h2>
      <p class="sh-sub">${esc(T.RARITY_LABEL[c.rarity])} · ${esc(T.TYPE_LABEL[c.type])} · ${esc(c.type === 'ACTION' ? 'Neutre' : p.name)}</p>
      <dl class="facts">
        <div><dt>Coût</dt><dd>${c.cost} influence</dd></div>
        ${c.type === 'ACTION' ? `<div><dt>Effet</dt><dd>${esc(c.text)}</dd></div>` : `<div><dt>Fonction</dt><dd>${esc(c.role)}</dd></div><div><dt>Territoire</dt><dd>${esc(c.place)}</dd></div><div><dt>ATQ / DEF</dt><dd>${c.atk} / ${c.def}</dd></div>`}
        <div><dt>Arène favorite</dt><dd>${esc((T.ARENAS.find(a => a.bonusType === c.type) || { label: '—' }).label)}${T.ARENAS.find(a => a.bonusType === c.type) ? ` (+${T.ARENAS.find(a => a.bonusType === c.type).bonus})` : ''}</dd></div>
        <div><dt>Exemplaires</dt><dd>${n}</dd></div>
      </dl>
      ${c.quote ? `<blockquote class="quote">« ${esc(c.quote.text)} »<a href="${esc(c.quote.url)}" target="_blank" rel="noopener">${esc(c.quote.label)}${icon('ext')}</a></blockquote>` : ''}
      <div class="sh-actions">${n ? '' : `<button class="btn ${wished ? 'gold' : 'ghost'}" data-wish="${id}">${icon('star')}${wished ? 'Dans ma wishlist' : 'Ajouter à ma wishlist'}</button>`}</div>
      <p class="sh-src">${src ? `Source : <a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.label)}</a>` : ''}${c.photo ? `<br>Photo : ${esc(c.photo.author)}, <a href="${esc(c.photo.url)}" target="_blank" rel="noopener">${esc(c.photo.license)}</a>, Wikimedia Commons` : ''}</p>
    </div>`;
    sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('on'));
  }
  function closeSheet() { const s = $('#sheet'); s.classList.remove('on'); setTimeout(() => { s.hidden = true; s.innerHTML = ''; }, reduced() ? 0 : 260); }

  /* ───────── Ouverture d'un booster ───────── */
  let run = null;
  function preload(ids) { return Promise.all(ids.map(id => { const c = byId.get(id); if (!c.photo) return null; const im = new Image(); im.src = IMG + c.photo.file; return (im.decode ? im.decode() : Promise.resolve()).catch(() => {}); })); }
  async function openPack() {
    if (state.boosters < 1) return toast('Plus de booster : deux nouveaux chaque jour, ou passez par la boutique.');
    state.boosters -= 1;
    const res = T.openBooster(CAT, state.owned, state.pity);
    state.pity = res.pityCounter;
    const pulls = res.cards.map(id => ({ id, isNew: !(owned(id) > 0) }));
    pulls.forEach(p => { state.owned[p.id] = owned(p.id) + 1; });
    state.xp += 60; state.ch.opened += 1; state.opened += 1; save();
    const best = pulls.reduce((b, p, i) => { const c = byId.get(p.id), x = byId.get(pulls[b].id); return RANK(c.rarity) > RANK(x.rarity) || (RANK(c.rarity) === RANK(x.rarity) && c.atk + c.def > x.atk + x.def) ? i : b; }, 0);
    run = { pulls, shown: new Set(), best, pity: res.pityTriggered, busy: false };
    preload(res.cards);
    const st = $('#stage');
    st.innerHTML = `<div class="st-top"><span>Booster · S1</span>${res.pityTriggered ? '<span class="st-pity">Légendaire garanti</span>' : ''}<button class="sh-x" id="st-x" aria-label="Fermer">${icon('close')}</button></div>
      <div class="st-sealed" id="sealed"><span class="sp-pack"><span class="hp-guil"></span><span class="hp-seal">27</span><span class="sp-name">Présidentielle 2027</span><span class="hp-tri"><i></i><i></i><i></i></span><span class="sp-tear"></span></span><p class="st-hint">Touchez pour ouvrir</p></div>
      <div class="st-cards" id="st-cards" hidden>${pulls.map((p, i) => `<button class="flip" data-i="${i}" type="button" aria-label="Révéler la carte ${i + 1}"><span class="flip-in"><span class="fb">${backHTML()}</span><span class="ff">${cardHTML(byId.get(p.id), { w: 112, tag: 'span', isNew: p.isNew })}</span></span></button>`).join('')}</div>
      <p class="st-best" id="st-best" hidden></p>
      <div class="st-actions" id="st-actions" hidden><button class="btn ghost" id="reveal-all">Tout révéler</button><button class="btn gold" id="st-next" hidden>Continuer</button><button class="btn ghost" id="st-share" hidden>${icon('share')}Partager en Story</button></div>
      <div class="urn-wrap" id="urn" hidden></div>`;
    st.hidden = false; requestAnimationFrame(() => st.classList.add('on'));
    render(true);
  }
  async function tearPack() {
    if (!run || run.opened) return; run.opened = true;
    $('#sealed').classList.add('torn'); await wait(650);
    $('#sealed').hidden = true; $('#st-cards').hidden = false; $('#st-actions').hidden = false;
    $$('#st-cards .flip').forEach((f, i) => { f.style.animationDelay = (i * 70) + 'ms'; f.classList.add('deal'); });
  }
  async function urnScene(c) {
    const u = $('#urn');
    u.innerHTML = `<div class="urn"><svg viewBox="0 0 200 220" aria-hidden="true"><rect class="u-box" x="30" y="80" width="140" height="120" rx="6"/><rect class="u-lid" x="22" y="68" width="156" height="14" rx="3"/><rect class="u-slot" x="70" y="72" width="60" height="5" rx="2"/><g class="u-ballot"><rect x="78" y="4" width="44" height="58" rx="2"/><path d="M78 6 100 30 122 6"/></g></svg>
      ${c.quote ? `<p class="u-quote">« ${esc(c.quote.text)} »</p>` : ''}<p class="u-cap">Carte légendaire</p></div>`;
    u.hidden = false; requestAnimationFrame(() => u.classList.add('on'));
    await wait(c.quote ? 2600 : 1600);
    u.classList.remove('on'); await wait(300); u.hidden = true;
  }
  async function reveal(i) {
    if (!run || run.shown.has(i) || run.busy) return;
    const c = byId.get(run.pulls[i].id);
    run.busy = true;
    if (c.rarity === 'LEGENDAIRE') await urnScene(c);
    run.shown.add(i);
    $(`#st-cards .flip[data-i="${i}"]`).classList.add('on', 'r-' + c.rarity);
    run.busy = false;
    if (run.shown.size === run.pulls.length) done();
  }
  async function revealAll() { for (let i = 0; i < run.pulls.length; i++) { if (!run.shown.has(i)) { await reveal(i); await wait(260); } } }
  function done() {
    const b = run.pulls[run.best], c = byId.get(b.id);
    $(`#st-cards .flip[data-i="${run.best}"]`).classList.add('best');
    const bt = $('#st-best'); bt.hidden = false; bt.innerHTML = `La plus rare : <b>${esc(c.name)}</b> · ${esc(T.RARITY_LABEL[c.rarity])}`;
    $('#reveal-all').hidden = true; $('#st-next').hidden = false; $('#st-share').hidden = false;
  }
  function closeStage() { const st = $('#stage'); st.classList.remove('on'); setTimeout(() => { st.hidden = true; st.innerHTML = ''; run = null; render(true); }, reduced() ? 0 : 280); }

  /* Image 9:16 pour une Story : dessinée localement, rien n'est envoyé */
  const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const METAL = { COMMUNE: ['#5c4a37', '#b08e64'], PEU_COMMUNE: ['#7d8596', '#e2e6ee'], RARE: ['#7d6838', '#e4cf95'], EPIQUE: ['#8a6a24', '#f0d48a'], LEGENDAIRE: ['#9a7426', '#fbe7a6'] };
  async function story() {
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0e1a40'); bg.addColorStop(1, '#070d22'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(201,165,90,.07)'; g.lineWidth = 2; for (let r = 40; r < 1400; r += 22) { g.beginPath(); g.arc(W / 2, H + 120, r, 0, Math.PI * 2); g.stroke(); }
    [['#0055a4', 0], ['#ffffff', 1], ['#ef4135', 2]].forEach(([col, k]) => { g.fillStyle = col; g.fillRect(W / 2 - 90 + k * 60, 150, 60, 6); });
    g.fillStyle = '#c9a55a'; g.textAlign = 'center'; g.font = '600 34px Inter, sans-serif'; g.fillText('PRÉSIDENTIELLE 2027 · SAISON 1', W / 2, 120);
    g.fillStyle = '#eef1f8'; g.font = '700 84px "Playfair Display", Georgia, serif'; g.fillText('Mon booster', W / 2, 270);
    const cw = 300, ch = 420, pos = [[80, 360], [390, 360], [700, 360], [235, 830], [545, 830]];
    for (let i = 0; i < run.pulls.length; i++) {
      const c = byId.get(run.pulls[i].id), [x, y] = pos[i], m = METAL[c.rarity];
      const mg = g.createLinearGradient(x, y, x + cw, y + ch); mg.addColorStop(0, m[0]); mg.addColorStop(.5, m[1]); mg.addColorStop(1, m[0]);
      g.fillStyle = mg; rr(g, x, y, cw, ch, 22); g.fill();
      g.fillStyle = '#0d1838'; rr(g, x + 10, y + 10, cw - 20, ch - 20, 14); g.fill();
      g.save(); rr(g, x + 10, y + 10, cw - 20, 270, 14); g.clip();
      const im = c.photo ? await loadImg(IMG + c.photo.file) : null;
      if (im) { const s = Math.max((cw - 20) / im.width, 270 / im.height), iw = im.width * s, ih = im.height * s; g.drawImage(im, x + 10 + (cw - 20 - iw) / 2, y + 10 + (270 - ih) * .2, iw, ih); }
      else { g.fillStyle = '#1a2a5c'; g.fillRect(x + 10, y + 10, cw - 20, 270); g.fillStyle = 'rgba(201,165,90,.5)'; g.beginPath(); g.arc(x + cw / 2, y + 120, 44, 0, Math.PI * 2); g.fill(); if (c.type === 'ACTION') { g.fillStyle = '#0d1838'; g.font = '700 40px "Playfair Display", serif'; g.fillText(SHORT[c.id] || '', x + cw / 2, y + 134); } }
      g.restore();
      g.fillStyle = '#eef1f8'; g.textAlign = 'center'; let fs = 30; g.font = `700 ${fs}px "Playfair Display", serif`; while (g.measureText(c.name).width > cw - 40 && fs > 18) { fs -= 2; g.font = `700 ${fs}px "Playfair Display", serif`; }
      g.fillText(c.name, x + cw / 2, y + 330);
      g.fillStyle = m[1]; g.font = '600 22px Inter, sans-serif'; g.fillText(T.RARITY_LABEL[c.rarity].toUpperCase(), x + cw / 2, y + 375);
      if (i === run.best) { g.strokeStyle = '#e8d3a0'; g.lineWidth = 5; rr(g, x - 10, y - 10, cw + 20, ch + 20, 28); g.stroke(); }
    }
    g.fillStyle = '#9aa6c4'; g.textAlign = 'center'; g.font = '500 30px Inter, sans-serif'; g.fillText('Jeu de cartes à collectionner · maquette', W / 2, 1420);
    g.fillStyle = '#c9a55a'; g.font = '600 32px Inter, sans-serif'; g.fillText(`Collection : ${totals().got} / ${totals().all} cartes`, W / 2, 1480);
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  async function shareStory() {
    let blob; try { blob = await story(); } catch (e) { blob = null; }
    if (!blob) return toast('Image indisponible dans cet aperçu.');
    const url = URL.createObjectURL(blob), sheet = $('#sheet');
    sheet.innerHTML = `<div class="sh-back" data-close></div><div class="sh-body story"><button class="sh-x" data-close aria-label="Fermer">${icon('close')}</button>
      <h2>Image pour une Story</h2><p class="sh-sub">Format 9:16 (1080 × 1920), créée sur votre appareil.</p><img class="story-img" src="${url}" alt="Aperçu de l'image du booster">
      <div class="sh-actions"><a class="btn gold" href="${url}" download="booster-presidentielle-2027.png">${icon('share')}Enregistrer l'image</a></div><p class="note" style="text-align:center">Sur téléphone, un appui long sur l'image permet aussi de l'enregistrer.</p></div>`;
    sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('on'));
  }

  /* ───────── Le Grand Débat ───────── */
  const CANDIDATES = CAT.filter(c => c.type === 'PRESIDENTIEL').sort((a, b) => a.name.split(' ').slice(-1)[0].localeCompare(b.name.split(' ').slice(-1)[0], 'fr'));
  /* Deck de départ : même structure pour chaque camp (1 candidat, 4 maires communs, 2 peu communes + 2 rares, 3 coups identiques) */
  function starterDeck(leaderId, r = Math.random) {
    const L = byId.get(leaderId), taken = new Set([leaderId]);
    const pickN = (pref, any, n) => { const out = []; [pref, any].forEach(pool => pool.slice().sort(() => r() - .5).forEach(c => { if (out.length < n && !taken.has(c.id)) { out.push(c.id); taken.add(c.id); } })); return out; };
    const of = (type, rar) => CAT.filter(c => c.type === type && c.rarity === rar);
    const mine = list => list.filter(c => c.party === L.party);
    const may = pickN(mine(of('MAIRE', 'COMMUNE')), of('MAIRE', 'COMMUNE'), 4);
    const dep = pickN(mine(of('DEPUTE', 'PEU_COMMUNE')), of('DEPUTE', 'PEU_COMMUNE'), 2).concat(pickN(mine(of('DEPUTE', 'RARE')), of('DEPUTE', 'RARE'), 2));
    return [leaderId, ...may, ...dep, 'action-meeting', 'action-sondage', 'action-ralliement'];
  }
  function chooseLeader(id) {
    const deck = starterDeck(id);
    deck.forEach(x => { state.owned[x] = owned(x) + (owned(x) ? 0 : 1); });
    state.deck = deck; save(); toast('Deck de départ ajouté à votre collection.'); render();
  }
  function startMatch() {
    const v = T.validateDeck(state.deck, byId, state.owned); if (!v.ok) return toast(v.errors[0]);
    const mine = byId.get(state.deck.find(id => byId.get(id).type === 'PRESIDENTIEL'));
    const others = CANDIDATES.filter(c => c.party !== mine.party), opp = others[Math.floor(Math.random() * others.length)];
    state.match = T.newMatch(state.deck, starterDeck(opp.id), byId); state.match.opp = opp.id; state.match.fresh = [];
    ui.sel = null; save(); render();
  }
  function unitHTML(u, def, side, m) {
    const c = byId.get(u.id), sc = Math.max(0, u.atk + u.def + (c.type === def.bonusType ? def.bonus : 0));
    const fresh = side === 'ai' && (m.fresh || []).includes(u.id);
    return `<span class="unit ${fresh ? 'fresh' : ''} r-${c.rarity}" data-id="${u.id}" title="${esc(c.name)} : ${sc} points"><span class="u-ph">${photoHTML(c)}</span><b>${sc}</b></span>`;
  }
  function viewDebate() {
    if (!state.deck) return `<section class="debate"><div class="panel intro"><h2 class="ph">Choisissez votre tête d'affiche</h2>
      <p class="note">Chaque candidat reçoit un deck de départ de même structure : 4 maires, 4 lieutenants (2 peu communs, 2 rares) et les mêmes 3 coups politiques. Ordre alphabétique.</p></div>
      <div class="cands">${CANDIDATES.map(c => `<button class="cand" data-leader="${c.id}" style="--pc:${partyOf(c).color}"><span class="u-ph">${photoHTML(c)}</span><span><b>${esc(c.name)}</b><small>${esc(partyOf(c).name)}</small></span>${icon('right')}</button>`).join('')}</div></section>`;
    const m = state.match;
    if (!m) {
      const v = T.validateDeck(state.deck, byId, state.owned), s = state.stats;
      return `<section class="debate"><div class="panel"><h2 class="ph">Votre deck <small>${v.ok ? '12 cartes, valide' : 'à compléter'}</small></h2>
        <div class="deckrow">${state.deck.map(id => cardHTML(byId.get(id), { w: 74 })).join('')}</div>
        <div class="row2"><a class="btn ghost" href="#debat/deck">Modifier le deck</a><button class="btn gold" id="start-match" ${v.ok ? '' : 'disabled'}>Lancer un Grand Débat</button></div></div>
        <div class="panel rules"><h2 class="ph">Déroulé</h2><ol>
          <li>5 tours. Chaque tour, votre influence vaut <b>tour + 1</b>, plus 1 par maire allié en jeu.</li>
          <li>Posez vos cartes dans trois arènes : <b>Plateau TV</b> (+12 tête d'affiche), <b>Hémicycle</b> (+10 lieutenant), <b>Terrain</b> (+8 maire).</li>
          <li>Après le 5<sup>e</sup> tour, chaque arène compte ATQ + DEF + bonus. Le camp qui remporte le plus d'arènes gagne ; à égalité, le total des points départage.</li></ol>
          <p class="note">Bilan : ${s.w} victoire${s.w > 1 ? 's' : ''}, ${s.l} défaite${s.l > 1 ? 's' : ''}, ${s.d} égalité${s.d > 1 ? 's' : ''}. Adversaire de démonstration (IA simple).</p></div></section>`;
    }
    const st = m.player, sel = ui.sel && byId.get(ui.sel), opp = byId.get(m.opp);
    const pips = Array.from({ length: Math.max(st.influence, 1) + 0 }, (_, i) => `<i class="${i < st.influence ? 'on' : ''}"></i>`).join('');
    return `<section class="board">
      <div class="bd-top"><span class="turn">Tour <b>${m.turn}</b> / ${T.TURNS}</span><span class="vs">Face à ${esc(opp.name)}</span>
        <span class="infl" aria-label="Influence ${st.influence}"><small>Influence</small><span class="pips">${st.influence ? pips : ''}</span><b>${st.influence}</b></span></div>
      <div class="arenas">${T.ARENAS.map(def => { const a = m.arenas.find(x => x.id === def.id), sp = T.arenaScore(m, a, 'player', byId), sa = T.arenaScore(m, a, 'ai', byId);
        const can = sel && !T.canPlay(m, 'player', sel.id, def.id, byId);
        return `<button class="arena ${can ? 'can' : ''} ${sel && !can ? 'no' : ''}" data-arena="${def.id}" type="button"><header><b>${def.label}</b><small>+${def.bonus} ${esc(T.TYPE_LABEL[def.bonusType].toLowerCase())}</small></header>
          <span class="side ai">${a.ai.map(u => unitHTML(u, def, 'ai', m)).join('')}${a.flat.ai ? `<span class="flat">+${a.flat.ai}</span>` : ''}</span>
          <span class="score"><span class="${sa > sp ? 'lead' : ''}">${sa}</span><i></i><span class="${sp > sa ? 'lead' : ''}">${sp}</span></span>
          <span class="side pl">${a.player.map(u => unitHTML(u, def, 'player', m)).join('')}${a.flat.player ? `<span class="flat">+${a.flat.player}</span>` : ''}</span></button>`; }).join('')}</div>
      <p class="hint">${sel ? `<b>${esc(sel.name)}</b> · coût ${sel.cost}${sel.type === 'ACTION' ? ' · ' + esc(sel.text) : ''} ${sel.effect === 'INFLUENCE' ? '<button class="btn sm gold" id="play-now">Jouer</button>' : '· touchez une arène'}` : 'Touchez une carte de votre main, puis une arène.'}</p>
      <div class="hand">${st.hand.map(id => { const c = byId.get(id); return cardHTML(c, { w: 92, cls: 'hc ' + (id === ui.sel ? 'sel' : '') + (c.cost > st.influence ? ' dim' : '') }); }).join('') || '<p class="note">Main vide.</p>'}</div>
      <div class="bd-foot"><span class="note">Pioche : ${st.pile.length} · Adversaire : ${m.ai.hand.length} en main</span><button class="btn gold" id="end-turn">${m.turn === T.TURNS ? 'Fin du débat' : 'Fin du tour'}</button></div>
    </section>`;
  }
  function endTurn() {
    const m = state.match; if (!m || m.over) return;
    const before = new Set(m.arenas.flatMap(a => a.ai.map(u => u.id)));
    T.aiPlay(m, byId);
    m.fresh = m.arenas.flatMap(a => a.ai.map(u => u.id)).filter(id => !before.has(id));
    const res = T.endTurn(m, byId); ui.sel = null;
    if (res) finish(res); else { save(); render(true); if (m.fresh.length) toast(`L'adversaire a joué ${m.fresh.length} carte${m.fresh.length > 1 ? 's' : ''}.`); }
  }
  function finish(res) {
    const win = res.winner === 'player', draw = res.winner === 'DRAW';
    const gold = win ? 150 : draw ? 75 : 40, xp = win ? 230 : 80;
    state.gold += gold; state.xp += xp; state.ch.played += 1; if (win) state.ch.won += 1;
    state.stats[win ? 'w' : draw ? 'd' : 'l'] += 1; save(); render(true);
    const sheet = $('#sheet');
    sheet.innerHTML = `<div class="sh-back"></div><div class="sh-body result"><p class="res-k">Le Grand Débat · résultat</p><h2>${win ? 'Victoire' : draw ? 'Égalité' : 'Défaite'}</h2>
      <div class="res-ar">${res.arenas.map(a => `<div class="${a.winner}"><b>${esc(T.ARENAS.find(x => x.id === a.id).label)}</b><span>${a.player} – ${a.ai}</span><small>${a.winner === 'player' ? 'Remportée' : a.winner === 'ai' ? 'Perdue' : 'Égalité'}</small></div>`).join('')}</div>
      ${res.tiebreak ? `<p class="note">Autant d'arènes de chaque côté : départage au total (${res.totals.player} – ${res.totals.ai}).</p>` : ''}
      <p class="res-gain">+${gold} or · +${xp} XP</p>
      <div class="sh-actions"><button class="btn ghost" id="res-back">Retour</button><button class="btn gold" id="res-again">Rejouer</button></div></div>`;
    sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('on'));
  }
  function viewDeck() {
    if (!state.deck) { location.hash = '#debat'; return ''; }
    const d = ui.deckDraft || (ui.deckDraft = state.deck.slice()), v = T.validateDeck(d, byId, state.owned);
    const n = t => d.filter(id => byId.get(id).type === t).length;
    return `<section class="deckedit"><div class="panel"><div class="dk-count">${['PRESIDENTIEL', 'MAIRE', 'DEPUTE', 'ACTION'].map(t => `<span class="${n(t) === T.DECK_RULES[t] ? 'ok' : ''}">${esc(T.TYPE_LABEL[t])} <b>${n(t)}/${T.DECK_RULES[t]}</b></span>`).join('')}</div>
      <p class="note">Touchez une carte pour l'ajouter ; une deuxième fois pour un second exemplaire (si vous l'avez en double) ; encore une fois pour la retirer.</p>
      ${v.ok ? '<p class="note ok">Deck valide.</p>' : `<p class="note warn">${esc(v.errors[0])}</p>`}
      <div class="row2"><button class="btn ghost" id="deck-cancel">Annuler</button><button class="btn gold" id="deck-save" ${v.ok ? '' : 'disabled'}>Enregistrer</button></div></div>
      ${['PRESIDENTIEL', 'MAIRE', 'DEPUTE', 'ACTION'].map(t => { const list = CAT.filter(c => c.type === t && owned(c.id)).sort(sortCards);
        return `<h2 class="sec">${esc(T.TYPE_LABEL[t])} <small>${list.length} possédée${list.length > 1 ? 's' : ''}</small></h2><div class="cgrid">${list.map(c => cardHTML(c, { w: 100, lazy: true, count: d.filter(x => x === c.id).length, cls: 'pick ' + (d.includes(c.id) ? 'in' : '') })).join('') || '<p class="note">Aucune carte de ce type : ouvrez des boosters.</p>'}</div>`; }).join('')}</section>`;
  }

  /* ───────── Échanges (démo, joueurs simulés) et boutique ───────── */
  const SIMS = [{ id: 'a', name: 'Joueur·se A', seed: 11 }, { id: 'b', name: 'Joueur·se B', seed: 23 }, { id: 'c', name: 'Joueur·se C', seed: 37 }];
  const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  function simList(s) {
    const r = T.rng(s.seed * 1000 + dayNum()), pool = CAT.filter(c => c.type !== 'ACTION' && c.rarity !== 'LEGENDAIRE'), out = new Set();
    state.wish.forEach(id => { if (r() < .35) out.add(id); });
    while (out.size < 7) out.add(pool[Math.floor(r() * pool.length)].id);
    return Array.from(out).slice(0, 8);
  }
  const SIM_PROFILE = id => ({ owned: { [id]: 1 }, level: 8, diplomaticTokens: 3, createdAt: Date.now() - 40 * 864e5, tradesToday: 0, hasSeasonPass: false });
  const me = () => ({ owned: state.owned, level: level(), diplomaticTokens: state.tokens, createdAt: state.createdAt, tradesToday: state.trades.n, hasSeasonPass: state.pass });
  function viewTrade() {
    const seg = `<div class="seg"><button class="${ui.seg === 'echanges' ? 'on' : ''}" data-seg="echanges">Échanges</button><button class="${ui.seg === 'boutique' ? 'on' : ''}" data-seg="boutique">Boutique et parrainages</button></div>`;
    return `<section class="trade">${seg}${ui.seg === 'boutique' ? viewShop() : viewExchanges()}</section>`;
  }
  function viewExchanges() {
    const lv = level(), age = Math.floor((Date.now() - state.createdAt) / 36e5), quota = state.pass ? T.TRADE.dailyQuotaPass : T.TRADE.dailyQuota;
    const dups = CAT.filter(c => owned(c.id) > 1).sort(sortCards);
    state.offers.forEach(o => { if (T.isExpired(o, Date.now())) o.status = 'EXPIRED'; });
    const cond = (ok, txt) => `<li class="${ok ? 'ok' : 'ko'}">${icon(ok ? 'check' : 'close')}${txt}</li>`;
    return `<div class="panel"><h2 class="ph">Conditions <small>échange 1 contre 1</small></h2><ul class="conds">
        ${cond(lv >= T.TRADE.minLevel, `Niveau ${T.TRADE.minLevel} minimum (vous : ${lv})`)}
        ${cond(age >= T.TRADE.minAccountHours, `Compte de plus de 72 h (démo : ${Math.floor(age / 24)} jours)`)}
        ${cond(state.tokens > 0, `1 jeton diplomatique par échange (vous : ${state.tokens})`)}
        ${cond(state.trades.n < quota, `${quota} échanges par jour${state.pass ? ' avec le Pass Campagne' : ''} (aujourd'hui : ${state.trades.n})`)}
        <li class="ok">${icon('check')}Même rareté et même variante des deux côtés</li></ul></div>
      <div class="panel"><h2 class="ph">Ma wishlist <small>${state.wish.length} carte${state.wish.length > 1 ? 's' : ''}</small></h2>
        ${state.wish.length ? `<div class="deckrow">${state.wish.map(id => cardHTML(byId.get(id), { w: 74 })).join('')}</div>` : '<p class="note">Ajoutez des cartes depuis leur fiche dans la collection.</p>'}</div>
      <div class="panel"><h2 class="ph">Mes doublons <small>à échanger</small></h2>
        ${dups.length ? `<div class="deckrow">${dups.map(c => cardHTML(c, { w: 74, count: owned(c.id) })).join('')}</div>` : '<p class="note">Pas encore de doublon.</p>'}</div>
      ${SIMS.map(s => `<div class="panel"><h2 class="ph">${s.name} propose <small>joueur simulé</small></h2><div class="deckrow">${simList(s).map(id => cardHTML(byId.get(id), { w: 74, cls: 'offer' + (state.wish.includes(id) ? ' wished' : '') })).join('')}</div></div>`).join('')}
      ${state.offers.length ? `<div class="panel"><h2 class="ph">Mes offres</h2><div class="list">${state.offers.slice(-6).reverse().map(o => `<div class="row static"><span class="rw"><b>${esc(byId.get(o.offered).name)} → ${esc(byId.get(o.requested).name)}</b><small>${esc(SIMS.find(s => s.id === o.sim).name)}</small></span><span class="st st-${o.status}">${{ PENDING: 'En attente', ACCEPTED: 'Acceptée', EXPIRED: 'Expirée' }[o.status]}</span></div>`).join('')}</div></div>` : ''}`;
  }
  function proposeSheet(reqId, simId) {
    const q = byId.get(reqId), mine = CAT.filter(c => owned(c.id) > 0 && c.rarity === q.rarity && c.id !== reqId).sort((a, b) => owned(b.id) - owned(a.id) || sortCards(a, b));
    const sheet = $('#sheet');
    sheet.innerHTML = `<div class="sh-back" data-close></div><div class="sh-body"><button class="sh-x" data-close aria-label="Fermer">${icon('close')}</button>
      <h2>Proposer un échange</h2><p class="sh-sub">Vous demandez <b>${esc(q.name)}</b> (${esc(T.RARITY_LABEL[q.rarity])}). Choisissez une carte de même rareté à donner.</p>
      <div class="sh-card">${cardHTML(q, { w: 150, tag: 'div' })}</div>
      ${mine.length ? `<div class="deckrow">${mine.slice(0, 30).map(c => cardHTML(c, { w: 84, count: owned(c.id), cls: 'give' })).join('')}</div>` : `<p class="note warn">Vous n'avez aucune carte ${esc(T.RARITY_LABEL[q.rarity].toLowerCase())} à proposer.</p>`}
      <p class="note">Les doublons sont listés en premier. Coût : 1 jeton diplomatique de chaque côté.</p></div>`;
    sheet.dataset.req = reqId; sheet.dataset.sim = simId;
    sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('on'));
  }
  function propose(offId) {
    const sheet = $('#sheet'), req = sheet.dataset.req, sim = sheet.dataset.sim;
    const v = T.validateTrade({ offered: offId, requested: req, proposer: me(), receiver: SIM_PROFILE(req), now: Date.now() }, byId);
    if (!v.ok) { toast(v.errors[0]); return; }
    const o = { id: 'o' + Date.now(), offered: offId, requested: req, sim, status: 'PENDING', createdAt: Date.now(), expiresAt: Date.now() + T.TRADE.offerTtlHours * 36e5 };
    state.offers.push(o); save(); closeSheet(); render(true); toast('Offre envoyée. Elle expire dans 24 heures.');
    setTimeout(() => { if (o.status !== 'PENDING') return; o.status = 'ACCEPTED'; state.owned[offId] -= 1; state.owned[req] = owned(req) + 1; state.tokens -= 1; state.trades.n += 1;
      state.wish = state.wish.filter(x => x !== req); save(); render(true); toast(`Échange accepté : ${byId.get(req).name} rejoint votre collection.`); }, reduced() ? 50 : 1600);
  }
  const BACKS = [{ id: 'classique', name: 'Classique', price: 0 }, { id: 'guilloche', name: 'Guilloché or', price: 400 }, { id: 'hemicycle', name: 'Hémicycle', price: 400 }, { id: 'tricolore', name: 'Liseré tricolore', price: 400 }];
  function viewShop() {
    const rec = T.recycleMayors(state.owned, byId);
    return `<p class="note demo">Maquette : l'or se gagne en jouant. Aucun paiement réel.</p>
      <div class="panel"><h2 class="ph">Boosters</h2>
        <div class="shop"><div><b>1 booster</b><small>5 cartes</small></div><button class="btn sm gold" data-buy="1">${icon('coin')}100</button></div>
        <div class="shop"><div><b>Lot de 5 boosters</b><small>25 cartes, −10 %</small></div><button class="btn sm gold" data-buy="5">${icon('coin')}450</button></div></div>
      <div class="panel"><h2 class="ph">Parrainages <small>5 maires en double = 1 parrainage</small></h2>
        <div class="shop"><div><b>${rec.spare} maire${rec.spare > 1 ? 's' : ''} en double</b><small>Vous gardez toujours un exemplaire de chaque carte</small></div><button class="btn sm ${rec.parrainages ? 'gold' : 'ghost'}" id="recycle" ${rec.parrainages ? '' : 'disabled'}>Recycler (${rec.parrainages})</button></div>
        <div class="shop"><div><b>${state.parrainages} parrainage${state.parrainages > 1 ? 's' : ''}</b><small>1 parrainage = 1 booster</small></div><button class="btn sm ${state.parrainages ? 'gold' : 'ghost'}" id="use-parr" ${state.parrainages ? '' : 'disabled'}>Échanger</button></div></div>
      <div class="panel pass"><h2 class="ph">Pass Campagne <small>Saison 1</small></h2><ul class="conds"><li class="ok">${icon('check')}5 échanges par jour au lieu de 3</li><li class="ok">${icon('check')}1 booster de plus chaque jour</li><li class="ok">${icon('check')}Dos de carte « Liseré tricolore »</li></ul>
        <button class="btn ${state.pass ? 'ghost' : 'gold'}" id="pass" ${state.pass ? 'disabled' : ''}>${state.pass ? 'Pass actif' : 'Activer (démonstration)'}</button></div>
      <div class="panel"><h2 class="ph">Prestige <small>dos de cartes</small></h2><div class="backs">${BACKS.map(b => { const has = state.backs.includes(b.id);
        return `<button class="bk ${state.back === b.id ? 'on' : ''}" data-back="${b.id}"><span class="tc-back back-${b.id}"><span class="tb-seal">27</span></span><b>${b.name}</b><small>${state.back === b.id ? 'Équipé' : has ? 'Équiper' : b.price + ' or'}</small></button>`; }).join('')}</div></div>`;
  }

  /* ───────── Sources ───────── */
  function viewSources() {
    const photos = CAT.filter(c => c.photo).length;
    return `<section class="srcs">
      <div class="panel"><h2 class="ph">Cartes</h2><ul class="plain">
        <li><b>Têtes d'affiche</b> (cadre Élysée) : les candidats déclarés, uniquement en légendaire, avec leur déclaration de candidature sourcée.</li>
        <li><b>Lieutenants</b> (cadre Assemblée nationale) : parlementaires et figures de chaque camp, mêmes emplacements pour chaque parti.</li>
        <li><b>Ancrages locaux</b> (cadre Mairie) : maires élus en mars 2026.</li>
        <li><b>Coups politiques</b> (médaillon or) : six actions identiques pour tous les camps.</li></ul>
        <p class="note">ATQ = portée de la fonction, DEF = ancienneté du premier mandat (Wikidata). Données vérifiées le ${esc(S.CHECKED_ON)}.</p></div>
      <div class="panel"><h2 class="ph">Saisons <small>proposition</small></h2><ul class="plain">
        <li><b>S1, déc. 2026 – janv. 2027</b> · Les déclarations</li><li><b>S2, févr. – mars 2027</b> · Les parrainages</li>
        <li><b>S3, avril 2027</b> · La campagne officielle</li><li><b>S4, mai 2027</b> · Le second tour</li>
        <li>Extensions ensuite : législatives, anciens présidents de la V<sup>e</sup> République, présidents étrangers.</li></ul></div>
      <div class="panel"><h2 class="ph">Sources</h2><ul class="plain links">
        ${Object.values(S.SRC).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}
        ${T.ACTIONS.filter(a => a.src).map(a => `<li><a href="${esc(a.src.url)}" target="_blank" rel="noopener">${esc(a.name)} : ${esc(a.src.label)}</a></li>`).join('')}</ul>
        <p class="note">${photos} photos sous licence libre (Wikimedia Commons), créditées sur chaque fiche. Les autres cartes affichent une silhouette.</p></div>
      <div class="panel"><h2 class="ph">Versions</h2><p class="note">Cette version 2 reprend les mêmes données. <a href="${esc(V1_URL)}" target="_blank" rel="noopener">Ouvrir la version 1</a>.</p>
        <div class="row2"><button class="btn ghost" id="demo-boost">+10 boosters (démo)</button><button class="btn ghost" id="reset">Réinitialiser</button></div></div>
    </section>`;
  }

  /* ───────── Toasts ───────── */
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000); }

  /* ───────── Événements ───────── */
  document.addEventListener('click', e => {
    const t = e.target, at = s => t.closest(s);
    if (at('[data-close]')) return closeSheet();
    if (at('#st-x')) return closeStage();
    if (at('#sealed')) return tearPack();
    if (at('#st-cards .flip')) { const f = at('.flip'), i = +f.dataset.i; if (!run.shown.has(i)) return reveal(i); return openSheet(run.pulls[i].id); }
    if (at('#reveal-all')) return revealAll();
    if (at('#st-next')) return closeStage();
    if (at('#st-share')) return shareStory();
    if (at('#open-pack')) return openPack();
    const claim = at('[data-claim]'); if (claim) { const ch = CHALLENGES.find(x => x.id === claim.dataset.claim); state.ch.claimed.push(ch.id); state.gold += ch.gold; save(); toast(`+${ch.gold} or`); return render(true); }
    const f = at('[data-filter]'); if (f) { const k = f.dataset.filter; ui[k] = ui[k] === f.dataset.v ? null : f.dataset.v; return render(true); }
    const ld = at('[data-leader]'); if (ld) return chooseLeader(ld.dataset.leader);
    if (at('#start-match') || at('#res-again')) { if (at('#res-again')) { closeSheet(); state.match = null; } return startMatch(); }
    if (at('#res-back')) { closeSheet(); state.match = null; save(); return render(); }
    if (at('#end-turn')) return endTurn();
    if (at('#play-now')) { const err = T.play(state.match, 'player', ui.sel, null, byId); if (err) toast(err); ui.sel = null; save(); return render(true); }
    const ar = at('.arena'); if (ar && state.match) { if (!ui.sel) return; const err = T.play(state.match, 'player', ui.sel, ar.dataset.arena, byId); if (err) toast(err); else ui.sel = null; save(); return render(true); }
    const hc = at('.hand .tc'); if (hc) { ui.sel = ui.sel === hc.dataset.id ? null : hc.dataset.id; return render(true); }
    const pk = at('.deckedit .tc.pick'); if (pk) { const id = pk.dataset.id, n = ui.deckDraft.filter(x => x === id).length;
      if (n < Math.min(T.DECK_RULES.maxCopies, owned(id))) ui.deckDraft.push(id); else ui.deckDraft = ui.deckDraft.filter(x => x !== id); return render(true); }
    if (at('#deck-cancel')) { ui.deckDraft = null; location.hash = '#debat'; return; }
    if (at('#deck-save')) { state.deck = ui.deckDraft.slice(); ui.deckDraft = null; save(); toast('Deck enregistré.'); location.hash = '#debat'; return; }
    const sg = at('[data-seg]'); if (sg) { ui.seg = sg.dataset.seg; return render(true); }
    const of = at('.tc.offer'); if (of) { const panel = of.closest('.panel'), idx = $$('.trade .panel').filter(p => p.querySelector('.tc.offer')).indexOf(panel); return proposeSheet(of.dataset.id, SIMS[idx].id); }
    const gv = at('#sheet .tc.give'); if (gv) return propose(gv.dataset.id);
    const wb = at('[data-wish]'); if (wb) { const id = wb.dataset.wish; state.wish = state.wish.includes(id) ? state.wish.filter(x => x !== id) : state.wish.concat(id); save(); openSheet(id); return render(true); }
    const by = at('[data-buy]'); if (by) { const n = +by.dataset.buy, price = n === 5 ? 450 : 100; if (state.gold < price) return toast('Pas assez d\'or.'); state.gold -= price; state.boosters += n; save(); toast(`+${n} booster${n > 1 ? 's' : ''}`); return render(true); }
    if (at('#recycle')) { const r = T.recycleMayors(state.owned, byId); Object.entries(r.consumed).forEach(([id, n]) => { state.owned[id] -= n; }); state.parrainages += r.parrainages; save(); toast(`+${r.parrainages} parrainage${r.parrainages > 1 ? 's' : ''}`); return render(true); }
    if (at('#use-parr')) { state.parrainages -= 1; state.boosters += 1; save(); toast('+1 booster'); return render(true); }
    if (at('#pass')) { state.pass = true; state.boosters += 1; if (!state.backs.includes('tricolore')) state.backs.push('tricolore'); save(); toast('Pass Campagne activé (démonstration).'); return render(true); }
    const bk = at('[data-back]'); if (bk) { const b = BACKS.find(x => x.id === bk.dataset.back); if (!state.backs.includes(b.id)) { if (state.gold < b.price) return toast('Pas assez d\'or.'); state.gold -= b.price; state.backs.push(b.id); } state.back = b.id; save(); return render(true); }
    if (at('#demo-boost')) { state.boosters += 10; save(); toast('+10 boosters'); return render(true); }
    if (at('#reset')) { state = fresh(); daily(); save(); toast('Progression réinitialisée.'); location.hash = '#accueil'; return render(); }
    const card = at('.tc'); if (card && !at('.sh-body') && !at('#stage')) return openSheet(card.dataset.id);
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    ui.q = e.target.value; const pos = e.target.selectionStart; render(true);
    const q = $('#q'); if (q) { q.focus(); q.setSelectionRange(pos, pos); }
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#sheet').hidden) closeSheet(); else if (!$('#stage').hidden) closeStage(); });
  addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 6), { passive: true });

  window.__TCG_APP = { state: () => state, byId, CAT };
  render();
})();
