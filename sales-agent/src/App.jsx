import { useState, useEffect } from "react";
import { Plus, X, ChevronLeft, Search } from "lucide-react";
import { checkAgent, listMyRequests, createRequest, subscribe, DEMO } from "./api";

// ── Design tokens ────────────────────────────────────────────────────────────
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

// ── Shared primitives ────────────────────────────────────────────────────────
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
  <div style={{position:"fixed",bottom:14,left:"50%",transform:"translateX(-50%)",zIndex:9999,background:"rgba(17,24,39,.92)",color:"white",padding:"9px 16px",borderRadius:999,fontSize:12,fontWeight:600,boxShadow:"0 6px 20px rgba(0,0,0,.25)",display:"flex",alignItems:"center",gap:8,maxWidth:"92vw",textAlign:"center"}}>
    <span>🟡 ДЕМО-режим — данные не сохраняются. Войди по коду <b>X1</b>. Для реальной работы подключи базу (ИНСТРУКЦИЯ.md).</span>
  </div>
);
const AgentGate = ({onEnter}) => {
  const [code,setCode] = useState("");
  const [err,setErr]   = useState("");
  const [busy,setBusy] = useState(false);
  const go = async () => {
    const c = code.trim().toUpperCase();
    if(!c){ setErr("Մուտքագրեք ձեր կոդը"); return; }
    setErr(""); setBusy(true);
    const data = await checkAgent(c);
    setBusy(false);
    if(!data){ setErr("Այդ կոդը գոյություն չունի"); return; }
    if(data.status!=="active"){ setErr("Այս կոդն անջատված է"); return; }
    localStorage.setItem("agent_code", c);
    onEnter(c);
  };
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:20,position:"relative"}}>
      <Bg/>
      <div style={{width:"100%",maxWidth:380,display:"flex",flexDirection:"column",alignItems:"center",gap:18}}>
        <PepsiGlobe size={56}/>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:22,fontWeight:800,color:C.blueDark}}>Pepsi Armenia</div>
          <div style={{fontSize:12,color:C.g400,marginTop:2}}>Order Change Management System</div>
        </div>
        <Card style={{width:"100%",padding:26}}>
          <label style={lbl}>Ձեր գործակալի կոդը</label>
          <input
            value={code}
            onChange={e=>setCode(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&go()}
            placeholder="X1"
            autoFocus
            style={{...inp({textAlign:"center",fontSize:22,fontWeight:700,letterSpacing:"0.1em"}),borderColor:err?C.red2:C.g200}}
          />
          {err&&<div style={{fontSize:12,color:C.red2,marginTop:8,textAlign:"center"}}>{err}</div>}
          <button onClick={go} disabled={busy} style={{width:"100%",marginTop:16,padding:14,borderRadius:12,background:busy?C.g300:`linear-gradient(135deg,${C.blue},${C.blueDark})`,color:"white",fontWeight:700,fontSize:16,border:"none",cursor:busy?"default":"pointer"}}>
            {busy?"⏳":"Մուտք"}
          </button>
          <div style={{fontSize:11,color:C.g400,marginTop:12,textAlign:"center"}}>Կոդը կհիշվի այս հեռախոսում</div>
        </Card>
      </div>
    </div>
  );
};

