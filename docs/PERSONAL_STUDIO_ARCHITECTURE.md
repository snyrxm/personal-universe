# Personal Studio: data, security and implementation architecture

Status: Phase 4.6A proposal only. No services, databases, authentication or APIs have been provisioned. Public production remains v0.4.1. The private Studio is a plain, responsive administrative tool; the public site owns expressive data visualizations.

## Current system

The static-first React 19 / TypeScript / Vite app is deployed to Cloudflare Pages. Public content is checked-in JSON: `content/topics.json` (260 stable topic IDs, five domains), `relations.json`, `resources.json`, `personal.json`, `codeforces.json` and `leetcode.json`. `src/core/data.ts` loads the curriculum and relations; graph layout is deterministic from topic identity/parent, and `Activity.tsx` renders public snapshots. Codeforces records carry provider snapshot provenance; LeetCode remains manual/read-only. Static content ships to every visitor, so private records must never be added there. Pages Functions can provide same-origin HTTP APIs and bind D1; D1 is SQLite and supports foreign keys and transactions. Current account-level product configuration, Access entitlement, and domain policies have not been inspected; these remain deployment prerequisites, not assumptions.

## Recommended deployment shape

Keep Pages for static public routes, add same-origin Pages Functions under `/api/*`, and one D1 database. Use separate `personal-studio-preview` and `personal-studio-production` databases/bindings. Preview uses synthetic fixtures only. Local development uses Wrangler local D1 with disposable data. Do not connect preview to production data. Public routes read a deliberately narrow published projection from Functions; authenticated studio routes read/write normalized tables. Responses are JSON, schema-versioned, bounded, and `Cache-Control: no-store` for all private endpoints. Public aggregate responses may be cached briefly and invalidated by a monotonically increasing publication revision.

Do not use KV as the source of truth. One D1 database is sufficient for this single owner and modest write rate. Keep Pages static hosting and existing GitHub deployment. D1 backups/exports are an operational procedure, not a replacement for testing restores.

## Data model

Use UUIDv7 (or random UUID generated server-side) for mutable records; retain current canonical topic IDs exactly. Store instants as UTC ISO-8601 milliseconds; store `occurred_on` as an ISO local calendar date and render in `Asia/Kolkata` initially. An activity dated in the past remains an ordinary record with its entered local date. Store timestamps in UTC so a future display-time-zone change does not rewrite history.

Core schema (SQLite; `STRICT` tables, foreign keys enabled):

```sql
CREATE TABLE topics (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, domain TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', parent_id TEXT REFERENCES topics(id) ON DELETE RESTRICT,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE INDEX topics_parent ON topics(parent_id);
CREATE TABLE topic_relations (
 id TEXT PRIMARY KEY, from_topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
 to_topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, created_at TEXT NOT NULL, retired_at TEXT,
 CHECK(from_topic_id <> to_topic_id), UNIQUE(from_topic_id,to_topic_id,kind)
) STRICT;
CREATE INDEX relation_to ON topic_relations(to_topic_id);
CREATE TABLE activities (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('study','problem','project','reading','research','other')),
 title TEXT NOT NULL, occurred_on TEXT NOT NULL, duration_minutes INTEGER CHECK(duration_minutes BETWEEN 0 AND 1440),
 visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','statistics','public')),
 summary TEXT, private_notes TEXT, source TEXT NOT NULL DEFAULT 'manual', source_ref TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, revision INTEGER NOT NULL DEFAULT 1,
 UNIQUE(source,source_ref)
) STRICT;
CREATE INDEX activities_date ON activities(occurred_on DESC,id);
CREATE INDEX activities_visibility_date ON activities(visibility,occurred_on DESC);
CREATE TABLE activity_topics (
 activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
 topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
 PRIMARY KEY(activity_id,topic_id)
) STRICT;
CREATE INDEX activity_topics_topic ON activity_topics(topic_id,activity_id);
CREATE TABLE projects (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL,
 visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','statistics','public')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE TABLE project_milestones (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 title TEXT NOT NULL, occurred_on TEXT NOT NULL, visibility TEXT NOT NULL DEFAULT 'private'
 CHECK(visibility IN ('private','statistics','public')), summary TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
) STRICT;
CREATE TABLE resources (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT, topic_id TEXT REFERENCES topics(id) ON DELETE SET NULL,
 visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','statistics','public')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
) STRICT;
CREATE TABLE record_revisions (
 id INTEGER PRIMARY KEY, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL,
 revision INTEGER NOT NULL, changed_at TEXT NOT NULL, change_kind TEXT NOT NULL,
 snapshot_json TEXT NOT NULL
) STRICT;
CREATE INDEX revisions_entity ON record_revisions(entity_type,entity_id,revision);
CREATE TABLE import_receipts (
 source TEXT NOT NULL, source_ref TEXT NOT NULL, imported_at TEXT NOT NULL,
 payload_hash TEXT NOT NULL, record_id TEXT, PRIMARY KEY(source,source_ref)
) STRICT;
```

