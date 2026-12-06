/* Tests du moteur : node presidentielle-v2/engine.test.js */
const assert = require('assert'), fs = require('fs'), path = require('path');
global.window = {};
['photos.js', 'mayors.js', 'years.js', 'data.js'].forEach(f => eval(fs.readFileSync(path.join(__dirname, '../presidentielle', f), 'utf8')));
const T = require('./engine.js');
const cat = T.buildCatalog(window.SCRUTIN.CARDS), byId = new Map(cat.map(c => [c.id, c]));
let ok = 0; const t = (n, f) => { f(); ok++; console.log('✓', n); };

t('catalogue : types, cadres, 6 cartes action', () => {
  assert.equal(cat.filter(c => c.type === 'ACTION').length, 6);
  assert(cat.filter(c => c.type === 'PRESIDENTIEL').every(c => c.rarity === 'LEGENDAIRE' && c.frame === 'ELYSEE_FLEUR_DE_LYS'));
  assert(cat.filter(c => c.type === 'MAIRE').every(c => c.frame === 'MAIRIE' && ['COMMUNE', 'PEU_COMMUNE'].includes(c.rarity)));
  assert(T.RARITIES.every(r => cat.some(c => c.rarity === r)));
});
t('booster : distribution par emplacement (10 000 tirages)', () => {
  const r = T.rng(7), n = 10000, count = Array.from({ length: 5 }, () => ({}));
  for (let i = 0; i < n; i++) { const b = T.openBooster(cat, {}, 0, r); b.cards.forEach((id, k) => { const x = byId.get(id).rarity; count[k][x] = (count[k][x] || 0) + 1; }); assert.equal(new Set(b.cards).size, 5); }
  const pct = (k, x) => (count[k][x] || 0) / n * 100;
  assert(Math.abs(pct(0, 'COMMUNE') - 75) < 2.5); assert(Math.abs(pct(3, 'PEU_COMMUNE') - 70) < 2.5); assert(Math.abs(pct(3, 'EPIQUE') - 5) < 1.5);
  assert(Math.abs(pct(4, 'RARE') - 65) < 2.5); assert(Math.abs(pct(4, 'LEGENDAIRE') - 10) < 1.5);
});
t('booster : garantie légendaire au 15e booster, de préférence non possédée', () => {
  const r = () => 0; // tire toujours la 1re entrée : jamais de légendaire naturelle
  let pity = 0, owned = { [cat.find(c => c.rarity === 'LEGENDAIRE').id]: 1 };
  for (let i = 1; i <= 14; i++) { const b = T.openBooster(cat, owned, pity, r); assert(!b.pityTriggered); pity = b.pityCounter; }
  assert.equal(pity, 14);
  const b = T.openBooster(cat, owned, pity, r);
  assert(b.pityTriggered); assert.equal(byId.get(b.cards[4]).rarity, 'LEGENDAIRE'); assert(!owned[b.cards[4]]); assert.equal(b.pityCounter, 0);
});
const deckOf = lead => [lead, ...cat.filter(c => c.type === 'MAIRE').slice(0, 4).map(c => c.id), ...cat.filter(c => c.type === 'DEPUTE').slice(0, 4).map(c => c.id), ...cat.filter(c => c.type === 'ACTION').slice(0, 3).map(c => c.id)];
const leads = cat.filter(c => c.type === 'PRESIDENTIEL').map(c => c.id);
t('deck : 12 cartes, composition 1/4/4/3', () => {
  assert(T.validateDeck(deckOf(leads[0]), byId).ok);
  const bad = deckOf(leads[0]).slice(0, 11); assert(!T.validateDeck(bad, byId).ok);
  const two = deckOf(leads[0]); two[1] = leads[1]; const v = T.validateDeck(two, byId); assert(!v.ok && v.errors.some(e => e.includes('tête')));
});
t('débat : influence = tour + 1 + maires alliés', () => {
  const m = T.newMatch(deckOf(leads[0]), deckOf(leads[1]), byId, T.rng(3));
  assert.equal(m.turn, 1); assert.equal(m.player.influence, 2);
  const mayor = m.player.hand.find(id => byId.get(id).type === 'MAIRE' && byId.get(id).cost <= 2) || (() => { const id = m.player.pile.find(x => byId.get(x).type === 'MAIRE'); m.player.hand.push(id); return id; })();
  assert.equal(T.play(m, 'player', mayor, 'TERRAIN', byId), null);
  T.endTurn(m, byId); assert.equal(m.turn, 2); assert.equal(m.player.influence, 3 + 1);
});
t('débat : bonus d\'arène et résolution 2 arènes sur 3', () => {
  const m = T.newMatch(deckOf(leads[0]), deckOf(leads[1]), byId, T.rng(5));
  const lead = byId.get(leads[0]);
  m.arenas[0].player.push({ id: lead.id, atk: lead.atk, def: lead.def });
  assert.equal(T.arenaScore(m, m.arenas[0], 'player', byId), lead.atk + lead.def + 12);
  const may = cat.find(c => c.type === 'MAIRE'); m.arenas[2].player.push({ id: may.id, atk: may.atk, def: may.def });
  const res = T.resolve(m, byId); assert.equal(res.winner, 'player'); assert(!res.tiebreak);
});
t('débat : égalité 1-1-1 départagée au score total, sinon DRAW', () => {
  const m = T.newMatch(deckOf(leads[0]), deckOf(leads[1]), byId, T.rng(9));
  m.arenas[0].flat.player = 50; m.arenas[1].flat.ai = 40;
  assert.equal(T.resolve(m, byId).winner, 'player');
  m.arenas[1].flat.ai = 50; assert.equal(T.resolve(m, byId).winner, 'DRAW');
});
t('débat : score par carte jamais négatif', () => {
  const m = T.newMatch(deckOf(leads[0]), deckOf(leads[1]), byId, T.rng(1));
  const d = cat.find(c => c.type === 'DEPUTE'); m.arenas[0].ai.push({ id: d.id, atk: 0, def: -500 });
  assert.equal(T.arenaScore(m, m.arenas[0], 'ai', byId), 0);
});
t('débat : partie complète contre l\'adversaire de démonstration', () => {
  for (let s = 1; s <= 30; s++) {
    const r = T.rng(s), m = T.newMatch(deckOf(leads[s % 9]), deckOf(leads[(s + 1) % 9]), byId, r);
    while (!m.over) { T.aiPlay(m, byId, r); T.endTurn(m, byId); }
    assert(['player', 'ai', 'DRAW'].includes(m.result.winner)); assert.equal(m.turn, 5);
  }
});
const now = Date.now(), H = 36e5;
const player = (o = {}) => Object.assign({ owned: {}, diplomaticTokens: 1, level: 3, createdAt: now - 80 * H, tradesToday: 0, hasSeasonPass: false }, o);
t('échanges : même rareté, possession, jetons, niveau, ancienneté, quota', () => {
  const r1 = cat.filter(c => c.rarity === 'RARE'), e1 = cat.find(c => c.rarity === 'EPIQUE');
  const base = { offered: r1[0].id, requested: r1[1].id, proposer: player({ owned: { [r1[0].id]: 2 } }), receiver: player({ owned: { [r1[1].id]: 1 } }), now };
  assert(T.validateTrade(base, byId).ok);
  assert(!T.validateTrade(Object.assign({}, base, { requested: e1.id }), byId).ok);
  assert(!T.validateTrade(Object.assign({}, base, { proposer: player({ owned: {} }) }), byId).ok);
  assert(!T.validateTrade(Object.assign({}, base, { proposer: player({ owned: { [r1[0].id]: 1 }, level: 2 }) }), byId).ok);
  assert(!T.validateTrade(Object.assign({}, base, { proposer: player({ owned: { [r1[0].id]: 1 }, createdAt: now - 10 * H }) }), byId).ok);
  assert(!T.validateTrade(Object.assign({}, base, { proposer: player({ owned: { [r1[0].id]: 1 }, tradesToday: 3 }) }), byId).ok);
  assert(T.validateTrade(Object.assign({}, base, { proposer: player({ owned: { [r1[0].id]: 1 }, tradesToday: 3, hasSeasonPass: true }) }), byId).ok);
  assert(T.isExpired({ status: 'PENDING', expiresAt: now - 1 }, now));
});
t('recyclage : 5 doublons de maires = 1 parrainage', () => {
  const ms = cat.filter(c => c.type === 'MAIRE');
  const res = T.recycleMayors({ [ms[0].id]: 4, [ms[1].id]: 4, [ms[2].id]: 1 }, byId);
  assert.equal(res.spare, 6); assert.equal(res.parrainages, 1); assert.equal(Object.values(res.consumed).reduce((a, b) => a + b, 0), 5);
});
console.log(`\n${ok} tests réussis`);
