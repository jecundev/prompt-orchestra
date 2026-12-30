CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scores (
  id uuid PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES sessions(id),
  title text NOT NULL,
  document jsonb NOT NULL,
  share_slug text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS runs (
  id uuid PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES sessions(id),
  score_id uuid REFERENCES scores(id),
  status text NOT NULL,
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE TABLE IF NOT EXISTS run_nodes (
  id uuid PRIMARY KEY,
  run_id uuid NOT NULL REFERENCES runs(id),
  measure_id text NOT NULL,
  status text NOT NULL,
  input text,
  output text,
  error text,
  latency_ms integer
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  count integer NOT NULL
);

CREATE INDEX IF NOT EXISTS scores_session_idx ON scores (session_id);
CREATE INDEX IF NOT EXISTS runs_session_idx ON runs (session_id);
