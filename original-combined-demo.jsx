import { useState, useEffect } from "react";
import { Bell, Home, FileText, BarChart2, Users, Settings, LogOut, Search, Plus, X, Clock, Shield, Activity, Menu, ChevronLeft, Download, CheckCircle, MessageSquare, Archive } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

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

const INIT_REQUESTS = [
  { id:"1", request_id:"REQ-000001", date:"23/06/2026", time:"09:15", agent:"X1", smartcode:"SM001234", change_type:"quantity_change",        order_value:"150,000 AMD", products:[{name:"Water",qty:24},{name:"Pepsi",qty:12}], reason:"Հաճ. ուզ. ավ. ջրի քանակ, պ. Pepsi-ն",   status:"new",         last_updated:"23/06 09:15", comments:[],                                                                   timeline:[{a:"Ստեղծ.",b:"X1",t:"09:15"}] },
  { id:"2", request_id:"REQ-000002", date:"23/06/2026", time:"10:23", agent:"X2", smartcode:"SM005678", change_type:"order_removal",          order_value:"85,000 AMD",  products:[{name:"Mirinda",qty:6}],                      reason:"Հաճ. չ. պ.",                              status:"in_progress", last_updated:"23/06 11:00", comments:[{id:"c1",text:"Warehouse informed",author:"Admin",at:"11:00"}],   timeline:[{a:"Ստեղծ.",b:"X2",t:"10:23"},{a:"→ Ընթ.",b:"Admin",t:"11:00"}] },
  { id:"3", request_id:"REQ-000003", date:"22/06/2026", time:"14:10", agent:"X1", smartcode:"SM009012", change_type:"backdated_order_change", order_value:"200,000 AMD", products:[{name:"Pepsi",qty:48},{name:"7UP",qty:24}],    reason:"Պ. ուղ. սխ. ամ.",                          status:"completed",   last_updated:"22/06 16:00", comments:[{id:"c2",text:"Finance approved.",author:"Owner",at:"16:00"}],    timeline:[{a:"Ստեղծ.",b:"X1",t:"14:10"},{a:"→ Ավ.",b:"Owner",t:"16:00"}] },
  { id:"4", request_id:"REQ-000004", date:"22/06/2026", time:"11:30", agent:"X3", smartcode:"SM003456", change_type:"customer_info_change",   order_value:"",            products:[],                                            reason:"Հաճ. հ. փ.",                               status:"rejected",    last_updated:"22/06 13:00", comments:[{id:"c3",text:"Insufficient info.",author:"Admin",at:"13:00"}],    timeline:[{a:"Ստեղծ.",b:"X3",t:"11:30"},{a:"→ Մ.",b:"Admin",t:"13:00"}] },
  { id:"5", request_id:"REQ-000005", date:"21/06/2026", time:"08:45", agent:"X2", smartcode:"SM007890", change_type:"other",                  order_value:"50,000 AMD",  products:[{name:"Aqua",qty:36}],                        reason:"Ոչ ստ. ժ. ա.",                             status:"cancelled",   last_updated:"21/06 12:00", comments:[],                                                                   timeline:[{a:"Ստեղծ.",b:"X2",t:"08:45"}] },
];

const AGENTS = [
  { code:"X1", name:"Aram Sargsyan",       region:"Yerevan",  phone:"+37491111111", status:"active",   requests:28 },
  { code:"X2", name:"Lusine Karapetyan",   region:"Gyumri",   phone:"+37493222222", status:"active",   requests:19 },
  { code:"X3", name:"Vardan Hovhannisyan", region:"Vanadzor", phone:"+37494333333", status:"inactive", requests:10 },
];
const ADMINS = [
  { id:"1", email:"owner@pepsi.am", role:"owner",  name:"Armen Petrosyan" },
  { id:"2", email:"admin@pepsi.am", role:"admin",  name:"Narek Hakobyan"  },
  { id:"3", email:"view@pepsi.am",  role:"viewer", name:"Ani Grigoryan"   },
];
const INIT_NOTIFS = [
  { id:"1", text:"REQ-000001 — New from X1",         time:"09:15",  read:false },
  { id:"2", text:"REQ-000002 — Status: In Progress", time:"11:00",  read:false },
  { id:"3", text:"REQ-000003 — Marked Complete",     time:"Jun 22", read:true  },
];
const WEEKLY  = [{d:"Երկ",r:8,c:5},{d:"Երե",r:12,c:9},{d:"Չոր",r:6,c:4},{d:"Հնգ",r:15,c:11},{d:"Ուր",r:10,c:7},{d:"Շաբ",r:4,c:3},{d:"Կիր",r:2,c:2}];
const PIE_D   = [{name:"Նոր",v:30,color:C.blue},{name:"Ընթ.",v:25,color:C.amber},{name:"Ավ.",v:35,color:C.green},{name:"Մ.",v:7,color:C.red2},{name:"Չ.",v:3,color:C.g500}];
const MONTHLY = [{m:"Հնվ",v:45},{m:"Փտ",v:62},{m:"Մրտ",v:78},{m:"Ապ",v:55},{m:"Մայ",v:91},{m:"Հու",v:57}];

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