// ── Agent Home ───────────────────────────────────────────────────────────────
const AgentHome = ({agentCode, onNew, onHistory, onLogout}) => {
  const now = new Date();
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20,position:"relative"}}>
      <Bg/>
      <div style={{width:"100%",maxWidth:440,display:"flex",flexDirection:"column",alignItems:"center",gap:18}}>
        <PepsiGlobe size={56}/>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:22,fontWeight:800,color:C.blueDark}}>Pepsi Armenia</div>
          <div style={{fontSize:12,color:C.g400,marginTop:2}}>Order Change Management System</div>
        </div>
        <Card style={{width:"100%",padding:"18px 22px"}}>
          <div style={{fontSize:11,color:C.g400,textTransform:"uppercase",fontWeight:700,letterSpacing:"0.06em"}}>Sales Agent</div>
          <div style={{fontSize:30,fontWeight:800,color:C.blue,marginTop:2}}>{agentCode}</div>
          <div style={{fontSize:13,color:C.g500,marginTop:2}}>{now.toLocaleDateString("hy-AM",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
          <div style={{fontSize:30,fontWeight:300,color:C.g700,letterSpacing:"0.05em",marginTop:4}}>{now.toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"})}</div>
        </Card>
        <button onClick={onNew} style={{width:"100%",padding:20,borderRadius:16,background:`linear-gradient(135deg,${C.blue},${C.blueDark})`,color:"white",fontWeight:700,fontSize:20,border:"none",cursor:"pointer",boxShadow:"0 8px 24px rgba(0,91,188,.35)",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
          <Plus size={22}/> Նոր հայտ
        </button>
        <button onClick={onHistory} style={{width:"100%",padding:13,borderRadius:12,background:"rgba(255,255,255,.85)",color:C.blue,fontWeight:600,fontSize:15,border:`1.5px solid ${C.blue}`,cursor:"pointer"}}>
          📋 Իմ հայտերը
        </button>
        <button onClick={onLogout} style={{background:"none",border:"none",color:C.g400,fontSize:12,cursor:"pointer",marginTop:2}}>
          Փոխել կոդը
        </button>
      </div>
    </div>
  );
};

// ── Agent Form (Նոր հայտ) ──────────────────────────────────────────────────
const AgentForm = ({agentCode, onBack}) => {
  const [f, setF] = useState({smartcode:"",change_type:"",bd_date:"",other_type:"",order_value:"",products:[{id:1,name:"",qty:""}],reason:""});
  const [err, setErr] = useState({});
  const [step, setStep] = useState("form");
  const set = (k,v) => setF(p=>({...p,[k]:v}));
  const addP = () => setF(p=>({...p,products:[...p.products,{id:Date.now(),name:"",qty:""}]}));
  const rmP  = id => setF(p=>({...p,products:p.products.filter(x=>x.id!==id)}));
  const setP = (id,k,v) => setF(p=>({...p,products:p.products.map(x=>x.id===id?{...x,[k]:v}:x)}));
  const validate = () => {
    const e = {};
    if(!f.smartcode.trim()) e.smartcode="Պարտադիր է";
    if(!f.change_type) e.change_type="Ընտրեք փոփոխության տեսակը";
    if(f.change_type==="backdated_order_change"&&!f.bd_date) e.bd_date="Ընտրեք ամսաթիվը";
    if(f.change_type==="other"&&!f.other_type.trim()) e.other_type="Նշեք փոփոխության տեսակը";
    if(!f.products.some(p=>p.name.trim()&&p.qty)) e.products="Ավելացրեք առնվազն մեկ ապրանք";
    if(f.reason.trim().length<10) e.reason="Նվազագույնը 10 նշան";
    setErr(e); return !Object.keys(e).length;
  };

  // Отправляем заявку на backend (POST /api/requests). Сервер проверит данные,
  // сохранит в PostgreSQL и уведомит дашборд.
  const submit = async () => {
    if(!validate()) return;
    setStep("loading");
    const res = await createRequest({
      agent: agentCode,
      smartcode: f.smartcode.trim(),
      change_type: f.change_type,
      bd_date: f.bd_date || null,
      other_type: f.other_type || null,
      order_value: f.order_value || null,
      products: f.products.filter(x=>x.name.trim()&&x.qty).map(x=>({name:x.name,qty:parseInt(x.qty)})),
      reason: f.reason,
    });
    if(!res.ok){
      setStep("form");
      alert("Չհաջողվեց ուղարկել հայտը։ Ստուգեք ինտերնետը և փորձեք կրկին։");
      return;
    }
    setStep("done");
  };

  if(step==="done") return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:20,position:"relative"}}>
      <Bg/>
      <Card style={{width:"100%",maxWidth:380,padding:48,textAlign:"center"}}>
        <div style={{fontSize:64,marginBottom:16}}>✅</div>
        <div style={{fontSize:20,fontWeight:800,color:C.g900,marginBottom:8}}>Հայտը հաջողությամբ ուղարկվել է։</div>
        <div style={{fontSize:13,color:C.g400,marginBottom:28}}>New request created successfully</div>
        <button onClick={()=>{setF({smartcode:"",change_type:"",bd_date:"",other_type:"",order_value:"",products:[{id:1,name:"",qty:""}],reason:""});setStep("form");}} style={{width:"100%",padding:14,borderRadius:10,background:`linear-gradient(135deg,${C.blue},${C.blueDark})`,color:"white",fontWeight:700,fontSize:15,border:"none",cursor:"pointer",marginBottom:10}}>
          + Ստեղծել նոր հայտ
        </button>
        <button onClick={onBack} style={{width:"100%",padding:12,borderRadius:10,background:"transparent",color:C.g500,fontWeight:500,fontSize:14,border:`1px solid ${C.g200}`,cursor:"pointer"}}>
          ← Վերադառնալ
        </button>
      </Card>
    </div>
  );

  const E = ({k}) => err[k]?<div style={{fontSize:11,color:C.red2,marginTop:3}}>{err[k]}</div>:null;
  const iStyle = has => ({...inp(),borderColor:has?C.red2:C.g200});

  return (
    <div style={{minHeight:"100vh",padding:20,position:"relative",overflowY:"auto"}}>
      <Bg/>
      <div style={{maxWidth:560,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:22,paddingTop:8}}>
          <button onClick={onBack} style={{background:"rgba(255,255,255,.8)",border:`1px solid ${C.g200}`,borderRadius:10,padding:8,cursor:"pointer",display:"flex"}}><ChevronLeft size={18} color={C.g700}/></button>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:C.g900}}>Նոր Հայտ</div>
            <div style={{fontSize:12,color:C.g400}}>{agentCode} · {new Date().toLocaleDateString("hy-AM")}</div>
          </div>
        </div>
        <Card style={{padding:24,display:"flex",flexDirection:"column",gap:18}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <div><label style={lbl}>Գործակալի կոդ</label><input disabled value={agentCode} style={inp({background:C.g50,color:C.g500})}/></div>
            <div><label style={lbl}>Ամսաթիվ</label><input disabled value={new Date().toLocaleDateString("hy-AM")} style={inp({background:C.g50,color:C.g500})}/></div>
          </div>
          <div>
            <label style={lbl}>Գնորդի Կոդ (Smartcode) *</label>
            <input value={f.smartcode} onChange={e=>set("smartcode",e.target.value)} placeholder="SM001234" style={iStyle(err.smartcode)}/>
            <E k="smartcode"/>
          </div>
          <div>
            <label style={lbl}>Փոփոխության տեսակ *</label>
            <select value={f.change_type} onChange={e=>set("change_type",e.target.value)} style={iStyle(err.change_type)}>
              <option value="">— Ընտրեք —</option>
              {Object.entries(CT).map(([k,v])=><option key={k} value={k}>{v}</option>)}
            </select>
            <E k="change_type"/>
          </div>
          {f.change_type==="backdated_order_change"&&(
            <div>
              <label style={lbl}>Պատվերի ամսաթիվ *</label>
              <input type="date" value={f.bd_date} onChange={e=>set("bd_date",e.target.value)} max={new Date().toISOString().split("T")[0]} style={iStyle(err.bd_date)}/>
              <E k="bd_date"/>
            </div>
          )}
          {f.change_type==="other"&&(
            <div>
              <label style={lbl}>Նշեք փոփոխության տեսակը *</label>
              <input value={f.other_type} onChange={e=>set("other_type",e.target.value)} placeholder="Նկարագրեք" style={iStyle(err.other_type)}/>
              <E k="other_type"/>
            </div>
          )}
          <div>
            <label style={lbl}>Պատվերի արժեք</label>
            <input value={f.order_value} onChange={e=>set("order_value",e.target.value)} placeholder="150,000 AMD" style={inp()}/>
          </div>
          <div>
            <label style={lbl}>Ապրանքի անուն և քանակ *</label>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {f.products.map((p,i)=>(
                <div key={p.id} style={{display:"grid",gridTemplateColumns:"1fr 80px 32px",gap:8,alignItems:"center"}}>
                  <input value={p.name} onChange={e=>setP(p.id,"name",e.target.value)} placeholder={`Ապրանք ${i+1}`} style={inp()}/>
                  <input value={p.qty} onChange={e=>setP(p.id,"qty",e.target.value)} placeholder="Քանակ" type="number" min="1" style={inp({textAlign:"center"})}/>
                  {f.products.length>1
                    ?<button onClick={()=>rmP(p.id)} style={{background:"none",border:"none",cursor:"pointer",color:C.red2,display:"flex",alignItems:"center",justifyContent:"center"}}><X size={16}/></button>
                    :<div/>}
                </div>
              ))}
            </div>
            <button onClick={addP} style={{marginTop:8,background:"none",border:`1.5px dashed ${C.blue}`,borderRadius:10,color:C.blue,fontWeight:600,fontSize:13,padding:10,cursor:"pointer",width:"100%",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
              <Plus size={13}/> Ավելացնել ապրանք
            </button>
            <E k="products"/>
          </div>
          <div>
            <label style={lbl}>Պատճառ *</label>
            <textarea value={f.reason} onChange={e=>set("reason",e.target.value)} placeholder="Նկարագրեք պատճառը (նվազագույնը 10 նշան)" rows={4} style={{...inp(),resize:"vertical",fontFamily:"inherit",borderColor:err.reason?C.red2:C.g200}}/>
            <div style={{display:"flex",justifyContent:"space-between"}}>
              <E k="reason"/>
              <span style={{fontSize:11,color:C.g400,marginTop:3,marginLeft:"auto"}}>{f.reason.length}/2000</span>
            </div>
          </div>
          <div style={{display:"flex",gap:12,marginTop:6}}>
            <button onClick={onBack} aria-label="Չեղարկել" title="Չեղարկել" style={{flex:1,padding:16,borderRadius:14,background:C.redBg,border:`1.5px solid ${C.g200}`,cursor:"pointer",fontSize:26,display:"flex",alignItems:"center",justifyContent:"center",lineHeight:1}}>
              ❌
            </button>
            <button onClick={submit} disabled={step==="loading"} aria-label="Ուղարկել" title="Ուղարկել" style={{flex:2,padding:16,borderRadius:14,background:step==="loading"?C.g300:`linear-gradient(135deg,${C.blue},${C.blueDark})`,border:"none",cursor:step==="loading"?"default":"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,lineHeight:1}}>
              {step==="loading"?"⏳":"✅"}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};

// ── Agent History (Իմ հայտերը) ─────────────────────────────────────────────
const AgentHistory = ({agentCode, onBack, requests, loading}) => {
  const [q,setQ] = useState("");
  const mine = requests.filter(r=>!q||r.request_id?.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{minHeight:"100vh",padding:20,position:"relative"}}>
      <Bg/>
      <div style={{maxWidth:540,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:22,paddingTop:8}}>
          <button onClick={onBack} style={{background:"rgba(255,255,255,.8)",border:`1px solid ${C.g200}`,borderRadius:10,padding:8,cursor:"pointer",display:"flex"}}><ChevronLeft size={18} color={C.g700}/></button>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:C.g900}}>Իմ հայտերը</div>
            <div style={{fontSize:12,color:C.g400}}>{agentCode} · {mine.length} requests</div>
          </div>
        </div>
        <div style={{position:"relative",marginBottom:14}}>
          <Search size={14} color={C.g400} style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)"}}/>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search REQ ID…" style={inp({paddingLeft:38,background:"rgba(255,255,255,.8)"})}/>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {loading&&<Card style={{padding:40,textAlign:"center",color:C.g400}}>⏳ Բեռնում…</Card>}
          {!loading&&mine.length===0&&<Card style={{padding:48,textAlign:"center"}}><div style={{fontSize:38,marginBottom:10}}>📭</div><div style={{color:C.g400,fontWeight:500}}>No requests yet</div></Card>}
          {mine.map(r=>(
            <Card key={r.id} style={{padding:"14px 18px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                <div>
                  <div style={{fontWeight:700,color:C.g900,fontSize:14}}>{r.request_id}</div>
                  <div style={{fontSize:11,color:C.g400,marginTop:2}}>{r.date} · {r.time}</div>
                </div>
                <Badge status={r.status}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,fontSize:12,color:C.g500}}>
                <span>📦 {r.smartcode}</span>
                <span>🔄 {CT[r.change_type]}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Root: this whole file IS the Sales Agent link ──────────────────────────
export default function App() {
  const [agentCode, setAgentCode] = useState(() => localStorage.getItem("agent_code") || "");
  const [page, setPage] = useState("home");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Грузим заявки этого агента с backend и подписываемся на real-time обновления.
  useEffect(() => {
    if (!agentCode) return;
    let active = true;
    const load = async () => {
      const data = await listMyRequests(agentCode);
      if (active) { setRequests(data); setLoading(false); }
    };
    load();
    const unsub = subscribe(load);
    return () => { active = false; unsub && unsub(); };
  }, [agentCode]);

  const logout = () => { localStorage.removeItem("agent_code"); setAgentCode(""); setPage("home"); };

  let screen;
  if (!agentCode) screen = <AgentGate onEnter={(c)=>{setLoading(true);setAgentCode(c);}}/>;
  else if (page === "form")    screen = <AgentForm    agentCode={agentCode} onBack={()=>setPage("home")}/>;
  else if (page === "history") screen = <AgentHistory agentCode={agentCode} onBack={()=>setPage("home")} requests={requests} loading={loading}/>;
  else screen = <AgentHome agentCode={agentCode} onNew={()=>setPage("form")} onHistory={()=>setPage("history")} onLogout={logout}/>;

  return (<>{DEMO && <DemoBanner/>}{screen}</>);
}
