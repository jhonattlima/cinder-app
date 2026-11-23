-- Phase 1 pilot data lives exclusively in the non-exposed private schema.
-- No address, exact distance, or display coordinate is persisted here.

alter table private.profiles
  add column if not exists status text not null default 'active' check (status in ('active', 'disabled')),
  add column if not exists revision integer not null default 1 check (revision > 0),
  add column if not exists updated_at timestamptz not null default now();

create table private.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references private.profiles(id) on delete cascade,
  kind text not null check (kind in ('want', 'have')),
  title text not null check (char_length(trim(title)) between 1 and 80),
  lifecycle text not null default 'active' check (lifecycle in ('draft', 'active', 'archived')),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index lists_one_active_kind_per_owner on private.lists (owner_id, kind) where lifecycle = 'active';
create index lists_owner_lifecycle_idx on private.lists (owner_id, lifecycle);

create table private.card_catalog (
  id uuid primary key default gen_random_uuid(),
  oracle_id uuid unique,
  scryfall_id uuid unique,
  normalized_name text not null,
  printed_name text not null,
  language_code text not null default 'en' check (language_code ~ '^[a-z]{2,3}$'),
  source_name text not null default 'synthetic',
  source_updated_at timestamptz,
  imported_at timestamptz not null default now(),
  lifecycle text not null default 'active' check (lifecycle in ('active', 'retired')),
  unique (normalized_name, language_code)
);
create index card_catalog_name_idx on private.card_catalog (normalized_name) where lifecycle = 'active';

create table private.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references private.lists(id) on delete cascade,
  card_id uuid not null references private.card_catalog(id) on delete restrict,
  quantity integer not null check (quantity > 0 and quantity <= 999),
  condition_note text check (condition_note is null or char_length(condition_note) <= 120),
  lifecycle text not null default 'active' check (lifecycle in ('active', 'removed')),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (list_id, card_id)
);
create index list_items_list_lifecycle_idx on private.list_items (list_id, lifecycle);
create index list_items_card_lifecycle_idx on private.list_items (card_id, lifecycle);

create table private.imports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references private.profiles(id) on delete cascade,
  source_name text not null check (source_name in ('ligamagic_csv', 'synthetic')),
  lifecycle text not null default 'received' check (lifecycle in ('received', 'processing', 'completed', 'failed', 'discarded')),
  row_count integer not null default 0 check (row_count >= 0),
  accepted_row_count integer not null default 0 check (accepted_row_count >= 0 and accepted_row_count <= row_count),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index imports_owner_created_idx on private.imports (owner_id, created_at desc);

create table private.import_row_diagnostics (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references private.imports(id) on delete cascade,
  row_number integer not null check (row_number > 0),
  severity text not null check (severity in ('warning', 'error')),
  code text not null check (char_length(code) between 1 and 80),
  detail text not null check (char_length(detail) <= 500),
  created_at timestamptz not null default now(),
  unique (import_id, row_number, code)
);
create index import_diagnostics_import_idx on private.import_row_diagnostics (import_id, row_number);

