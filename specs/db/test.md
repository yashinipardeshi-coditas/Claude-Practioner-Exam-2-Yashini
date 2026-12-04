# Tests: db
- T1 fresh `:memory:` DB has 4 users.
- T2 reopening a file DB does not duplicate users.
- T3 inserting an incident with severity `SEV9` or status `Foo` fails (CHECK).
- T4 inserting an incident with unknown `created_by` fails (FK).
- T5 data directory is created when missing.
- T6 inserting a log row with unknown `event_type` fails.
