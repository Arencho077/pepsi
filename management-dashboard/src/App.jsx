import { useState, useEffect } from "react";
import { Bell, Home, FileText, BarChart2, Users, Settings, LogOut, Search, Plus, X, Clock, Shield, Activity, Menu, CheckCircle, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import {
  DEMO, login, logout, currentUser,
  listRequests, updateStatus, addComment as apiAddComment,
  listAgents, addAgent as apiAddAgent, toggleAgent,
  listAdmins, listNotifications, subscribe,
} from "./api";

const C = {
  blue:"#005BBC", blueDark:"#003F8A", blueLight:"#EBF3FF",
  red:"#EF3340", white:"#FFFFFF",
  g50:"#F9FAFB", g100:"#F3F4F6", g200:"#E5E7EB", g300:"#D1D5DB",
  g400:"#9CA3AF", g500:"#6B7280", g700:"#374151", g900:"#111827",
  green:"#22C55E", greenBg:"#F0FDF4",
  amber:"#F59E0B", amberBg:"#FFFBEB",
  red2:"#EF4444", redBg:"#FEF2F2",
};

const STATUS = {
  new:        { label:"Նոր",        color:C.blue,  bg:C.blueLight },
  in_progress:{ label:"Ընթացքում",  color:C.amber, bg:C.amberBg  },
  completed:  { label:"Ավարտված",   color:C.green, bg:C.greenBg  },
  rejected:   { label:"Մերժված",    color:C.red2,  bg:C.redBg    },
  cancelled:  { label:"Չեղարկված",  color:C.g500,  bg:C.g100     },
};

const CT = {
  quantity_change:        "Ապրանքի քանակի փոփոխություն",
  order_removal:          "Ապրանքի հեռացում",
  customer_info_change:   "Գնորդի ինֆորմացիայի փոփոխություն",
  backdated_order_change: "Հետին ամսաթիվով պատվերի փոփոխություն",
  other:                  "Այլ",
};

// Демо-данные только для верхних графиков "по неделям/месяцам" (агрегаты по времени).
// Таблицы, статусы и агенты — реальные, из базы.
const WEEKLY  = [{d:"Երկ",r:8,c:5},{d:"Երե",r:12,c:9},{d:"Չոր",r:6,c:4},{d:"Հնգ",r:15,c:11},{d:"Ուր",r:10,c:7},{d:"Շաբ",r:4,c:3},{d:"Կիր",r:2,c:2}];
const MONTHLY = [{m:"Հնվ",v:45},{m:"Փտ",v:62},{m:"Մրտ",v:78},{m:"Ապ",v:55},{m:"Մայ",v:91},{m:"Հու",v:57}];

// Распределение по статусам считаем из реальных заявок.
const statusPie = (requests) => {
  const order = ["new","in_progress","completed","rejected","cancelled"];
  return order.map(k=>({ name:STATUS[k].label, v:requests.filter(r=>r.status===k).length, color:STATUS[k].color }))
              .filter(x=>x.v>0);
};

// ── Shared primitives ──────────────────────────────────────────────────────────
const Bg = () => (
  <div style={{position:"fixed",inset:0,background:"linear-gradient(135deg,#EBF4FF 0%,#F5F8FF 45%,#EFF4FF 100%)",zIndex:-2,pointerEvents:"none"}}>
    <div style={{position:"absolute",top:"-20%",left:"-15%",width:"70vw",height:"70vw",borderRadius:"50%",background:"radial-gradient(circle,rgba(0,91,188,.13) 0%,transparent 70%)",filter:"blur(80px)"}}/>
    <div style={{position:"absolute",bottom:"-25%",right:"-15%",width:"75vw",height:"75vw",borderRadius:"50%",background:"radial-gradient(circle,rgba(0,91,188,.09) 0%,transparent 70%)",filter:"blur(100px)"}}/>
  </div>
);

const Card = ({children, style={}, onClick}) => (
  <div onClick={onClick} style={{background:"rgba(255,255,255,.84)",backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",borderRadius:16,border:"1px solid rgba(255,255,255,.75)",boxShadow:"0 4px 24px rgba(0,91,188,.07)",cursor:onClick?"pointer":undefined,...style}}>
    {children}
  </div>
);

const PepsiGlobe = ({size=40}) => (
  <svg width={size} height={size} viewBox="0 0 60 60" style={{flexShrink:0,filter:"drop-shadow(0 2px 6px rgba(0,91,188,.28))"}}>
    <circle cx="30" cy="30" r="29" fill="#005BBC"/>
    <path d="M1,30 A29,29 0 0,1 59,30 C50,15 40,10 30,13 C20,16 8,20 1,30 Z" fill="#EF3340"/>
    <path d="M1,30 C8,20 20,16 30,13 C40,10 50,15 59,30 C52,24 43,21 30,22 C17,23 8,26 1,30 Z" fill="white"/>
    <circle cx="30" cy="30" r="28.5" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5"/>
  </svg>
);

const Badge = ({status}) => {
  const s = STATUS[status] || STATUS.new;
  return <span style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,color:s.color,background:s.bg,whiteSpace:"nowrap"}}>{s.label}</span>;
};

const inp = (extra={}) => ({width:"100%",padding:"11px 14px",borderRadius:10,border:`1.5px solid ${C.g200}`,fontSize:14,color:C.g900,background:"white",outline:"none",boxSizing:"border-box",...extra});
const lbl = {fontSize:11,fontWeight:700,color:C.g700,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:"0.05em"};

// ── Плашка демо-режима (когда база ещё не подключена) ────────────────────────
const DemoBanner = () => (
  <div style={{position:"fixed",bottom:14,left:"50%",transform:"translateX(-50%)",zIndex:9999,background:"rgba(17,24,39,.92)",color:"white",padding:"9px 16px",borderRadius:999,fontSize:12,fontWeight:600,boxShadow:"0 6px 20px rgba(0,0,0,.25)",maxWidth:"92vw",textAlign:"center"}}>
    🟡 ДЕМО-режим — данные не сохраняются. Войти можно с любым паролем. Для реальной работы подключи базу (ИНСТРУКЦИЯ.md).
  </div>
);

// ── Login (реальный вход офиса через backend, JWT) ──────────────────────────────
const LoginPage = ({ onLogin }) => {
  const [email, setEmail]   = useState("owner@pepsi.am");
  const [pw, setPw]         = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr]       = useState("");
  const go = async () => {
    if(!pw){ setErr("Введите пароль"); return; }
    setErr(""); setLoading(true);
    const res = await login(email.trim(), pw);
    setLoading(false);
    if(!res.ok){ setErr(res.error || "Неверный email или пароль"); return; }
    onLogin(res.user);
  };
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:20,position:"relative"}}>
      <Bg/>
      <Card style={{width:"100%",maxWidth:420,padding:40}}>
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{display:"flex",justifyContent:"center",marginBottom:14}}><PepsiGlobe size={64}/></div>
          <div style={{fontSize:22,fontWeight:800,color:C.blueDark,lineHeight:1.2}}>Order Change Management</div>
          <div style={{fontSize:13,color:C.g400,marginTop:4,fontWeight:500}}>Pepsi Armenia · Internal System</div>
        </div>
        <div style={{background:C.blueLight,borderRadius:10,padding:"10px 14px",marginBottom:22,display:"flex",alignItems:"center",gap:8}}>
          <Shield size={15} color={C.blue}/>
          <span style={{fontSize:12,color:C.blue,fontWeight:700}}>Только для сотрудников офиса</span>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div><label style={lbl}>Email</label><input value={email} onChange={e=>setEmail(e.target.value)} style={inp()}/></div>
          <div><label style={lbl}>Password</label><input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()} placeholder="••••••••" style={inp()}/></div>
          {err&&<div style={{fontSize:12,color:C.red2}}>{err}</div>}
          <button onClick={go} disabled={loading} style={{padding:14,borderRadius:10,background:loading?C.g300:`linear-gradient(135deg,${C.blue},${C.blueDark})`,color:"white",fontWeight:700,fontSize:15,border:"none",cursor:loading?"default":"pointer",boxShadow:loading?"none":"0 4px 14px rgba(0,91,188,.3)",marginTop:4,transition:"all .2s"}}>
            {loading?"🔄 Logging in…":"🔐 Login"}
          </button>
        </div>
      </Card>
    </div>
  );
};

