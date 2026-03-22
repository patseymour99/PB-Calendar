import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { eventsRef, savedRef, discoverRef, onValue, set } from "./firebase";
import L from "leaflet";

const CATS = [
  { id: "datenight", label: "Date Night", emoji: "💕", color: "#ec2682" },
  { id: "friends", label: "Friends", emoji: "🍻", color: "#ff8c42" },
  { id: "family", label: "Family", emoji: "🏠", color: "#a855f7" },
  { id: "guests", label: "Guests", emoji: "✈️", color: "#06b6d4" },
  { id: "work", label: "Work", emoji: "💼", color: "#6366f1" },
  { id: "fitness", label: "Fitness", emoji: "🏋️", color: "#22c55e" },
  { id: "culture", label: "Culture", emoji: "🎭", color: "#ec4899" },
  { id: "dining", label: "Dining", emoji: "🍽️", color: "#f59e0b" },
  { id: "nightout", label: "Night Out", emoji: "🌃", color: "#8b5cf6" },
  { id: "chill", label: "Chill", emoji: "🛋️", color: "#64748b" },
  { id: "travel", label: "Travel", emoji: "🌍", color: "#0ea5e9" },
  { id: "other", label: "Other", emoji: "📌", color: "#94a3b8" },
];
const FOOD_TYPES = ["Italian","Japanese","British","French","Indian","Mexican","Greek","Thai","Chinese","Korean","Mediterranean","Seafood","Steak","Vegan","Brunch","Other"];
const PRICE_RANGES = ["£","££","£££","££££"];
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

// ── Discover events (static fallback) ──
const DISCOVER_EVENTS = [
  { id:"d1",title:"Tiella — No.1 in London",venue:"Bethnal Green",area:"Bethnal Green",date:"Now open",cat:"dining",emoji:"🍝",desc:"Crowned London's best new restaurant by Time Out. Knockout regional Italian.",tag:"#1 Restaurant",src:"Time Out" },
  { id:"d2",title:"Oblix East at The Shard",venue:"The Shard",area:"London Bridge",date:"Ongoing",cat:"dining",emoji:"🌃",desc:"Three-course chef's sharing menu with Champagne and skyline views.",tag:"Fine Dining",src:"Time Out" },
  { id:"d3",title:"Maza — Greek Taverna",venue:"Bruton Place",area:"Mayfair",date:"Now open",cat:"dining",emoji:"🫒",desc:"Open fire kitchen, world's largest Greek wine list, vinyl bar upstairs.",tag:"Date Night",src:"London The Inside" },
  { id:"d4",title:"PIANOHOUSE — Afrohouse Night",venue:"Golden Bee",area:"Shoreditch",date:"Monthly",cat:"nightout",emoji:"🎶",desc:"Amapiano, Afrohouse, Soulful House until 3am.",tag:"Afrohouse",src:"Fever" },
  { id:"d5",title:"Indigenous — Afro House",venue:"Various",area:"London",date:"Recurring",cat:"nightout",emoji:"🔊",desc:"London's premium Afro House rooftop parties. Follow @indigenous.ofc.",tag:"Afrohouse",src:"DICE" },
  { id:"d6",title:"The Weeknd — Wembley",venue:"Wembley Stadium",area:"Wembley",date:"14-19 Aug",cat:"nightout",emoji:"🎵",desc:"After Hours Til Dawn Tour with Playboi Carti.",tag:"Major Concert",src:"Live Nation" },
  { id:"d7",title:"Ronnie Scott's Jazz Club",venue:"Soho",area:"Soho",date:"Nightly",cat:"culture",emoji:"🎷",desc:"Legendary jazz club since 1959. Late Late Shows are iconic.",tag:"Legendary",src:"Ronnie Scott's" },
  { id:"d8",title:"Blue Note London",venue:"TBA",area:"London",date:"Coming 2026",cat:"culture",emoji:"🎺",desc:"The iconic NYC jazz club opens in London this year.",tag:"Major Opening",src:"London The Inside" },
  { id:"d9",title:"ARC — Dopamine Reset",venue:"Canary Wharf",area:"Canary Wharf",date:"Weekly",cat:"fitness",emoji:"🧊",desc:"Sauna 88°C + ice baths 1-5°C + breathwork. Boosts dopamine 250%.",tag:"Wellness",src:"ARC" },
  { id:"d10",title:"Tech.eu Summit",venue:"London",area:"Central",date:"21-22 Apr",cat:"work",emoji:"🚀",desc:"Europe's premier tech summit. Founders, VCs, cutting-edge AI.",tag:"Tech",src:"Tech.eu" },
  { id:"d11",title:"David Hockney: New Works",venue:"Serpentine North",area:"Hyde Park",date:"Until 23 Aug",cat:"culture",emoji:"🎨",desc:"Free exhibition of Hockney's iPad artworks.",tag:"Free",src:"Time Out" },
  { id:"d12",title:"Passione Vino",venue:"Clerkenwell",area:"Clerkenwell",date:"Now open",cat:"dining",emoji:"🍷",desc:"Wine bar in a former tattoo parlour. Right on your doorstep.",tag:"Near You",src:"Time Out" },
];
const SUGGESTIONS = [
  "Book ARC's Dopamine Reset — perfect midweek reset","Passione Vino just opened in Clerkenwell — round the corner",
  "The Weeknd at Wembley in August — have you got tickets?","Try Ronnie Scott's Late Late Show on a Friday",
  "Tiella is now London's #1 restaurant — Bethnal Green","Indigenous is the best Afro House night — follow them",
];
const MANIFESTATIONS = [
  { text: "This is our season. Every move we make is building the life we want.", icon: "🔥" },
  { text: "We're 26, living in London, thriving — this is only the beginning.", icon: "✦" },
  { text: "Good energy only. We attract what we put out.", icon: "⚡" },
  { text: "Main characters don't wait — they make it happen.", icon: "💫" },
  { text: "We work hard, play hard, and deserve every good thing coming.", icon: "🚀" },
  { text: "The city is ours. New week, new wins, new memories.", icon: "🌟" },
  { text: "Abundance is our default. In love, in work, in everything.", icon: "💎" },
  { text: "Two people, one vision, unlimited potential.", icon: "💕" },
];

