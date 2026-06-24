// ── Слой связи с backend (fetch + Socket.IO) + демо-режим без backend ─────────
import { API_URL } from "./config";
import { io } from "socket.io-client";

// DEMO = адрес backend не указан → работаем на временных данных (только посмотреть фронт).
export const DEMO = !/^https?:\/\//.test(API_URL);

const fromRow = (r) => ({
  ...r,
  date: r.created_at ? new Date(r.created_at).toLocaleDateString("en-GB") : "",
  time: r.created_at ? new Date(r.created_at).toLocaleTimeString("hy-AM", { hour: "2-digit", minute: "2-digit" }) : "",
});

// ── Демо-хранилище (в памяти браузера) ───────────────────────────────────────
const demo = (() => {
  const iso = (m) => new Date(Date.now() - m * 60000).toISOString();
  let store = [
    { id:"d1", request_id:"REQ-000001", created_at:iso(40),   agent:"X1", smartcode:"SM001234", change_type:"quantity_change",        order_value:"150,000 AMD", products:[{name:"Water",qty:24}], reason:"Հաճախորդը ուզում է ավելացնել ջրի քանակը", status:"new",       comments:[], timeline:[{a:"Ստեղծ.",b:"X1",t:"09:15"}] },
    { id:"d3", request_id:"REQ-000003", created_at:iso(1500), agent:"X1", smartcode:"SM009012", change_type:"backdated_order_change", order_value:"200,000 AMD", products:[{name:"Pepsi",qty:48}], reason:"Պատվերն ուղարկվել է սխալ ամսաթվով",      status:"completed", comments:[], timeline:[{a:"Ստեղծ.",b:"X1",t:"14:10"}] },
  ];
  let n = 3;
  const subs = [];
  const STATUS = { X1:"active", X2:"active", X3:"inactive" };
  return {
    async checkAgent(code) { const c = code.toUpperCase(); return STATUS[c] ? { code:c, name:c, status:STATUS[c] } : null; },
    async listMyRequests(agent) { return store.filter((r) => r.agent === agent.toUpperCase()).map(fromRow); },
    async createRequest(p) {
      n += 1;
      store = [{ id:"d"+n, request_id:"REQ-"+String(n).padStart(6,"0"), created_at:new Date().toISOString(), status:"new", comments:[], timeline:[{a:"Ստեղծ.",b:p.agent,t:""}], ...p }, ...store];
      subs.forEach((f) => { try { f(); } catch (e) {} });
      return { ok: true };
    },
    subscribe(f) { subs.push(f); return () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; },
  };
})();

// ── Настоящие запросы к backend ───────────────────────────────────────────────
async function jget(path) {
  const r = await fetch(API_URL + path);
  if (!r.ok) throw await r.json().catch(() => ({}));
  return r.json();
}

export async function checkAgent(code) {
  if (DEMO) return demo.checkAgent(code);
  try { return await jget(`/api/agents/${encodeURIComponent(code.toUpperCase())}`); }
  catch { return null; }
}

export async function listMyRequests(agent) {
  if (DEMO) return demo.listMyRequests(agent);
  try { return (await jget(`/api/my-requests?agent=${encodeURIComponent(agent)}`)).map(fromRow); }
  catch { return []; }
}

export async function createRequest(payload) {
  if (DEMO) return demo.createRequest(payload);
  try {
    const r = await fetch(API_URL + "/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); return { ok: false, errors: e.errors }; }
    return { ok: true };
  } catch { return { ok: false }; }
}

export function subscribe(onChange) {
  if (DEMO) return demo.subscribe(onChange);
  const socket = io(API_URL, { transports: ["websocket", "polling"] });
  socket.on("requests:changed", onChange);
  return () => socket.disconnect();
}
