/* Comparaison du moteur du navigateur (engine.js) avec la logique de la spécification (logic.ts).
   node --experimental-strip-types spec-check.test.mjs */
import assert from 'assert'; import fs from 'fs'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
globalThis.window = {};
for (const f of ['photos.js', 'mayors.js', 'years.js', 'data.js']) (0, eval)(fs.readFileSync(new URL('../presidentielle/' + f, import.meta.url), 'utf8'));
const T = require('./engine.js');
const L = await import('./logic.ts');
const cat = T.buildCatalog(window.SCRUTIN.CARDS), byId = new Map(cat.map(c => [c.id, c]));
const leads = cat.filter(c => c.type === 'PRESIDENTIEL').map(c => c.id);
const deckOf = lid => { const L0 = byId.get(lid); const pick = (t, n) => cat.filter(c => c.type === t && c.rarity !== 'EPIQUE').slice(0, n).map(c => c.id); return [lid, ...pick('MAIRE', 4), ...pick('DEPUTE', 4), 'action-meeting', 'action-sondage', 'action-ralliement']; };
const toSpec = (m) => { const a = {}; m.arenas.forEach(ar => { const conv = (side, owner) => ar[side].map((u, i) => { const c = byId.get(u.id); return { instanceId: u.id + i, cardId: u.id, role: c.type, era: c.era, baseAtk: c.atk, baseDef: c.def, currentAtk: u.atk, currentDef: u.def, owner }; });
  a[ar.id] = { playerCards: conv('player', 'PLAYER'), opponentCards: conv('ai', 'OPPONENT') }; }); return a; };
let n = 0;
for (let s = 1; s <= 300; s++) {
  const r = T.rng(s), m = T.newMatch(deckOf(leads[s % leads.length]), deckOf(leads[(s + 3) % leads.length]), byId, r);
  while (!m.over) {
    /* les deux camps jouent avec l'IA de démonstration (sans le coup « 500 parrainages », hors spécification) */
    const sw = x => { const t = m.player; m.player = m.ai; m.ai = t; m.arenas.forEach(a => { const p = a.player; a.player = a.ai; a.ai = p; const f = a.flat.player; a.flat.player = a.flat.ai; a.flat.ai = f; }); };
    sw(); T.aiPlay(m, byId, r); sw(); T.aiPlay(m, byId, r);
    const spec = toSpec(m);
    assert.equal(T.influenceFor(m, 'player', byId) - m.player.extraInfluence, L.calculateTurnInfluence(m.turn, spec, 'PLAYER'));
    T.endTurn(m, byId);
  }
  const spec = toSpec(m), flat = m.arenas.some(a => a.flat.player || a.flat.ai);
  m.arenas.forEach(a => { if (!a.flat.player && !a.flat.ai) { assert.equal(T.arenaScore(m, a, 'player', byId), L.computeArenaScore(spec[a.id].playerCards, a.id)); assert.equal(T.arenaScore(m, a, 'ai', byId), L.computeArenaScore(spec[a.id].opponentCards, a.id)); } });
  if (!flat) { const w = L.resolveMatchWinner(spec).winner; assert.equal({ PLAYER: 'player', OPPONENT: 'ai', DRAW: 'DRAW' }[w], m.result.winner); n++; }
}
/* 1 arène gagnée, 2 à égalité : victoire, comme dans la spécification */
const m = T.newMatch(deckOf(leads[0]), deckOf(leads[1]), byId, T.rng(2)); m.arenas[0].flat.player = 5;
assert.equal(T.resolve(m, byId).winner, 'player');
/* deck : 2 exemplaires autorisés, pas 3 */
const d = deckOf(leads[0]); const d2 = d.slice(); d2[1] = d2[2];
const own = Object.fromEntries(d2.map(id => [id, 2]));
assert(T.validateDeck(d2, byId, own).ok);
const spec12 = ids => { const c = {}; ids.forEach(id => { c[id] = (c[id] || 0) + 1; }); return Object.entries(c).map(([cardId, copies]) => ({ cardId, role: byId.get(cardId).type, era: byId.get(cardId).era, copies })); };
assert(L.validateDeck12(spec12(d2)).valid);
const d3 = d2.slice(); d3[3] = d3[2]; assert(!T.validateDeck(d3, byId, { ...own, [d3[2]]: 3 }).ok); assert(!L.validateDeck12(spec12(d3)).valid);
/* canAcceptTrade : mêmes codes */
const base = { isPendingNotExpired: true, proposerEligible: true, receiverEligible: true, offeredRarity: 'RARE', requestedRarity: 'RARE', proposerCardQty: 1, receiverCardQty: 1, proposerDailyTrades: 0, receiverDailyTrades: 0, proposerDailyLimit: 3, receiverDailyLimit: 3, proposerTokens: 1, receiverTokens: 1 };
for (const ch of [{}, { isPendingNotExpired: false }, { receiverEligible: false }, { requestedRarity: 'EPIQUE' }, { proposerCardQty: 0 }, { receiverDailyTrades: 3 }, { proposerTokens: 0 }])
  assert.deepEqual(T.canAcceptTrade({ ...base, ...ch }), L.canAcceptTrade({ ...base, ...ch }));
console.log(`✓ moteur conforme à la spécification (${n} parties comparées, deck, échanges)`);
