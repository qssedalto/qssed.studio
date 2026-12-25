-- MANUAL migration draft; never run automatically on main.
-- Confirm vector extension schema, backup, and test on staging first.
begin;
create schema memory;
create extension if not exists vector with schema extensions;
revoke all on schema memory from public, anon, authenticated, service_role;
create role memory_reader nologin nosuperuser nocreatedb nocreaterole nobypassrls;
create role memory_importer nologin nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage on schema memory, extensions to memory_reader, memory_importer;
create table memory.archives (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null,
 filename text not null, sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
 raw_bytes bytea not null, source_kind text not null, imported_at timestamptz default now(),
 unique(owner_id,id), unique(owner_id,sha256)
);
create table memory.conversations (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, archive_id uuid not null,
 title text not null, started_at timestamptz, source_id text, source_updated_at timestamptz, unique(owner_id,id),
 foreign key(owner_id,archive_id) references memory.archives(owner_id,id) on delete cascade
);
create table memory.messages (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, conversation_id uuid not null,
 sequence_no integer not null, role text not null check(role in ('user','assistant','unknown')),
 content text not null, unique(owner_id,id), unique(conversation_id,sequence_no),
 foreign key(owner_id,conversation_id) references memory.conversations(owner_id,id) on delete cascade
);
create table memory.chunks (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, message_id uuid not null,
 chunk_no integer not null, content text not null, embedding extensions.vector(1024),
 embedding_model text, unique(owner_id,id), unique(message_id,chunk_no),
 foreign key(owner_id,message_id) references memory.messages(owner_id,id) on delete cascade,
 check ((embedding is null and embedding_model is null) or
        (embedding is not null and embedding_model = '@cf/baai/bge-m3'))
);
create table memory.memories (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null,
 category text not null check(category in ('episodic','semantic','preference','profile','style','project')),
 content text not null, status text not null default 'candidate' check(status in ('candidate','confirmed','rejected','superseded')),
 origin text not null check(origin in ('user_explicit','observed','model_inferred')),
 confidence real not null check(confidence between 0 and 1),
 valid_from timestamptz, valid_until timestamptz, created_at timestamptz default now(),
 unique(owner_id,id)
);
create table memory.memory_evidence (
 owner_id uuid not null, memory_id uuid not null, message_id uuid not null,
 primary key(owner_id,memory_id,message_id),
 foreign key(owner_id,memory_id) references memory.memories(owner_id,id) on delete cascade,
 foreign key(owner_id,message_id) references memory.messages(owner_id,id) on delete cascade
);
create table memory.memory_links (
 owner_id uuid not null, from_id uuid not null, to_id uuid not null,
 relation text not null check(relation in ('related_to','supports','contradicts','supersedes','part_of','style_of')),
 primary key(owner_id,from_id,to_id,relation), check(from_id <> to_id),
 foreign key(owner_id,from_id) references memory.memories(owner_id,id) on delete cascade,
 foreign key(owner_id,to_id) references memory.memories(owner_id,id) on delete cascade
);
create table memory.style_examples (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null,
 message_id uuid not null, context text not null, approved boolean default false,
 foreign key(owner_id,message_id) references memory.messages(owner_id,id) on delete cascade,
 unique(owner_id,message_id,context)
);
create index on memory.conversations(owner_id,archive_id);
create index on memory.messages(owner_id,conversation_id);
create index on memory.chunks(owner_id,message_id);
create index on memory.chunks using hnsw (embedding extensions.vector_cosine_ops);
create index on memory.memories(owner_id,status,category);
create index on memory.memory_evidence(owner_id,message_id);
create index on memory.memory_links(owner_id,to_id);
create index on memory.style_examples(owner_id,message_id);
do $$ declare t text; begin
 foreach t in array array['archives','conversations','messages','chunks','memories','memory_evidence','memory_links','style_examples'] loop
 execute format('alter table memory.%I enable row level security',t);
 execute format('alter table memory.%I force row level security',t);
 execute format('create policy owner_read on memory.%I for select to memory_reader, memory_importer using (owner_id = nullif(current_setting(''memory.owner_id'',true),'''')::uuid)',t);
 execute format('create policy owner_import on memory.%I for insert to memory_importer with check (owner_id = nullif(current_setting(''memory.owner_id'',true),'''')::uuid)',t);
 end loop;
end $$;
revoke all on all tables in schema memory from public, anon, authenticated, service_role;
grant select on memory.conversations,memory.messages,memory.chunks,memory.memories,memory.memory_evidence,memory.memory_links,memory.style_examples to memory_reader;
grant select,insert on all tables in schema memory to memory_importer;
-- No raw archives access for online reader. No update/delete granted to either role.
-- Create separate LOGIN users as admin outside Git and grant exactly one role.
-- Set memory.owner_id transaction-locally from verified identity only.
commit;
