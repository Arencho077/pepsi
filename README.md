# Pepsi Armenia — Order Change Management System

Internal tool replacing the current email/WhatsApp workflow for order-change
requests. Sales Agents submit requests from their phones; office staff manage
them from a dashboard.

## Status

Full stack собран: **backend (Node.js + Express + PostgreSQL + Socket.IO + JWT)** + два фронтенда.
Поток: агент отправляет заявку → `POST /api/requests` → сервер проверяет и сохраняет в PostgreSQL →
уведомление админам → дашборд обновляется real-time.

➡️ **Чтобы запустить — следуй файлу [`ИНСТРУКЦИЯ.md`](ИНСТРУКЦИЯ.md)** (пошагово, для нетехнических людей).

## Repo layout

```
pepsi-ocm/
├── backend/                ← сервер: API, PostgreSQL, real-time (Node.js + Express)
├── sales-agent/            ← сайт для Sales Agent (телефон)
├── management-dashboard/   ← сайт для офиса
└── original-combined-demo.jsx   (первая версия, только для справки)
```

`backend/` — Node-проект; `sales-agent/` и `management-dashboard/` — независимые Vite + React проекты.
У каждого свой `package.json` и `npm install`.

## Quick start

```bash
cd backend && npm install && npm start                  # http://localhost:4000 (нужен DATABASE_URL в .env)
cd sales-agent && npm install && npm run dev            # localhost:5173
cd management-dashboard && npm install && npm run dev   # localhost:5174
```

## Design decisions already made (please keep these)

- **No audit log** — intentionally removed, not missing by accident.
- **Sales Agent and Management have zero links between them** — no "switch to
  dashboard" button, no "agent view" button anywhere. They are two products
  that happen to share a visual style and (eventually) a database.
- Sales Agent screens use **full Armenian words**, no abbreviations — this was
  a deliberate readability fix, don't reintroduce shortened labels there.
- Sales Agent's Send/Cancel buttons are **icon-only emoji** (✅ / ❌), no text.

## What's left / done

Готово: backend API, PostgreSQL, real-time (Socket.IO), вход офиса (JWT), идентификация
агента по коду, серверная валидация, CSV-экспорт.

Можно доработать дальше:
- PWA для сайта агента (manifest + service worker).
- Доп. бизнес-правила на сервере (авто-назначение, email-уведомления).
- Деплой 3 частей в интернет (см. ИНСТРУКЦИЯ.md, шаг 6).

## Sharing/continuing this project

If you got this as a zip: unzip it, `git init` inside `pepsi-ocm/` if you want
version history, then treat `sales-agent/` and `management-dashboard/` as two
normal Vite projects from there.