create table private.match_opportunities (
  id uuid primary key default gen_random_uuid(),
  participant_low_id uuid not null references private.profiles(id) on delete cascade,
  participant_high_id uuid not null references private.profiles(id) on delete cascade,
  lifecycle text not null default 'open' check (lifecycle in ('open', 'dismissed', 'expired', 'traded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (participant_low_id < participant_high_id),
  unique (participant_low_id, participant_high_id)
);
create index match_opportunities_low_lifecycle_idx on private.match_opportunities (participant_low_id, lifecycle);
create index match_opportunities_high_lifecycle_idx on private.match_opportunities (participant_high_id, lifecycle);

create table private.match_evidence (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references private.match_opportunities(id) on delete cascade,
  owner_id uuid not null references private.profiles(id) on delete cascade,
  wanted_card_id uuid not null references private.card_catalog(id) on delete restrict,
  offered_card_id uuid not null references private.card_catalog(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (match_id, owner_id, wanted_card_id, offered_card_id)
);
create index match_evidence_match_owner_idx on private.match_evidence (match_id, owner_id);

create table private.conversations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references private.match_opportunities(id) on delete cascade,
  lifecycle text not null default 'open' check (lifecycle in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references private.conversations(id) on delete cascade,
  sender_id uuid not null references private.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index messages_conversation_created_idx on private.messages (conversation_id, created_at);

create table private.blocks (
  blocker_id uuid not null references private.profiles(id) on delete cascade,
  blocked_id uuid not null references private.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on private.blocks (blocked_id);

create table private.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references private.profiles(id) on delete cascade,
  subject_id uuid not null references private.profiles(id) on delete cascade,
  reason_code text not null check (reason_code in ('harassment', 'fraud', 'safety', 'other')),
  detail text check (detail is null or char_length(detail) <= 1000),
  lifecycle text not null default 'open' check (lifecycle in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  check (reporter_id <> subject_id)
);
create index reports_subject_lifecycle_idx on private.reports (subject_id, lifecycle);
create index reports_reporter_created_idx on private.reports (reporter_id, created_at desc);

create table private.report_audit_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references private.reports(id) on delete cascade,
  actor_id uuid references private.profiles(id) on delete set null,
  event_type text not null check (event_type in ('created', 'status_changed', 'note_added')),
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index report_audit_report_created_idx on private.report_audit_events (report_id, created_at);

create table private.trade_confirmations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references private.match_opportunities(id) on delete cascade,
  confirmer_id uuid not null references private.profiles(id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  unique (match_id, confirmer_id)
);
create index trade_confirmations_match_idx on private.trade_confirmations (match_id);

create table private.evaluations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references private.match_opportunities(id) on delete cascade,
  author_id uuid not null references private.profiles(id) on delete cascade,
  subject_id uuid not null references private.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  check (author_id <> subject_id),
  unique (match_id, author_id)
);
create index evaluations_subject_created_idx on private.evaluations (subject_id, created_at desc);

create table private.notification_events (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references private.profiles(id) on delete cascade,
  event_type text not null check (event_type in ('match_opened', 'message_received', 'trade_confirmed', 'report_status')),
  lifecycle text not null default 'pending' check (lifecycle in ('pending', 'delivered', 'read', 'discarded')),
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  read_at timestamptz
);
create index notification_events_recipient_lifecycle_idx on private.notification_events (recipient_id, lifecycle, created_at desc);

create table private.device_state (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references private.profiles(id) on delete cascade,
  device_installation_id text not null check (char_length(device_installation_id) between 16 and 255),
  push_token text check (push_token is null or char_length(push_token) <= 4096),
  lifecycle text not null default 'active' check (lifecycle in ('active', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, device_installation_id)
);
create index device_state_owner_lifecycle_idx on private.device_state (owner_id, lifecycle);

create table private.match_queue_state (
  profile_id uuid primary key references private.profiles(id) on delete cascade,
  lifecycle text not null default 'idle' check (lifecycle in ('idle', 'queued', 'processing', 'failed')),
  requested_at timestamptz,
  processed_at timestamptz,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  updated_at timestamptz not null default now()
);

-- Local-only seed identities stay detached from auth.users so migrations never create credentials.
create table private.synthetic_fixture_identities (
  id uuid primary key,
  alias text not null unique check (char_length(alias) between 3 and 30),
  approximate_point extensions.geography(point, 4326) not null,
  created_at timestamptz not null default now()
);
create index synthetic_fixture_identities_point_gist on private.synthetic_fixture_identities using gist (approximate_point);

-- Make the implicit deny posture explicit before policies are added in the next migration.
alter table private.lists enable row level security;
alter table private.card_catalog enable row level security;
alter table private.list_items enable row level security;
alter table private.imports enable row level security;
alter table private.import_row_diagnostics enable row level security;
alter table private.match_opportunities enable row level security;
alter table private.match_evidence enable row level security;
alter table private.conversations enable row level security;
alter table private.messages enable row level security;
alter table private.blocks enable row level security;
alter table private.reports enable row level security;
alter table private.report_audit_events enable row level security;
alter table private.trade_confirmations enable row level security;
alter table private.evaluations enable row level security;
alter table private.notification_events enable row level security;
alter table private.device_state enable row level security;
alter table private.match_queue_state enable row level security;
alter table private.synthetic_fixture_identities enable row level security;
revoke all on all tables in schema private from anon, authenticated, public;