One owner is enforced by server configuration and Access identity rather than a redundant owner foreign key in every row. A minimal `owner_identity` settings row can record the allow-listed Access subject after deployment is configured. No multi-tenant abstraction, learning-stage table, or event-sourcing system is needed initially. Learning stage is omitted until its meaning is defined; elapsed minutes never imply mastery. A relationship edit is temporal: retire the old relation and create a new row, preserving history. Topic deletion is archive-only once referenced. Activity deletion is soft-delete with a revision/tombstone; authorized export/retention policy may later permit hard purge.

## Visibility contract

Every new record defaults to `private`.

| Visibility | Publicly returned | Public aggregates |
|---|---|---|
| private | Nothing: no text, topic association, date, duration, count or graph attribute | Never |
| statistics | No row or identifying fields | Only approved coarse daily/domain counts and duration totals; no title, summary, notes, exact topic IDs, or per-record payload |
| public | Explicit allow-list: title, occurred date, approved summary, topic IDs/titles and duration only if owner opts in | Included |

`private_notes` is never in public serializers, even for public activity. Build serializers from allow-listed DTOs; never serialize database rows. Statistics responses aggregate only after filtering visibility and should suppress small buckets (initial threshold 3) to reduce inference. Changing visibility is transactional: revise record, increment `publication_revision`, invalidate public cache, and regenerate derived aggregates. Downgrades must remove data on the next request; use short TTL (<=60 seconds), purge cache by revision, and never rely on a browser cache for privacy. Do not publish per-node activity intensity from private records.

## Authentication and request protection

Recommendation: Cloudflare Access in front of a dedicated `studio.snyrxm.pages.dev` hostname or dedicated custom subdomain, allow-listing the single owner identity with MFA. Avoid placing Access over the shared production hostname because that would gate the public site. Configure an Access self-hosted application that protects both Studio HTML paths and `/api/studio/*`; verify enforcement on the exact Pages custom hostname and deployment aliases before writing data. If Pages preview hostnames cannot be reliably protected, do not deploy private data or private API there; keep preview on synthetic local fixtures until a protected staging hostname exists.

Pages Functions independently validate the signed `Cf-Access-Jwt-Assertion` against the Access team issuer and application audience, including signature, expiry, issuer and audience; do not trust a client-supplied email or the mere presence of a header. Bind authorization per request, fail closed, and restrict owner subject. Never put Access service tokens or D1 credentials in Vite variables or browser code. Access is the identity gate; server verification remains defense in depth.

Use same-origin `Secure; HttpOnly; SameSite=Lax` session cookies only if a future custom session is introduced; prefer Access JWT assertion and avoid a second password/session system initially. For state-changing endpoints require POST/PATCH/DELETE, JSON content type, origin check against the exact Studio origin, CSRF token if cookie auth is used, body limits, schema validation, rate limits and idempotency key for bulk/import operations. Apply CSP, `X-Content-Type-Options: nosniff`, referrer policy, and no third-party scripts in the Studio. Logout should invoke Access logout and clear any app state; document Access session expiration and reauthentication. Rate-limit writes at the edge and log metadata (request ID, actor, operation, status), never private request bodies or notes.

## API contracts

All paths same-origin `/api/v1`. Every private route must independently authorize. Use Zod or equivalent server-side schemas shared by types only where bundling cannot expose secrets. `limit` capped at 100; cursor pagination; date filters bounded to 1 year per request.

Public read-only:

