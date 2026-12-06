/* TCG Présidentielle 2027 — logique métier de référence (sans interface).
 * Utilisable dans le navigateur (window.TCG) et sous Node (module.exports) pour les tests.
 * Couvre : catalogue (types, raretés, cadres), tirage de boosters par emplacement avec compteur de garantie,
 * validation de deck (12 cartes), moteur du « Grand Débat » (influence, arènes, résolution), règles d'échange. */
(function (root) {
  'use strict';

  /* ── Catalogue ─────────────────────────────────────────────── */
  const RARITIES = ['COMMUNE', 'PEU_COMMUNE', 'RARE', 'EPIQUE', 'LEGENDAIRE'];
  const RARITY_LABEL = { COMMUNE: 'Commune', PEU_COMMUNE: 'Peu commune', RARE: 'Rare', EPIQUE: 'Épique', LEGENDAIRE: 'Légendaire' };
  const FROM_V1 = { commune: 'COMMUNE', peu: 'PEU_COMMUNE', rare: 'RARE', ultra: 'EPIQUE', legend: 'LEGENDAIRE' };
  const FRAME_OF = { PRESIDENTIEL: 'ELYSEE_FLEUR_DE_LYS', DEPUTE: 'ASSEMBLEE_NATIONALE', MAIRE: 'MAIRIE', ACTION: 'GOLD_MEDALLION' };
  const TYPE_LABEL = { PRESIDENTIEL: 'Tête d\'affiche', DEPUTE: 'Lieutenant', MAIRE: 'Ancrage local', ACTION: 'Coup politique' };
  const COST = { PRESIDENTIEL: 5, MAIRE: { COMMUNE: 1, PEU_COMMUNE: 2 }, DEPUTE: { PEU_COMMUNE: 2, RARE: 3, EPIQUE: 4 } };

  /* Les six coups politiques : effets volontairement simples, identiques pour tous les camps */
  const ACTIONS = [
    { id: 'action-493', name: 'Article 49.3', rarity: 'EPIQUE', cost: 3, effect: 'BOOST_ALLIES', value: 15, text: '+15 ATQ à chacune de vos cartes dans cette arène.', src: { label: 'Constitution, article 49', url: 'https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000019241077' } },
    { id: 'action-censure', name: 'Motion de censure', rarity: 'EPIQUE', cost: 3, effect: 'WEAKEN_ENEMIES', value: 15, text: '−15 DEF à chaque carte adverse dans cette arène.', src: { label: 'Constitution, article 49', url: 'https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000019241077' } },
    { id: 'action-sondage', name: 'Sondage choc', rarity: 'RARE', cost: 1, effect: 'ARENA_BONUS', value: 12, text: '+12 points pour votre camp dans cette arène.' },
    { id: 'action-meeting', name: 'Meeting géant', rarity: 'PEU_COMMUNE', cost: 2, effect: 'BOOST_ALLIES', value: 8, text: '+8 ATQ à chacune de vos cartes dans cette arène.' },
    { id: 'action-ralliement', name: 'Ralliement surprise', rarity: 'RARE', cost: 2, effect: 'BOOST_WEAKEST', value: 25, text: '+25 ATQ à votre carte la plus faible dans cette arène.' },
    { id: 'action-500', name: 'Les 500 parrainages', rarity: 'EPIQUE', cost: 2, effect: 'INFLUENCE', value: 1, text: '+1 Influence à chaque tour suivant.', src: { label: 'Loi n° 62-1292, article 3 (parrainages)', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000873468' } }
  ];

  /* Convertit le catalogue v1 (window.SCRUTIN.CARDS) en cartes du TCG */
  function buildCatalog(v1Cards) {
    const out = v1Cards.map(c => {
      const type = c.kind === 'legend' ? 'PRESIDENTIEL' : c.kind === 'mayor' ? 'MAIRE' : 'DEPUTE';
      const rarity = FROM_V1[c.rarity];
      const cost = type === 'PRESIDENTIEL' ? COST.PRESIDENTIEL : COST[type][rarity] || 2;
      return Object.assign({}, c, { type, rarity, frame: FRAME_OF[type], cost, era: '2027_CAMPAIGN', variant: 'STANDARD' });
    });
    ACTIONS.forEach(a => out.push(Object.assign({ type: 'ACTION', frame: FRAME_OF.ACTION, kind: 'action', party: 'neutre', atk: 0, def: 0, era: '2027_CAMPAIGN', variant: 'STANDARD' }, a)));
    return out;
  }

  /* ── Hasard reproductible (pour les tests) ─────────────────── */
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; }; }
  const pick = (list, r) => list[Math.floor(r() * list.length)];
  function weighted(table, r) { let x = r() * 100; for (const [k, w] of table) { if ((x -= w) < 0) return k; } return table[table.length - 1][0]; }

  /* ── Boosters : 5 emplacements + compteur de garantie ─────── */
  const SLOT_TABLES = [
    [['COMMUNE', 75], ['PEU_COMMUNE', 25]],
    [['COMMUNE', 75], ['PEU_COMMUNE', 25]],
    [['COMMUNE', 75], ['PEU_COMMUNE', 25]],
    [['PEU_COMMUNE', 70], ['RARE', 25], ['EPIQUE', 5]],
    [['RARE', 65], ['EPIQUE', 25], ['LEGENDAIRE', 10]]
  ];
  const PITY_LIMIT = 15;
  /* openBooster(catalog, owned, pityCounter, r) → { cards: [ids], pityCounter, pityTriggered } */
  function openBooster(catalog, owned, pityCounter, r = Math.random) {
    const byR = {}; catalog.forEach(c => (byR[c.rarity] = byR[c.rarity] || []).push(c));
    const taken = new Set(), cards = [];
    let pity = (pityCounter || 0) + 1, forced = false;
    SLOT_TABLES.forEach((table, i) => {
      let rar = weighted(table, r);
      if (i === 4 && pity >= PITY_LIMIT && rar !== 'LEGENDAIRE') { rar = 'LEGENDAIRE'; forced = true; }
      let pool = byR[rar].filter(c => !taken.has(c.id));
      if (forced && i === 4) { const fresh = pool.filter(c => !(owned[c.id] > 0)); if (fresh.length) pool = fresh; }
      const c = pick(pool, r); taken.add(c.id); cards.push(c.id);
      if (rar === 'LEGENDAIRE') pity = 0;
    });
    return { cards, pityCounter: pity, pityTriggered: forced };
  }

  /* ── Deck : 12 cartes exactes ──────────────────────────────── */
  const DECK_RULES = { size: 12, PRESIDENTIEL: 1, MAIRE: 4, DEPUTE: 4, ACTION: 3, maxLegacy: 1, maxForeign: 2, maxCopies: 2 };
  function validateDeck(ids, catalogById, owned) {
    const errors = [], cards = ids.map(id => catalogById.get(id));
    if (ids.length !== DECK_RULES.size) errors.push(`Le deck doit contenir exactement 12 cartes (${ids.length} actuellement).`);
    if (cards.some(c => !c)) errors.push('Carte inconnue dans le deck.');
    const n = t => cards.filter(c => c && c.type === t).length;
    [['PRESIDENTIEL', 'tête d\'affiche'], ['MAIRE', 'ancrages locaux (maires)'], ['DEPUTE', 'lieutenants'], ['ACTION', 'coups politiques']].forEach(([t, l]) => {
      if (n(t) !== DECK_RULES[t]) errors.push(`${DECK_RULES[t]} ${l} requis, ${n(t)} présent(s).`);
    });
    const copies = {}; ids.forEach(id => { copies[id] = (copies[id] || 0) + 1; });
    if (Object.values(copies).some(n => n > DECK_RULES.maxCopies)) errors.push('Deux exemplaires au maximum par carte.');
    if (owned && Object.keys(copies).some(id => !((owned[id] || 0) >= copies[id]))) errors.push('Le deck contient plus d\'exemplaires que vous n\'en possédez.');
    if (cards.filter(c => c && c.era === 'FIFTH_REPUBLIC_LEGACY').length > DECK_RULES.maxLegacy) errors.push('Une seule carte Ancien Président par deck.');
    if (cards.filter(c => c && c.era === 'FOREIGN_LEADER').length > DECK_RULES.maxForeign) errors.push('Deux cartes Président étranger au maximum.');
    return { ok: errors.length === 0, errors };
  }

  /* ── Le Grand Débat ────────────────────────────────────────── */
  const ARENAS = [
    { id: 'PLATEAU_TV', label: 'Plateau TV', bonusType: 'PRESIDENTIEL', bonus: 12 },
    { id: 'HEMICYCLE', label: 'Hémicycle', bonusType: 'DEPUTE', bonus: 10 },
    { id: 'TERRAIN', label: 'Terrain', bonusType: 'MAIRE', bonus: 8 }
  ];
  const TURNS = 5, ARENA_SLOTS = 4, LEADER_SYNERGY = 5, HAND_START = 5;
  const sides = ['player', 'ai'];

  function newMatch(playerDeck, aiDeck, catalogById, r = Math.random) {
    const mk = ids => { const pile = ids.slice().sort(() => r() - .5); const lead = pile.findIndex(id => catalogById.get(id).type === 'PRESIDENTIEL'); if (lead > 0) pile.unshift(pile.splice(lead, 1)[0]); return { pile, hand: pile.splice(0, HAND_START), extraInfluence: 0, influence: 0, leaderParty: catalogById.get(ids.find(id => catalogById.get(id).type === 'PRESIDENTIEL')).party }; };
    const m = { turn: 0, over: false, result: null, log: [], player: mk(playerDeck), ai: mk(aiDeck), arenas: ARENAS.map(a => ({ id: a.id, player: [], ai: [], flat: { player: 0, ai: 0 } })) };
    startTurn(m, catalogById); return m;
  }
  /* Influence = tour + 1, +1 par maire allié sur le plateau, + bonus des parrainages */
  function influenceFor(m, side, catalogById) {
    const mayors = m.arenas.reduce((s, a) => s + a[side].filter(u => catalogById.get(u.id).type === 'MAIRE').length, 0);
    return m.turn + 1 + mayors + m[side].extraInfluence;
  }
  function startTurn(m, catalogById) {
    m.turn += 1;
    sides.forEach(s => { const st = m[s]; if (m.turn > 1 && st.pile.length) st.hand.push(st.pile.shift()); st.influence = influenceFor(m, s, catalogById); });
  }
  function canPlay(m, side, cardId, arenaId, catalogById) {
    const st = m[side], c = catalogById.get(cardId), a = m.arenas.find(x => x.id === arenaId);
    if (m.over) return 'La partie est terminée.';
    if (!st.hand.includes(cardId)) return 'Carte absente de la main.';
    if (c.cost > st.influence) return 'Influence insuffisante.';
    if (c.type !== 'ACTION' && c.effect !== 'INFLUENCE' && a && a[side].length >= ARENA_SLOTS) return 'Arène pleine.';
    if (!a && c.effect !== 'INFLUENCE') return 'Choisissez une arène.';
    return null;
  }
  function play(m, side, cardId, arenaId, catalogById) {
    const err = canPlay(m, side, cardId, arenaId, catalogById); if (err) return err;
    const st = m[side], c = catalogById.get(cardId), other = side === 'player' ? 'ai' : 'player', a = m.arenas.find(x => x.id === arenaId);
    st.hand.splice(st.hand.indexOf(cardId), 1); st.influence -= c.cost;
    if (c.type === 'ACTION') {
      if (c.effect === 'BOOST_ALLIES') a[side].forEach(u => { u.atk += c.value; });
      if (c.effect === 'WEAKEN_ENEMIES') a[other].forEach(u => { u.def -= c.value; });
      if (c.effect === 'ARENA_BONUS') a.flat[side] += c.value;
      if (c.effect === 'BOOST_WEAKEST' && a[side].length) { const w = a[side].slice().sort((x, y) => (x.atk + x.def) - (y.atk + y.def))[0]; w.atk += c.value; }
      if (c.effect === 'INFLUENCE') st.extraInfluence += c.value;
    } else {
      const lead = c.type !== 'PRESIDENTIEL' && c.party === st.leaderParty ? LEADER_SYNERGY : 0;
      a[side].push({ id: cardId, atk: c.atk + lead, def: c.def, turn: m.turn });
    }
    m.log.push({ turn: m.turn, side, cardId, arenaId });
    return null;
  }
  /* Score d'une arène : somme de max(0, ATQ + DEF + bonus naturel) par carte, plus les bonus d'arène */
  function arenaScore(m, arena, side, catalogById) {
    const def = ARENAS.find(a => a.id === arena.id);
    return arena[side].reduce((s, u) => s + Math.max(0, u.atk + u.def + (catalogById.get(u.id).type === def.bonusType ? def.bonus : 0)), 0) + arena.flat[side];
  }
  function resolve(m, catalogById) {
    const per = m.arenas.map(a => ({ id: a.id, player: arenaScore(m, a, 'player', catalogById), ai: arenaScore(m, a, 'ai', catalogById) }));
    per.forEach(p => { p.winner = p.player > p.ai ? 'player' : p.ai > p.player ? 'ai' : 'tie'; });
    const won = s => per.filter(p => p.winner === s).length;
    const total = s => per.reduce((x, p) => x + p[s], 0);
    /* Comme resolveMatchWinner de la spécification : plus d'arènes remportées, sinon le total, sinon égalité */
    let winner = won('player') > won('ai') ? 'player' : won('ai') > won('player') ? 'ai' : null, tiebreak = false;
    if (!winner) { tiebreak = true; winner = total('player') > total('ai') ? 'player' : total('ai') > total('player') ? 'ai' : 'DRAW'; }
    return { arenas: per, winner, tiebreak, totals: { player: total('player'), ai: total('ai') } };
  }
  function endTurn(m, catalogById) {
    if (m.turn >= TURNS) { m.over = true; m.result = resolve(m, catalogById); return m.result; }
    startTurn(m, catalogById); return null;
  }
  /* Adversaire de démonstration : joue d'abord la carte la plus forte qu'il peut payer, là où il est le plus en retard */
  function aiPlay(m, catalogById, r = Math.random) {
    for (let guard = 0; guard < 10; guard++) {
      const st = m.ai, playable = st.hand.map(id => catalogById.get(id)).filter(c => c.cost <= st.influence).sort((a, b) => b.cost - a.cost || (b.atk + b.def) - (a.atk + a.def));
      if (!playable.length) return;
      const c = playable[0];
      const gaps = m.arenas.map(a => ({ a, gap: arenaScore(m, a, 'player', catalogById) - arenaScore(m, a, 'ai', catalogById), fit: ARENAS.find(x => x.id === a.id).bonusType === c.type ? 1 : 0 }))
        .filter(x => c.effect === 'INFLUENCE' || c.type === 'ACTION' || x.a.ai.length < ARENA_SLOTS)
        .sort((x, y) => (y.fit - x.fit) * 30 + (y.gap - x.gap) + (r() - .5) * 20);
      if (!gaps.length) { st.hand.splice(st.hand.indexOf(c.id), 1); continue; }
      let target = gaps[0].a.id;
      if (c.effect === 'WEAKEN_ENEMIES') target = m.arenas.slice().sort((x, y) => y.player.length - x.player.length)[0].id;
      if (c.effect === 'BOOST_ALLIES' || c.effect === 'BOOST_WEAKEST') { const best = m.arenas.filter(a => a.ai.length).sort((x, y) => y.ai.length - x.ai.length)[0]; if (!best) { st.hand.push(st.hand.splice(st.hand.indexOf(c.id), 1)[0]); if (playable.length === 1) return; continue; } target = best.id; }
      if (play(m, 'ai', c.id, target, catalogById)) return;
    }
  }

  /* ── Échanges ──────────────────────────────────────────────── */
  const TRADE = { dailyQuota: 3, dailyQuotaPass: 5, minLevel: 3, minAccountHours: 72, offerTtlHours: 24 };
  /* validateTrade({ offered, requested, proposer, receiver, now }) → { ok, errors } */
  function validateTrade(t, catalogById) {
    const errors = [], o = catalogById.get(t.offered), q = catalogById.get(t.requested);
    if (!o || !q) return { ok: false, errors: ['Carte inconnue.'] };
    if (o.rarity !== q.rarity) errors.push('Les deux cartes doivent avoir la même rareté.');
    if ((o.variant || 'STANDARD') !== (q.variant || 'STANDARD')) errors.push('Les deux cartes doivent avoir la même variante (Standard ou Prestige).');
    if (!(t.proposer.owned[t.offered] > 0)) errors.push('Vous ne possédez pas la carte proposée.');
    if (!(t.receiver.owned[t.requested] > 0)) errors.push('Le receveur ne possède pas la carte demandée.');
    [['Vous', t.proposer], ['Le receveur', t.receiver]].forEach(([who, p]) => {
      if ((p.diplomaticTokens || 0) < 1) errors.push(`${who} n'a plus de jeton diplomatique.`);
      if ((p.level || 0) < TRADE.minLevel) errors.push(`${who} : niveau ${TRADE.minLevel} requis.`);
      if ((t.now - p.createdAt) / 36e5 < TRADE.minAccountHours) errors.push(`${who} : compte créé depuis moins de 72 heures.`);
      const quota = p.hasSeasonPass ? TRADE.dailyQuotaPass : TRADE.dailyQuota;
      if ((p.tradesToday || 0) >= quota) errors.push(`${who} : quota de ${quota} échanges par jour atteint.`);
    });
    return { ok: errors.length === 0, errors };
  }
  /* canAcceptTrade : vérification au moment d'accepter, mêmes codes que la spécification (section 5.2) */
  function canAcceptTrade(p) {
    const cost = p.tokenCost ?? 1;
    if (!p.isPendingNotExpired) return { ok: false, code: 'OFFER_EXPIRED_OR_CLOSED' };
    if (!p.proposerEligible || !p.receiverEligible) return { ok: false, code: 'INELIGIBLE_ACCOUNT' };
    if (p.offeredRarity !== p.requestedRarity) return { ok: false, code: 'RARITY_MISMATCH' };
    if (p.proposerCardQty < 1 || p.receiverCardQty < 1) return { ok: false, code: 'CARD_UNAVAILABLE' };
    if (p.proposerDailyTrades >= p.proposerDailyLimit || p.receiverDailyTrades >= p.receiverDailyLimit) return { ok: false, code: 'DAILY_TRADE_LIMIT' };
    if (p.proposerTokens < cost || p.receiverTokens < cost) return { ok: false, code: 'INSUFFICIENT_TOKENS' };
    return { ok: true };
  }
  const isExpired = (offer, now) => offer.status === 'PENDING' && now >= offer.expiresAt;

  /* ── Recyclage : 5 doublons de maires = 1 parrainage ──────── */
  function recycleMayors(owned, catalogById) {
    let spare = 0; const used = {};
    Object.keys(owned).forEach(id => { const c = catalogById.get(id); if (c && c.type === 'MAIRE' && owned[id] > 1) { spare += owned[id] - 1; used[id] = owned[id] - 1; } });
    const parrainages = Math.floor(spare / 5); let toTake = parrainages * 5; const consumed = {};
    Object.keys(used).forEach(id => { const n = Math.min(used[id], toTake); if (n > 0) { consumed[id] = n; toTake -= n; } });
    return { parrainages, consumed, spare };
  }

  const TCG = { RARITIES, RARITY_LABEL, TYPE_LABEL, FRAME_OF, ACTIONS, ARENAS, TURNS, ARENA_SLOTS, SLOT_TABLES, PITY_LIMIT, DECK_RULES, TRADE, LEADER_SYNERGY,
    buildCatalog, rng, openBooster, validateDeck, newMatch, influenceFor, canPlay, play, arenaScore, resolve, endTurn, aiPlay, validateTrade, canAcceptTrade, isExpired, recycleMayors };
  if (typeof module !== 'undefined' && module.exports) module.exports = TCG; else root.TCG = TCG;
})(typeof window !== 'undefined' ? window : globalThis);
