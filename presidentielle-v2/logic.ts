/* Logique de référence fournie dans la spécification (sections 5.1 et 5.2), reprise telle quelle.
 * engine.js applique les mêmes règles dans le navigateur ; engine.test.js vérifie que les deux donnent les mêmes résultats. */
export type ArenaId = 'PLATEAU_TV' | 'HEMICYCLE' | 'TERRAIN';
export type CardRole = 'PRESIDENTIEL' | 'DEPUTE' | 'MAIRE' | 'ACTION';
export type CardEra = '2027_CAMPAIGN' | 'FIFTH_REPUBLIC_LEGACY' | 'FOREIGN_LEADER';

export interface PlayedCard {
  instanceId: string;
  cardId: string;
  role: CardRole;
  era: CardEra;
  partyCode?: string | null;
  baseAtk: number;
  baseDef: number;
  currentAtk: number;
  currentDef: number;
  owner: 'PLAYER' | 'OPPONENT';
}

export interface ArenaState {
  playerCards: PlayedCard[];
  opponentCards: PlayedCard[];
}

export interface MatchState {
  turn: number; // 1 à 5
  playerInfluence: number;
  opponentInfluence: number;
  arenas: Record<ArenaId, ArenaState>;
}

export function calculateTurnInfluence(turn: number, arenas: Record<ArenaId, ArenaState>, side: 'PLAYER' | 'OPPONENT'): number {
  const baseInfluence = Math.min(Math.max(turn, 1), 5) + 1;
  let mayorBonus = 0;

  (Object.keys(arenas) as ArenaId[]).forEach((arenaId) => {
    const cards = side === 'PLAYER' ? arenas[arenaId].playerCards : arenas[arenaId].opponentCards;
    mayorBonus += cards.filter((c) => c.role === 'MAIRE').length;
  });

  return baseInfluence + mayorBonus;
}

export function computeArenaScore(cards: PlayedCard[], arenaId: ArenaId): number {
  return cards.reduce((total, card) => {
    let power = card.currentAtk + card.currentDef;
    if (arenaId === 'PLATEAU_TV' && card.role === 'PRESIDENTIEL') power += 12;
    if (arenaId === 'HEMICYCLE' && card.role === 'DEPUTE') power += 10;
    if (arenaId === 'TERRAIN' && card.role === 'MAIRE') power += 8;
    return total + Math.max(0, power);
  }, 0);
}

export function resolveMatchWinner(arenas: Record<ArenaId, ArenaState>): {
  winner: 'PLAYER' | 'OPPONENT' | 'DRAW';
  playerArenasWon: number;
  opponentArenasWon: number;
  totalPlayerScore: number;
  totalOpponentScore: number;
} {
  let playerArenasWon = 0;
  let opponentArenasWon = 0;
  let totalPlayerScore = 0;
  let totalOpponentScore = 0;

  (Object.keys(arenas) as ArenaId[]).forEach((arenaId) => {
    const pScore = computeArenaScore(arenas[arenaId].playerCards, arenaId);
    const oScore = computeArenaScore(arenas[arenaId].opponentCards, arenaId);
    totalPlayerScore += pScore;
    totalOpponentScore += oScore;

    if (pScore > oScore) playerArenasWon++;
    else if (oScore > pScore) opponentArenasWon++;
  });

  let winner: 'PLAYER' | 'OPPONENT' | 'DRAW' = 'DRAW';
  if (playerArenasWon > opponentArenasWon) winner = 'PLAYER';
  else if (opponentArenasWon > playerArenasWon) winner = 'OPPONENT';
  else if (totalPlayerScore > totalOpponentScore) winner = 'PLAYER';
  else if (totalOpponentScore > totalPlayerScore) winner = 'OPPONENT';

  return { winner, playerArenasWon, opponentArenasWon, totalPlayerScore, totalOpponentScore };
}

export interface DeckCardInput {
  cardId: string;
  role: CardRole;
  era: CardEra;
  copies: number;
}

export function validateDeck12(cards: DeckCardInput[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const totalCards = cards.reduce((sum, item) => sum + item.copies, 0);

  if (totalCards !== 12) {
    errors.push(`DECK_SIZE_MUST_BE_12 (current: ${totalCards})`);
  }

  for (const item of cards) {
    if (item.copies < 1 || item.copies > 2) {
      errors.push(`INVALID_COPIES_FOR_${item.cardId}`);
    }
  }

  const legacyCount = cards
    .filter((c) => c.era === 'FIFTH_REPUBLIC_LEGACY')
    .reduce((sum, c) => sum + c.copies, 0);
  if (legacyCount > 1) {
    errors.push(`MAX_1_LEGACY_LEADER_ALLOWED (current: ${legacyCount})`);
  }

  const foreignCount = cards
    .filter((c) => c.era === 'FOREIGN_LEADER')
    .reduce((sum, c) => sum + c.copies, 0);
  if (foreignCount > 2) {
    errors.push(`MAX_2_FOREIGN_LEADERS_ALLOWED (current: ${foreignCount})`);
  }

  return { valid: errors.length === 0, errors };
}

export function canAcceptTrade(params: {
  isPendingNotExpired: boolean;
  proposerEligible: boolean;
  receiverEligible: boolean;
  offeredRarity: string;
  requestedRarity: string;
  proposerCardQty: number;
  receiverCardQty: number;
  proposerDailyTrades: number;
  receiverDailyTrades: number;
  proposerDailyLimit: number;
  receiverDailyLimit: number;
  proposerTokens: number;
  receiverTokens: number;
  tokenCost?: number;
}): { ok: boolean; code?: string } {
  const cost = params.tokenCost ?? 1;
  if (!params.isPendingNotExpired) return { ok: false, code: 'OFFER_EXPIRED_OR_CLOSED' };
  if (!params.proposerEligible || !params.receiverEligible) return { ok: false, code: 'INELIGIBLE_ACCOUNT' };
  if (params.offeredRarity !== params.requestedRarity) return { ok: false, code: 'RARITY_MISMATCH' };
  if (params.proposerCardQty < 1 || params.receiverCardQty < 1) return { ok: false, code: 'CARD_UNAVAILABLE' };
  if (params.proposerDailyTrades >= params.proposerDailyLimit || params.receiverDailyTrades >= params.receiverDailyLimit) {
    return { ok: false, code: 'DAILY_TRADE_LIMIT' };
  }
  if (params.proposerTokens < cost || params.receiverTokens < cost) {
    return { ok: false, code: 'INSUFFICIENT_TOKENS' };
  }
  return { ok: true };
}
