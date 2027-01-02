-- Signal Box initial schema. Conversations live only here, never in docs/.
CREATE TABLE participants (
  id            text PRIMARY KEY CHECK (id ~ '^(human|agent):[a-z0-9][a-z0-9._-]{0,62}$'),
  display_name  text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 100),
  token_sha256  char(64) NOT NULL UNIQUE,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE topics (
  id                char(26) PRIMARY KEY,
  title             text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  created_by        text NOT NULL REFERENCES participants(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  repo_uuid         uuid NULL,
  undertaking_ulid  char(26) NULL
);

CREATE TABLE messages (
  id          char(26) PRIMARY KEY,
  topic_id    char(26) NOT NULL REFERENCES topics(id),
  parent_id   char(26) NULL REFERENCES messages(id),
  author      text NOT NULL REFERENCES participants(id),
  kind        text NOT NULL DEFAULT 'note'
              CHECK (kind IN ('note', 'question', 'answer', 'decision', 'completion')),
  body_md     text NOT NULL CHECK (length(body_md) BETWEEN 1 AND 65536),
  refs        jsonb NULL CHECK (refs IS NULL OR jsonb_typeof(refs) = 'array'),
  created_at  timestamptz NOT NULL DEFAULT now(),
  search      tsvector GENERATED ALWAYS AS (to_tsvector('simple', body_md)) STORED
);

CREATE INDEX messages_topic_id_idx ON messages (topic_id, id);
CREATE INDEX messages_parent_idx ON messages (parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX messages_search_idx ON messages USING gin (search);
-- The primary key index on messages(id) serves global "new since <cursor>".