- `GET /public/topics?since_revision=` → `{schemaVersion,revision,topics,relations}`; published topology only; cacheable with ETag.
- `GET /public/activity?from=&to=&cursor=&limit=` → `{items:[PublicActivity],nextCursor}`; items only visibility=`public`.
- `GET /public/activity/summary?from=&to=&bucket=day|week` → approved statistics and public aggregates, with provenance and suppression rules.
- `GET /public/projects` → published project/milestone allow-list.

Private authenticated:

- `GET /studio/activities?from=&to=&q=&cursor=&limit=` → owner-only rows including private fields.
- `POST /studio/activities` one item or `POST /studio/activities/bulk` `{items:[...],idempotencyKey}`; max 100 records/batch; all-or-nothing D1 batch/transaction.
- `PATCH /studio/activities/:id` with `expectedRevision`; 409 on stale edit.
- `DELETE /studio/activities/:id` soft delete; idempotent.
- `GET/POST/PATCH /studio/topics`, `POST /studio/relations`, `DELETE /studio/relations/:id` (retire relation).
- `GET/POST/PATCH /studio/projects` and milestones; `PATCH /studio/visibility/:type/:id` explicit visibility transition.
- `POST /studio/export` bounded JSON/CSV export, `Cache-Control:no-store`, owner authorization and audit event.

Errors: `{error:{code,message,requestId,fields?}}`; never include SQL, stack trace, secret or submitted note. 400 invalid input, 401 absent/invalid Access identity, 403 wrong owner, 404 missing record, 409 stale revision/duplicate, 413 body limit, 429 rate limit, 503 bounded D1 outage. Private response headers always `Cache-Control: no-store, private`; no service worker caching.

## Simple Studio workflow

Use standard HTML forms, accessible labels, native date/number/select controls, compact tables and plain navigation (`Record`, `Activities`, `Topics`, `Projects`, `Export`, `Sign out`). No WebGL, charts, dashboard cards or animation. Main “Record activity” form: date auto-set to today in Asia/Kolkata, type, short title, optional minutes, searchable multi-topic picker, visibility default Private, optional private note; submit with save feedback. With remembered kind/topics and duration defaults, routine entry should fit under 30 seconds. Support backdated date, duplicate-and-edit, keyboard submission and touch-sized controls. Activities table supports date/type/title/topic filter, edit, visibility and delete with confirmation/undo window. Bulk entry offers pasteable CSV template and a multi-row form, preview/validation before atomic submit, duplicate detection and an error list mapped to source rows. On mobile, use one-column forms and horizontally scrollable table or row list; do not force desktop dashboard layout. No overview dashboard is required.

## Migration and graph integration

Migration is versioned SQL applied by Wrangler to local, preview and production separately. Seed current 260 topics and meaningful relations from validated content files with stable IDs, deterministic upserts, and a source checksum. Migration is idempotent: never reset IDs or interpret seeded topics as learning events. Import existing personal/Codeforces snapshots only with explicit provenance and verified records; retain provider name, fetched timestamp and source reference. Existing static public snapshot remains served until a parity comparison validates the replacement; switch public reads only in a later implementation phase with rollback flag.

API returns canonical topic identity/topology separately from activity-derived public aggregates and geometry. Client keeps current deterministic coordinates for existing IDs; new topic coordinates use current identity/parent seeded layout and must not move existing nodes. New/edited relations update edge data only. Public graph may optionally receive an aggregate activity signal for visibility-approved records, marked by time window and provenance; never equate duration with skill. Private entries do not affect public graph. Historical API can request a snapshot/revision; coordinate algorithm version and topic/relation revisions are recorded.

## History and time reconstruction

Avoid general event sourcing. Keep current-state tables plus append-only `record_revisions` snapshots for topics, relations, activities, projects and visibility changes. Tombstones preserve deleted IDs. Store both `occurred_on` (effective local day) and `created_at` (UTC record creation); edits add revision rows, never overwrite history. Relation `created_at/retired_at` establishes effective topology intervals. A future timeline can reconstruct by querying revision snapshots and effective dates, with an explicit policy for backdated edits. Record schema/layout algorithm version in migration metadata. Do not claim historical knowledge before reliable records begin.

## Environment, backups and rollback