// ── Dashboard Overview ─────────────────────────────────────────────────────────
const StatCard = ({icon,label,value,sub,color,bg}) => (
  <Card style={{padding:20,display:"flex",gap:14,alignItems:"flex-start"}}>
    <div style={{background:bg,borderRadius:12,padding:12,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{icon}</div>
    <div>
      <div style={{fontSize:11,color:C.g400,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:4}}>{label}</div>
      <div style={{fontSize:28,fontWeight:800,color:C.g900,lineHeight:1}}>{value}</div>
      {sub&&<div style={{fontSize:11,color,marginTop:4,fontWeight:600}}>{sub}</div>}
    </div>
  </Card>
);

const OverviewPage = ({requests}) => {
  const todayStr  = new Date().toLocaleDateString("en-GB");
  const today     = requests.filter(r=>r.date===todayStr);
  const pending   = requests.filter(r=>r.status==="new");
  const completed = requests.filter(r=>r.status==="completed");
  const inProg    = requests.filter(r=>r.status==="in_progress");
  const pie       = statusPie(requests);
  return (
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
        <StatCard icon={<FileText size={20} color={C.blue}/>}    label="Today's Requests" value={today.length}     sub="за сегодня"        color={C.green} bg={C.blueLight}/>
        <StatCard icon={<Clock size={20} color={C.amber}/>}      label="Pending"          value={pending.length}   sub="Needs attention"   color={C.amber} bg={C.amberBg}/>
        <StatCard icon={<CheckCircle size={20} color={C.green}/>}label="Completed"        value={completed.length} sub="завершено"         color={C.green} bg={C.greenBg}/>
        <StatCard icon={<Activity size={20} color={C.blue}/>}    label="In Progress"      value={inProg.length}    sub="Active now"        color={C.blue}  bg={C.blueLight}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
        <Card style={{padding:24}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:18}}>Weekly Requests</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={WEEKLY} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.g100} vertical={false}/>
              <XAxis dataKey="d" tick={{fontSize:11,fill:C.g400}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:11,fill:C.g400}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{borderRadius:10,border:"none",boxShadow:"0 4px 12px rgba(0,0,0,.1)"}}/>
              <Bar dataKey="r" name="Total"     fill={C.blue}  radius={[6,6,0,0]}/>
              <Bar dataKey="c" name="Completed" fill={C.green} radius={[6,6,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card style={{padding:24}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:18}}>Status</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pie.length?pie:[{name:"—",v:1,color:C.g200}]} dataKey="v" cx="50%" cy="50%" outerRadius={76} innerRadius={42}>
                {(pie.length?pie:[{color:C.g200}]).map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>
            {pie.map(e=>(
              <span key={e.name} style={{fontSize:10,display:"flex",alignItems:"center",gap:4,color:C.g500}}>
                <span style={{width:8,height:8,borderRadius:"50%",background:e.color,display:"inline-block"}}/>
                {e.name} {e.v}
              </span>
            ))}
          </div>
        </Card>
      </div>
      <Card style={{padding:24}}>
        <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:14}}>Recent Requests</div>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${C.g100}`}}>
              {["ID","Date","Agent","Smartcode","Type","Status"].map(h=>(
                <th key={h} style={{textAlign:"left",padding:"6px 12px",fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {requests.slice(0,5).map(r=>(
              <tr key={r.id} style={{borderBottom:`1px solid ${C.g50}`}}
                onMouseEnter={e=>e.currentTarget.style.background=C.g50}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <td style={{padding:"10px 12px",fontWeight:600,color:C.blue}}>{r.request_id}</td>
                <td style={{padding:"10px 12px",color:C.g500,fontSize:12}}>{r.date}</td>
                <td style={{padding:"10px 12px",fontWeight:600,color:C.g700}}>{r.agent}</td>
                <td style={{padding:"10px 12px",color:C.g500,fontSize:12}}>{r.smartcode}</td>
                <td style={{padding:"10px 12px",color:C.g500,fontSize:12,maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{CT[r.change_type]}</td>
                <td style={{padding:"10px 12px"}}><Badge status={r.status}/></td>
              </tr>
            ))}
            {!requests.length&&<tr><td colSpan={6} style={{textAlign:"center",padding:36,color:C.g400}}>Пока нет заявок</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

// ── Dashboard Requests ─────────────────────────────────────────────────────────
const RequestsPage = ({requests}) => {
  const [selId, setSelId] = useState(null);
  const [q, setQ] = useState("");
  const [fst, setFst] = useState("all");
  const [comment, setComment] = useState("");
  const sel = requests.find(r=>r.id===selId);
  const rows = requests.filter(r=>{
    const ms = !q || [r.request_id,r.agent,r.smartcode].some(s=>s?.toLowerCase().includes(q.toLowerCase()));
    const mf = fst==="all" || r.status===fst;
    return ms&&mf;
  });
  // Меняем статус через backend (PATCH /api/requests/:id/status) — агент увидит сразу.
  const changeStatus = async (id,status) => { await updateStatus(id, status); };
  const addComment = async (id) => {
    if(!comment.trim()) return;
    await apiAddComment(id, comment.trim());
    setComment("");
  };
  const exportCsv = () => {
    const head = ["request_id","date","time","agent","smartcode","change_type","order_value","status","reason"];
    const esc = v => `"${String(v??"").replace(/"/g,'""')}"`;
    const lines = [head.join(",")].concat(
      rows.map(r=>[r.request_id,r.date,r.time,r.agent,r.smartcode,CT[r.change_type],r.order_value,STATUS[r.status]?.label,r.reason].map(esc).join(","))
    );
    const blob = new Blob(["﻿"+lines.join("\n")], {type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "requests.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div style={{display:"flex",gap:20,height:"calc(100vh - 120px)"}}>
      <div style={{flex:1,display:"flex",flexDirection:"column",gap:14,overflow:"hidden",minWidth:0}}>
        <Card style={{padding:"12px 16px",display:"flex",gap:10,alignItems:"center",flexShrink:0}}>
          <div style={{position:"relative",flex:1}}>
            <Search size={13} color={C.g400} style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)"}}/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search…" style={inp({paddingLeft:36,padding:"9px 12px 9px 36px"})}/>
          </div>
          <select value={fst} onChange={e=>setFst(e.target.value)} style={{...inp({width:"auto",padding:"9px 12px"})}}>
            <option value="all">All</option>
            {Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={exportCsv} style={{padding:"9px 14px",borderRadius:10,background:C.blue,color:"white",fontWeight:600,fontSize:13,border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
            <Download size={13}/> Export
          </button>
        </Card>
        <Card style={{flex:1,overflow:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
            <thead style={{position:"sticky",top:0,background:"rgba(255,255,255,.97)",zIndex:1}}>
              <tr style={{borderBottom:`2px solid ${C.g100}`}}>
                {["ID","Date","Agent","Smartcode","Type","Value","Status"].map(h=>(
                  <th key={h} style={{textAlign:"left",padding:"11px 14px",fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(r=>(
                <tr key={r.id} onClick={()=>setSelId(r.id===selId?null:r.id)}
                  style={{borderBottom:`1px solid ${C.g50}`,cursor:"pointer",background:selId===r.id?C.blueLight:"transparent",transition:"background .15s"}}
                  onMouseEnter={e=>{if(selId!==r.id)e.currentTarget.style.background=C.g50;}}
                  onMouseLeave={e=>{if(selId!==r.id)e.currentTarget.style.background="transparent";}}>
                  <td style={{padding:"11px 14px",fontWeight:600,color:C.blue}}>{r.request_id}</td>
                  <td style={{padding:"11px 14px",color:C.g500,whiteSpace:"nowrap"}}>{r.date}</td>
                  <td style={{padding:"11px 14px",fontWeight:600,color:C.g700}}>{r.agent}</td>
                  <td style={{padding:"11px 14px",color:C.g500}}>{r.smartcode}</td>
                  <td style={{padding:"11px 14px",color:C.g500,maxWidth:140,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{CT[r.change_type]}</td>
                  <td style={{padding:"11px 14px",color:C.g400,fontSize:12}}>{r.order_value||"—"}</td>
                  <td style={{padding:"11px 14px"}}><Badge status={r.status}/></td>
                </tr>
              ))}
              {!rows.length&&<tr><td colSpan={7} style={{textAlign:"center",padding:48,color:C.g400}}>No results</td></tr>}
            </tbody>
          </table>
        </Card>
      </div>
      {sel&&(
        <Card style={{width:370,flexShrink:0,overflow:"auto",padding:22,display:"flex",flexDirection:"column",gap:18}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{fontWeight:800,fontSize:16,color:C.g900}}>{sel.request_id}</div>
              <div style={{fontSize:11,color:C.g400}}>{sel.date} · {sel.time}</div>
            </div>
            <button onClick={()=>setSelId(null)} style={{background:C.g100,border:"none",borderRadius:8,padding:6,cursor:"pointer",display:"flex"}}><X size={15} color={C.g500}/></button>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:8}}>Change Status</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {Object.entries(STATUS).map(([k,v])=>(
                <button key={k} onClick={()=>changeStatus(sel.id,k)} style={{padding:"4px 10px",borderRadius:20,border:`2px solid ${sel.status===k?v.color:"transparent"}`,background:sel.status===k?v.bg:"transparent",color:sel.status===k?v.color:C.g400,fontWeight:700,fontSize:11,cursor:"pointer",transition:"all .15s"}}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          {[["Agent",sel.agent],["Smartcode",sel.smartcode],["Type",CT[sel.change_type]],["Value",sel.order_value||"—"]].map(([k,v])=>(
            <div key={k}>
              <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:3}}>{k}</div>
              <div style={{fontSize:14,color:C.g700}}>{v}</div>
            </div>
          ))}
          {sel.products?.length>0&&(
            <div>
              <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:8}}>Products</div>
              <div style={{background:C.g50,borderRadius:10,overflow:"hidden"}}>
                {sel.products.map((p,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 12px",borderBottom:i<sel.products.length-1?`1px solid ${C.g200}`:"none"}}>
                    <span style={{fontSize:13,color:C.g700}}>{p.name}</span>
                    <span style={{fontSize:13,fontWeight:600,color:C.g900}}>{p.qty}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div>
            <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:6}}>Reason</div>
            <div style={{fontSize:13,color:C.g700,background:C.g50,borderRadius:10,padding:"10px 12px",lineHeight:1.5}}>{sel.reason}</div>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:10}}>Timeline</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {(sel.timeline||[]).map((t,i)=>(
                <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",fontSize:12}}>
                  <div style={{width:8,height:8,borderRadius:"50%",background:C.blue,marginTop:4,flexShrink:0}}/>
                  <span style={{fontWeight:600,color:C.g700}}>{t.a}</span>
                  <span style={{color:C.g400}}>· {t.b} · {t.t}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:10}}>🔒 Internal Comments</div>
            <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:10}}>
              {(sel.comments||[]).map(c=>(
                <div key={c.id} style={{background:C.amberBg,borderRadius:8,padding:"9px 12px",fontSize:12}}>
                  <span style={{fontWeight:600,color:C.amber}}>{c.author}</span>
                  <span style={{color:C.g400}}> · {c.at}</span>
                  <div style={{color:C.g700,marginTop:3}}>{c.text}</div>
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8}}>
              <input value={comment} onChange={e=>setComment(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addComment(sel.id)} placeholder="Add comment…" style={inp({padding:"8px 12px",fontSize:12})}/>
              <button onClick={()=>addComment(sel.id)} style={{padding:"8px 12px",borderRadius:8,background:C.blue,color:"white",border:"none",cursor:"pointer",fontSize:12,fontWeight:600}}>Add</button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

// ── Dashboard Reports ──────────────────────────────────────────────────────────
const ReportsPage = ({requests, agents}) => {
  const pie = statusPie(requests);
  // Считаем заявки по агентам из реальных данных.
  const counts = {};
  requests.forEach(r=>{ counts[r.agent]=(counts[r.agent]||0)+1; });
  const ranked = [...agents].map(a=>({...a,requests:counts[a.code]||0})).sort((a,b)=>b.requests-a.requests);
  const max = Math.max(1,...ranked.map(a=>a.requests));
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
        <Card style={{padding:24}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:18}}>Monthly Trend</div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={MONTHLY}>
              <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.blue} stopOpacity={.2}/><stop offset="95%" stopColor={C.blue} stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke={C.g100} vertical={false}/>
              <XAxis dataKey="m" tick={{fontSize:11,fill:C.g400}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:11,fill:C.g400}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{borderRadius:10,border:"none",boxShadow:"0 4px 12px rgba(0,0,0,.1)"}}/>
              <Area type="monotone" dataKey="v" stroke={C.blue} strokeWidth={2.5} fill="url(#bg)" name="Requests"/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card style={{padding:24}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:18}}>Status Distribution</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pie.length?pie:[{name:"—",v:1,color:C.g200}]} dataKey="v" cx="50%" cy="50%" outerRadius={90} innerRadius={52}>
                {(pie.length?pie:[{color:C.g200}]).map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center",marginTop:8}}>
            {pie.map(e=><span key={e.name} style={{fontSize:11,display:"flex",alignItems:"center",gap:4,color:C.g500}}><span style={{width:8,height:8,borderRadius:"50%",background:e.color,display:"inline-block"}}/>{e.name} {e.v}</span>)}
          </div>
        </Card>
      </div>
      <Card style={{padding:24}}>
        <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:18}}>Top Sales Agents</div>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {ranked.map((a,i)=>(
            <div key={a.code} style={{display:"flex",alignItems:"center",gap:14}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:i===0?C.blue:i===1?C.amber:C.g200,display:"flex",alignItems:"center",justifyContent:"center",color:i<2?"white":C.g500,fontWeight:700,fontSize:12,flexShrink:0}}>{i+1}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:13,fontWeight:600,color:C.g900,marginBottom:4}}>{a.name} <span style={{color:C.g400,fontWeight:400}}>({a.code})</span></div>
                <div style={{height:6,borderRadius:3,background:C.g100,overflow:"hidden"}}>
                  <div style={{height:"100%",background:i===0?C.blue:i===1?C.amber:C.g300,borderRadius:3,width:`${(a.requests/max)*100}%`,transition:"width .5s"}}/>
                </div>
              </div>
              <div style={{fontSize:20,fontWeight:800,color:C.g700,minWidth:28,textAlign:"right"}}>{a.requests}</div>
            </div>
          ))}
          {!ranked.length&&<div style={{color:C.g400,fontSize:13}}>Нет агентов</div>}
        </div>
      </Card>
    </div>
  );
};

// ── Dashboard Users ────────────────────────────────────────────────────────────
const UsersPage = ({agents, admins}) => {
  const [adding, setAdding] = useState(false);
  const [na, setNa] = useState({code:"",name:"",region:"",phone:""});
  const [busy, setBusy] = useState(false);

  const addAgent = async () => {
    const code = na.code.trim().toUpperCase();
    if(!code){ alert("Укажите код агента (напр. X4)"); return; }
    setBusy(true);
    const res = await apiAddAgent({ code, name:na.name.trim(), region:na.region.trim(), phone:na.phone.trim() });
    setBusy(false);
    if(!res.ok){ alert(res.error || "Не удалось добавить (возможно, такой код уже есть)."); return; }
    setNa({code:"",name:"",region:"",phone:""}); setAdding(false);
  };
  const toggle = async (a) => {
    await toggleAgent(a.code, a.status==="active" ? "inactive" : "active");
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      <Card style={{padding:24}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900}}>Admin Users</div>
          <span style={{fontSize:11,color:C.g400}}>email + пароль, добавляются на сервере</span>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
          <thead><tr style={{borderBottom:`1px solid ${C.g100}`}}>
            {["Name","Email","Role"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 12px",fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em"}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {admins.map(a=>(
              <tr key={a.id} style={{borderBottom:`1px solid ${C.g50}`}}>
                <td style={{padding:"12px",fontWeight:600,color:C.g900}}>{a.name}</td>
                <td style={{padding:"12px",color:C.g500}}>{a.email}</td>
                <td style={{padding:"12px"}}>
                  <span style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,background:a.role==="owner"?C.blueLight:a.role==="admin"?C.amberBg:C.g100,color:a.role==="owner"?C.blue:a.role==="admin"?C.amber:C.g500,textTransform:"capitalize"}}>{a.role}</span>
                </td>
              </tr>
            ))}
            {!admins.length&&<tr><td colSpan={3} style={{padding:16,color:C.g400}}>—</td></tr>}
          </tbody>
        </table>
      </Card>
      <Card style={{padding:24}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900}}>Sales Agents</div>
          <button onClick={()=>setAdding(v=>!v)} style={{padding:"8px 14px",borderRadius:8,background:C.blue,color:"white",fontWeight:600,fontSize:13,border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:6}}><Plus size={13}/> Add Agent</button>
        </div>
        {adding&&(
          <div style={{display:"grid",gridTemplateColumns:"90px 1fr 1fr 1fr auto",gap:8,alignItems:"center",marginBottom:16,background:C.g50,padding:12,borderRadius:10}}>
            <input value={na.code} onChange={e=>setNa({...na,code:e.target.value})} placeholder="Код (X4)" style={inp({padding:"8px 10px"})}/>
            <input value={na.name} onChange={e=>setNa({...na,name:e.target.value})} placeholder="Имя" style={inp({padding:"8px 10px"})}/>
            <input value={na.region} onChange={e=>setNa({...na,region:e.target.value})} placeholder="Регион" style={inp({padding:"8px 10px"})}/>
            <input value={na.phone} onChange={e=>setNa({...na,phone:e.target.value})} placeholder="Телефон" style={inp({padding:"8px 10px"})}/>
            <button onClick={addAgent} disabled={busy} style={{padding:"8px 14px",borderRadius:8,background:busy?C.g300:C.green,color:"white",border:"none",cursor:"pointer",fontSize:13,fontWeight:600}}>{busy?"…":"Save"}</button>
          </div>
        )}
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
          <thead><tr style={{borderBottom:`1px solid ${C.g100}`}}>
            {["Code","Name","Region","Phone","Status","Actions"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 12px",fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em"}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {agents.map(a=>(
              <tr key={a.code} style={{borderBottom:`1px solid ${C.g50}`}}>
                <td style={{padding:"12px",fontWeight:700,color:C.blue}}>{a.code}</td>
                <td style={{padding:"12px",fontWeight:600,color:C.g900}}>{a.name}</td>
                <td style={{padding:"12px",color:C.g500}}>{a.region}</td>
                <td style={{padding:"12px",color:C.g500}}>{a.phone}</td>
                <td style={{padding:"12px"}}><span style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,background:a.status==="active"?C.greenBg:C.redBg,color:a.status==="active"?C.green:C.red2}}>{a.status}</span></td>
                <td style={{padding:"12px"}}>
                  <button onClick={()=>toggle(a)} style={{background:"none",border:"none",cursor:"pointer",color:a.status==="active"?C.amber:C.green,fontSize:12,fontWeight:600}}>{a.status==="active"?"Disable":"Enable"}</button>
                </td>
              </tr>
            ))}
            {!agents.length&&<tr><td colSpan={6} style={{padding:16,color:C.g400}}>Нет агентов</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

// ── Dashboard Settings ─────────────────────────────────────────────────────────
const SettingsPage = () => {
  const sections = [
    {title:"System",      items:[["App Name","Pepsi Order Change Management System","text"],["Organization","Pepsi Armenia","text"],["Language","Armenian (Հայ)","text"],["Time Zone","Asia/Yerevan (UTC+4)","text"]]},
    {title:"Notifications",items:[["Email Notifications","Enabled","toggle"],["Push Notifications","Enabled","toggle"],["Notification Sound","Enabled","toggle"],["Auto-refresh interval","Realtime","text"]]},
    {title:"Security",    items:[["Session Timeout","8 hours","text"],["HTTPS Enforced","Yes","text"]]},
  ];
  return (
    <div style={{display:"flex",flexDirection:"column",gap:18,maxWidth:580}}>
      {sections.map(s=>(
        <Card key={s.title} style={{padding:24}}>
          <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:14}}>{s.title}</div>
          {s.items.map(([k,v,t],i)=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"13px 0",borderBottom:i<s.items.length-1?`1px solid ${C.g50}`:"none"}}>
              <span style={{fontSize:14,color:C.g700,fontWeight:500}}>{k}</span>
              {t==="toggle"
                ?<div style={{width:44,height:24,borderRadius:12,background:C.blue,padding:2,display:"flex",alignItems:"center",justifyContent:"flex-end",cursor:"pointer"}}><div style={{width:20,height:20,borderRadius:"50%",background:"white",boxShadow:"0 1px 3px rgba(0,0,0,.2)"}}/></div>
                :<span style={{fontSize:13,color:C.g400}}>{v}</span>}
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
};

// ── Dashboard Layout ───────────────────────────────────────────────────────────
const NAV_ITEMS = [
  {id:"overview", Icon:Home,      label:"Dashboard"  },
  {id:"requests", Icon:FileText,  label:"Requests"   },
  {id:"reports",  Icon:BarChart2, label:"Reports"    },
  {id:"users",    Icon:Users,     label:"Users"      },
  {id:"settings", Icon:Settings,  label:"Settings"   },
];

const Dashboard = ({requests, agents, admins, notifs=[], userEmail, onLogout}) => {
  const [page, setPage]     = useState("overview");
  const [collapsed, setCol] = useState(false);
  const [notifOpen, setNO]  = useState(false);
  // Уведомления приходят с backend (новые заявки от агентов).
  const notifList = notifs.map(n=>({ id:n.id, text:n.text, time: n.created_at ? new Date(n.created_at).toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"}) : (n.time||"") }));
  const titles = {overview:"Dashboard",requests:"Requests",reports:"Reports",users:"Users & Permissions",settings:"Settings"};
  return (
    <div style={{display:"flex",height:"100vh",overflow:"hidden",position:"relative"}}>
      <Bg/>
      {/* Sidebar */}
      <div style={{width:collapsed?62:234,flexShrink:0,background:"linear-gradient(180deg,#003F8A 0%,#002468 100%)",display:"flex",flexDirection:"column",transition:"width .22s ease",zIndex:10,boxShadow:"4px 0 20px rgba(0,0,0,.18)",overflow:"hidden"}}>
        <div style={{padding:"18px 14px",display:"flex",alignItems:"center",gap:10,borderBottom:"1px solid rgba(255,255,255,.1)",flexShrink:0}}>
          <PepsiGlobe size={34}/>
          {!collapsed&&<div><div style={{fontSize:11,fontWeight:800,color:"white",lineHeight:1.2}}>Pepsi Armenia</div><div style={{fontSize:9,color:"rgba(255,255,255,.45)",marginTop:2}}>Order Management</div></div>}
        </div>
        <div style={{flex:1,padding:"10px 6px",overflow:"auto"}}>
          {NAV_ITEMS.map(({id,Icon,label})=>{
            const active=page===id;
            return (
              <div key={id} onClick={()=>setPage(id)} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:10,cursor:"pointer",marginBottom:3,background:active?"rgba(255,255,255,.15)":"transparent",transition:"all .15s"}}
                onMouseEnter={e=>{if(!active)e.currentTarget.style.background="rgba(255,255,255,.08)";}}
                onMouseLeave={e=>{if(!active)e.currentTarget.style.background="transparent";}}>
                <Icon size={17} color={active?"white":"rgba(255,255,255,.5)"}/>
                {!collapsed&&<span style={{fontSize:13,fontWeight:active?700:500,color:active?"white":"rgba(255,255,255,.6)",whiteSpace:"nowrap"}}>{label}</span>}
              </div>
            );
          })}
        </div>
        <div style={{padding:"10px 6px",borderTop:"1px solid rgba(255,255,255,.1)"}}>
          <div onClick={onLogout} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:10,cursor:"pointer",marginBottom:3,transition:"all .15s"}}
            onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,.08)"}
            onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <LogOut size={16} color="rgba(255,255,255,.5)"/>
            {!collapsed&&<span style={{fontSize:13,color:"rgba(255,255,255,.55)",whiteSpace:"nowrap"}}>Logout</span>}
          </div>
          {!collapsed&&(
            <div style={{marginTop:10,padding:"11px 12px",background:"rgba(255,255,255,.08)",borderRadius:10}}>
              <div style={{fontSize:11,fontWeight:700,color:"white",overflow:"hidden",textOverflow:"ellipsis"}}>{userEmail}</div>
              <div style={{display:"flex",alignItems:"center",gap:4,marginTop:3}}>
                <Shield size={10} color={C.amber}/>
                <span style={{fontSize:10,color:C.amber,fontWeight:800}}>OFFICE</span>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",position:"relative"}}>
        {/* Header */}
        <div style={{background:"rgba(255,255,255,.78)",backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",borderBottom:"1px solid rgba(255,255,255,.6)",padding:"0 22px",height:62,display:"flex",alignItems:"center",gap:14,flexShrink:0,zIndex:5}}>
          <button onClick={()=>setCol(p=>!p)} style={{background:"transparent",border:"none",cursor:"pointer",padding:4,display:"flex",borderRadius:6}}>
            <Menu size={19} color={C.g500}/>
          </button>
          <div style={{flex:1,fontSize:18,fontWeight:800,color:C.g900}}>{titles[page]}</div>
          <div style={{fontSize:12,color:C.g400,textAlign:"right"}}>
            <div style={{fontWeight:600}}>{new Date().toLocaleDateString("en-US",{weekday:"short"})}</div>
            <div>{new Date().toLocaleDateString("hy-AM")}</div>
          </div>
          {/* Notifications */}
          <div style={{position:"relative"}}>
            <button onClick={()=>setNO(p=>!p)} style={{background:notifOpen?C.blueLight:"transparent",border:"none",borderRadius:10,padding:8,cursor:"pointer",position:"relative",display:"flex"}}>
              <Bell size={19} color={notifOpen?C.blue:C.g500}/>
              {notifList.length>0&&<span style={{position:"absolute",top:4,right:4,width:16,height:16,borderRadius:"50%",background:C.red2,color:"white",fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>{notifList.length}</span>}
            </button>
            {notifOpen&&(
              <div style={{position:"absolute",top:"calc(100% + 8px)",right:0,width:310,background:"white",borderRadius:14,boxShadow:"0 8px 32px rgba(0,0,0,.14)",border:`1px solid ${C.g100}`,zIndex:100,overflow:"hidden"}}>
                <div style={{padding:"12px 16px",borderBottom:`1px solid ${C.g100}`,fontWeight:700,color:C.g900,fontSize:14}}>Уведомления</div>
                {notifList.map(n=>(
                  <div key={n.id} style={{padding:"11px 16px",borderBottom:`1px solid ${C.g50}`,display:"flex",gap:10,alignItems:"flex-start"}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:C.blue,marginTop:4,flexShrink:0}}/>
                    <div>
                      <div style={{fontSize:13,color:C.g900,fontWeight:600}}>{n.text}</div>
                      <div style={{fontSize:11,color:C.g400,marginTop:2}}>{n.time}</div>
                    </div>
                  </div>
                ))}
                {!notifList.length&&<div style={{padding:16,color:C.g400,fontSize:13}}>Пока пусто</div>}
              </div>
            )}
          </div>
          {/* Profile */}
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"6px 12px",borderRadius:10,background:C.g50}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:`linear-gradient(135deg,${C.blue},${C.blueDark})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:11}}>{(userEmail||"?").slice(0,2).toUpperCase()}</div>
            <div>
              <div style={{fontSize:12,fontWeight:700,color:C.g900,maxWidth:120,overflow:"hidden",textOverflow:"ellipsis"}}>{userEmail}</div>
              <div style={{fontSize:10,color:C.amber,fontWeight:800}}>OFFICE</div>
            </div>
          </div>
        </div>
        <div style={{flex:1,overflow:"auto",padding:22}}>
          {page==="overview" &&<OverviewPage requests={requests}/>}
          {page==="requests" &&<RequestsPage requests={requests}/>}
          {page==="reports"  &&<ReportsPage  requests={requests} agents={agents}/>}
          {page==="users"    &&<UsersPage    agents={agents} admins={admins}/>}
          {page==="settings" &&<SettingsPage/>}
        </div>
      </div>
    </div>
  );
};

// ── Root: this whole file IS the Management Dashboard link ─────────────────
export default function App() {
  const [user, setUser]         = useState(() => currentUser());
  const [requests, setRequests] = useState([]);
  const [agents, setAgents]     = useState([]);
  const [admins, setAdmins]     = useState([]);
  const [notifs, setNotifs]     = useState([]);

  // Когда вошли — грузим данные с backend и подписываемся на real-time (Socket.IO).
  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadReq    = async () => { const d = await listRequests();     if (active) setRequests(d); };
    const loadAgents = async () => { const d = await listAgents();       if (active) setAgents(d); };
    const loadAdmins = async () => { const d = await listAdmins();       if (active) setAdmins(d); };
    const loadNotifs = async () => { const d = await listNotifications(); if (active) setNotifs(d); };
    loadReq(); loadAgents(); loadAdmins(); loadNotifs();
    const onChange = () => { loadReq(); loadAgents(); loadNotifs(); };
    const unsub = subscribe(onChange, loadNotifs);
    return () => { active = false; unsub && unsub(); };
  }, [user]);

  const handleLogout = () => { logout(); setUser(null); };

  if (!user) return (<>{DEMO && <DemoBanner/>}<LoginPage onLogin={setUser}/></>);

  return (
    <>
      {DEMO && <DemoBanner/>}
      <Dashboard
        requests={requests}
        agents={agents}
        admins={admins}
        notifs={notifs}
        userEmail={user.email}
        onLogout={handleLogout}
      />
    </>
  );
}
