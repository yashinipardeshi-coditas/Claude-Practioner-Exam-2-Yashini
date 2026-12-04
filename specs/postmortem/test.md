# Tests: postmortem (fixed-timestamp fixtures)
- T1 `fmtDuration` boundaries incl. 0, negative, NaN, days.
- T2 all sections present once; durations and event order correct.
- T3 peak severity after raise-then-lower; equals current when no changes.
- T4 output identical across two calls.
- T5 instant resolve -> `0s`, no NaN.
- T6 `# heading` in description does not create a heading.
