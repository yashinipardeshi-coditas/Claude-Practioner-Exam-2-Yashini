# Module: client UI components (`client/src/components/*`)
Refs: FR-10, FR-11, FR-20, AC-1, AC-6, Plan §3 Step 5, §5.9.
## Components
UserPicker, IncidentList, IncidentForm, IncidentDetail, PostmortemView, ErrorBanner, Severity badge.
## Rules
- List: ID, title (ellipsis), severity, status, creator, created; newest first; empty state.
- Form: title, description, severity; button disabled while pending or no user.
- Detail: all fields; severity select and edit disabled when Resolved; "Advance to <next>" hidden when Resolved, disabled while in flight; 404 -> "Incident not found"; on 400 refetch.
- Postmortem: button disabled unless Resolved; Markdown shown as plain text in `<pre>` (never raw HTML); optional read-only log table and Copy.
