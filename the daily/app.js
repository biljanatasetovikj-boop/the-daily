/* The Daily — frontend. Reads editions from /api/edition, renders the deck,
   persists kept items, and lets you browse the archive of past editions.
   Falls back to a bundled edition if the API isn't reachable (e.g. opened
   as a bare file before deploy). */

const TOPICS = {
  culture:{label:"Across cultures",color:"#e08a5b"},
  remote:{label:"Remote work",color:"#6fb3a8"},
  hcn:{label:"Non-relocating",color:"#8f8ad6"},
};

// bundled fallback so the app never shows empty, even opened as a local file
const BUNDLED = { date:"preview", items:[
  {topic:"culture",kind:"Framework",title:"The Culture Map, in eight scales",by:"Erin Meyer",blurb:"Culture as relative positioning across eight behavioural scales. Friction starts the moment you assume others sit where you do.",source:"erinmeyer.com",url:"https://erinmeyer.com/books/the-culture-map/"},
  {topic:"remote",kind:"Handbook",title:"If it isn't written down, it doesn't exist",by:"GitLab",blurb:"The most extensive open documentation of async-first work anywhere — handbook-first, everyone reading the same source.",source:"handbook.gitlab.com",url:"https://handbook.gitlab.com/handbook/company/culture/all-remote/"},
  {topic:"hcn",kind:"Review",title:"Five decades of the people who never left",by:"Journal of World Business",blurb:"A systematic review of 52 years of research on host-country nationals — the largest, most under-studied group in any multinational.",source:"ScienceDirect",url:"https://www.sciencedirect.com/science/article/abs/pii/S1090951622000748"},
  {topic:"remote",kind:"Essay",title:"Speed comes from compression",by:"Darren Murph",blurb:"Async isn't slow. It removes scheduling latency, parallelizes decisions across zones, and leaves a durable record.",source:"When Notes Fly",url:"https://whennotesfly.com/culture/remote-work/async-communication-playbook-for-distributed-teams"},
  {topic:"culture",kind:"Field notes",title:"Trust built two different ways",by:"Tarika Vaswani",blurb:"Some colleagues trust through competence, others through connection — and a 'dream' global team kept stalling until that was seen.",source:"FocusU",url:"https://focusu.com/blog/book-review-navigating-cultural-differences-with-the-culture-map/"},
]};

const KEEP_KEY = "stacks.kept.v1";
const loadKeeps = ()=>{try{return JSON.parse(localStorage.getItem(KEEP_KEY))||[]}catch{return[]}};
const saveKeeps = a=>{try{localStorage.setItem(KEEP_KEY,JSON.stringify(a))}catch{}};

let edition = null, pos = 0, kept = [];
let viewingArchive = false;

const $ = id=>document.getElementById(id);
const deck=$("deck"), progress=$("progress"), cnt=$("cnt"), clbl=$("clbl"),
  swipehint=$("swipehint"), controls=$("controls"), done=$("done"), loading=$("loading");

async function api(path){
  const r = await fetch(path, {headers:{"accept":"application/json"}});
  if(!r.ok) throw new Error("bad "+r.status);
  return r.json();
}

async function loadEdition(date){
  reset();
  loading.style.display="flex";
  try{
    edition = await api("/api/edition" + (date?`?date=${date}`:""));
    if(!edition.items || !edition.items.length) throw new Error("empty");
  }catch{
    edition = BUNDLED; // graceful offline/preview mode
  }
  loading.style.display="none";
  buildChrome();
  renderCards();
}

function reset(){
  pos=0; done.classList.remove("show"); controls.style.display="none";
  swipehint.style.display=""; swipehint.style.opacity="1";
  progress.innerHTML=""; deck.querySelectorAll(".card").forEach(c=>c.remove());
}

function buildChrome(){
  const d = edition.date==="preview" ? new Date() : new Date(edition.date+"T00:00:00");
  $("ed-date").textContent = d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}).toUpperCase()
    + (viewingArchive ? " · ARCHIVE" : "");
  clbl.textContent = viewingArchive ? "past edition" : "today's edition · then you're done";
  edition.items.forEach(()=>{const p=document.createElement("div");p.className="pip";p.innerHTML="<i></i>";progress.appendChild(p);});
  controls.style.display="flex";
}

function renderCards(){
  deck.querySelectorAll(".card").forEach(c=>c.remove());
  for(let d=Math.min(pos+2,edition.items.length-1); d>=pos; d--){
    const it=edition.items[d], depth=d-pos;
    const card=document.createElement("article");
    card.className="card";
    card.style.zIndex=String(50-depth);
    card.style.transform=`translateY(${depth*10}px) scale(${1-depth*0.03})`;
    card.style.opacity= depth>1?"0":"1";
    const tp=TOPICS[it.topic]||{label:it.topic,color:"#888"};
    card.innerHTML=`
      <span class="topic"><span class="dot" style="background:${tp.color}"></span>${tp.label}</span>
      <h2>${esc(it.title)}</h2>
      <div class="by">${esc(it.by)}</div>
      <div class="blurb">${esc(it.blurb)}</div>
      <div class="kind">${esc(it.kind||"Article")}</div>
      <div class="foot"><span class="src">${esc(it.source||"")}</span>
        <a class="open" href="${it.url}" target="_blank" rel="noopener">Read →</a></div>`;
    if(depth===0) attachSwipe(card);
    deck.appendChild(card);
  }
  updateChrome();
}
function esc(s){return String(s||"").replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]))}

function updateChrome(){
  cnt.textContent = `${Math.min(pos+1,edition.items.length)} / ${edition.items.length}`;
  [...progress.children].forEach((p,i)=>{p.className="pip"+(i<pos?" done":i===pos?" active":"");});
}

