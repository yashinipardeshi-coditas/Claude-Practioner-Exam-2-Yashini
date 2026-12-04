# Decisions

Questions asked before writing Requirements.md, with the options offered and the answers given.

## Round 1

### 1. What kind of product should we build for incident management?
Options:
- Full-stack web app (Recommended)
- Frontend-only SPA
- CLI tool
- Slack-style bot + API

**Answer: Full-stack web app**

### 2. Which tech stack?
Options:
- React + Node/Express + SQLite (Recommended)
- React + FastAPI + SQLite
- Next.js full-stack + SQLite
- Plain HTML/JS + Flask

**Answer: React + Node/Express + SQLite**

### 3. Which features should be in scope? (multi-select)
Options:
- Incident lifecycle & severity
- Roles & responders
- Affected services & impact
- Timeline & status updates

**Answer: Incident lifecycle & severity**

### 4. Which additional features? (multi-select)
Options:
- Action item tracking
- Postmortem generator
- Real-time updates
- AI assistance

**Answer: Postmortem generator**

### 5. Authentication and users?
Options:
- Simple user picker, no auth (Recommended)
- Email/password login
- Role-based access

**Answer: Simple user picker, no auth**

### 6. Deliverables beyond the code (given the 75-minute limit)?
Options:
- Requirements.md + README + tests (Recommended)
- Requirements.md + README only
- Add Docker setup

**Answer: Requirements.md + README + tests**

## Round 2 (follow-up)

### 7. Scope: your selection leaves out people coordination, affected services, timeline/updates and action items. How should I handle them?
Options:
- Include all of them, kept simple (Recommended)
- Only what I selected
- Add timeline & action items only

**Answer: Only what I selected**

### 8. Should the postmortem draft use AI (Claude API) or be template-based?
Options:
- Template-based from timeline (Recommended)
- Claude-generated

**Answer: Template-based from timeline**

## Summary

| Area | Decision |
|---|---|
| Product | Full-stack web app |
| Stack | React + Node/Express + SQLite |
| Features | Incident lifecycle & severity, postmortem generator |
| Out of scope | Roles/responders, affected services, timeline & status updates, action items, real-time updates, AI assistance |
| Postmortem | Template-based |
| Users | Seeded user picker, no auth |
| Deliverables | Requirements.md, README, tests |
