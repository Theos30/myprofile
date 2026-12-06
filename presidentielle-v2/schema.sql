-- Schéma de base de données (PostgreSQL / Supabase), section 4 de la spécification, repris tel quel.
-- Le catalogue « cards » se remplit à partir de engine.js (buildCatalog) : role = type, frame_style = cadre,
-- era = '2027_CAMPAIGN', source_label = source de la carte.

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(40) UNIQUE NOT NULL,
  level INT NOT NULL DEFAULT 1,
  xp INT NOT NULL DEFAULT 0,
  gold_coins INT NOT NULL DEFAULT 300,
  diplomatic_tokens INT NOT NULL DEFAULT 3,
  rank_points INT NOT NULL DEFAULT 0,
  pity_counter INT NOT NULL DEFAULT 0,
  has_season_pass BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cards (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(24) NOT NULL, -- PRESIDENTIEL, DEPUTE, MAIRE, ACTION
  era VARCHAR(32) NOT NULL DEFAULT '2027_CAMPAIGN', -- 2027_CAMPAIGN, FIFTH_REPUBLIC_LEGACY, FOREIGN_LEADER
  country_code VARCHAR(8) NOT NULL DEFAULT 'FR',
  party_code VARCHAR(16),
  party_name VARCHAR(80),
  rarity VARCHAR(20) NOT NULL, -- COMMUNE, PEU_COMMUNE, RARE, EPIQUE, LEGENDAIRE
  frame_style VARCHAR(40) NOT NULL, -- ELYSEE_FLEUR_DE_LYS, ASSEMBLEE_NATIONALE, MAIRIE, GOLD_MEDALLION
  cost INT NOT NULL DEFAULT 1,
  base_atk INT NOT NULL DEFAULT 0,
  base_def INT NOT NULL DEFAULT 0,
  ability_name VARCHAR(100),
  ability_json JSONB,
  quote TEXT,
  source_label VARCHAR(160),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE user_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id VARCHAR(64) NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  variant VARCHAR(20) NOT NULL DEFAULT 'STANDARD', -- STANDARD, PRESTIGE
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  is_wishlisted BOOLEAN NOT NULL DEFAULT FALSE,
  is_tradable BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, card_id, variant)
);

CREATE TABLE decks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  leader_card_id VARCHAR(64) REFERENCES cards(id),
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE deck_cards (
  deck_id UUID NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  card_id VARCHAR(64) NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  copies INT NOT NULL DEFAULT 1 CHECK (copies BETWEEN 1 AND 2),
  PRIMARY KEY (deck_id, card_id)
);

CREATE TABLE trade_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offered_card_id VARCHAR(64) NOT NULL REFERENCES cards(id),
  requested_card_id VARCHAR(64) NOT NULL REFERENCES cards(id),
  rarity VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, ACCEPTED, DECLINED, CANCELLED, EXPIRED
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  CHECK (proposer_id <> receiver_id)
);

CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opponent_id UUID REFERENCES users(id) ON DELETE SET NULL,
  is_bot BOOLEAN NOT NULL DEFAULT TRUE,
  winner VARCHAR(16) NOT NULL, -- PLAYER, OPPONENT, DRAW
  tv_score_player INT NOT NULL DEFAULT 0,
  tv_score_opponent INT NOT NULL DEFAULT 0,
  hemicircle_score_player INT NOT NULL DEFAULT 0,
  hemicircle_score_opponent INT NOT NULL DEFAULT 0,
  field_score_player INT NOT NULL DEFAULT 0,
  field_score_opponent INT NOT NULL DEFAULT 0,
  rank_delta INT NOT NULL DEFAULT 0,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_cards_tradable ON user_cards(card_id, is_tradable) WHERE quantity > 1;
CREATE INDEX idx_user_cards_wishlist ON user_cards(card_id, is_wishlisted) WHERE is_wishlisted = TRUE;
CREATE INDEX idx_trade_offers_receiver_status ON trade_offers(receiver_id, status);