function attachSwipe(card){
  let sx=0,sy=0,dx=0,dy=0,drag=false;
  const start=e=>{const p=e.touches?e.touches[0]:e;sx=p.clientX;sy=p.clientY;drag=true;card.style.transition="none";};
  const move=e=>{if(!drag)return;const p=e.touches?e.touches[0]:e;dx=p.clientX-sx;dy=p.clientY-sy;
    if(Math.abs(dx)>Math.abs(dy)){card.style.transform=`translateX(${dx}px) rotate(${dx*0.04}deg)`;card.style.opacity=String(1-Math.abs(dx)/400);}};
  const end=()=>{if(!drag)return;drag=false;card.style.transition="transform .35s cubic-bezier(.2,.8,.25,1),opacity .35s";
    if(Math.abs(dx)>90){const dir=dx>0?1:-1;card.style.transform=`translateX(${dir*600}px) rotate(${dir*18}deg)`;card.style.opacity="0";
      if(dir>0) keepCurrent(); setTimeout(advance,180);
    }else{card.style.transform="translateY(0) scale(1)";card.style.opacity="1";}
    dx=dy=0;};
  card.addEventListener("touchstart",start,{passive:true});
  card.addEventListener("touchmove",move,{passive:true});
  card.addEventListener("touchend",end);
  card.addEventListener("mousedown",start);
  window.addEventListener("mousemove",move);
  window.addEventListener("mouseup",end);
}

function keepCurrent(){
  const it=edition.items[pos]; if(!it) return;
  kept = loadKeeps();
  if(!kept.some(k=>k.url===it.url)){kept.push({title:it.title,url:it.url,topic:it.topic,savedAt:Date.now()});saveKeeps(kept);}
}
function advance(){pos++; if(pos>0){swipehint.style.opacity="0";}
  if(pos>=edition.items.length){showDone();}else{renderCards();}}

$("btn-next").onclick=()=>{const c=deck.querySelector(".card");if(c){c.style.transition="transform .35s,opacity .35s";c.style.transform="translateX(-600px) rotate(-18deg)";c.style.opacity="0";setTimeout(advance,180);}};
$("btn-skip").onclick=()=>$("btn-next").onclick();
$("btn-keep").onclick=()=>{const c=deck.querySelector(".card");if(c){keepCurrent();c.style.transition="transform .35s,opacity .35s";c.style.transform="translateX(600px) rotate(18deg)";c.style.opacity="0";setTimeout(advance,180);}};

function showDone(){
  controls.style.display="none"; swipehint.style.display="none";
  $("done-title").textContent = viewingArchive ? "End of that edition." : "That's today's edition.";
  $("done-sub").textContent = viewingArchive
    ? "You were reading from the archive. Head back to today whenever you like."
    : "Five things, chosen — no feed, no more. Come back tomorrow for a fresh set.";
  const all = loadKeeps();
  const list=$("kept-list");
  if(all.length){
    list.innerHTML="<h4>Kept for later</h4>"+all.slice().reverse().slice(0,8).map(it=>{
      const c=(TOPICS[it.topic]||{}).color||"#888";
      return `<div class="kept-item"><span class="kd" style="background:${c}"></span><a href="${it.url}" target="_blank" rel="noopener">${esc(it.title)}</a></div>`;
    }).join("");
  }else{
    list.innerHTML='<h4>Nothing kept yet</h4><div class="kept-item" style="border:none;color:var(--fg-faint);font-size:13.5px">Swipe right on anything you want to keep.</div>';
  }
  done.classList.add("show");
  startCountdown();
}
function startCountdown(){
  const el=$("countdown");
  const tick=()=>{const now=new Date();const mid=new Date(now);mid.setHours(24,0,0,0);
    let s=Math.floor((mid-now)/1000);const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);el.textContent=`${h}h ${m}m`;};
  tick(); clearInterval(window.__cd); window.__cd=setInterval(tick,30000);
}

// ---- archive drawer ----
const drawer=$("drawer"), scrim=$("scrim");
async function openArchive(){
  scrim.classList.add("show"); drawer.classList.add("show");
  const list=$("drawer-list"); list.innerHTML='<div class="arch-empty">loading…</div>';
  try{
    const {editions}=await api("/api/edition?list=1");
    const today=new Date().toISOString().slice(0,10);
    const past=(editions||[]).filter(d=>d!==today);
    if(!past.length){list.innerHTML='<div class="arch-empty">No past editions yet.<br>Come back tomorrow — today\u2019s will be here.</div>';return;}
    list.innerHTML=past.map(d=>{
      const dd=new Date(d+"T00:00:00");
      const label=dd.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
      return `<div class="arch-row" data-d="${d}"><span class="d">${label}</span><span class="meta">${d}</span></div>`;
    }).join("");
    list.querySelectorAll(".arch-row").forEach(r=>r.onclick=()=>{closeArchive();viewingArchive=true;loadEdition(r.dataset.d);});
  }catch{
    list.innerHTML='<div class="arch-empty">Archive needs the live app.<br>Deploy to Vercel to browse past editions.</div>';
  }
}
function closeArchive(){scrim.classList.remove("show");drawer.classList.remove("show");}
$("archive-btn").onclick=openArchive;
$("open-archive").onclick=openArchive;
$("drawer-close").onclick=closeArchive;
scrim.onclick=closeArchive;

// tapping the masthead returns to today
$("ed-date").parentElement.querySelector("b").onclick=()=>{if(viewingArchive){viewingArchive=false;loadEdition();}};

// ---- boot ----
loadEdition();
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}
