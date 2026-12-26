
let DATA=[];
const BATCHES=["Summer 2027","Winter 2027","Fall 2026","Summer 2026","Spring 2026","Winter 2026","Fall 2025","Summer 2025","Spring 2025","Winter 2025"];
let sel=null,tier=null,sf=null;
const SK="ycOutreachSent";let SENT=JSON.parse(localStorage.getItem(SK)||"{}");
function saveSent(){localStorage.setItem(SK,JSON.stringify(SENT));}
function mark(u,k,v){const s=SENT[u]||{};if(v)s[k]=new Date().toISOString().slice(0,10);else delete s[k];if(Object.keys(s).length)SENT[u]=s;else delete SENT[u];saveSent();render();if(window.onSentChange)window.onSentChange(u,k,s[k]||null);}
window.getSent=()=>JSON.parse(JSON.stringify(SENT));
window.setSent=st=>{SENT=st;saveSent();if(DATA.length)render();};
function exportSent(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(SENT,null,1)],{type:"application/json"}));a.download="outreach-progress.json";a.click();}
function importSent(f){f.text().then(t=>{const inc=JSON.parse(t);for(const[u,o]of Object.entries(inc)){SENT[u]=Object.assign(SENT[u]||{},o);if(window.onSentChange)for(const[k,v]of Object.entries(o))window.onSentChange(u,k,v);}saveSent();render();});}const esc=s=>(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let bt;
function render(){const q=document.getElementById("q").value.toLowerCase();
let rows=DATA.filter(d=>(!sel||(sel=="MATCH"?d.match:sel=="BEST"?(d.match&&d.tier=="Strong"):d.batch==sel))&&(!q||[d.name,d.one_liner,d.desc,...d.founders.map(f=>f.name)].join(" ").toLowerCase().includes(q)));
if(sel=="MATCH"||sel=="BEST"){rows=rows.filter(d=>sel=="BEST"||!tier||d.tier==tier).sort((a,b)=>a.rank-b.rank);
 const st=d=>SENT[d.url]||{};
 if(sf=="todo")rows=rows.filter(d=>!st(d).email&&!st(d).li);
 if(sf=="email")rows=rows.filter(d=>st(d).email);
 if(sf=="li")rows=rows.filter(d=>st(d).li);
 if(sf=="noemail")rows=rows.filter(d=>!st(d).email&&d.draft&&d.draft.to_email);
 if(sf=="noli")rows=rows.filter(d=>!st(d).li);
 const M=DATA.filter(d=>d.match),ne=M.filter(d=>(SENT[d.url]||{}).email).length,nl=M.filter(d=>(SENT[d.url]||{}).li).length,na=M.filter(d=>SENT[d.url]).length;
 document.getElementById("prog").innerHTML=`<b>Progress:</b> ${na} of ${M.length} companies contacted · ✉ ${ne} emails · ${nl} LinkedIn notes`;
 [...document.querySelectorAll("#sfb button")].forEach(e=>e.classList.toggle("on",(sf||"")==e.dataset.s));}
document.getElementById("mi").style.display=(sel=="MATCH"||sel=="BEST")?"block":"none";{const M=DATA.filter(d=>d.match);document.getElementById("mtot").textContent=M.length;document.querySelectorAll(".tc").forEach(e=>e.textContent=e.dataset.t?M.filter(d=>d.tier==e.dataset.t).length:M.length);}[...document.querySelectorAll("#tiers button")].forEach(e=>e.classList.toggle("on",(tier||"")==e.dataset.t));
[...bt.children].forEach(e=>e.classList.toggle("on",(sel||"All")==e.dataset.b));
document.getElementById("cnt").textContent=`${rows.length} companies`;
document.getElementById("list").innerHTML=rows.map(d=>`<div class="row${SENT[d.url]&&SENT[d.url].email&&SENT[d.url].li?" done":""}"><div class="l"><a href="${esc(d.url)}" target="_blank">${esc(d.name)}</a><div class="tags"><span class="b">${esc(d.batch)}</span>${d.match?`<span class="mt ${d.tier.toLowerCase()}">★ ${d.tier} match</span>`:""}${d.hiring?`<span class="mt hire">Hiring</span>`:""}</div>${d.match?`<div class="sent">
<label><input type="checkbox" ${(SENT[d.url]||{}).email?"checked":""} onchange="mark('${esc(d.url)}','email',this.checked)"> Email sent${(SENT[d.url]||{}).email?` <small>${SENT[d.url].email}</small>`:""}</label>
<label><input type="checkbox" ${(SENT[d.url]||{}).li?"checked":""} onchange="mark('${esc(d.url)}','li',this.checked)"> LinkedIn sent${(SENT[d.url]||{}).li?` <small>${SENT[d.url].li}</small>`:""}</label></div>`:""}</div>
<div class="r"><div class="f">${d.founders.length?d.founders.map((f,fi)=>`<div class="fo">${esc(f.name)}${f.title?` <small>(${esc(f.title)})</small>`:""} ${f.linkedin?`<a class="li" href="${esc(/^https?:/.test(f.linkedin)?f.linkedin:"https://"+f.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>`:'<small class="none">no LinkedIn listed</small>'}${f.email?` <button class="em" title="Copy email address" onclick="cp(this,'${esc(f.email)}')">✉ ${esc(f.email)}</button>`:""}${f.note?`<div class="fn"><div class="yb"><b>YC bio:</b> ${esc(f.ycbio)}</div><div class="nt"><b>LinkedIn intro message:</b> ${esc(f.note)} <button class="em" onclick="cpN(this,'${esc(d.url)}',${fi})">Copy message (${f.note.length}/300)</button></div></div>`:""}</div>`).join(""):'<span class="none">Founders not listed</span>'}${d.coemail&&d.coemail.length?`<div class="ce">Company email: ${d.coemail.map(e=>`<button class="em" title="Copy email address" onclick="cp(this,'${esc(e)}')">✉ ${esc(e)}</button>`).join(" ")}</div>`:""}</div>
<div class="d"><span class="ol">${esc(d.one_liner)}</span>${d.desc&&d.desc!=d.one_liner?`<p class="desc${d.desc.length>400?" clamp":""}">${esc(d.desc)}</p>${d.desc.length>400?`<button class="more" onclick="const p=this.previousElementSibling;p.classList.toggle('clamp');this.textContent=p.classList.contains('clamp')?'Show more':'Show less'">Show more</button>`:""}`:""}</div>${d.match?`<div class="why"><b>Why it fits you:</b> ${d.why.map(esc).join(" · ")}</div>`:""}${d.draft?`<details class="dr"><summary>✉ Draft message to ${esc(d.draft.to_name)}</summary>
<div class="dl">Subject <button onclick="cp(this,${JSON.stringify(d.draft.subject).replace(/"/g,"&quot;")})">Copy</button></div><div class="ds">${esc(d.draft.subject)}</div>
<div class="dl">Email <button onclick="cp(this,this.parentNode.nextElementSibling.innerText)">Copy email</button>${d.draft.to_email?` <span class="to">To: ${esc(d.draft.to_email)}</span> <button onclick="cp(this,'${esc(d.draft.to_email)}')">Copy address</button> <a class="gm" href="${gmail(d)}" target="_blank" rel="noopener">Open in Gmail ↗</a>`:` <small class="none">no email found: use LinkedIn</small>`}</div><pre class="db">${esc(d.draft.body)}</pre>
<div class="dl">LinkedIn note (${d.draft.linkedin.length}/300) <button onclick="cp(this,this.parentNode.nextElementSibling.innerText)">Copy</button>${d.draft.to_linkedin?` <a class="li" href="${esc(d.draft.to_linkedin)}" target="_blank" rel="noopener">Open LinkedIn ↗</a>`:""}</div><pre class="db">${esc(d.draft.linkedin)}</pre></details>`:""}</div></div>`).join("")}
function gmail(d){return "https://mail.google.com/mail/?view=cm&fs=1&authuser=imbikramsaha%40gmail.com&to="+encodeURIComponent(d.draft.to_email)+"&su="+encodeURIComponent(d.draft.subject)+"&body="+encodeURIComponent(d.draft.body)}
function cpN(b,u,i){cp(b,DATA.find(x=>x.url==u).founders[i].note)}
function cp(b,t){navigator.clipboard.writeText(t).then(()=>{const o=b.textContent;b.textContent='Copied ✓';setTimeout(()=>b.textContent=o,1200)})}
// LinkedIn send queue: one founder at a time, copy + open profile, you send manually.
const QCAP=20;let QSKIP=new Set(),QCUR=null;
const today=()=>new Date().toISOString().slice(0,10);
function qToday(){let n=0;for(const s of Object.values(SENT))for(const[k,v]of Object.entries(s))if(/^l\d+$/.test(k)&&v==today())n++;return n}
function qList(){const out=[];DATA.filter(d=>d.match&&(sel!="BEST"||d.tier=="Strong")&&(sel=="BEST"||!tier||d.tier==tier)).sort((a,b)=>a.rank-b.rank).forEach(d=>{const s=SENT[d.url]||{};if(s.li)return;d.founders.forEach((f,fi)=>{if(f.note&&f.linkedin&&!s["l"+fi]&&!QSKIP.has(d.url+"#"+fi))out.push({d,f,fi})})});return out}
function qUrl(f){return /^https?:/.test(f.linkedin)?f.linkedin:"https://"+f.linkedin}
function qShow(){const L=qList(),n=qToday(),el=document.getElementById("qp");el.style.display="block";QCUR=L[0]||null;
 if(!QCUR){el.innerHTML=`<b>LinkedIn queue</b> <button onclick="qClose()">Close</button><p>Nothing left to send in this view. Sent today: ${n}.</p>`;return}
 const {d,f}=QCUR,over=n>=QCAP;
 el.innerHTML=`<div class="qh"><b>LinkedIn queue</b> <span>${L.length} left · sent today <b>${n}/${QCAP}</b></span> <button onclick="qClose()">Close</button></div>
 ${over?`<p class="qw">You've hit ${QCAP} today. Stopping here keeps your account safe. Pick it up tomorrow.</p>`:""}
 <div class="qc"><b>${esc(f.name)}</b> · ${esc(d.name)} <span class="mt ${d.tier.toLowerCase()}">${d.tier}</span></div>
 <textarea id="qt" class="qm" rows="4" oninput="document.getElementById('qn').textContent=this.value.length+'/300'">${esc(f.note)}</textarea><small id="qn">${f.note.length}/300</small>
 <div class="qb"><button class="mb" ${over?"disabled":""} onclick="qGo(this)">1. Copy message &amp; open LinkedIn ↗</button>
 <button onclick="qDone()">2. Sent ✓ next</button> <button onclick="qSkip()">Skip</button></div>
 <small>On LinkedIn: Connect → Add a note → paste → Send. Then come back and click "Sent".</small>`}
function qGo(b){navigator.clipboard.writeText(document.getElementById("qt").value).then(()=>{b.textContent="Copied ✓ (profile opened)"});window.open(qUrl(QCUR.f),"_blank","noopener")}
function qDone(){const {d,fi}=QCUR;mark(d.url,"l"+fi,true);const s=SENT[d.url]||{};if(d.founders.every((f,i)=>!(f.note&&f.linkedin)||s["l"+i]))mark(d.url,"li",true);qShow()}
function qSkip(){QSKIP.add(QCUR.d.url+"#"+QCUR.fi);qShow()}
function qClose(){document.getElementById("qp").style.display="none"}

window.startDirectory=function(d){DATA=d;bt=document.getElementById("bt");
["All",...BATCHES,"MATCH","BEST"].forEach(b=>{const n=b=="All"?DATA.length:b=="MATCH"?DATA.filter(d=>d.match).length:b=="BEST"?DATA.filter(d=>d.match&&d.tier=="Strong").length:DATA.filter(d=>d.batch==b).length;const e=document.createElement("button");e.textContent=b=="MATCH"?`★ Matched for you (${n})`:b=="BEST"?`🏆 Best matches (${n})`:`${b} (${n})`;if(b=="MATCH"||b=="BEST")e.className="mb";e.onclick=()=>{sel=b=="All"?null:b;render()};e.dataset.b=b;bt.appendChild(e)});
document.getElementById("q").oninput=render;render();
};
