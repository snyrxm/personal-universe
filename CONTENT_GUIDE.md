# Maintaining the public knowledge atlas

Edit JSON locally and run `python3 scripts/content.py`. The production build also runs this validator. The browser reads the bundled snapshot. Private working files belong outside the public content directory.

| File | Purpose |
|---|---|
| content/topics.json | One canonical ID per topic. Supply title, description, category and primary parent ID. A null parent starts a domain. Category names follow the root domain. |
| content/relations.json | Directed cross-links with from, to and type. A secondary subtopic edge lets two curricula share one topic. The primary parent determines breadcrumbs. |
| content/resources.json | Recommended sources with author, title, type, HTTPS URL, topic IDs, original description, date added and verification date. Add difficulty and licensing information when documented. |
| content/personal.json | Independent progress history, dated activity and authored entries. Empty collections mean no personal observations have been published. |
| content/codeforces.json, content/leetcode.json | Provider snapshots with handle, origin, last successful synchronization, observation source, aggregate totals and available dated events. |

The curriculum is an editorial organization of subjects and linked learning materials. A resource shown for a parent subject is identified as such in the dossier. Its inclusion makes no claim about attendance, practice or completion.

## Personal records

Append a progress record with `topic`, `status` and an optional ISO date `at`. The most recently appended status drives the dossier and graph. Allowed values are Not started, Exploring, Currently learning, Practiced, Completed, Revisiting and Archived. With no record, the dossier shows Unrecorded.

Each personal activity needs a unique `id`, `kind`, UTC ISO timestamp `at`, `title` and `topics` array. Kinds include study, completion, milestone, note, project and practice. Supply `hours` only for a measured session. To chart a completion, record its dated event as well as its new progress status. A problem can carry multiple topic IDs.

For an entry, supply `topic`, `kind`, `title`, `text` and optionally `url`. Use note, code, resource, paper, objective, practice, project, interest or bookmark. Code is displayed as text. Visitor bookmarks are local to their browser. Project nodes can link to language or mathematics topics using implemented using, applied in or used in project.

## Provider refresh

Run `python3 scripts/sync.py` for both configured public profiles or append `codeforces` or `leetcode` to refresh a single provider. Run validation, rebuild and publish the static output to deliver new data. Each provider writes atomically. A failed refresh updates the attempt time and error and retains the previous successful snapshot. No service credentials are needed.

Codeforces uses user.info, user.rating and paginated user.status. Unique submissions use submission ID. The earliest accepted submission for a contest/problem index contributes one solve. Multiple tags associate the same event with multiple topics. Subject totals use a set of descendant IDs and count each matching event once. Contest entries reflect rated contests reported by user.rating.

The LeetCode adapter attempts the public profile page once. If the page is restricted or lacks structured profile data, use a local JSON import. Supply the actual `handle`, `source` (https://leetcode.com/u/snyrxm/), ISO observation time `syncedAt`, and any verified `solved` count and `difficulty` totals keyed Easy, Medium and Hard. Use an empty `events` array for aggregate-only observations. Never infer solved dates from the totals. Optional dated submissions require the canonical problem slug, stable event ID, UTC timestamp, title, topics, result and optional URL. Set firstSolve true only for a known first acceptance. Run:

```sh
python3 scripts/content.py --import-leetcode /path/to/local-profile.json
```

The importer labels the snapshot manual import. Only confirmed full-day provider coverage supports a zero-activity assertion. Personal logs and partial imports have unknown coverage on unobserved days. Plots use the UTC day, calendar inspection and an optional seven-day aggregation anchored to the selected range. The global programming dossier counts platform-specific unique problems. Curriculum views have no invented baseline hours or mastery percentage.
