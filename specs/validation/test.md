# Tests: validation
- T1 title: missing, `''`, whitespace, number, 201 chars -> 400; 200 chars OK; surrounding spaces trimmed.
- T2 description: number/object -> 400; null/undefined -> `''`; 5001 -> 400.
- T3 severity: `SEV9`, `sev1`, null, 1 -> 400.
- T4 status: `resolved`, `Closed`, `''`, number -> 400.
- T5 actor: missing, `abc`, unknown id -> 400; `"1"` and `1` both accepted.
- T6 parseId: `abc`, `-1`, `0`, 20-digit number -> null.
