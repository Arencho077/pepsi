// ════════════════════════════════════════════════════════════════════════════
//  Pepsi OCM — Backend (Express + PostgreSQL + Socket.IO + JWT)
//
//  Поток (как на схеме заказчика):
//   Sales Agent → POST /api/requests → валидация → сохранение в PostgreSQL
//   → уведомление админам (Socket.IO) → Dashboard обновляется real-time.
// ════════════════════════════════════════════════════════════════════════════
import express from "express";
import cors from "cors";
import http from "http";
import { Server as SocketServer } from "socket.io";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { pool, initDb } from "./db.js";

dotenv.config();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// ── Справочники (должны совпадать с фронтендом) ──────────────────────────────
const STATUS_LABEL = {
  new: "Նոր", in_progress: "Ընթացքում", completed: "Ավարտված",
  rejected: "Մերժված", cancelled: "Չեղարկված",
};
const STATUSES = Object.keys(STATUS_LABEL);
const CHANGE_TYPES = ["quantity_change", "order_removal", "customer_info_change", "backdated_order_change", "other"];

const hhmm = () => new Date().toLocaleTimeString("hy-AM", { hour: "2-digit", minute: "2-digit" });

// ── Проверка данных заявки на СЕРВЕРЕ (а не только в браузере) ────────────────
function validateRequest(b = {}) {
  const e = [];
  if (!b.agent || !String(b.agent).trim()) e.push({ field: "agent", msg: "Код агента обязателен" });
  if (!b.smartcode || !String(b.smartcode).trim()) e.push({ field: "smartcode", msg: "Smartcode обязателен" });
  if (!CHANGE_TYPES.includes(b.change_type)) e.push({ field: "change_type", msg: "Неверный тип изменения" });
  if (b.change_type === "backdated_order_change" && !b.bd_date) e.push({ field: "bd_date", msg: "Нужна дата заказа" });
  if (b.change_type === "other" && !String(b.other_type || "").trim()) e.push({ field: "other_type", msg: "Опишите тип" });
  const products = Array.isArray(b.products) ? b.products.filter((p) => p && String(p.name || "").trim() && Number(p.qty) > 0) : [];
  if (!products.length) e.push({ field: "products", msg: "Нужен хотя бы один товар" });
  if (!b.reason || String(b.reason).trim().length < 10) e.push({ field: "reason", msg: "Причина — минимум 10 символов" });
  return { errors: e, products };
}

// ── Приложение ───────────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new SocketServer(server, { cors: { origin: "*" } });
io.on("connection", () => { /* дашборды подключаются для real-time обновлений */ });

// Проверка токена входа для «офисных» действий.
function auth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Нужен вход" });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: "Сессия истекла, войдите снова" }); }
}

// ── Здоровье сервиса ─────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ── Вход в дашборд (JWT) ─────────────────────────────────────────────────────
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const u = (await pool.query("select * from admins where email=$1", [String(email || "").trim()])).rows[0];
  if (!u || !(await bcrypt.compare(String(password || ""), u.password_hash || ""))) {
    return res.status(401).json({ error: "Неверный email или пароль" });
  }
  const user = { email: u.email, name: u.name, role: u.role };
  const token = jwt.sign(user, JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, user });
});

// ── Проверка кода агента (для входа агента без пароля) ────────────────────────
app.get("/api/agents/:code", async (req, res) => {
  const r = (await pool.query("select code,name,status from agents where code=$1", [req.params.code.toUpperCase()])).rows[0];
  if (!r) return res.status(404).json({ error: "Код не найден" });
  res.json(r);
});