// ── Helpers ──
function getMonthDays(y,m){const f=new Date(y,m,1),l=new Date(y,m+1,0).getDate();let s=f.getDay()-1;if(s<0)s=6;const d=[];for(let i=0;i<s;i++)d.push(null);for(let i=1;i<=l;i++)d.push(i);return d;}
function dk(y,m,d){return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;}
function getWeekDates(r){const d=new Date(r),day=d.getDay(),diff=day===0?6:day-1,mon=new Date(d);mon.setDate(d.getDate()-diff);return Array.from({length:7},(_,i)=>{const dd=new Date(mon);dd.setDate(mon.getDate()+i);return dd;});}
function getCat(id){return CATS.find(c=>c.id===id)||CATS[11];}
function getTags(ev){return ev.tags||( ev.category?[ev.category]:["other"]);}
function getTagEmojis(ev){return getTags(ev).map(t=>getCat(t).emoji).join("");}
function compressImage(file,maxW=500){return new Promise((res)=>{const r=new FileReader();r.onload=(e)=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");let w=img.width,h=img.height;if(w>maxW){h=h*(maxW/w);w=maxW;}c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);res(c.toDataURL("image/jpeg",0.55));};img.src=e.target.result;};r.readAsDataURL(file);});}
function stars(n,sz=14){return "★".repeat(n)+"☆".repeat(5-n);}

// ── Themes ──
const TH={pink:{bg:"linear-gradient(155deg,#fce4ec 0%,#f8c8d8 30%,#f5bed0 55%,#fce0e8 100%)",card:"rgba(255,248,245,0.7)",cardS:"#fce4ec",bd:"rgba(236,38,130,0.14)",acc:"#ec2682",acc2:"#f06daa",glow:"0 0 24px rgba(236,38,130,0.22)",soft:"rgba(236,38,130,0.06)",med:"rgba(236,38,130,0.13)",tx:"#4a1535",sub:"#b07090",tBg:"#ec2682",tTx:"#fff",inBg:"rgba(255,248,245,0.88)",ov:"rgba(252,228,236,0.82)",chip:"rgba(236,38,130,0.06)",chipBd:"rgba(236,38,130,0.15)",chipA:"#ec2682",bar:"rgba(236,38,130,0.1)",dGrad:"linear-gradient(135deg,#fce4ec,#f5bed0)",tagBg:"rgba(236,38,130,0.08)",tagTx:"#ec2682",hf:"'Cormorant Garamond',serif"},blue:{bg:"linear-gradient(155deg,#e8f0f8 0%,#d4e3f0 30%,#c6daea 55%,#e4edf6 100%)",card:"rgba(255,255,255,0.6)",cardS:"#e6eff7",bd:"rgba(78,120,168,0.16)",acc:"#4e78a8",acc2:"#7da0c4",glow:"0 0 24px rgba(78,120,168,0.2)",soft:"rgba(78,120,168,0.06)",med:"rgba(78,120,168,0.13)",tx:"#1a2d42",sub:"#7a96b0",tBg:"#4e78a8",tTx:"#fff",inBg:"rgba(255,255,255,0.85)",ov:"rgba(212,227,240,0.82)",chip:"rgba(78,120,168,0.06)",chipBd:"rgba(78,120,168,0.15)",chipA:"#4e78a8",bar:"rgba(78,120,168,0.1)",dGrad:"linear-gradient(135deg,#e8f0f8,#c6daea)",tagBg:"rgba(78,120,168,0.1)",tagTx:"#4e78a8",hf:"'Cormorant Garamond',serif"}};

// ── Map component ──
function MiniMap({events,t}){
  const mapRef=useRef(null);const mapInst=useRef(null);
  const pins=useMemo(()=>{const p=[];Object.entries(events).forEach(([dk,evs])=>evs.forEach(ev=>{if(ev.lat&&ev.lng)p.push({...ev,date:dk,tags:getTags(ev)});}));return p;},[events]);
  useEffect(()=>{if(!mapRef.current)return;if(mapInst.current)mapInst.current.remove();
    const m=L.map(mapRef.current).setView([51.5203,-0.1052],13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'© OSM'}).addTo(m);
    pins.forEach(p=>{const col=getCat(p.tags?.[0]||"other").color;
      L.circleMarker([p.lat,p.lng],{radius:8,fillColor:col,color:"#fff",weight:2,fillOpacity:0.9}).addTo(m)
        .bindPopup(`<b>${p.title}</b><br>${p.address||""}<br>${p.date}${p.rating?`<br>${"★".repeat(p.rating)}`:""}`);});
    if(pins.length>0){const b=L.latLngBounds(pins.map(p=>[p.lat,p.lng]));m.fitBounds(b,{padding:[30,30]});}
    mapInst.current=m;return()=>{if(mapInst.current)mapInst.current.remove();mapInst.current=null;};},[pins]);
  if(pins.length===0)return <div style={{padding:"30px 20px",textAlign:"center",background:t.card,borderRadius:16,border:`1px solid ${t.bd}`}}><p style={{color:t.sub,fontSize:13}}>Add a location to events to see them on the map</p></div>;
  return <div ref={mapRef} style={{height:300,borderRadius:16,overflow:"hidden",border:`1px solid ${t.bd}`}} />;
}

export default function App(){
  const [theme,setTheme]=useState("pink");
  const [events,setEvents]=useState({});
  const [tab,setTab]=useState("home");
  const [modal,setModal]=useState(null); // null | "view" | "edit" | "add"
  const [cMonth,setCMonth]=useState(new Date().getMonth());
  const [cYear,setCYear]=useState(new Date().getFullYear());
  const [form,setForm]=useState({title:"",tags:[],people:"",notes:"",time:"",duration:"",images:[],rating:0,foodType:"",priceRange:"",address:"",lat:null,lng:null});
  const [editIdx,setEditIdx]=useState(null);
  const [selDate,setSelDate]=useState(null);
  const [viewEv,setViewEv]=useState(null);
  const [discFilter,setDiscFilter]=useState("all");
  const [loaded,setLoaded]=useState(false);
  const [saved,setSaved]=useState([]);
  const [searchQ,setSearchQ]=useState("");
  const [searchFocused,setSearchFocused]=useState(false);
  const [liveDiscover,setLiveDiscover]=useState(null);
  const [discoverUpdated,setDiscoverUpdated]=useState(null);
  const [refreshing,setRefreshing]=useState(false);
  const [insightTab,setInsightTab]=useState("stats"); // stats | rankings | map | gallery

  const t=TH[theme];const now=new Date();const todayStr=dk(now.getFullYear(),now.getMonth(),now.getDate());

  // ── Firebase sync ──
  useEffect(()=>{
    const u1=onValue(eventsRef,(s)=>{setEvents(s.val()||{});setLoaded(true);},()=>{try{const r=localStorage.getItem("cv4-events");if(r)setEvents(JSON.parse(r));}catch{}setLoaded(true);});
    const u2=onValue(savedRef,(s)=>{if(s.val())setSaved(s.val());});
    const u3=onValue(discoverRef,(s)=>{const d=s.val();if(d&&d.events){setLiveDiscover(d.events);setDiscoverUpdated(d.updatedAt||null);}});
    try{const r=localStorage.getItem("cv4-theme");if(r)setTheme(r);}catch{}
    return()=>{u1();u2();u3();};},[]);
  const syncEv=(ev)=>{setEvents(ev);try{set(eventsRef,ev);}catch{}try{localStorage.setItem("cv4-events",JSON.stringify(ev));}catch{}};
  const syncSaved=(sv)=>{setSaved(sv);try{set(savedRef,sv);}catch{}};
  useEffect(()=>{if(loaded)try{localStorage.setItem("cv4-theme",theme);}catch{}},[theme,loaded]);

  const weekDates=useMemo(()=>getWeekDates(now),[todayStr]);
  const monthDays=useMemo(()=>getMonthDays(cYear,cMonth),[cYear,cMonth]);

  // ── Event CRUD ──
  const emptyForm={title:"",tags:[],people:"",notes:"",time:"",duration:"",images:[],rating:0,foodType:"",priceRange:"",address:"",lat:null,lng:null};
  const openAdd=(ds)=>{setSelDate(ds);setForm({...emptyForm});setEditIdx(null);setModal("add");};
  const openView=(ds,idx)=>{const ev=events[ds][idx];setSelDate(ds);setEditIdx(idx);setViewEv({...ev,date:ds,idx});setModal("view");};
  const openEdit=()=>{const ev=viewEv;setForm({title:ev.title,tags:getTags(ev),people:ev.people||"",notes:ev.notes||"",time:ev.time||"",duration:ev.duration||"",images:ev.images||[],rating:ev.rating||0,foodType:ev.foodType||"",priceRange:ev.priceRange||"",address:ev.address||"",lat:ev.lat||null,lng:ev.lng||null});setModal("edit");};
  const saveEv=()=>{if(!form.title.trim())return;const c={...events};if(!c[selDate])c[selDate]=[];else c[selDate]=[...c[selDate]];if(editIdx!==null)c[selDate][editIdx]={...form};else c[selDate].push({...form});syncEv(c);setModal(null);};
  const delEv=()=>{const c={...events};c[selDate]=c[selDate].filter((_,i)=>i!==editIdx);if(!c[selDate].length)delete c[selDate];syncEv(c);setModal(null);};
  const toggleTag=(id)=>setForm(f=>({...f,tags:f.tags.includes(id)?f.tags.filter(t=>t!==id):[...f.tags,id]}));
  const toggleSaved=(id)=>syncSaved(saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]);
  const navMonth=(dir)=>{if(dir===1){if(cMonth===11){setCMonth(0);setCYear(y=>y+1);}else setCMonth(m=>m+1);}else{if(cMonth===0){setCMonth(11);setCYear(y=>y-1);}else setCMonth(m=>m-1);}};

  // ── Image handling ──
  const addImage=async(e)=>{const files=Array.from(e.target.files);if(form.images.length+files.length>6)return;const compressed=await Promise.all(files.slice(0,6-form.images.length).map(f=>compressImage(f)));setForm(f=>({...f,images:[...f.images,...compressed]}));};
  const removeImage=(idx)=>setForm(f=>({...f,images:f.images.filter((_,i)=>i!==idx)}));

  // ── Location ──
  const addLocation=()=>{if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition((pos)=>{setForm(f=>({...f,lat:pos.coords.latitude,lng:pos.coords.longitude,address:f.address||"📍 Current location"}));},()=>{},);};
  const searchAddress=async()=>{if(!form.address.trim())return;try{const r=await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(form.address+", London")}&format=json&limit=1`);const d=await r.json();if(d[0]){setForm(f=>({...f,lat:parseFloat(d[0].lat),lng:parseFloat(d[0].lon)}));}}catch{}};

  // ── Analytics ──
  const analytics=useMemo(()=>{
    const all=Object.entries(events).flatMap(([d,evs])=>evs.map(e=>({...e,date:d,tags:getTags(e)})));
    const catCount={},personCount={};
    all.forEach(e=>{e.tags.forEach(tag=>{catCount[tag]=(catCount[tag]||0)+1;});if(e.people)e.people.split(",").map(p=>p.trim()).filter(Boolean).forEach(p=>{personCount[p]=(personCount[p]||0)+1;});});
    const topCats=Object.entries(catCount).sort((a,b)=>b[1]-a[1]);
    const topPeople=Object.entries(personCount).sort((a,b)=>b[1]-a[1]);
    const weekKeys=weekDates.map(d=>dk(d.getFullYear(),d.getMonth(),d.getDate()));
    const weekEvs=weekKeys.flatMap(k=>(events[k]||[]).map(e=>({...e,date:k,tags:getTags(e)})));
    const outCats=["datenight","friends","dining","nightout","culture","guests","travel"];
    const weekOut=weekEvs.filter(e=>e.tags.some(t=>outCats.includes(t))).length;
    const upcoming=[];for(let i=0;i<14;i++){const d=new Date(now);d.setDate(now.getDate()+i);const key=dk(d.getFullYear(),d.getMonth(),d.getDate());if(events[key])events[key].forEach((e,idx)=>upcoming.push({...e,date:key,idx}));}
    // Restaurant rankings
    const ranked=all.filter(e=>e.rating&&e.rating>0).sort((a,b)=>b.rating-a.rating);
    // All images
    const allImages=all.filter(e=>e.images&&e.images.length>0).flatMap(e=>e.images.map(img=>({img,title:e.title,date:e.date})));
    return {topCats,topPeople,maxCat:topCats[0]?.[1]||1,maxPerson:topPeople[0]?.[1]||1,total:all.length,weekEvs,weekOut,upcoming,ranked,allImages,suggs:SUGGESTIONS.slice(0,5)};
  },[events,todayStr]);

  const ACTIVE_DISCOVER=useMemo(()=>liveDiscover&&liveDiscover.length>0?liveDiscover:DISCOVER_EVENTS,[liveDiscover]);
  const filteredDisc=useMemo(()=>{
    if(discFilter==="all")return ACTIVE_DISCOVER;if(discFilter==="saved")return ACTIVE_DISCOVER.filter(e=>saved.includes(e.id));
    if(discFilter==="nearyou")return ACTIVE_DISCOVER.filter(e=>["Clerkenwell","City","Borough","Strand","Soho","Central","Shoreditch"].some(a=>(e.area||"").includes(a)));
    return ACTIVE_DISCOVER.filter(e=>e.cat===discFilter);},[discFilter,saved,ACTIVE_DISCOVER]);
  const refreshDiscover=async()=>{setRefreshing(true);try{await fetch("/api/update-events");}catch{}setRefreshing(false);};

  const Tg=({children,style})=><span style={{fontSize:10,fontWeight:600,padding:"3px 8px",borderRadius:6,background:t.tagBg,color:t.tagTx,letterSpacing:"0.03em",whiteSpace:"nowrap",...style}}>{children}</span>;
  const Lbl=({children})=><label style={{fontSize:10,fontWeight:600,color:t.sub,marginBottom:5,display:"block",letterSpacing:"0.05em",textTransform:"uppercase"}}>{children}</label>;

  if(!loaded)return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:t.bg,color:t.tx,fontFamily:"'Sora'"}}><p style={{opacity:0.4}}>Loading...</p></div>;

  return(
    <div style={{minHeight:"100vh",background:t.bg,color:t.tx,fontFamily:"'Sora',sans-serif",transition:"all 0.45s ease",overflowX:"hidden",paddingBottom:78}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes scaleIn{from{opacity:0;transform:scale(0.94) translateY(20px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes glow{0%,100%{box-shadow:${t.glow}}50%{box-shadow:0 0 36px ${t.acc}44}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        .fu{animation:fadeUp 0.4s ease both}.s1{animation-delay:0.05s}.s2{animation-delay:0.1s}.s3{animation-delay:0.15s}
        input,textarea,select{font-family:'Sora',sans-serif;font-size:15px;border:1.5px solid ${t.bd};background:${t.inBg};color:${t.tx};border-radius:12px;padding:12px 14px;outline:none;width:100%;transition:all 0.2s;backdrop-filter:blur(10px)}
        input:focus,textarea:focus,select:focus{border-color:${t.acc};box-shadow:0 0 0 3px ${t.soft}}
        textarea{resize:vertical;min-height:50px}select{cursor:pointer;appearance:none}
        ::-webkit-scrollbar{width:3px;height:3px}::-webkit-scrollbar-thumb{background:${t.med};border-radius:3px}
        .hs::-webkit-scrollbar{display:none}
        .leaflet-container{font-family:'Sora',sans-serif}
      `}</style>

      {/* HEADER */}
      <div style={{padding:"18px 20px 0"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <h1 style={{fontFamily:t.hf,fontSize:30,fontWeight:500,fontStyle:"italic",letterSpacing:"-0.01em"}}>Our Calendar</h1>
            <p style={{fontSize:12,color:t.sub,marginTop:2,fontWeight:500}}>Farringdon, London · {analytics.total} events</p>
          </div>
          <button onClick={()=>setTheme(theme==="pink"?"blue":"pink")} style={{width:52,height:28,borderRadius:14,border:"none",cursor:"pointer",position:"relative",background:theme==="pink"?"linear-gradient(135deg,#ec2682,#f06daa)":"linear-gradient(135deg,#4e78a8,#7da0c4)",boxShadow:t.glow,transition:"all 0.4s"}}>
            <div style={{width:22,height:22,borderRadius:"50%",background:"#fff",position:"absolute",top:3,left:theme==="pink"?3:27,transition:"left 0.3s cubic-bezier(0.4,0,0.2,1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12}}>{theme==="pink"?"💗":"💙"}</div>
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div style={{padding:"10px 20px 0",position:"relative",zIndex:800}}>
        <div style={{position:"relative"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,background:t.card,border:`1.5px solid ${searchFocused?t.acc:t.bd}`,borderRadius:14,padding:"0 14px",backdropFilter:"blur(20px)",boxShadow:searchFocused?`0 0 0 3px ${t.soft}`:"none",transition:"all 0.2s"}}>
            <span style={{fontSize:15,opacity:0.5}}>🔍</span>
            <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} onFocus={()=>setSearchFocused(true)} placeholder="Search events, people..." style={{border:"none",background:"transparent",padding:"12px 0",fontSize:14,fontWeight:400,backdropFilter:"none"}} />
            {(searchQ||searchFocused)&&<button onClick={()=>{setSearchQ("");setSearchFocused(false);}} style={{background:"none",border:"none",cursor:"pointer",fontSize:14,color:t.sub,padding:4}}>✕</button>}
          </div>
          {searchFocused&&<div onClick={()=>{setSearchFocused(false);setSearchQ("");}} style={{position:"fixed",inset:0,zIndex:799}} />}
          {searchFocused&&<div style={{position:"absolute",top:"calc(100% + 6px)",left:0,right:0,background:t.cardS,border:`1px solid ${t.bd}`,borderRadius:16,maxHeight:340,overflowY:"auto",zIndex:810,animation:"fadeUp 0.2s",padding:12}}>
            {!searchQ.trim()?<div style={{display:"flex",flexWrap:"wrap",gap:5}}>{CATS.map(c=><button key={c.id} onClick={()=>setSearchQ(c.label)} style={{padding:"6px 10px",borderRadius:9,border:`1px solid ${t.chipBd}`,background:t.chip,color:t.tx,fontSize:12,fontWeight:500,fontFamily:"'Sora'",cursor:"pointer"}}>{c.emoji} {c.label}</button>)}</div>
            :(() => {const results=[];Object.entries(events).forEach(([key,evs])=>evs.forEach((ev,idx)=>{const hay=`${ev.title} ${getTags(ev).map(t=>getCat(t).label).join(" ")} ${ev.people||""} ${ev.notes||""}`.toLowerCase();if(hay.includes(searchQ.toLowerCase()))results.push({...ev,date:key,idx});}));
              return results.length===0?<p style={{color:t.sub,fontSize:13,textAlign:"center",padding:16}}>No results for "{searchQ}"</p>
              :results.slice(0,10).map((ev,i)=><button key={i} onClick={()=>{setSearchQ("");setSearchFocused(false);openView(ev.date,ev.idx);}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",padding:"10px 8px",borderRadius:12,border:"none",background:"transparent",color:t.tx,fontFamily:"'Sora'",cursor:"pointer"}}><span style={{fontSize:20}}>{getTagEmojis(ev)}</span><div><div style={{fontWeight:600,fontSize:13}}>{ev.title}</div><div style={{fontSize:11,color:t.sub}}>{ev.date}{ev.time?` · ${ev.time}`:""}</div></div></button>);})()}
          </div>}
        </div>
      </div>

      {/* TAB BAR */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,zIndex:900,background:t.cardS,borderTop:`1px solid ${t.bd}`,display:"flex",justifyContent:"space-around",padding:"5px 0 env(safe-area-inset-bottom,6px)",backdropFilter:"blur(24px)"}}>
        {[["home","Home","🏠"],["calendar","Calendar","📅"],["discover","Discover","🔥"],["insights","Insights","✨"]].map(([k,l,ic])=>
          <button key={k} onClick={()=>setTab(k)} style={{flex:1,background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:1,padding:"5px 0",color:tab===k?t.acc:t.sub,fontFamily:"'Sora'"}}>
            <span style={{fontSize:19}}>{ic}</span><span style={{fontSize:10,fontWeight:tab===k?700:500}}>{l}</span>
            {tab===k&&<div style={{width:4,height:4,borderRadius:2,background:t.acc,marginTop:1}} />}
          </button>)}
      </div>

      {/* ══════ HOME ══════ */}
      {tab==="home"&&<div style={{padding:"14px 20px"}}>
        <div className="fu" style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:18,backdropFilter:"blur(20px)",padding:"14px",marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <h2 style={{fontFamily:t.hf,fontSize:19,fontWeight:500}}>This Week</h2>
            <Tg>{analytics.weekOut} outing{analytics.weekOut!==1?"s":""}</Tg>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3}}>
            {weekDates.map((date,i)=>{const key=dk(date.getFullYear(),date.getMonth(),date.getDate()),isT=key===todayStr,evs=events[key]||[];
              return <button key={i} onClick={()=>openAdd(key)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"7px 0",borderRadius:13,border:"none",cursor:"pointer",background:isT?t.tBg:evs.length?t.soft:"transparent",color:isT?t.tTx:t.tx,fontFamily:"'Sora'",boxShadow:isT?t.glow:"none"}}>
                <span style={{fontSize:9,fontWeight:600,opacity:0.6,textTransform:"uppercase"}}>{DAYS[i]}</span>
                <span style={{fontSize:15,fontWeight:isT?700:500}}>{date.getDate()}</span>
                <div style={{display:"flex",gap:2,minHeight:5}}>{evs.slice(0,3).map((e,j)=><div key={j} style={{width:4,height:4,borderRadius:"50%",background:isT?t.tTx:getCat(getTags(e)[0]).color}} />)}</div>
              </button>;})}
          </div>
        </div>
        {analytics.weekEvs.length>0&&<div className="fu s1" style={{marginBottom:14}}>
          <h3 style={{fontSize:12,fontWeight:600,color:t.sub,marginBottom:8,letterSpacing:"0.05em",textTransform:"uppercase"}}>Week at a Glance</h3>
          {weekDates.map((date,i)=>{const key=dk(date.getFullYear(),date.getMonth(),date.getDate()),evs=events[key]||[],isT=key===todayStr;
            return evs.map((ev,j)=><button key={`${i}-${j}`} onClick={()=>openView(key,j)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",padding:"11px 12px",borderRadius:14,marginBottom:4,cursor:"pointer",background:t.card,border:`1px solid ${isT?t.acc+"44":t.bd}`,color:t.tx,fontFamily:"'Sora'"}}>
              <span style={{fontSize:20}}>{getTagEmojis(ev)}</span>
              <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{ev.title}</div>
              <div style={{fontSize:11,color:t.sub,marginTop:1}}>{isT?"Today":DAYS[i]}{ev.time?` · ${ev.time}`:""}{ev.duration?` · ${ev.duration}`:""}{ev.people?` · ${ev.people}`:""}</div></div>
              {ev.rating>0&&<span style={{fontSize:11,color:t.acc}}>{stars(ev.rating)}</span>}
            </button>);})}
        </div>}
        {/* Manifestation + Suggestion */}
        <div className="fu s2" style={{padding:"18px 16px",borderRadius:18,marginBottom:10,textAlign:"center",background:`linear-gradient(135deg,${t.acc}11,${t.acc2}18)`,border:`1px solid ${t.acc}22`,backdropFilter:"blur(20px)"}}>
          <div style={{fontSize:22,marginBottom:6}}>{MANIFESTATIONS[Math.floor(Date.now()/86400000)%MANIFESTATIONS.length].icon}</div>
          <p style={{fontFamily:t.hf,fontSize:18,fontWeight:500,fontStyle:"italic",lineHeight:1.5,opacity:0.9}}>"{MANIFESTATIONS[Math.floor(Date.now()/86400000)%MANIFESTATIONS.length].text}"</p>
          <p style={{fontSize:10,color:t.sub,marginTop:8,fontWeight:600,letterSpacing:"0.08em",textTransform:"uppercase"}}>Your daily manifestation</p>
        </div>
        <div className="fu s3" style={{padding:"15px",borderRadius:18,background:t.dGrad,border:`1px solid ${t.bd}`,marginBottom:14}}>
          <h3 style={{fontSize:13,fontWeight:600,marginBottom:8}}>💡 Suggestion</h3>
          <p style={{fontSize:13,lineHeight:1.55,opacity:0.85}}>{analytics.suggs[Math.floor(Date.now()/86400000)%analytics.suggs.length]}</p>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <h3 style={{fontSize:12,fontWeight:600,color:t.sub,letterSpacing:"0.05em",textTransform:"uppercase"}}>Hot in London</h3>
          <button onClick={()=>setTab("discover")} style={{background:"none",border:"none",color:t.acc,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Sora'"}}>See all →</button>
        </div>
        <div className="hs" style={{display:"flex",gap:10,overflowX:"auto",paddingBottom:4}}>
          {ACTIVE_DISCOVER.slice(0,6).map(ev=><div key={ev.id} onClick={()=>setTab("discover")} style={{minWidth:200,padding:"14px",borderRadius:16,cursor:"pointer",background:t.card,border:`1px solid ${t.bd}`,flexShrink:0}}>
            <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}><span style={{fontSize:20}}>{ev.emoji}</span><Tg>{ev.tag}</Tg></div>
            <div style={{fontWeight:700,fontSize:13,marginBottom:3,lineHeight:1.3}}>{ev.title}</div>
            <div style={{fontSize:11,color:t.sub}}>{ev.venue}</div>
          </div>)}
        </div>
      </div>}

      {/* ══════ CALENDAR ══════ */}
      {tab==="calendar"&&<div style={{padding:"14px 20px"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
          <button onClick={()=>navMonth(-1)} style={{width:36,height:36,borderRadius:11,border:`1.5px solid ${t.bd}`,background:t.soft,color:t.tx,cursor:"pointer",fontSize:17,display:"flex",alignItems:"center",justifyContent:"center"}}>‹</button>
          <div style={{textAlign:"center"}}><div style={{fontFamily:t.hf,fontSize:22,fontWeight:500}}>{MONTHS[cMonth]}</div><div style={{fontSize:11,color:t.sub,marginTop:1}}>{cYear}</div></div>
          <button onClick={()=>navMonth(1)} style={{width:36,height:36,borderRadius:11,border:`1.5px solid ${t.bd}`,background:t.soft,color:t.tx,cursor:"pointer",fontSize:17,display:"flex",alignItems:"center",justifyContent:"center"}}>›</button>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:4}}>
          {DAYS.map(d=><div key={d} style={{textAlign:"center",fontSize:10,fontWeight:600,color:t.sub,padding:"2px 0",textTransform:"uppercase"}}>{d}</div>)}
        </div>
        <div className="fu" style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3}}>
          {monthDays.map((day,i)=>{if(!day)return <div key={`e${i}`} />;const key=dk(cYear,cMonth,day),isT=key===todayStr,evs=events[key]||[];
            return <button key={i} onClick={()=>openAdd(key)} style={{aspectRatio:"1",borderRadius:12,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,border:isT?`2px solid ${t.acc}`:evs.length?`1px solid ${t.bd}`:"1px solid transparent",background:isT?t.tBg:evs.length?t.soft:"transparent",color:isT?t.tTx:t.tx,fontFamily:"'Sora'",boxShadow:isT?t.glow:"none"}}>
              <span style={{fontSize:13,fontWeight:isT?700:evs.length?600:400}}>{day}</span>
              {evs.length>0&&<div style={{display:"flex",gap:2}}>{evs.slice(0,3).map((e,j)=><div key={j} style={{width:4,height:4,borderRadius:"50%",background:isT?t.tTx:getCat(getTags(e)[0]).color}} />)}</div>}
            </button>;})}
        </div>
        <div style={{marginTop:16}}>
          <h3 style={{fontSize:12,fontWeight:600,color:t.sub,marginBottom:8,textTransform:"uppercase"}}>Events in {MONTHS[cMonth]}</h3>
          {(()=>{const mEvs=Object.entries(events).filter(([k])=>k.startsWith(`${cYear}-${String(cMonth+1).padStart(2,"0")}`)).sort((a,b)=>a[0].localeCompare(b[0]));
            if(!mEvs.length)return <p style={{fontSize:13,color:t.sub,padding:"14px 0"}}>No events — tap a date to add one</p>;
            return mEvs.map(([key,evs])=>{const d=new Date(key+"T00:00:00");
              return evs.map((ev,j)=><button key={`${key}-${j}`} onClick={()=>openView(key,j)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",textAlign:"left",padding:"10px 12px",borderRadius:13,marginBottom:4,cursor:"pointer",background:t.card,border:`1px solid ${t.bd}`,color:t.tx,fontFamily:"'Sora'"}}>
                <div style={{minWidth:32,textAlign:"center"}}><div style={{fontSize:15,fontWeight:700,lineHeight:1}}>{d.getDate()}</div><div style={{fontSize:9,color:t.sub,fontWeight:600,textTransform:"uppercase"}}>{DAYS[(d.getDay()+6)%7]}</div></div>
                <div style={{width:1,height:26,background:t.bd}} />
                <span style={{fontSize:18}}>{getTagEmojis(ev)}</span>
                <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{ev.title}</div>
                <div style={{fontSize:11,color:t.sub}}>{getTags(ev).map(tg=>getCat(tg).label).join(" · ")}{ev.time?` · ${ev.time}`:""}{ev.duration?` · ${ev.duration}`:""}</div></div>
                {ev.rating>0&&<span style={{fontSize:10,color:t.acc}}>{stars(ev.rating,10)}</span>}
              </button>);});})()}
        </div>
      </div>}

      {/* ══════ DISCOVER ══════ */}
      {tab==="discover"&&<div style={{padding:"14px 20px"}}>
        <div className="fu" style={{marginBottom:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div><h2 style={{fontFamily:t.hf,fontSize:22,fontWeight:500,marginBottom:3}}>What's On in London</h2>
              <p style={{fontSize:11,color:t.sub}}>{discoverUpdated?`Updated ${new Date(discoverUpdated).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})}`:"Tap refresh for live events"}</p></div>
            <button onClick={refreshDiscover} disabled={refreshing} style={{padding:"8px 14px",borderRadius:10,border:`1.5px solid ${t.chipBd}`,background:t.chip,color:t.acc,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"'Sora'",opacity:refreshing?0.6:1}}>
              <span style={{display:"inline-block",animation:refreshing?"spin 1s linear infinite":"none"}}>🔄</span> {refreshing?"...":"Refresh"}
            </button>
          </div>
          {liveDiscover&&<div style={{display:"flex",alignItems:"center",gap:4,marginTop:6}}><div style={{width:6,height:6,borderRadius:3,background:"#22c55e"}} /><span style={{fontSize:10,color:"#22c55e",fontWeight:600}}>LIVE</span></div>}
        </div>
        <div className="hs" style={{display:"flex",gap:5,overflowX:"auto",paddingBottom:4,marginBottom:12}}>
          {[{id:"all",l:"All"},{id:"saved",l:"❤️ Saved"},{id:"nearyou",l:"📍 Near"},{id:"dining",l:"🍽️ Dining"},{id:"nightout",l:"🎶 Music"},{id:"culture",l:"🎷 Jazz"},{id:"fitness",l:"🧊 Wellness"},{id:"work",l:"💡 Tech"}].map(f=>
            <button key={f.id} onClick={()=>setDiscFilter(f.id)} style={{padding:"6px 12px",borderRadius:9,whiteSpace:"nowrap",cursor:"pointer",fontFamily:"'Sora'",border:`1.5px solid ${discFilter===f.id?t.acc:t.chipBd}`,background:discFilter===f.id?t.chipA:t.chip,color:discFilter===f.id?"#fff":t.tx,fontSize:11,fontWeight:500}}>{f.l}</button>)}
        </div>
        {filteredDisc.map((ev,i)=><div key={ev.id||i} style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:16,backdropFilter:"blur(20px)",padding:"14px",marginBottom:8}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
            <div style={{display:"flex",alignItems:"center",gap:8,flex:1}}><span style={{fontSize:22}}>{ev.emoji}</span><div><div style={{fontWeight:700,fontSize:14}}>{ev.title}</div><div style={{fontSize:11,color:t.sub,marginTop:1}}>{ev.venue} · {ev.area}</div></div></div>
            <button onClick={()=>toggleSaved(ev.id)} style={{background:"none",border:"none",cursor:"pointer",fontSize:17,filter:saved.includes(ev.id)?"none":"grayscale(1) opacity(0.35)"}}>❤️</button>
          </div>
          <p style={{fontSize:12,lineHeight:1.5,opacity:0.8,marginBottom:8}}>{ev.desc}</p>
          <div style={{display:"flex",gap:5,flexWrap:"wrap"}}><Tg>{ev.tag}</Tg><Tg style={{background:t.soft,color:t.sub}}>{ev.date}</Tg><Tg style={{background:"transparent",color:t.sub,border:`1px solid ${t.bd}`}}>via {ev.src}</Tg></div>
        </div>)}
      </div>}

      {/* ══════ INSIGHTS ══════ */}
      {tab==="insights"&&<div style={{padding:"14px 20px"}}>
        {analytics.total===0?<div style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:18,padding:"36px 20px",textAlign:"center"}}><div style={{fontSize:38,marginBottom:10}}>✨</div><p style={{fontSize:14,color:t.sub}}>Add events to unlock insights!</p></div>
        :<>
          {/* Sub-tabs */}
          <div style={{display:"flex",gap:4,marginBottom:14,background:t.soft,borderRadius:12,padding:3}}>
            {[["stats","📊 Stats"],["rankings","🏆 Rankings"],["map","📍 Map"],["gallery","📸 Gallery"]].map(([k,l])=>
              <button key={k} onClick={()=>setInsightTab(k)} style={{flex:1,padding:"8px 0",borderRadius:9,border:"none",cursor:"pointer",fontSize:11,fontWeight:insightTab===k?600:500,fontFamily:"'Sora'",background:insightTab===k?t.card:"transparent",color:insightTab===k?t.acc:t.sub,boxShadow:insightTab===k?"0 2px 8px rgba(0,0,0,0.06)":"none"}}>{l}</button>)}
          </div>

          {insightTab==="stats"&&<>
            <div className="fu" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
              {[{v:analytics.total,l:"Total Events",e:"📊"},{v:analytics.weekOut,l:"Out This Week",e:"🚀"},{v:analytics.topPeople.length,l:"People",e:"👥"},{v:analytics.topCats.length,l:"Categories",e:"🎯"}].map((s,i)=>
                <div key={i} style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:16,padding:"13px"}}><div style={{fontSize:17,marginBottom:3}}>{s.e}</div><div style={{fontSize:24,fontWeight:700,fontFamily:t.hf,color:t.acc}}>{s.v}</div><div style={{fontSize:10,color:t.sub}}>{s.l}</div></div>)}
            </div>
            {analytics.topCats.length>0&&<div style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:16,padding:"14px",marginBottom:10}}>
              <h3 style={{fontSize:13,fontWeight:600,marginBottom:10}}>🎯 Activities</h3>
              {analytics.topCats.slice(0,6).map(([cid,cnt])=>{const cat=getCat(cid);return <div key={cid} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><span style={{fontSize:15,width:22}}>{cat.emoji}</span><div style={{flex:1}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:12,fontWeight:500}}>{cat.label}</span><span style={{fontSize:11,color:t.sub}}>{cnt}</span></div><div style={{height:5,borderRadius:3,background:t.bar,overflow:"hidden"}}><div style={{height:"100%",borderRadius:3,background:`linear-gradient(90deg,${cat.color},${t.acc})`,width:`${(cnt/analytics.maxCat)*100}%`}} /></div></div></div>;})}
            </div>}
            {analytics.topPeople.length>0&&<div style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:16,padding:"14px",marginBottom:10}}>
              <h3 style={{fontSize:13,fontWeight:600,marginBottom:10}}>👥 People</h3>
              {analytics.topPeople.slice(0,8).map(([name,cnt])=><div key={name} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                <div style={{width:26,height:26,borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center",background:`linear-gradient(135deg,${t.med},${t.soft})`,fontSize:11,fontWeight:700,color:t.acc}}>{name.charAt(0).toUpperCase()}</div>
                <div style={{flex:1}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}><span style={{fontSize:12,fontWeight:500}}>{name}</span><span style={{fontSize:11,color:t.sub}}>{cnt}×</span></div><div style={{height:4,borderRadius:2,background:t.bar,overflow:"hidden"}}><div style={{height:"100%",borderRadius:2,background:t.acc,width:`${(cnt/analytics.maxPerson)*100}%`}} /></div></div>
              </div>)}
            </div>}
            {/* Manifestation */}
            <div style={{padding:"18px 16px",borderRadius:16,textAlign:"center",background:`linear-gradient(135deg,${t.acc}11,${t.acc2}18)`,border:`1px solid ${t.acc}22`,marginBottom:10}}>
              <div style={{fontSize:20,marginBottom:4}}>{MANIFESTATIONS[Math.floor(Date.now()/86400000)%MANIFESTATIONS.length].icon}</div>
              <p style={{fontFamily:t.hf,fontSize:17,fontWeight:500,fontStyle:"italic",lineHeight:1.5,opacity:0.9}}>"{MANIFESTATIONS[Math.floor(Date.now()/86400000)%MANIFESTATIONS.length].text}"</p>
            </div>
          </>}

          {insightTab==="rankings"&&<>
            <h3 style={{fontSize:14,fontWeight:600,marginBottom:12}}>🏆 Our Restaurant Rankings</h3>
            {analytics.ranked.length===0?<p style={{color:t.sub,fontSize:13,padding:"20px 0"}}>Rate your dining events to build your rankings!</p>
            :analytics.ranked.map((ev,i)=><div key={i} style={{background:t.card,border:`1px solid ${t.bd}`,borderRadius:14,padding:"14px",marginBottom:8,display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:32,height:32,borderRadius:10,background:`linear-gradient(135deg,${t.acc},${t.acc2})`,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:14,flexShrink:0}}>#{i+1}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:600,fontSize:14}}>{ev.title}</div>
                <div style={{fontSize:12,color:t.acc,marginTop:2}}>{stars(ev.rating)}</div>
                <div style={{display:"flex",gap:5,marginTop:4,flexWrap:"wrap"}}>
                  {ev.foodType&&<Tg>{ev.foodType}</Tg>}
                  {ev.priceRange&&<Tg style={{background:t.soft,color:t.sub}}>{ev.priceRange}</Tg>}
                  <Tg style={{background:"transparent",color:t.sub,border:`1px solid ${t.bd}`}}>{new Date(ev.date+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</Tg>
                </div>
              </div>
              {ev.images&&ev.images[0]&&<img src={ev.images[0]} style={{width:48,height:48,borderRadius:10,objectFit:"cover"}} />}
            </div>)}
          </>}

          {insightTab==="map"&&<>
            <h3 style={{fontSize:14,fontWeight:600,marginBottom:12}}>📍 Places We've Been</h3>
            <MiniMap events={events} t={t} />
          </>}

          {insightTab==="gallery"&&<>
            <h3 style={{fontSize:14,fontWeight:600,marginBottom:12}}>📸 Our Memories</h3>
            {analytics.allImages.length===0?<p style={{color:t.sub,fontSize:13,padding:"20px 0"}}>Add photos to your events to build your gallery!</p>
            :<div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:4}}>
              {analytics.allImages.map((item,i)=><div key={i} style={{position:"relative",borderRadius:10,overflow:"hidden",aspectRatio:"1"}}>
                <img src={item.img} style={{width:"100%",height:"100%",objectFit:"cover"}} />
                <div style={{position:"absolute",bottom:0,left:0,right:0,padding:"16px 6px 4px",background:"linear-gradient(transparent,rgba(0,0,0,0.5))",color:"#fff",fontSize:9,fontWeight:600}}>{item.title}</div>
              </div>)}
            </div>}
          </>}
        </>}
      </div>}

      {/* ══════ VIEW MODAL ══════ */}
      {modal==="view"&&viewEv&&<div onClick={()=>setModal(null)} style={{position:"fixed",inset:0,background:t.ov,backdropFilter:"blur(14px)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:999,animation:"fadeIn 0.2s"}}>
        <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:440,maxHeight:"90vh",overflowY:"auto",background:t.card,backdropFilter:"blur(30px)",borderRadius:"22px 22px 0 0",border:`1px solid ${t.bd}`,padding:"16px 20px 28px",animation:"scaleIn 0.3s"}}>
          <div style={{width:30,height:3,borderRadius:2,background:t.sub,opacity:0.2,margin:"0 auto 12px"}} />
          {/* Images */}
          {viewEv.images&&viewEv.images.length>0&&<div className="hs" style={{display:"flex",gap:6,overflowX:"auto",marginBottom:14}}>
            {viewEv.images.map((img,i)=><img key={i} src={img} style={{height:160,borderRadius:12,objectFit:"cover",flexShrink:0}} />)}
          </div>}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:4}}>
            <h2 style={{fontFamily:t.hf,fontSize:22,fontWeight:500,flex:1}}>{viewEv.title}</h2>
            {viewEv.rating>0&&<span style={{fontSize:14,color:t.acc}}>{stars(viewEv.rating)}</span>}
          </div>
          <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:10}}>
            {getTags(viewEv).map(tg=><Tg key={tg}>{getCat(tg).emoji} {getCat(tg).label}</Tg>)}
          </div>
          <div style={{fontSize:13,color:t.sub,marginBottom:12,lineHeight:1.6}}>
            <div>📅 {new Date(viewEv.date+"T00:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}</div>
            {viewEv.time&&<div>🕐 {viewEv.time}</div>}
            {viewEv.duration&&<div>⏱️ {viewEv.duration}</div>}
            {viewEv.people&&<div>👥 {viewEv.people}</div>}
            {viewEv.address&&<div>📍 {viewEv.address}</div>}
            {viewEv.foodType&&<div>🍽️ {viewEv.foodType}{viewEv.priceRange?` · ${viewEv.priceRange}`:""}</div>}
            {viewEv.notes&&<div style={{marginTop:6,fontStyle:"italic",opacity:0.7}}>"{viewEv.notes}"</div>}
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={delEv} style={{padding:"12px 0",borderRadius:12,flex:1,cursor:"pointer",fontFamily:"'Sora'",border:"1.5px solid rgba(239,68,68,0.25)",background:"rgba(239,68,68,0.06)",color:"#ef4444",fontSize:14,fontWeight:600}}>Delete</button>
            <button onClick={openEdit} style={{padding:"12px 0",borderRadius:12,flex:2,border:"none",cursor:"pointer",fontFamily:"'Sora'",background:`linear-gradient(135deg,${t.acc},${t.acc2})`,color:"#fff",fontSize:14,fontWeight:700,boxShadow:t.glow}}>Edit Event</button>
          </div>
        </div>
      </div>}

      {/* ══════ ADD/EDIT MODAL ══════ */}
      {(modal==="add"||modal==="edit")&&<div onClick={()=>setModal(null)} style={{position:"fixed",inset:0,background:t.ov,backdropFilter:"blur(14px)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:999,animation:"fadeIn 0.2s"}}>
        <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:440,maxHeight:"90vh",overflowY:"auto",background:t.card,backdropFilter:"blur(30px)",borderRadius:"22px 22px 0 0",border:`1px solid ${t.bd}`,padding:"16px 20px 28px",animation:"scaleIn 0.3s"}}>
          <div style={{width:30,height:3,borderRadius:2,background:t.sub,opacity:0.2,margin:"0 auto 12px"}} />
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <h2 style={{fontFamily:t.hf,fontSize:20,fontWeight:500}}>{modal==="edit"?"Edit Event":"New Event"}</h2>
            {selDate&&<Tg>{new Date(selDate+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})}</Tg>}
          </div>
          <div style={{marginBottom:11}}><Lbl>What's happening</Lbl><input value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="e.g. Dinner at Moro..." autoFocus /></div>
          <div style={{display:"flex",gap:8,marginBottom:11}}>
            <div style={{flex:1}}><Lbl>Time</Lbl><input type="time" value={form.time} onChange={e=>setForm(f=>({...f,time:e.target.value}))} /></div>
            <div style={{flex:1}}><Lbl>Duration</Lbl><input value={form.duration} onChange={e=>setForm(f=>({...f,duration:e.target.value}))} placeholder="e.g. 2 hours, 3 days..." />
              <div style={{display:"flex",gap:4,marginTop:6,flexWrap:"wrap"}}>{["1 hour","2 hours","Half day","Full day","Weekend","1 week","2 weeks"].map(d=><button key={d} onClick={()=>setForm(f=>({...f,duration:d}))} style={{padding:"4px 8px",borderRadius:7,border:`1px solid ${form.duration===d?t.acc:t.chipBd}`,background:form.duration===d?t.chipA:t.chip,color:form.duration===d?"#fff":t.tx,fontSize:10,fontWeight:500,cursor:"pointer",fontFamily:"'Sora'"}}>{d}</button>)}</div>
            </div>
          </div>
          <div style={{marginBottom:11}}><Lbl>Tags (select multiple)</Lbl>
            <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{CATS.map(cat=><button key={cat.id} onClick={()=>toggleTag(cat.id)} style={{padding:"5px 9px",borderRadius:8,cursor:"pointer",fontFamily:"'Sora'",border:`1.5px solid ${form.tags.includes(cat.id)?t.acc:t.chipBd}`,background:form.tags.includes(cat.id)?t.chipA:t.chip,color:form.tags.includes(cat.id)?"#fff":t.tx,fontSize:11,fontWeight:500}}>{cat.emoji} {cat.label}</button>)}</div>
          </div>
          <div style={{marginBottom:11}}><Lbl>Who's involved</Lbl><input value={form.people} onChange={e=>setForm(f=>({...f,people:e.target.value}))} placeholder="Jake, Mum, Sarah (comma-separated)" /></div>
          {/* Rating — show if dining tag */}
          {form.tags.includes("dining")&&<>
            <div style={{marginBottom:11}}><Lbl>Rating</Lbl>
              <div style={{display:"flex",gap:4}}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setForm(f=>({...f,rating:f.rating===n?0:n}))} style={{fontSize:24,background:"none",border:"none",cursor:"pointer",color:n<=form.rating?t.acc:t.bd,transition:"color 0.15s"}}>{n<=form.rating?"★":"☆"}</button>)}</div>
            </div>
            <div style={{display:"flex",gap:8,marginBottom:11}}>
              <div style={{flex:1}}><Lbl>Food Type</Lbl><select value={form.foodType} onChange={e=>setForm(f=>({...f,foodType:e.target.value}))}><option value="">Select...</option>{FOOD_TYPES.map(f=><option key={f} value={f}>{f}</option>)}</select></div>
              <div style={{flex:1}}><Lbl>Price</Lbl><div style={{display:"flex",gap:4}}>{PRICE_RANGES.map(p=><button key={p} onClick={()=>setForm(f=>({...f,priceRange:f.priceRange===p?"":p}))} style={{flex:1,padding:"10px 0",borderRadius:8,border:`1.5px solid ${form.priceRange===p?t.acc:t.chipBd}`,background:form.priceRange===p?t.chipA:t.chip,color:form.priceRange===p?"#fff":t.tx,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Sora'"}}>{p}</button>)}</div></div>
            </div>
          </>}
          {/* Location */}
          <div style={{marginBottom:11}}><Lbl>Location</Lbl>
            <div style={{display:"flex",gap:6}}>
              <input value={form.address} onChange={e=>setForm(f=>({...f,address:e.target.value}))} placeholder="Address or place name" style={{flex:1}} onBlur={searchAddress} />
              <button onClick={addLocation} style={{padding:"10px 12px",borderRadius:12,border:`1.5px solid ${t.chipBd}`,background:t.chip,color:t.tx,cursor:"pointer",fontSize:14,flexShrink:0}}>📍</button>
            </div>
            {form.lat&&<p style={{fontSize:10,color:t.sub,marginTop:4}}>✓ Location saved ({form.lat.toFixed(4)}, {form.lng.toFixed(4)})</p>}
          </div>
          {/* Photos */}
          <div style={{marginBottom:11}}><Lbl>Photos (max 6)</Lbl>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {form.images.map((img,i)=><div key={i} style={{position:"relative",width:64,height:64,borderRadius:10,overflow:"hidden"}}>
                <img src={img} style={{width:"100%",height:"100%",objectFit:"cover"}} />
                <button onClick={()=>removeImage(i)} style={{position:"absolute",top:2,right:2,width:20,height:20,borderRadius:10,background:"rgba(0,0,0,0.5)",color:"#fff",border:"none",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
              </div>)}
              {form.images.length<6&&<label style={{width:64,height:64,borderRadius:10,border:`2px dashed ${t.bd}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:22,color:t.sub}}>
                +<input type="file" accept="image/*" multiple onChange={addImage} style={{display:"none"}} />
              </label>}
            </div>
          </div>
          <div style={{marginBottom:16}}><Lbl>Notes</Lbl><textarea value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Booking ref, what to bring..." rows={2} /></div>
          <div style={{display:"flex",gap:8}}>
            {modal==="edit"&&<button onClick={delEv} style={{padding:"12px 0",borderRadius:12,flex:1,cursor:"pointer",fontFamily:"'Sora'",border:"1.5px solid rgba(239,68,68,0.25)",background:"rgba(239,68,68,0.06)",color:"#ef4444",fontSize:14,fontWeight:600}}>Delete</button>}
            <button onClick={saveEv} style={{padding:"12px 0",borderRadius:12,flex:2,border:"none",cursor:"pointer",fontFamily:"'Sora'",background:`linear-gradient(135deg,${t.acc},${t.acc2})`,color:"#fff",fontSize:14,fontWeight:700,boxShadow:t.glow}}>{modal==="edit"?"Save Changes":"Add Event"}</button>
          </div>
        </div>
      </div>}
    </div>);
}
