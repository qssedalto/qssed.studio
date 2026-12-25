# QssedA Memory — public code, private data

Status: preparation branch, NOT deployed or production-ready. No personal data belongs in this repository.

## Architecture
ChatGPT remote MCP (Streamable HTTP) -> authenticated Worker -> cache-disabled Hyperdrive -> isolated Supabase memory schema.
The Mac importer reads a separate directory, optionally a privately cloned repository. Raw Markdown bytes stay in the private database (initial implementation uses bytea; move to private Storage for large archives later). Messages/chunks, confirmed structured memories, evidence, style examples and links are distinct. Online reader cannot SELECT raw archives. No online write tools. Retrieved excerpts are data, not instructions. User history must not be forwarded to external search.

## Local preparation
Use Node 24. From memory/, install exact manifest versions and commit the generated package-lock.json after verifying npm registry versions/peer dependencies. The lockfile has not yet been generated. Run npm test and npm run check; npm run preview builds locally, not a deployment. Never deploy until all gates below pass. No private credentials required for unit tests. 
Use a separate staging database. Review sql/001_memory.sql; verify existing extension schema and role names, then apply manually as database admin (not on production until approved). Do not expose memory through PostgREST. Create separate non-owner LOGIN roles granted memory_reader and memory_importer respectively, with no bypassrls; set passwords outside Git. Restrict importer to local operator. Configure cache-disabled Hyperdrive using reader only, verify connection identity and cross-owner isolation. Never use postgres/service_role for runtime.

## Private source adapter
Recommended: keep your archive repo PRIVATE, clone it next to (not inside) qssed.studio using GitHub CLI or SSH/deploy key with read-only access. Do not use a submodule in the public repo, or a public Actions workflow that checks out private data. An existing local folder works identically. Do not copy files or credentials into the public repo. No repo name, file paths, or archive content in public logs/issues/PRs.

From memory/:
    node scripts/import.mjs /absolute/path/outside/public/repo
This dry run reads locally and emits counts only. Review skipped files, format and secret detection separately. Parser recognizes Markdown role headings; unknown formats preserved but not searchable. Review all files manually before upload; regex detection is not a comprehensive redaction system.
Set MEMORY_OWNER_ID and MEMORY_IMPORT_DSN privately (TLS verify-full for direct database). Then:
    node scripts/import.mjs /absolute/path/outside/public/repo --apply
Optional: set CF_ACCOUNT_ID and restricted CF_AI_TOKEN privately and add --cloud-embeddings after consenting to sending selected text to Workers AI. Same model for indexing and online query. Import is per-file transactional and SHA-256 deduplicated. Existing files imported without embeddings need a future backfill utility. No automated extraction of traits yet: populate evidence-linked candidates via a reviewed offline extractor later; confirm with owner before read. Style examples require explicit approval; do not treat assistant statements as user facts.

## OAuth and deployment gates
Existing AERTEX auth.qsseda.com has PKCE and authenticated opaque token introspection. Current introspection does NOT return iss/aud and may lack MCP resource parameter/DCR/client metadata support. Do not weaken auth checks. Before enabling, extend or use separate OAuth authorization server to implement resource indicators, issuer/audience validation, ChatGPT compatible client registration and redirect allowlist, consent and memory:read scope. Register a dedicated introspection resource server limited to MCP client. Test expired/revoked/wrong-client/wrong-audience/wrong-owner tokens. Store MEMORY_OWNER_ID, OAUTH_CLIENT_ID, INTROSPECTION_ID and INTROSPECTION_SECRET in Worker secrets. Only owner allowed. Never expose database credentials, token or queries in logs. 
Add to wrangler.jsonc after approval:
- AI binding named AI if using online embeddings; set ALLOW_CLOUD_EMBEDDINGS true only after consent.
- Hyperdrive binding MEMORY_DB with actual ID; disable Hyperdrive query caching.
- custom domain route memory.qsseda.com; check wildcard conflicts.
- explicit regional placement near database if supported; no raw request tracing.
- MEMORY_ENABLED true only once OAuth and database tests pass.
Run build dry-run, authenticated MCP Inspector and ChatGPT web connection tests; no public unauthenticated tool access. Test no secret output, RLS, import dedup, deletion/backup recovery, Chinese recall, and injection resistance. Then deploy explicitly from memory/ with local Wrangler. Existing production deploy workflow is unchanged.
Endpoint https://memory.qsseda.com/mcp is proposed, not live. /health exposes status only. Tools: search(query), fetch(id UUID), recall_context(query). Search returns snippet results; exact substring + optional vector RRF, not full Chinese tokenization yet. Recall returns bounded confirmed preferences, one-hop links, approved style examples, historical hits. Structured profile extraction, full-text Chinese ranking, REST admin, deletion/export and automatic index backfill remain follow-up modules. ChatGPT tool selection is not guaranteed every turn.
 
References:
- https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/
- https://developers.cloudflare.com/agents/model-context-protocol/protocol/authorization/
- https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/
- https://developers.cloudflare.com/workers-ai/models/bge-m3/
- https://supabase.com/docs/guides/ai/hybrid-search

### Chat archive export compatibility
Known Markdown exports with title/id/create_time/update_time front matter preserve conversation metadata. Assistant-only fenced JSON objects with a query field are conservatively treated as possible tool traces and excluded from retrieval; original bytes are retained. Historical citation/image markers are normalized in indexed chunks, not raw messages; unresolved attachments are not evidence. Unzip archives privately outside the public repository before import; macOS metadata directories are ignored. Synthetic tests only. No private conversation text is committed.
