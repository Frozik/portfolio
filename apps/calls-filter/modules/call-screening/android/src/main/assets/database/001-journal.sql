-- The calls the service screened, and the diagnostics of the app and the service.
CREATE TABLE calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  epoch_ms INTEGER NOT NULL,
  raw_number TEXT,
  number TEXT,
  network_name TEXT,
  contact_name TEXT,
  contact_lookup_key TEXT,
  group_id TEXT NOT NULL,
  verdict TEXT NOT NULL,
  action_source TEXT NOT NULL,
  also_claimed_by TEXT NOT NULL
);

CREATE INDEX calls_by_number ON calls (number, epoch_ms);

CREATE INDEX calls_by_time ON calls (epoch_ms);

CREATE TABLE diagnostics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  epoch_ms INTEGER NOT NULL,
  level TEXT NOT NULL,
  category TEXT NOT NULL,
  event TEXT NOT NULL,
  fields TEXT NOT NULL
);
