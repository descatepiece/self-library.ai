-- Self Library: PostgreSQL schema (v0.1)
-- Requires: PostgreSQL 15+ with pgvector.
-- Note: auth.uid() below is the Supabase helper. If you use another auth provider,
-- replace it with current_setting('app.user_id')::uuid and set it per request.
-- Embedding dimension 1024 must match your embedding model.

create extension if not exists vector;
create extension if not exists pgcrypto;

-- ---------- Users ----------
create table if not exists profiles (
  id                  uuid primary key,              -- same as auth user id
  display_name        text,
  preferred_language  text not null default 'hinglish',
  plan                text not null default 'free' check (plan in ('free','pro')),
  is_minor            boolean not null default false,
  guardian_consent_at timestamptz,
  created_at          timestamptz not null default now()
);

-- ---------- Libraries and files ----------
create table if not exists libraries (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  description text,
  created_at  timestamptz not null default now()
);
create index if not exists libraries_owner_idx on libraries(owner_id);

create table if not exists documents (
  id                uuid primary key default gen_random_uuid(),
  library_id        uuid not null references libraries(id) on delete cascade,
  owner_id          uuid not null references profiles(id) on delete cascade,
  filename          text not null,
  mime_type         text not null,
  size_bytes        bigint not null check (size_bytes > 0),
  storage_key       text not null unique,            -- random key, never the filename
  sha256            text not null,
  status            text not null default 'uploaded'
                    check (status in ('uploaded','scanning','processing','ready','failed','rejected')),
  error_message     text,
  detected_language text,
  page_count        int,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists documents_library_idx on documents(library_id);
create unique index if not exists documents_dedupe_idx on documents(library_id, sha256);

-- ---------- Chunks (RAG) ----------
create table if not exists chunks (
  id           uuid primary key default gen_random_uuid(),
  document_id  uuid not null references documents(id) on delete cascade,
  library_id   uuid not null references libraries(id) on delete cascade,
  owner_id     uuid not null references profiles(id) on delete cascade,
  chunk_index  int  not null,
  page_number  int,
  heading      text,
  content      text not null,
  token_count  int,
  language     text,
  embedding    vector(1024),
  tsv          tsvector generated always as (to_tsvector('simple', content)) stored,
  unique (document_id, chunk_index)
);
create index if not exists chunks_library_idx   on chunks(library_id);
create index if not exists chunks_owner_idx     on chunks(owner_id);
create index if not exists chunks_embedding_idx on chunks using hnsw (embedding vector_cosine_ops);
create index if not exists chunks_tsv_idx       on chunks using gin (tsv);

-- ---------- Chat ----------
create table if not exists conversations (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references profiles(id) on delete cascade,
  library_id uuid not null references libraries(id) on delete cascade,
  title      text,
  mode       text not null default 'strict' check (mode in ('strict','extended')),
  created_at timestamptz not null default now()
);
create index if not exists conversations_owner_idx on conversations(owner_id, created_at desc);

create table if not exists messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  owner_id        uuid not null references profiles(id) on delete cascade,
  role            text not null check (role in ('user','assistant')),
  content         text not null,
  language        text,
  citations       jsonb not null default '[]',       -- [{chunk_id, document_id, page, snippet}]
  grounded        boolean,                           -- false if "not in notes" refusal
  feedback        smallint check (feedback in (-1, 0, 1)),
  created_at      timestamptz not null default now()
);
create index if not exists messages_conv_idx on messages(conversation_id, created_at);

-- ---------- Mock tests ----------
create table if not exists tests (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references profiles(id) on delete cascade,
  library_id uuid not null references libraries(id) on delete cascade,
  title      text,
  language   text not null default 'hinglish',
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  time_limit_seconds int,
  created_at timestamptz not null default now()
);
create index if not exists tests_owner_idx on tests(owner_id, created_at desc);

create table if not exists test_questions (
  id            uuid primary key default gen_random_uuid(),
  test_id       uuid not null references tests(id) on delete cascade,
  owner_id      uuid not null references profiles(id) on delete cascade,
  position      int  not null,
  type          text not null check (type in ('mcq','true_false','fill_blank','short','long')),
  question      text not null,
  options       jsonb,
  correct_index int,
  answer        text,
  rubric        jsonb,
  explanation   text,
  topic         text,
  source_chunk_ids uuid[] not null default '{}',
  unique (test_id, position)
);

create table if not exists test_attempts (
  id           uuid primary key default gen_random_uuid(),
  test_id      uuid not null references tests(id) on delete cascade,
  owner_id     uuid not null references profiles(id) on delete cascade,
  started_at   timestamptz not null default now(),
  submitted_at timestamptz,
  score        numeric,
  max_score    numeric
);

create table if not exists attempt_answers (
  id          uuid primary key default gen_random_uuid(),
  attempt_id  uuid not null references test_attempts(id) on delete cascade,
  question_id uuid not null references test_questions(id) on delete cascade,
  owner_id    uuid not null references profiles(id) on delete cascade,
  response    text,
  chosen_index int,
  score       numeric,
  feedback    text,
  unique (attempt_id, question_id)
);

-- ---------- Generated notes ----------
create table if not exists generated_notes (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references profiles(id) on delete cascade,
  library_id  uuid not null references libraries(id) on delete cascade,
  kind        text not null check (kind in ('notes','summary','flashcards','formula_sheet','qa_sheet')),
  language    text not null default 'hinglish',
  title       text,
  content_md  text not null,
  export_key  text,                                  -- storage key of PDF/DOCX if exported
  created_at  timestamptz not null default now()
);

-- ---------- Usage and cost tracking ----------
create table if not exists usage_events (
  id            bigserial primary key,
  owner_id      uuid not null references profiles(id) on delete cascade,
  kind          text not null,                       -- chat, embed, ocr_page, test_gen, export...
  input_tokens  int  default 0,
  output_tokens int  default 0,
  ocr_pages     int  default 0,
  cost_micro_usd bigint default 0,
  created_at    timestamptz not null default now()
);
create index if not exists usage_owner_time_idx on usage_events(owner_id, created_at desc);

-- ---------- Row-Level Security ----------
alter table profiles enable row level security;
create policy profiles_self on profiles
  using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array[
    'libraries','documents','chunks','conversations','messages',
    'tests','test_questions','test_attempts','attempt_answers',
    'generated_notes','usage_events'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy %I on %I using (owner_id = auth.uid()) with check (owner_id = auth.uid())',
      t || '_owner', t
    );
  end loop;
end $$;

-- ---------- Example retrieval query (hybrid, scoped to one library) ----------
-- Vector part (pass :q_embedding, :library_id):
--   select id, content, page_number, 1 - (embedding <=> :q_embedding) as score
--   from chunks
--   where library_id = :library_id            -- RLS also enforces owner
--   order by embedding <=> :q_embedding
--   limit 30;
-- Keyword part:
--   select id, ts_rank(tsv, plainto_tsquery('simple', :q_text)) as score
--   from chunks
--   where library_id = :library_id and tsv @@ plainto_tsquery('simple', :q_text)
--   order by score desc limit 30;
-- Merge both lists with Reciprocal Rank Fusion in application code, rerank, take top 6-8.
