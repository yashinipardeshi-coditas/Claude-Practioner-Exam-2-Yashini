# Tests: incident service
- T1 create -> Open + one `created` log; invalid input -> 400 and nothing stored.
- T2 three valid transitions; `resolved_at` null until Resolved.
- T3 skip/back/same/from-Resolved -> 400; state and log count unchanged.
- T4 severity change logged with from/to; same value no-op; invalid -> 400; after Resolved -> 400.
- T5 PATCH with `status`/`id` ignored; empty PATCH -> 400.
- T6 log order and actors for create + 3 transitions + 1 severity change.
- T7 forced log-insert failure (trigger) rolls back incident change.
- T8 list newest first, stable for same timestamp.
- T9 SQL metacharacters stored literally.