// ── Login ──────────────────────────────────────────────────────────────────────
const LoginPage = ({onLogin}) => {
  const [loading, setLoading] = useState(false);
  const go = () => { setLoading(true); setTimeout(()=>{ setLoading(false); onLogin(); }, 900); };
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
          <span style={{fontSize:12,color:C.blue,fontWeight:700}}>Owner Access — All Permissions Granted</span>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div><label style={lbl}>Email</label><input defaultValue="owner@pepsi.am" style={inp()}/></div>
          <div><label style={lbl}>Password</label><input type="password" defaultValue="••••••••" style={inp()}/></div>
          <button onClick={go} disabled={loading} style={{padding:14,borderRadius:10,background:loading?C.g300:`linear-gradient(135deg,${C.blue},${C.blueDark})`,color:"white",fontWeight:700,fontSize:15,border:"none",cursor:loading?"default":"pointer",boxShadow:loading?"none":"0 4px 14px rgba(0,91,188,.3)",marginTop:4,transition:"all .2s"}}>
            {loading?"🔄 Logging in…":"🔐 Login as Owner"}
          </button>
        </div>
      </Card>
    </div>
  );
};

// ── Agent Home ─────────────────────────────────────────────────────────────────
const AgentHome = ({onNew, onHistory}) => {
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
          <div style={{fontSize:30,fontWeight:800,color:C.blue,marginTop:2}}>X1</div>
          <div style={{fontSize:13,color:C.g500,marginTop:2}}>{now.toLocaleDateString("hy-AM",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
          <div style={{fontSize:30,fontWeight:300,color:C.g700,letterSpacing:"0.05em",marginTop:4}}>{now.toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"})}</div>
        </Card>
        <button onClick={onNew} style={{width:"100%",padding:20,borderRadius:16,background:`linear-gradient(135deg,${C.blue},${C.blueDark})`,color:"white",fontWeight:700,fontSize:20,border:"none",cursor:"pointer",boxShadow:"0 8px 24px rgba(0,91,188,.35)",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
          <Plus size={22}/> Նոր հայտ
        </button>
        <button onClick={onHistory} style={{width:"100%",padding:13,borderRadius:12,background:"rgba(255,255,255,.85)",color:C.blue,fontWeight:600,fontSize:15,border:`1.5px solid ${C.blue}`,cursor:"pointer"}}>
          📋 Իմ հայտերը
        </button>
      </div>
    </div>
  );
};

// ── Agent Form ─────────────────────────────────────────────────────────────────
const AgentForm = ({onBack, requests, setRequests}) => {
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
  const submit = () => {
    if(!validate()) return;
    setStep("loading");
    setTimeout(()=>{
      const nid = `REQ-${String(requests.length+1).padStart(6,"0")}`;
      setRequests(p=>[{id:String(p.length+1),request_id:nid,date:"23/06/2026",time:new Date().toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"}),agent:"X1",smartcode:f.smartcode,change_type:f.change_type,order_value:f.order_value,products:f.products.filter(x=>x.name.trim()&&x.qty).map(x=>({name:x.name,qty:parseInt(x.qty)})),reason:f.reason,status:"new",last_updated:"Just now",comments:[],timeline:[{a:"Ստեղծ.",b:"X1",t:new Date().toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"})}]},...p]);
      setStep("done");
    },1400);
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
            <div style={{fontSize:12,color:C.g400}}>X1 · {new Date().toLocaleDateString("hy-AM")}</div>
          </div>
        </div>
        <Card style={{padding:24,display:"flex",flexDirection:"column",gap:18}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <div><label style={lbl}>Գործակալի կոդ</label><input disabled value="X1" style={inp({background:C.g50,color:C.g500})}/></div>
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

// ── Agent History ──────────────────────────────────────────────────────────────
const AgentHistory = ({onBack, requests}) => {
  const [q,setQ] = useState("");
  const mine = requests.filter(r=>r.agent==="X1"&&(!q||r.request_id.toLowerCase().includes(q.toLowerCase())));
  return (
    <div style={{minHeight:"100vh",padding:20,position:"relative"}}>
      <Bg/>
      <div style={{maxWidth:540,margin:"0 auto"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:22,paddingTop:8}}>
          <button onClick={onBack} style={{background:"rgba(255,255,255,.8)",border:`1px solid ${C.g200}`,borderRadius:10,padding:8,cursor:"pointer",display:"flex"}}><ChevronLeft size={18} color={C.g700}/></button>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:C.g900}}>Իմ հայտերը</div>
            <div style={{fontSize:12,color:C.g400}}>X1 · {mine.length} requests</div>
          </div>
        </div>
        <div style={{position:"relative",marginBottom:14}}>
          <Search size={14} color={C.g400} style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)"}}/>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search REQ ID…" style={inp({paddingLeft:38,background:"rgba(255,255,255,.8)"})}/>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {mine.length===0&&<Card style={{padding:48,textAlign:"center"}}><div style={{fontSize:38,marginBottom:10}}>📭</div><div style={{color:C.g400,fontWeight:500}}>No requests yet</div></Card>}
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
  const today     = requests.filter(r=>r.date==="23/06/2026");
  const pending   = requests.filter(r=>r.status==="new");
  const completed = requests.filter(r=>r.status==="completed");
  const inProg    = requests.filter(r=>r.status==="in_progress");
  return (
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
        <StatCard icon={<FileText size={20} color={C.blue}/>}    label="Today's Requests" value={today.length}     sub="↑ 2 from yesterday"   color={C.green} bg={C.blueLight}/>
        <StatCard icon={<Clock size={20} color={C.amber}/>}      label="Pending"          value={pending.length}   sub="Needs attention"      color={C.amber} bg={C.amberBg}/>
        <StatCard icon={<CheckCircle size={20} color={C.green}/>}label="Completed"        value={completed.length} sub="58% completion rate"  color={C.green} bg={C.greenBg}/>
        <StatCard icon={<Activity size={20} color={C.blue}/>}    label="In Progress"      value={inProg.length}    sub="Active now"           color={C.blue}  bg={C.blueLight}/>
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
              <Pie data={PIE_D} dataKey="v" cx="50%" cy="50%" outerRadius={76} innerRadius={42}>
                {PIE_D.map((e,i)=><Cell key={i} fill={e.color}/>)}
              </Pie>
              <Tooltip/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>
            {PIE_D.map(e=>(
              <span key={e.name} style={{fontSize:10,display:"flex",alignItems:"center",gap:4,color:C.g500}}>
                <span style={{width:8,height:8,borderRadius:"50%",background:e.color,display:"inline-block"}}/>
                {e.name} {e.v}%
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
          </tbody>
        </table>
      </Card>
    </div>
  );
};

// ── Dashboard Requests ─────────────────────────────────────────────────────────
const RequestsPage = ({requests, setRequests}) => {
  const [selId, setSelId] = useState(null);
  const [q, setQ] = useState("");
  const [fst, setFst] = useState("all");
  const [comment, setComment] = useState("");
  const sel = requests.find(r=>r.id===selId);
  const rows = requests.filter(r=>{
    const ms = !q || [r.request_id,r.agent,r.smartcode].some(s=>s.toLowerCase().includes(q.toLowerCase()));
    const mf = fst==="all" || r.status===fst;
    return ms&&mf;
  });
  const changeStatus = (id,status) => setRequests(p=>p.map(r=>r.id===id?{...r,status,last_updated:"Just now",timeline:[...r.timeline,{a:`→ ${STATUS[status]?.label}`,b:"Owner",t:new Date().toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"})}]}:r));
  const addComment = id => {
    if(!comment.trim()) return;
    const c={id:Date.now(),text:comment,author:"Owner",at:new Date().toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"})};
    setRequests(p=>p.map(r=>r.id===id?{...r,comments:[...r.comments,c]}:r));
    setComment("");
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
          <button style={{padding:"9px 14px",borderRadius:10,background:C.blue,color:"white",fontWeight:600,fontSize:13,border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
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
            <div style={{fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:8}}>Change Status (Owner)</div>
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
              {(requests.find(r=>r.id===sel.id)?.timeline||[]).map((t,i)=>(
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
              {(requests.find(r=>r.id===sel.id)?.comments||[]).map(c=>(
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
const ReportsPage = () => (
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
            <Pie data={PIE_D} dataKey="v" cx="50%" cy="50%" outerRadius={90} innerRadius={52}>
              {PIE_D.map((e,i)=><Cell key={i} fill={e.color}/>)}
            </Pie>
            <Tooltip/>
          </PieChart>
        </ResponsiveContainer>
        <div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center",marginTop:8}}>
          {PIE_D.map(e=><span key={e.name} style={{fontSize:11,display:"flex",alignItems:"center",gap:4,color:C.g500}}><span style={{width:8,height:8,borderRadius:"50%",background:e.color,display:"inline-block"}}/>{e.name} {e.v}%</span>)}
        </div>
      </Card>
    </div>
    <Card style={{padding:24}}>
      <div style={{fontWeight:700,fontSize:15,color:C.g900,marginBottom:18}}>Top Sales Agents</div>
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        {AGENTS.map((a,i)=>(
          <div key={a.code} style={{display:"flex",alignItems:"center",gap:14}}>
            <div style={{width:28,height:28,borderRadius:"50%",background:i===0?C.blue:i===1?C.amber:C.g200,display:"flex",alignItems:"center",justifyContent:"center",color:i<2?"white":C.g500,fontWeight:700,fontSize:12,flexShrink:0}}>{i+1}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:600,color:C.g900,marginBottom:4}}>{a.name} <span style={{color:C.g400,fontWeight:400}}>({a.code})</span></div>
              <div style={{height:6,borderRadius:3,background:C.g100,overflow:"hidden"}}>
                <div style={{height:"100%",background:i===0?C.blue:i===1?C.amber:C.g300,borderRadius:3,width:`${(a.requests/28)*100}%`,transition:"width .5s"}}/>
              </div>
            </div>
            <div style={{fontSize:20,fontWeight:800,color:C.g700,minWidth:28,textAlign:"right"}}>{a.requests}</div>
          </div>
        ))}
      </div>
    </Card>
  </div>
);

// ── Dashboard Users ────────────────────────────────────────────────────────────
const UsersPage = () => (
  <div style={{display:"flex",flexDirection:"column",gap:22}}>
    <Card style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div style={{fontWeight:700,fontSize:15,color:C.g900}}>Admin Users</div>
        <button style={{padding:"8px 14px",borderRadius:8,background:C.blue,color:"white",fontWeight:600,fontSize:13,border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:6}}><Plus size={13}/> Add Admin</button>
      </div>
      <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
        <thead><tr style={{borderBottom:`1px solid ${C.g100}`}}>
          {["Name","Email","Role","Actions"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 12px",fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em"}}>{h}</th>)}
        </tr></thead>
        <tbody>
          {ADMINS.map(a=>(
            <tr key={a.id} style={{borderBottom:`1px solid ${C.g50}`}}>
              <td style={{padding:"12px",fontWeight:600,color:C.g900}}>{a.name}</td>
              <td style={{padding:"12px",color:C.g500}}>{a.email}</td>
              <td style={{padding:"12px"}}>
                <span style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,background:a.role==="owner"?C.blueLight:a.role==="admin"?C.amberBg:C.g100,color:a.role==="owner"?C.blue:a.role==="admin"?C.amber:C.g500,textTransform:"capitalize"}}>{a.role}</span>
              </td>
              <td style={{padding:"12px"}}>{a.role!=="owner"?<button style={{background:"none",border:"none",cursor:"pointer",color:C.red2,fontSize:12,fontWeight:600}}>Remove</button>:<span style={{fontSize:11,color:C.g300}}>You (Owner)</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
    <Card style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div style={{fontWeight:700,fontSize:15,color:C.g900}}>Sales Agents</div>
        <button style={{padding:"8px 14px",borderRadius:8,background:C.blue,color:"white",fontWeight:600,fontSize:13,border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:6}}><Plus size={13}/> Add Agent</button>
      </div>
      <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
        <thead><tr style={{borderBottom:`1px solid ${C.g100}`}}>
          {["Code","Name","Region","Phone","Status","Requests","Actions"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 12px",fontSize:11,fontWeight:700,color:C.g400,textTransform:"uppercase",letterSpacing:"0.05em"}}>{h}</th>)}
        </tr></thead>
        <tbody>
          {AGENTS.map(a=>(
            <tr key={a.code} style={{borderBottom:`1px solid ${C.g50}`}}>
              <td style={{padding:"12px",fontWeight:700,color:C.blue}}>{a.code}</td>
              <td style={{padding:"12px",fontWeight:600,color:C.g900}}>{a.name}</td>
              <td style={{padding:"12px",color:C.g500}}>{a.region}</td>
              <td style={{padding:"12px",color:C.g500}}>{a.phone}</td>
              <td style={{padding:"12px"}}><span style={{padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:700,background:a.status==="active"?C.greenBg:C.redBg,color:a.status==="active"?C.green:C.red2}}>{a.status}</span></td>
              <td style={{padding:"12px",fontWeight:700,color:C.g900}}>{a.requests}</td>
              <td style={{padding:"12px"}}>
                <div style={{display:"flex",gap:8}}>
                  <button style={{background:"none",border:"none",cursor:"pointer",color:C.blue,fontSize:12,fontWeight:600}}>Edit</button>
                  <button style={{background:"none",border:"none",cursor:"pointer",color:a.status==="active"?C.amber:C.green,fontSize:12,fontWeight:600}}>{a.status==="active"?"Disable":"Enable"}</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  </div>
);

// ── Dashboard Settings ─────────────────────────────────────────────────────────
const SettingsPage = () => {
  const sections = [
    {title:"System",      items:[["App Name","Pepsi Order Change Management System","text"],["Organization","Pepsi Armenia","text"],["Language","Armenian (Հայ)","text"],["Time Zone","Asia/Yerevan (UTC+4)","text"]]},
    {title:"Notifications",items:[["Email Notifications","Enabled","toggle"],["Push Notifications","Enabled","toggle"],["Notification Sound","Enabled","toggle"],["Auto-refresh interval","5 seconds","text"]]},
    {title:"Security",    items:[["Max Login Attempts","5 / minute","text"],["Session Timeout","8 hours","text"],["Duplicate Request Window","30 seconds","text"],["HTTPS Enforced","Yes","text"]]},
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

const Dashboard = ({requests, setRequests, onLogout}) => {
  const [page, setPage]     = useState("overview");
  const [collapsed, setCol] = useState(false);
  const [notifOpen, setNO]  = useState(false);
  const [notifs, setNotifs] = useState(INIT_NOTIFS);
  const unread = notifs.filter(n=>!n.read).length;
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
          {[{icon:LogOut,label:"Logout",fn:onLogout}].map(({icon:Icon,label,fn})=>(
            <div key={label} onClick={fn} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:10,cursor:"pointer",marginBottom:3,transition:"all .15s"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,.08)"}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <Icon size={16} color="rgba(255,255,255,.5)"/>
              {!collapsed&&<span style={{fontSize:13,color:"rgba(255,255,255,.55)",whiteSpace:"nowrap"}}>{label}</span>}
            </div>
          ))}
          {!collapsed&&(
            <div style={{marginTop:10,padding:"11px 12px",background:"rgba(255,255,255,.08)",borderRadius:10}}>
              <div style={{fontSize:11,fontWeight:700,color:"white"}}>Armen Petrosyan</div>
              <div style={{display:"flex",alignItems:"center",gap:4,marginTop:3}}>
                <Shield size={10} color={C.amber}/>
                <span style={{fontSize:10,color:C.amber,fontWeight:800}}>OWNER</span>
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
              {unread>0&&<span style={{position:"absolute",top:4,right:4,width:16,height:16,borderRadius:"50%",background:C.red2,color:"white",fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>{unread}</span>}
            </button>
            {notifOpen&&(
              <div style={{position:"absolute",top:"calc(100% + 8px)",right:0,width:310,background:"white",borderRadius:14,boxShadow:"0 8px 32px rgba(0,0,0,.14)",border:`1px solid ${C.g100}`,zIndex:100,overflow:"hidden"}}>
                <div style={{padding:"12px 16px",borderBottom:`1px solid ${C.g100}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontWeight:700,color:C.g900,fontSize:14}}>Notifications</span>
                  <button onClick={()=>setNotifs(p=>p.map(n=>({...n,read:true})))} style={{fontSize:12,color:C.blue,background:"none",border:"none",cursor:"pointer",fontWeight:600}}>Mark all read</button>
                </div>
                {notifs.map(n=>(
                  <div key={n.id} onClick={()=>setNotifs(p=>p.map(nx=>nx.id===n.id?{...nx,read:true}:nx))} style={{padding:"11px 16px",borderBottom:`1px solid ${C.g50}`,background:n.read?"transparent":C.blueLight,cursor:"pointer",display:"flex",gap:10,alignItems:"flex-start"}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:n.read?"transparent":C.blue,marginTop:4,flexShrink:0,border:n.read?`1px solid ${C.g200}`:"none"}}/>
                    <div>
                      <div style={{fontSize:13,color:C.g900,fontWeight:n.read?400:600}}>{n.text}</div>
                      <div style={{fontSize:11,color:C.g400,marginTop:2}}>{n.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* Profile */}
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"6px 12px",borderRadius:10,background:C.g50,cursor:"pointer"}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:`linear-gradient(135deg,${C.blue},${C.blueDark})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,fontSize:11}}>AP</div>
            <div>
              <div style={{fontSize:12,fontWeight:700,color:C.g900}}>Armen P.</div>
              <div style={{fontSize:10,color:C.amber,fontWeight:800}}>OWNER</div>
            </div>
          </div>
        </div>
        <div style={{flex:1,overflow:"auto",padding:22}}>
          {page==="overview" &&<OverviewPage requests={requests}/>}
          {page==="requests" &&<RequestsPage requests={requests} setRequests={setRequests}/>}
          {page==="reports"  &&<ReportsPage/>}
          {page==="users"    &&<UsersPage/>}
          {page==="settings" &&<SettingsPage/>}
        </div>
      </div>
    </div>
  );
};

// ── Root App with hash-based routing ──────────────────────────────────────────
export default function App() {
  const [requests, setRequests] = useState(INIT_REQUESTS);

  // Determine initial view from URL hash
  const getInitialView = () => {
    const hash = window.location.hash;
    if (hash === "#agent") return "agent";
    if (hash === "#dashboard") return "dash";
    return "login";
  };

  const [view,      setView]      = useState(getInitialView);
  const [agentPage, setAgentPage] = useState("home");

  const goView = (v) => {
    setView(v);
    window.location.hash = v === "dash" ? "dashboard" : v === "agent" ? "agent" : "";
  };

  // Listen for hash changes (back/forward nav)
  useEffect(() => {
    const handler = () => {
      const hash = window.location.hash;
      if (hash === "#agent") { setView("agent"); setAgentPage("home"); }
      else if (hash === "#dashboard") setView("dash");
      else setView("login");
    };
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  if (view === "login")
    return <LoginPage onLogin={() => goView("dash")}/>;

  if (view === "agent") {
    if (agentPage === "home")    return <AgentHome    onNew={()=>setAgentPage("form")} onHistory={()=>setAgentPage("history")}/>;
    if (agentPage === "form")    return <AgentForm    onBack={()=>setAgentPage("home")} requests={requests} setRequests={setRequests}/>;
    if (agentPage === "history") return <AgentHistory onBack={()=>setAgentPage("home")} requests={requests}/>;
  }

  return (
    <Dashboard
      requests={requests}
      setRequests={setRequests}
      onLogout={() => goView("login")}
    />
  );
}
