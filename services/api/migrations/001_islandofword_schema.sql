CREATE SCHEMA IF NOT EXISTS islandofword;

CREATE TABLE IF NOT EXISTS islandofword.child_state (
    child_id               TEXT        PRIMARY KEY,
    active_island          TEXT        NOT NULL DEFAULT 'pulau-1'
                                       CHECK (active_island IN ('pulau-1', 'pulau-2', 'pulau-3', 'pulau-4')),
    last_offline_tip       TEXT        NOT NULL DEFAULT '',
    profile_fallback_cache JSONB       NULL,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS islandofword.lesson_progress (
    child_id     TEXT        NOT NULL
                             REFERENCES islandofword.child_state(child_id) ON DELETE CASCADE,
    lesson_id    TEXT        NOT NULL,
    stars        SMALLINT    NOT NULL DEFAULT 1 CHECK (stars BETWEEN 1 AND 3),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (child_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_iow_lesson_progress_child_completed
    ON islandofword.lesson_progress (child_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS islandofword.symbol_stats (
    child_id        TEXT        NOT NULL
                                REFERENCES islandofword.child_state(child_id) ON DELETE CASCADE,
    symbol          TEXT        NOT NULL CHECK (symbol = LOWER(symbol)),
    correct_count   INTEGER     NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    incorrect_count INTEGER     NOT NULL DEFAULT 0 CHECK (incorrect_count >= 0),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (child_id, symbol)
);

CREATE INDEX IF NOT EXISTS idx_iow_symbol_stats_needs_practice
    ON islandofword.symbol_stats (child_id, symbol)
    WHERE (correct_count + incorrect_count) > 0
      AND (correct_count * 4 < (correct_count + incorrect_count) * 3);

CREATE TABLE IF NOT EXISTS islandofword.unlocked_stickers (
    child_id    TEXT        NOT NULL
                            REFERENCES islandofword.child_state(child_id) ON DELETE CASCADE,
    sticker_id  TEXT        NOT NULL,
    unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (child_id, sticker_id)
);

CREATE TABLE IF NOT EXISTS islandofword.placed_stickers (
    child_id   TEXT        NOT NULL,
    uid        TEXT        NOT NULL,
    sticker_id TEXT        NOT NULL,
    pos_x      SMALLINT    NOT NULL CHECK (pos_x BETWEEN 0 AND 100),
    pos_y      SMALLINT    NOT NULL CHECK (pos_y BETWEEN 0 AND 100),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (child_id, uid),
    FOREIGN KEY (child_id)
        REFERENCES islandofword.child_state(child_id) ON DELETE CASCADE,
    FOREIGN KEY (child_id, sticker_id)
        REFERENCES islandofword.unlocked_stickers(child_id, sticker_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_iow_placed_stickers_child_sticker
    ON islandofword.placed_stickers (child_id, sticker_id);
