# Pepsi Armenia — Order Change Management System

Internal tool replacing the current email/WhatsApp workflow for order-change
requests. Sales Agents submit requests from their phones; office staff manage
them from a dashboard.

## Status

This is a **frontend-only prototype** with realistic UI and demo data. There is
**no backend yet** — nothing submitted is actually saved anywhere persistent.
That's the main thing to build next (see "What's left to do" below).

## Repo layout

This is two **completely separate apps**, deployed to two separate URLs, by
deliberate design — sales agents should never see or reach the management
side and vice versa:

```
pepsi-ocm/
├── sales-agent/             ← what Sales Agents use on their phones
│   └── (full setup/run/deploy instructions in its own README.md)
├── management-dashboard/    ← what office staff use to manage requests
└── original-combined-demo.jsx
    (the very first single-file version both apps were split out of —
     kept only for reference, not part of either real app)
```

Each subfolder is its own independent Vite + React project — own
`package.json`, own `npm install`, own deploy.

## Quick start

```bash
cd sales-agent && npm install && npm run dev        # localhost:5173
cd management-dashboard && npm install && npm run dev  # localhost:5173 (run separately)
```

## Design decisions already made (please keep these)

- **No audit log** — intentionally removed, not missing by accident.
- **Sales Agent and Management have zero links between them** — no "switch to
  dashboard" button, no "agent view" button anywhere. They are two products
  that happen to share a visual style and (eventually) a database.
- Sales Agent screens use **full Armenian words**, no abbreviations — this was
  a deliberate readability fix, don't reintroduce shortened labels there.
- Sales Agent's Send/Cancel buttons are **icon-only emoji** (✅ / ❌), no text.

## What's left to do

This was scoped from a much larger original spec (full spec context: real
sales reps need to log order changes faster than calling/texting the office).
Backend and infra were never built. In priority order:

1. **Backend API** — Node.js + PostgreSQL, matching the endpoints sketched in
   `sales-agent/README.md` (`POST /requests`, `GET /my-requests`, etc.) and a
   parallel set for the dashboard (`PATCH /requests/:id`, `GET /dashboard/stats`...).
2. **Real-time updates** on the dashboard (WebSocket) so new requests appear
   without a refresh.
3. **Sales Agent device identification** — remember the agent's code on the
   device after first entry (see `sales-agent/README.md` for the approach).
4. **Office login** — currently `management-dashboard`'s login screen accepts
   anything; needs real email/password + JWT auth.
5. **Excel/CSV export** — UI hooks exist on the Requests page, not wired to
   anything yet.
6. PWA install support for the Sales Agent app (manifest + service worker).

## Sharing/continuing this project

If you got this as a zip: unzip it, `git init` inside `pepsi-ocm/` if you want
version history, then treat `sales-agent/` and `management-dashboard/` as two
normal Vite projects from there.