// ── СОЗДАНИЕ ЗАЯВКИ агентом (главный endpoint со схемы) ───────────────────────
app.post("/api/requests", async (req, res) => {
  const { errors, products } = validateRequest(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const { agent, smartcode, change_type, bd_date, other_type, order_value, reason } = req.body;

  // Агент должен существовать и быть активным.
  const ag = (await pool.query("select status from agents where code=$1", [String(agent).toUpperCase()])).rows[0];
  if (!ag) return res.status(400).json({ errors: [{ field: "agent", msg: "Такого агента нет" }] });
  if (ag.status !== "active") return res.status(403).json({ errors: [{ field: "agent", msg: "Агент отключён" }] });

  const timeline = [{ a: "Ստեղծ.", b: String(agent).toUpperCase(), t: hhmm() }];
  const { rows } = await pool.query(
    `insert into requests (request_id, agent, smartcode, change_type, bd_date, other_type, order_value, products, reason, status, timeline)
     values ('REQ-'||lpad(nextval('req_seq')::text,6,'0'), $1,$2,$3,$4,$5,$6,$7::jsonb,$8,'new',$9::jsonb)
     returning *`,
    [String(agent).toUpperCase(), smartcode.trim(), change_type, bd_date || null, other_type || null,
     order_value || null, JSON.stringify(products), reason, JSON.stringify(timeline)]
  );
  const request = rows[0];

  // Уведомление админам + real-time обновление дашборда.
  const text = `${request.request_id} — Նոր հայտ ${request.agent}-ից`;
  await pool.query("insert into notifications (text) values ($1)", [text]);
  io.emit("requests:changed");
  io.emit("notification", { text, time: hhmm() });

  res.status(201).json({ request });
});

// ── История заявок конкретного агента ────────────────────────────────────────
app.get("/api/my-requests", async (req, res) => {
  const agent = String(req.query.agent || "").toUpperCase();
  if (!agent) return res.status(400).json({ error: "agent обязателен" });
  const { rows } = await pool.query("select * from requests where agent=$1 order by created_at desc", [agent]);
  res.json(rows);
});

// ── Все заявки (для дашборда, нужен вход) ─────────────────────────────────────
app.get("/api/requests", auth, async (_req, res) => {
  const { rows } = await pool.query("select * from requests order by created_at desc");
  res.json(rows);
});

// ── Смена статуса (нужен вход) ───────────────────────────────────────────────
app.patch("/api/requests/:id/status", auth, async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: "Неверный статус" });
  const cur = (await pool.query("select timeline from requests where id=$1", [req.params.id])).rows[0];
  if (!cur) return res.status(404).json({ error: "Заявка не найдена" });
  const timeline = [...(cur.timeline || []), { a: "→ " + STATUS_LABEL[status], b: req.user.email, t: hhmm() }];
  const { rows } = await pool.query(
    "update requests set status=$1, timeline=$2::jsonb, last_updated=$3 where id=$4 returning *",
    [status, JSON.stringify(timeline), hhmm(), req.params.id]
  );
  io.emit("requests:changed");
  res.json({ request: rows[0] });
});

// ── Добавить внутренний комментарий (нужен вход) ─────────────────────────────
app.post("/api/requests/:id/comments", auth, async (req, res) => {
  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ error: "Пустой комментарий" });
  const cur = (await pool.query("select comments from requests where id=$1", [req.params.id])).rows[0];
  if (!cur) return res.status(404).json({ error: "Заявка не найдена" });
  const comment = { id: Date.now(), text, author: req.user.email, at: hhmm() };
  const { rows } = await pool.query(
    "update requests set comments=$1::jsonb where id=$2 returning *",
    [JSON.stringify([...(cur.comments || []), comment]), req.params.id]
  );
  io.emit("requests:changed");
  res.json({ request: rows[0] });
});

// ── Агенты (для дашборда) ─────────────────────────────────────────────────────
app.get("/api/agents", auth, async (_req, res) => {
  const { rows } = await pool.query("select * from agents order by code");
  res.json(rows);
});
app.post("/api/agents", auth, async (req, res) => {
  const code = String(req.body?.code || "").trim().toUpperCase();
  if (!code) return res.status(400).json({ error: "Нужен код" });
  try {
    const { rows } = await pool.query(
      "insert into agents (code,name,region,phone,status) values ($1,$2,$3,$4,'active') returning *",
      [code, req.body.name || "", req.body.region || "", req.body.phone || ""]
    );
    io.emit("agents:changed");
    res.status(201).json({ agent: rows[0] });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Такой код уже есть" });
    throw e;
  }
});
app.patch("/api/agents/:code", auth, async (req, res) => {
  const { status } = req.body || {};
  const { rows } = await pool.query("update agents set status=$1 where code=$2 returning *", [status, req.params.code.toUpperCase()]);
  if (!rows[0]) return res.status(404).json({ error: "Агент не найден" });
  io.emit("agents:changed");
  res.json({ agent: rows[0] });
});

// ── Уведомления (для дашборда) ───────────────────────────────────────────────
app.get("/api/notifications", auth, async (_req, res) => {
  const { rows } = await pool.query("select * from notifications order by created_at desc limit 20");
  res.json(rows);
});

// ── Админы (только показать список на странице Users) ────────────────────────
app.get("/api/admins", auth, async (_req, res) => {
  const { rows } = await pool.query("select id,email,name,role from admins order by role");
  res.json(rows);
});

// ── Общий обработчик ошибок ───────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Ошибка сервера" });
});

// ── Старт ─────────────────────────────────────────────────────────────────────
initDb()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`\n✅ Backend запущен:  http://localhost:${PORT}`);
      console.log(`   Проверка:          http://localhost:${PORT}/api/health\n`);
    });
  })
  .catch((e) => {
    console.error("\n❌ Не удалось запустить backend (проблема с базой данных):");
    console.error("   " + (e.message || e));
    console.error("   Проверь DATABASE_URL в backend/.env (см. ИНСТРУКЦИЯ.md).\n");
    process.exit(1);
  });
