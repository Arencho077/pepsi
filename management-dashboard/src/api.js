// ── Слой связи с backend (fetch + JWT + Socket.IO) + демо-режим без backend ───
import { API_URL } from "./config";
import { io } from "socket.io-client";

export const DEMO = !/^https?:\/\//.test(API_URL);

const fromRow = (r) => ({
  ...r,
  date: r.created_at ? new Date(r.created_at).toLocaleDateString("en-GB") : "",
  time: r.created_at ? new Date(r.created_at).toLocaleTimeString("hy-AM", { hour: "2-digit", minute: "2-digit" }) : "",
});

const TOKEN_KEY = "dash_token";
const USER_KEY = "dash_user";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const currentUser = () => { try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; } };
export const logout = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); };

// ── Демо-хранилище (в памяти браузера) ───────────────────────────────────────
const demo = (() => {
  const iso = (m) => new Date(Date.now() - m * 60000).toISOString();
  let reqs = [
    { id:"d1", request_id:"REQ-000001", created_at:iso(40),  agent:"X1", smartcode:"SM001234", change_type:"quantity_change",        order_value:"150,000 AMD", products:[{name:"Water",qty:24},{name:"Pepsi",qty:12}], reason:"Հաճախորդը ուզում է ավելացնել ջրի քանակը", status:"new",         comments:[], timeline:[{a:"Ստեղծ.",b:"X1",t:"09:15"}] },
    { id:"d2", request_id:"REQ-000002", created_at:iso(120), agent:"X2", smartcode:"SM005678", change_type:"order_removal",          order_value:"85,000 AMD",  products:[{name:"Mirinda",qty:6}],                      reason:"Հաճախորդը չեղարկեց պատվերը",            status:"in_progress", comments:[{id:1,text:"Warehouse informed",author:"owner@pepsi.am",at:"11:00"}], timeline:[{a:"Ստեղծ.",b:"X2",t:"10:23"},{a:"→ Ընթացքում",b:"owner@pepsi.am",t:"11:00"}] },
    { id:"d3", request_id:"REQ-000003", created_at:iso(1500),agent:"X1", smartcode:"SM009012", change_type:"backdated_order_change", order_value:"200,000 AMD", products:[{name:"Pepsi",qty:48}],                       reason:"Պատվերն ուղարկվել է սխալ ամսաթվով",     status:"completed",   comments:[], timeline:[{a:"Ստեղծ.",b:"X1",t:"14:10"}] },
  ];
  let agents = [
    { code:"X1", name:"Aram Sargsyan",       region:"Yerevan",  phone:"+37491111111", status:"active"   },
    { code:"X2", name:"Lusine Karapetyan",   region:"Gyumri",   phone:"+37493222222", status:"active"   },
    { code:"X3", name:"Vardan Hovhannisyan", region:"Vanadzor", phone:"+37494333333", status:"inactive" },
  ];
  const admins = [
    { id:"1", email:"owner@pepsi.am", role:"owner", name:"Armen Petrosyan" },
    { id:"2", email:"admin@pepsi.am", role:"admin", name:"Narek Hakobyan"  },
  ];
  const subs = [];
  const ping = () => subs.forEach((f) => { try { f(); } catch (e) {} });
  const LBL = { new:"Նոր", in_progress:"Ընթացքում", completed:"Ավարտված", rejected:"Մերժված", cancelled:"Չեղարկված" };
  return {
    async login(email) { return { ok:true, user:{ email: email || "demo@pepsi.am", name:"Demo", role:"owner" } }; },
    async listRequests() { return reqs.map(fromRow); },
    async updateStatus(id, status) {
      reqs = reqs.map((r) => r.id === id ? { ...r, status, timeline:[...(r.timeline||[]), { a:"→ "+LBL[status], b:"demo", t:"" }] } : r);
      ping(); return { ok:true };
    },
    async addComment(id, text) {
      reqs = reqs.map((r) => r.id === id ? { ...r, comments:[...(r.comments||[]), { id:Date.now(), text, author:"demo", at:"" }] } : r);
      ping(); return { ok:true };
    },
    async listAgents() { return agents; },
    async addAgent(p) {
      const code = (p.code||"").toUpperCase();
      if (agents.some((a) => a.code === code)) return { ok:false, error:"Такой код уже есть" };
      agents = [...agents, { ...p, code, status:"active" }]; ping(); return { ok:true };
    },
    async toggleAgent(code, status) { agents = agents.map((a) => a.code === code ? { ...a, status } : a); ping(); return { ok:true }; },
    async listNotifications() { return reqs.slice(0,6).map((r) => ({ id:r.id, text:`${r.request_id} — ${r.agent}`, created_at:r.created_at })); },
    async listAdmins() { return admins; },
    subscribe(f) { subs.push(f); return () => { const i = subs.indexOf(f); if (i>=0) subs.splice(i,1); }; },
  };
})();