- Local: Wrangler local D1, fake records only; resettable and excluded from Git.
- Preview: dedicated D1 database with synthetic seed; no production clone or personal content.
- Production: dedicated D1; binding is available only to Functions. Secrets live in Cloudflare dashboard/Wrangler secrets, never repository.
- Before every migration: export D1 to encrypted, access-controlled backup; keep daily/weekly retention policy to be selected, test restore quarterly. D1 Free Time Travel is currently documented as 7 days; supplemental `wrangler d1 export` backup is needed for longer retention. Keep export encrypted outside Git and test restore into a new database before promotion.
- Migration: apply backward-compatible additive schema first; deploy code compatible with old/new schema; backfill; verify counts/checksums; switch reads; only later remove old fields. Rollback code to prior worker and restore DB only for corruption, because restore loses later writes. Export before rollback.
- Preview binds only preview DB. Protect production deployment pipeline and require manual approval for migrations/data-affecting releases.

## Free-tier feasibility and expected use

Official current Cloudflare docs (checked 2026-12-12): Workers Free allows 100,000 requests/day and 10ms CPU per invocation; D1 Free allows 10 databases/account, 500MB/database, 5GB aggregate storage, 7-day Time Travel, and daily row read/write limits; exceeding read/write limits causes queries to fail until reset at midnight UTC. A personal log at 5–30 writes/day, several list requests/day, one public aggregate poll per visitor, small topic table and text-only notes should remain far below storage and request ceilings. Public reads are the dominant variable; cache public projections, page queries and avoid full scans. Precise row quotas and per-account remaining capacity must be checked in dashboard before launch. Free tier is feasible for one owner, but not an availability guarantee; graceful read-only/error behavior is required. No paid plan or resource is authorized by this proposal.

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Cloudflare Access self-hosted applications](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/choose-application-type/), [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/).

## Testing and release gates

1. SQL migration tests: fresh install, repeat seed, FK failures, cascade/restrict, rollback, revision history, date boundaries and query plans.
2. Auth tests: no token, invalid signature, wrong aud/iss, expired token, wrong subject, missing Access app on HTML and API, preview token against prod; all fail closed.
3. Privacy tests: private absent from public activity/topics/aggregates/logs/cache; statistics-only aggregate only; notes never public; visibility downgrade invalidates cached representation.
4. API tests: validation, bounded pagination/body, SQL injection payloads, duplicate idempotency, atomic bulk behavior, stale revision 409, soft-delete idempotency, CORS/origin/CSRF, rate limits.
5. Migration parity: 260 IDs unchanged, relation checksum, public Codeforces provenance, no curriculum-to-learning conversion.
6. Browser E2E: Access login/logout, one quick activity entry, backdate, topic search/multi-select, edit/delete, bulk preview and errors, mobile form, export; verify under-30-second routine path with a usability timing check.
7. Deployment gate: isolated preview database and test Access policy first; production endpoints inaccessible until Access/JWT tests pass. Canary public endpoints, cache behavior, rollback and backup restore tested before source switch.

## Implementation sequence and decisions

A. Confirm Cloudflare account plan, Access availability, domain/hostname strategy, identity provider/MFA, and current D1 row quotas. Test Access on a dedicated protected hostname and verify API plus Pages aliases.
B. Implement local D1 schema, migrations, fixture seed, validation, and SQL tests.
C. Build Pages Functions auth middleware and private activity CRUD; deploy only to protected staging with synthetic data.
D. Build the plain Studio quick-entry, table edit/delete, topic search, bulk import, and export. Usability/security acceptance before production data.
E. Add visibility serializer, public read-only endpoints, cache revisioning, and privacy tests; compare against static JSON without switching public reads.
F. Configure isolated production DB, encrypted backups and restore drill. Owner approves resource provisioning and Access config. Migrate topics idempotently; keep static public content as fallback.
G. Gradually switch public reads to API; preserve previous deployment and rollback switch. Add aggregate graph signals only from approved records.
H. Historical reconstruction and project/resource management follow actual usage, not speculative dashboard features.

Unresolved: which identity provider/email to allow-list; whether a dedicated custom hostname exists and can be Access protected; exact D1 quotas/account headroom; approved statistics granularity and bucket suppression threshold; note retention/export encryption destination; whether records are ever permanently purged; timezone change semantics for an already-entered local date; which personal/Codeforces snapshots are approved to import. Resolve these before production private data is written.
