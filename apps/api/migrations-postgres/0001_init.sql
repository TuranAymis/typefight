-- Core MVP tables. Timestamps are unix epoch milliseconds, so they need BIGINT; seed is a uint32.
-- duration_ms comes from the client clock and may have a fraction. Nicknames sort by code point ("C").

CREATE TABLE players (
  id TEXT PRIMARY KEY,
  nickname TEXT COLLATE "C" NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  is_bot INTEGER NOT NULL DEFAULT 0 CHECK (is_bot IN (0, 1)),
  rating INTEGER NOT NULL DEFAULT 1000,
  created_at BIGINT NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players (id),
  mode TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'tr')),
  text_id TEXT NOT NULL,
  target_text TEXT NOT NULL,
  seed BIGINT NOT NULL,
  token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'started' CHECK (status IN ('started', 'submitted')),
  started_at BIGINT NOT NULL,
  submitted_at BIGINT,
  duration_ms DOUBLE PRECISION,
  wpm DOUBLE PRECISION,
  raw_wpm DOUBLE PRECISION,
  accuracy DOUBLE PRECISION,
  consistency DOUBLE PRECISION,
  record_json TEXT
);

CREATE INDEX idx_sessions_player ON sessions (player_id, submitted_at);
-- Ghost matchmaking looks for submitted runs of one mode/language close to a target WPM.
CREATE INDEX idx_sessions_ghost ON sessions (mode, lang, status, wpm);

CREATE TABLE duels (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players (id),
  opponent_id TEXT REFERENCES players (id),
  player_session_id TEXT REFERENCES sessions (id),
  ghost_session_id TEXT REFERENCES sessions (id),
  winner TEXT NOT NULL CHECK (winner IN ('player', 'opponent', 'draw')),
  created_at BIGINT NOT NULL
);

CREATE INDEX idx_duels_player ON duels (player_id, created_at);

CREATE TABLE badges (
  player_id TEXT NOT NULL REFERENCES players (id),
  badge_id TEXT NOT NULL,
  earned_at BIGINT NOT NULL,
  PRIMARY KEY (player_id, badge_id)
);
