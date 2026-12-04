# Module: postmortem (`server/src/postmortem.js`)
Refs: FR-17…21, AC-6, AC-7, Plan §5.7.
## Interface
`buildPostmortem(incident, log) -> markdown` (pure; no clock, no randomness); `fmtDuration(ms)`.
## Sections (in order)
Title/ID/current+peak severity; Summary; Impact window (start, end, duration, UTC); Event sequence; Time in each state (+ time to mitigate/resolve); Root cause, Resolution, Lessons learned, Follow-ups placeholders (each exactly once).
## Rules
- Peak = most severe value ever held (initial severity inferred from first change's `from`).
- Durations: `0s`, `1m 05s`, `1h 23m 05s`, `2d 3h 04m 05s`; never negative/NaN.
- Title collapsed to one line; description rendered as a blockquote so Markdown cannot break structure; empty -> `(none)`.
- Route gating (Resolved only) lives in the route, not here.