// ── Настоящие запросы к backend ───────────────────────────────────────────────
async function req(path, opts = {}) {
  const r = await fetch(API_URL + path, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (getToken() || ""), ...(opts.headers || {}) },
  });
  if (!r.ok) throw await r.json().catch(() => ({}));
  return r.status === 204 ? null : r.json();
}

export async function login(email, password) {
  if (DEMO) { const d = await demo.login(email); localStorage.setItem(USER_KEY, JSON.stringify(d.user)); return d; }
  try {
    const r = await fetch(API_URL + "/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!r.ok) { const e = await r.json().catch(() => ({})); return { ok:false, error: e.error || "Ошибка входа" }; }
    const { token, user } = await r.json();
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return { ok:true, user };
  } catch { return { ok:false, error:"Нет связи с сервером" }; }
}

export async function listRequests() {
  if (DEMO) return demo.listRequests();
  try { return (await req("/api/requests")).map(fromRow); } catch { return []; }
}
export async function updateStatus(id, status) {
  if (DEMO) return demo.updateStatus(id, status);
  try { await req(`/api/requests/${id}/status`, { method:"PATCH", body:JSON.stringify({ status }) }); return { ok:true }; }
  catch { return { ok:false }; }
}
export async function addComment(id, text) {
  if (DEMO) return demo.addComment(id, text);
  try { await req(`/api/requests/${id}/comments`, { method:"POST", body:JSON.stringify({ text }) }); return { ok:true }; }
  catch { return { ok:false }; }
}
export async function listAgents() {
  if (DEMO) return demo.listAgents();
  try { return await req("/api/agents"); } catch { return []; }
}
export async function addAgent(p) {
  if (DEMO) return demo.addAgent(p);
  try { await req("/api/agents", { method:"POST", body:JSON.stringify(p) }); return { ok:true }; }
  catch (e) { return { ok:false, error: e.error || "Не удалось добавить" }; }
}
export async function toggleAgent(code, status) {
  if (DEMO) return demo.toggleAgent(code, status);
  try { await req(`/api/agents/${code}`, { method:"PATCH", body:JSON.stringify({ status }) }); return { ok:true }; }
  catch { return { ok:false }; }
}
export async function listAdmins() {
  if (DEMO) return demo.listAdmins();
  try { return await req("/api/admins"); } catch { return []; }
}
export async function listNotifications() {
  if (DEMO) return demo.listNotifications();
  try { return await req("/api/notifications"); } catch { return []; }
}

// Подписка на real-time события (новые/изменённые заявки, новые агенты).
export function subscribe(onChange, onNotify) {
  if (DEMO) return demo.subscribe(onChange);
  const socket = io(API_URL, { transports: ["websocket", "polling"] });
  socket.on("requests:changed", onChange);
  socket.on("agents:changed", onChange);
  if (onNotify) socket.on("notification", onNotify);
  return () => socket.disconnect();
}
