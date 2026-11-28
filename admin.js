// لوحة الإدارة: نظرة عامة، المراجعة، العروض، المستخدمون، سجل التدقيق
var atab="ov",ATABS=[["ov","نظرة عامة"],["pd","بانتظار المراجعة"],["ls","كل العروض"],["us","المستخدمون"],["au","سجل التدقيق"]];
function adm(){$("atabs").innerHTML=ATABS.map(function(t){return'<button class="tab" data-t="'+t[0]+'" aria-selected="'+(t[0]===atab)+'">'+t[1]+'</button>'}).join("");({ov:aOv,pd:aPd,ls:aLs,us:aUs,au:aAu})[atab]()}
$("atabs").onclick=function(e){var b=e.target.closest(".tab");if(b){atab=b.getAttribute("data-t");adm()}};
async function cnt(tb,col,val){var q=sb.from(tb).select("id",{count:"exact",head:true});if(col)q=q.eq(col,val);var r=await q;return r.count||0}
async function aOv(){var v=await Promise.all([cnt("profiles"),cnt("listings","status","pending"),cnt("listings","status","approved"),cnt("listings","status","rejected"),cnt("listings","status","closed"),cnt("negotiations")]);
var L=["المستخدمون","بانتظار المراجعة","منشورة","مرفوضة","مغلقة","المفاوضات"];
$("abody").innerHTML='<div class="cats">'+L.map(function(x,i){return'<div class="box"><b style="font-size:28px;color:var(--ac)">'+n(v[i])+'</b><p class="note" style="margin:0">'+x+'</p></div>'}).join("")+'</div>'}
async function aPd(){var r=await sb.from("listings").select("id,category,title,city,details").eq("status","pending").order("created_at"),d=r.data||[];
$("abody").innerHTML=d.length?'<div class="grid">'+d.map(function(x){var C=CATS[x.category];if(!C)return"";
return'<div class="card"><div class="in"><span class="tag">'+C.n+'</span><h3>'+esc(x.title)+'</h3><small>'+esc(x.city)+'</small><div style="margin:10px 0">'+C.f.map(function(q){return'<div class="row"><span>'+q[1]+'</span><b>'+fv(q[1],x.details[q[0]],q[2])+'</b></div>'}).join("")+'</div><div id="g_'+esc(x.id)+'"></div><div class="dact"><button class="btn" data-id="'+esc(x.id)+'" data-s="approved">قبول</button><button class="btn o" data-id="'+esc(x.id)+'" data-s="rejected">رفض</button></div></div></div>'}).join("")+'</div>':'<p class="note">لا عروض بانتظار المراجعة.</p>';
d.forEach(function(x){if(x.details&&x.details.insp)gal(x.details.insp,"g_"+x.id)})}
async function aLs(){var r=await sb.from("listings").select("id,category,title,city,status").order("created_at",{ascending:false}).limit(100),d=r.data||[];
var B=function(id,s,t,o){return'<button class="btn'+(o?' o':'')+'" style="padding:4px 12px" data-id="'+esc(id)+'" data-s="'+s+'">'+t+'</button>'};
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+esc(x.title)+' · '+esc(x.city)+' <small>('+(CATS[x.category]?CATS[x.category].n:"")+' · '+(STL[x.status]||"")+')</small></span><span style="display:flex;gap:6px">'+B(x.id,"approved","قبول")+B(x.id,"rejected","رفض",1)+B(x.id,"closed","إغلاق",1)+'</span></div>'}).join(""):'<p class="note">لا عروض.</p>'}
async function aUs(){var r=await sb.from("profiles").select("id,email,role").order("created_at",{ascending:false}).limit(200),d=r.data||[];
var O=function(x,v,t){return'<option value="'+v+'"'+(x.role===v?" selected":"")+'>'+t+'</option>'};
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+esc(x.email||x.id.slice(0,8))+'</span>'+(role==="admin"?'<select data-u="'+esc(x.id)+'" aria-label="الدور" style="width:auto">'+O(x,"user","مستخدم")+O(x,"moderator","مشرف")+O(x,"admin","أدمن")+'</select>':'<b>'+esc(x.role)+'</b>')+'</div>'}).join(""):'<p class="note">لا مستخدمين.</p>'}
async function aAu(){var r=await sb.from("audit_log").select("action,entity,detail,at").order("at",{ascending:false}).limit(50),d=r.data||[];
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+esc(x.action)+' · '+esc(x.entity||"")+' '+esc(JSON.stringify(x.detail||{}))+'</span><small>'+esc(new Date(x.at).toLocaleString("ar-SA"))+'</small></div>'}).join(""):'<p class="note">لا سجلات بعد.</p>'}
$("abody").onclick=async function(e){var b=e.target.closest("button[data-s]");if(!b)return;var r=await sb.rpc("moderate_listing",{p_id:b.getAttribute("data-id"),p_status:b.getAttribute("data-s")});if(!r.error){adm();loadListings()}};
$("abody").onchange=async function(e){var x=e.target.closest("select[data-u]");if(!x)return;await sb.rpc("set_user_role",{p_user:x.getAttribute("data-u"),p_role:x.value});adm()};
