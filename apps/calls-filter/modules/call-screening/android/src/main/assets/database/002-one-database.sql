-- The app's documents (the group book, preferences, sync, calendars), each one versioned text.
CREATE TABLE documents (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
) WITHOUT ROWID;

-- The service's own small facts: the pause, the places, the pending asks, the auto-replies sent.
CREATE TABLE settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
) WITHOUT ROWID;

-- The ruleset the app compiled from the group book: the one row the service screens by.
CREATE TABLE ruleset (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  bytes BLOB NOT NULL,
  version INTEGER NOT NULL
);

-- What numbers say about themselves, one row per prefix; a number reads every row whose prefix
-- it starts with, the longer refining the shorter. Each source owns the codes it downloaded.
CREATE TABLE numbering_ranges (
  prefix TEXT PRIMARY KEY NOT NULL,
  source TEXT NOT NULL,
  country TEXT,
  operator TEXT,
  operator_name TEXT,
  states TEXT,
  service TEXT
) WITHOUT ROWID;

-- The sources the ranges came from: when, and the codes each one answers for.
CREATE TABLE numbering_sources (
  source TEXT PRIMARY KEY NOT NULL,
  updated_at_epoch_ms INTEGER NOT NULL,
  codes TEXT NOT NULL
) WITHOUT ROWID;

-- A download under way or paused: the codes the source listed and how many are read.
CREATE TABLE numbering_drafts (
  source TEXT PRIMARY KEY NOT NULL,
  codes TEXT NOT NULL,
  done INTEGER NOT NULL
) WITHOUT ROWID;

-- The ranges a download has read so far, laid over the catalogue only once every page is in.
CREATE TABLE numbering_staging (
  source TEXT NOT NULL,
  prefix TEXT NOT NULL,
  country TEXT,
  operator TEXT,
  operator_name TEXT,
  states TEXT,
  service TEXT,
  PRIMARY KEY (source, prefix)
) WITHOUT ROWID;

-- Which shipped table of ranges the catalogue was last filled from.
CREATE TABLE numbering_seed (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version TEXT NOT NULL
);
