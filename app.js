window.V=window.V||{};window.V.app="a2";
function fv(l,v,t){if(t==="i")return(v&&v.length)?n(v.length)+" صور":"—";if(t==="c")return(v||[]).map(esc).join("، ")||"—";if(t==="n")return l.indexOf("ريال")>-1?R(v):n(v);return esc(v==null?"":v)}
function cities(){var s={};items.forEach(function(i){s[i.m]=1});var f=$("fc"),v=f.value;
f.innerHTML='<option value="">كل المدن</option>'+Object.keys(s).map(function(k){return"<option>"+esc(k)+"</option>"}).join("");f.value=v}
var STL={pending:"قيد المراجعة",needs_info:"يحتاج استكمال",ready:"معتمد، بانتظار نشرك",approved:"منشور",rejected:"مرفوض",closed:"مغلق"};
var DST={interest:"بانتظار توقيع عقدك",pending_approval:"بانتظار اعتماد الإدارة",seller_pending:"بانتظار توقيع البائع",room_open:"الغرفة مفتوحة",rejected:"مرفوض"};
var EXT={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
function purl(p){return sb.storage.from("photos").getPublicUrl(String(p)).data.publicUrl}
function badf(q){return q.size>3145728||!EXT[q.type]}
var GH='<button class="btn o" id="dx">إغلاق</button>',after=null;
function say(h){$("db").innerHTML=h;if(!$("dg").open)$("dg").showModal();var x=$("dx");if(x)x.onclick=function(){$("dg").close()}}
function askNote(t,cb){say('<h3>'+t+'</h3><label for="nt">ملاحظة</label><input id="nt" maxlength="300"><div class="dact"><button class="btn" id="nok">تأكيد</button>'+GH+'</div>');
$("nok").onclick=function(){var v=$("nt").value.trim();$("dg").close();cb(v)}}
function find(id){return items.filter(function(i){return i.id===id})[0]}
function draw(){
var t=$("ft").value,c=$("fc").value,l=items.filter(function(i){return(!t||i.c===t)&&(!c||i.m===c)});
$("gnote").textContent=real?"":"هذه أمثلة تجريبية إلى أن تُنشر عروض حقيقية.";
$("gr").innerHTML=l.length?l.map(function(i){var C=CATS[i.c],sp=C.f.filter(function(x){return x[0]!=="ask"&&x[2]!=="c"&&x[2]!=="i"}).slice(0,3);
var ph=real&&i.f.photos&&i.f.photos[0]?'<img src="'+esc(purl(i.f.photos[0]))+'" alt="" loading="lazy">':'<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#mk"/></svg>';
return'<div class="card"><div class="art">'+ph+'</div><div class="in"><span class="tag">'+C.n+'</span>'+(i.h?' <span class="tag" style="background:var(--line);color:var(--mut)">عليه مهتم</span>':'')+'<h3>'+esc(i.t)+'</h3><small>'+esc(i.m)+'</small>'+
'<div class="meta"><div style="grid-column:1/-1"><span>المطلوب للتنازل</span><b>'+R(i.f.ask)+'</b></div>'+sp.map(function(x){return'<div><span>'+x[1].replace(/ \(ريال\)/,"")+'</span>'+fv(x[1],i.f[x[0]],x[2])+'</div>'}).join("")+'</div>'+
'<button class="btn" style="width:100%" data-id="'+esc(i.id)+'">عرض التفاصيل</button></div></div>'}).join(""):'<p class="note">لا توجد عروض مطابقة.</p>'}
$("ft").onchange=draw;$("fc").onchange=draw;
$("gr").onclick=function(e){var b=e.target.closest("button[data-id]");if(b)openD(b.getAttribute("data-id"))};
function stg(k){return'<div class="st">'+["العرض","الاعتماد","التفاوض","التنازل"].map(function(x,j){return'<span'+(j<=k?' class="on"':'')+'>'+x+'</span>'}).join("")+'</div>'}
async function docs(i){var el=$("gdoc");if(!el||!real||!i.f.docs||!i.f.docs.length)return;
var st=role==="admin"||role==="moderator";
if(!me||(i.o!==me.id&&!st)){el.innerHTML='<p class="note">صور التوثيق تظهر للإدارة ولصاحب العرض فقط.</p>';return}
var h='';for(var k=0;k<i.f.docs.length;k++){var r=await sb.storage.from("inspections").createSignedUrl(String(i.f.docs[k]),3600);if(r.data)h+='<a href="'+r.data.signedUrl+'" target="_blank" rel="noopener"><img src="'+r.data.signedUrl+'" alt="" style="width:100%;border-radius:10px;margin:4px 0"></a>'}
el.innerHTML='<b style="font-size:14px">صور التوثيق</b>'+h}
function openD(id){var i=find(id),C=CATS[i.c];
var ph=real?(i.f.photos||[]).map(function(p){return'<img src="'+esc(purl(p))+'" alt="" loading="lazy" style="width:100%;border-radius:10px;margin:4px 0">'}).join(""):"";
say('<h3>'+esc(i.t)+'</h3><small style="color:var(--mut)">'+C.n+' · '+esc(i.m)+'</small>'+stg(0)+ph+
C.f.filter(function(x){return x[2]!=="i"}).map(function(x){return'<div class="row"><span>'+x[1]+'</span><b>'+fv(x[1],i.f[x[0]],x[2])+'</b></div>'}).join("")+
(i.f.note?'<div class="row"><span>ملاحظات</span><b>'+esc(i.f.note)+'</b></div>':'')+'<div id="gdoc"></div>'+
'<p class="note">'+C.nt+' يبدأ التواصل بعد اعتماد الإدارة لطلبك وتوقيع عقد الوساطة.</p><div class="dact">'+(i.h?'<b class="note">عليه مهتم حاليًا.</b>':'<button class="btn" id="dn">سجّل اهتمامي</button>')+GH+'</div>');
if($("dn"))$("dn").onclick=function(){interest(id)};docs(i)}
async function interest(id){
if(!real||!sb){say('<h3>عرض تجريبي</h3><p class="note">هذا مثال توضيحي. تسجيل الاهتمام يعمل على العروض الحقيقية المنشورة.</p><div class="dact">'+GH+'</div>');return}
if(!me){after=function(){interest(id)};auth(false);return}
if(!(await profileOk())){profileForm(function(){interest(id)});return}
var r=await sb.rpc("register_interest",{p_listing:id});
if(r.error){say('<p class="note">'+(String(r.error.message).indexOf("active interest")>-1?"عليه مهتم حاليًا، ولا يقبل مهتمًا آخر الآن.":"تعذّر تسجيل الاهتمام. لا يمكنك الاهتمام بعرضك.")+'</p><div class="dact">'+GH+'</div>');loadListings();return}
var d=await sb.from("deals").select("status").eq("id",r.data).single();
if(d.data&&d.data.status!=="interest"){say('<h3>لديك طلب قائم</h3><p class="note">تجد حالته في لوحتك (لوحة المشتري).</p><div class="dact">'+GH+'</div>');dash();return}
agree("buyer",r.data)}
async function agree(kind,key){
var t=await sb.from("agreement_templates").select("version,body").eq("kind",kind).eq("active",true).maybeSingle();
if(!t.data){say('<p class="note">لا يوجد نص عقد وساطة متاح بعد. أبلغ الإدارة.</p><div class="dact">'+GH+'</div>');return}
var S=kind==="seller";
say('<h3>'+(S?"عقد وساطة البائع":"عقد وساطة المشتري")+'</h3><p class="note">الإصدار '+esc(t.data.version)+'</p><div class="msg" style="white-space:pre-wrap;max-height:260px;overflow:auto">'+esc(t.data.body)+'</div><label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="ag" style="width:auto">قرأت العقد وأوافق عليه</label><p class="note" id="am2"></p><div class="dact"><button class="btn" id="ags">توقيع إلكتروني</button>'+GH+'</div>');
$("ags").onclick=async function(){
if(!$("ag").checked){$("am2").textContent="يلزم الإقرار بقراءة العقد.";return}
var r=await sb.rpc(S?"sign_seller_agreement":"sign_buyer_agreement",{p_deal:key});
if(r.error){$("am2").textContent="تعذّر التوقيع.";return}
say('<h3>تم التوقيع</h3><p class="note">'+(S?"تم توقيع عقد الوساطة وفُتحت غرفة الصفقة، تجدها في لوحتك.":"تم تسجيل اهتمامك، وبانتظار اعتماد الإدارة قبل فتح غرفة الصفقة.")+'</p><div class="dact">'+GH+'</div>');loadListings();dash()}}
function aerr(e,su){var c=((e.code||"")+" "+(e.message||"")).toLowerCase();
if(c.indexOf("rate")>-1)return"تجاوزت الحد المسموح من الطلبات أو رسائل البريد. انتظر ساعة وحاول مجددًا.";
if(c.indexOf("already")>-1)return"هذا البريد مسجّل مسبقًا. استخدم دخول بدل حساب جديد.";
if(c.indexOf("weak")>-1||c.indexOf("password")>-1)return"كلمة السر ضعيفة أو شائعة. اختر كلمة أقوى.";
if(c.indexOf("confirm")>-1)return"لم يتم تأكيد بريدك بعد. افتح رسالة التأكيد.";
if(c.indexOf("invalid")>-1&&!su)return"البريد أو كلمة السر غير صحيحة.";
if(c.indexOf("database")>-1)return"خطأ في قاعدة البيانات أثناء إنشاء الحساب. أبلغ المسؤول.";
return(su?"تعذّر إنشاء الحساب: ":"تعذّر الدخول: ")+(e.message||"")}
function auth(su){
say('<h3>'+(su?"إنشاء حساب":"تسجيل الدخول")+'</h3><label for="ae">البريد الإلكتروني</label><input id="ae" type="email" autocomplete="email"><label for="apw">كلمة السر (١٠ أحرف على الأقل)</label><input id="apw" type="password" autocomplete="'+(su?"new-password":"current-password")+'"><p class="note" id="am" aria-live="polite"></p><div class="dact"><button class="btn" id="ago">'+(su?"إنشاء الحساب":"دخول")+'</button><button class="btn o" id="asw">'+(su?"لدي حساب":"حساب جديد")+'</button>'+GH+'</div>');
$("asw").onclick=function(){auth(!su)};
$("ago").onclick=async function(){
var e=$("ae").value.trim(),p=$("apw").value,m=$("am");
if(!e||p.length<10){m.textContent="أدخل بريدًا صحيحًا وكلمة سر من ١٠ أحرف على الأقل.";return}
if(!sb){m.textContent="الخدمة غير متاحة الآن.";return}
var r=su?await sb.auth.signUp({email:e,password:p}):await sb.auth.signInWithPassword({email:e,password:p});
if(r.error){m.textContent=aerr(r.error,su);return}
if(su&&r.data&&r.data.user&&r.data.user.identities&&r.data.user.identities.length===0){m.textContent="هذا البريد مسجّل مسبقًا. استخدم دخول بدل حساب جديد.";return}
if(su){m.textContent="تم إنشاء الحساب. أكّد بريدك من الرسالة المرسلة ثم سجّل الدخول."}else{me=r.data.user;$("dg").close();refresh();var fn=after;after=null;if(fn)setTimeout(fn,250)}}}

async function room(nid,title){
var M=await sb.from("messages").select("sender_id,by_staff,amount,body").eq("negotiation_id",nid).order("created_at"),d=M.data||[];
say('<h3>غرفة الصفقة'+(title?': '+esc(title):'')+'</h3>'+stg(2)+'<p class="note" style="margin:0 0 8px">الإدارة مشاركة في هذه المحادثة وتطّلع عليها.</p>'+
(d.length?d.map(function(m){return'<div class="msg"><b>'+(m.by_staff?"الإدارة":(m.sender_id===me.id?"أنا":"الطرف الآخر"))+':</b> '+(m.amount?'عرض '+R(m.amount)+' ':'')+esc(m.body||"")+'</div>'}).join(""):'<p class="note">ابدأ بأول رسالة أو عرض.</p>')+
'<label for="no">عرض سعر (اختياري، ريال)</label><input id="no" type="number" min="0" inputmode="numeric"><label for="nm">رسالة</label><input id="nm" maxlength="1000"><p class="note" id="nn"></p>'+
'<div class="dact"><button class="btn" id="ns">إرسال</button>'+GH+'</div>');
$("ns").onclick=async function(){var o=+$("no").value||null,t=$("nm").value.trim()||null;if(!o&&!t)return;
var r=await sb.from("messages").insert({negotiation_id:nid,amount:o,body:t});
if(r.error){$("nn").textContent="تعذّر الإرسال.";return}room(nid,title)}}
var dtab="s";
async function dash(){if(!me)return;
$("dtabs").innerHTML=[["s","لوحة البائع"],["b","لوحة المشتري"],["p","بياناتي"]].map(function(t){return'<button class="tab" data-dt="'+t[0]+'" aria-selected="'+(t[0]===dtab)+'">'+t[1]+'</button>'}).join("");
if(dtab==="s")await dS();else if(dtab==="b")await dB();else await dP()}
async function dS(){
var L=await sb.from("listings").select("id,title,status,review_note").eq("owner_id",me.id).order("created_at",{ascending:false});
var D=await sb.from("deals").select("id,ref_no,listing_id,status,room_id,buyer_first").order("created_at",{ascending:false});
var l=L.data||[],ds=D.data||[];
$("dbody").innerHTML=l.length?l.map(function(x){
var mine=ds.filter(function(q){return q.listing_id===x.id}),a="";
if(x.status==="needs_info")a='<p class="note">مطلوب منك: '+esc(x.review_note||"")+'</p><button class="btn" data-e="'+esc(x.id)+'">تعديل وإعادة الإرسال</button>';
if(x.status==="rejected")a='<p class="note">سبب الرفض: '+esc(x.review_note||"")+'</p>';
if(x.status==="ready")a='<p class="note">اعتمدت الإدارة عرضك. انشره ليظهر للمشترين.</p><button class="btn" data-pub="'+esc(x.id)+'">نشر العرض</button>';
if(x.status==="approved")a='<p class="note">المهتمون: '+n(mine.length)+'</p>'+mine.map(function(q){return'<div class="row"><span>'+esc(q.ref_no)+' · '+esc(q.buyer_first||"")+' · '+(DST[q.status]||"")+'</span>'+(q.status==="seller_pending"?'<button class="btn" style="padding:4px 12px" data-sg="'+esc(q.id)+'">قراءة العقد وتوقيعه</button>':'')+(q.status==="room_open"&&q.room_id?'<button class="btn o" style="padding:4px 12px" data-r="'+esc(q.room_id)+'" data-t="'+esc(x.title)+'">فتح الغرفة</button>':'')+'</div>'}).join("");
return'<div class="box" style="margin-bottom:12px"><b>'+esc(x.title)+'</b> <span class="tag">'+(STL[x.status]||"")+'</span>'+a+'</div>'}).join(""):'<p class="note">لا عروض بعد. اعرض عقدك من قسم "اعرض عقدك".</p>'}
async function dB(){
var D=await sb.from("deals").select("id,ref_no,status,room_id,review_note,buyer_id,listings(title)").eq("buyer_id",me.id).order("created_at",{ascending:false}),ds=D.data||[];
$("dbody").innerHTML=ds.length?ds.map(function(q){var t=q.listings?q.listings.title:"عرض",a="";
if(q.status==="interest")a='<button class="btn" data-bg="'+esc(q.id)+'">وقّع عقد الوساطة</button>';
if(q.status==="room_open"&&q.room_id)a='<button class="btn" data-r="'+esc(q.room_id)+'" data-t="'+esc(t)+'">فتح غرفة الصفقة</button>';
if(q.status==="rejected")a='<p class="note">سبب الرفض: '+esc(q.review_note||"")+'</p>';
return'<div class="box" style="margin-bottom:12px"><b>'+esc(t)+'</b> <small>'+esc(q.ref_no)+'</small> <span class="tag">'+(DST[q.status]||"")+'</span>'+a+'</div>'}).join(""):'<p class="note">لم تسجّل اهتمامًا بأي عرض بعد.</p>'}
$("dtabs").onclick=function(e){var b=e.target.closest(".tab");if(b){dtab=b.getAttribute("data-dt");dash()}};
$("dbody").onclick=function(e){var b=e.target.closest("button");if(!b)return;var d=b.dataset;
if(d.pub)publish(d.pub);else if(d.pf)profileForm();else if(d.e)editListing(d.e);else if(d.sg)agree("seller",d.sg);else if(d.bg)agree("buyer",d.bg);else if(d.r)room(d.r,d.t||"")};
var cur="unit",editing=null,editRow=null;
function form(){
$("tabs").innerHTML=Object.keys(CATS).map(function(k){return'<button class="tab" data-k="'+k+'" aria-selected="'+(k===cur)+'">'+CATS[k].n+'</button>'}).join("");
var h=(editing?'<div class="full note"><b>وضع التعديل:</b> عدّل ما طلبته الإدارة ثم أعد الإرسال. اترك الصور فارغة للإبقاء على الحالية.</div>':'')+'<div class="full"><label for="f_t">عنوان العرض</label><input id="f_t" maxlength="120" placeholder="مثال: '+({unit:"شقة ٣ غرف، حي الياسمين",car:"سيارة موديل ٢٠٢٤",equip:"حفارة ٣٢٠",shop:"مطعم بموقع تجاري"})[cur]+'"></div><div><label for="f_m">المدينة</label><input id="f_m" maxlength="60" placeholder="مثال: جدة"></div>';
CATS[cur].f.forEach(function(x){var id="f_"+x[0];
if(x[2]==="s")h+='<div><label for="'+id+'">'+x[1]+'</label><select id="'+id+'">'+x[3].map(function(o){return"<option>"+o+"</option>"}).join("")+'</select></div>';
else if(x[2]==="c")h+='<div class="full"><label>'+x[1]+'</label><div class="chk" id="'+id+'">'+x[3].map(function(o){return'<label><input type="checkbox" value="'+o+'">'+o+'</label>'}).join("")+'</div></div>';
else if(x[2]==="i")h+='<div class="full"><label for="'+id+'">'+x[1]+'</label><input id="'+id+'" type="file" accept="image/jpeg,image/png,image/webp" multiple><span class="note" style="margin:4px 0 0;display:block">'+(x[3]==="p"?"تظهر للجميع بعد موافقة الإدارة.":"تظهر للإدارة ولك فقط.")+' حتى ٣ ميجا للصورة (jpg أو png أو webp).</span></div>';
else h+='<div><label for="'+id+'">'+x[1]+'</label><input id="'+id+'" maxlength="200"'+(x[2]==="n"?' type="number" min="0" inputmode="numeric"':'')+'></div>'});
h+='<div class="full"><label for="f_note">ملاحظات (اختياري)</label><input id="f_note" maxlength="300"></div>';
$("sf").innerHTML=h;$("sn").textContent="";
if(editing&&editRow){$("f_t").value=editRow.title;$("f_m").value=editRow.city;
CATS[cur].f.forEach(function(q){var el=$("f_"+q[0]),v=editRow.details[q[0]];
if(q[2]==="c")[].forEach.call(el.querySelectorAll("input"),function(c){c.checked=(v||[]).indexOf(c.value)>-1});
else if(q[2]!=="i"&&v!=null)el.value=v});$("f_note").value=editRow.details.note||""}}
async function editListing(id){var r=await sb.from("listings").select("id,category,title,city,details").eq("id",id).single();if(r.error)return;
editing=id;editRow=r.data;cur=r.data.category;form();$("sell").scrollIntoView()}
$("tabs").onclick=function(e){var b=e.target.closest(".tab");if(b){editing=null;editRow=null;cur=b.getAttribute("data-k");form()}};
document.querySelectorAll("[data-cat]").forEach(function(b){b.onclick=function(){editing=null;editRow=null;cur=b.getAttribute("data-cat");form();$("sell").scrollIntoView()}});
$("sb").onclick=async function(){
var t=$("f_t").value.trim(),m=$("f_m").value.trim(),f={},up={},ok=!!(t&&m);
CATS[cur].f.forEach(function(x){var el=$("f_"+x[0]);
if(x[2]==="c"){f[x[0]]=[].slice.call(el.querySelectorAll("input:checked")).map(function(c){return c.value});if(!f[x[0]].length)ok=false}
else if(x[2]==="i"){var fl=[].slice.call(el.files);if(!fl.length){if(!editing)ok=false}else if(fl.length>5||fl.some(badf))ok=false;up[x[0]]=fl}
else if(x[2]==="n"){f[x[0]]=+el.value;if(!f[x[0]])ok=false}
else{f[x[0]]=el.value.trim();if(!f[x[0]])ok=false}});
if(!ok){$("sn").textContent="أكمل كل الحقول المطلوبة. الصور: من ١ إلى ٥ لكل قسم، حتى ٣ ميجا للصورة.";return}
var nt=$("f_note").value.trim();if(nt)f.note=nt;
if(!sb){$("sn").textContent="الخدمة غير متاحة الآن.";return}
if(!me){after=function(){$("sb").click()};auth(false);return}
if(!(await profileOk())){profileForm(function(){$("sb").click()});return}
$("sn").textContent="جارٍ الرفع...";
for(var k in up){var x=CATS[cur].f.filter(function(q){return q[0]===k})[0],bk=x[3]==="p"?"photos":"inspections",ps=[];
for(var j=0;j<up[k].length;j++){var q=up[k][j],pth=me.id+"/"+crypto.randomUUID()+"."+EXT[q.type],u=await sb.storage.from(bk).upload(pth,q,{contentType:q.type});if(u.error){$("sn").textContent="تعذّر رفع الصور.";return}ps.push(pth)}
if(ps.length)f[k]=ps;else if(editing&&editRow.details[k])f[k]=editRow.details[k]}
var r;
if(editing){r=await sb.from("listings").update({title:t,city:m,ask:f.ask,details:f}).eq("id",editing);if(!r.error)r=await sb.rpc("resubmit_listing",{p_id:editing})}
else r=await sb.from("listings").insert({category:cur,title:t,city:m,ask:f.ask,details:f});
if(r.error){$("sn").textContent="تعذّر إرسال العرض. تأكد من الحقول.";return}
var was=editing;editing=null;editRow=null;form();dash();
$("sn").textContent=was?"أُعيد إرسال عرضك للمراجعة.":"تم استلام عرضك وهو قيد مراجعة الإدارة. تتابع حالته من لوحتك."};
async function loadListings(){
if(!sb)return;
var r=await sb.from("listings").select("id,owner_id,category,title,city,details,has_interest").eq("status","approved").order("created_at",{ascending:false});
if(r.error)r=await sb.from("listings").select("id,owner_id,category,title,city,details").eq("status","approved").order("created_at",{ascending:false});
if(!r.error&&r.data&&r.data.length){items=r.data.filter(function(x){return CATS[x.category]&&x.details}).map(function(x){return{id:x.id,h:x.has_interest,o:x.owner_id,c:x.category,t:x.title,m:x.city,f:x.details}});real=items.length>0||real}
cities();draw()}
async function refresh(){
var s=await sb.auth.getSession();me=s.data.session?s.data.session.user:null;role="user";
if(me){var p=await sb.from("profiles").select("role").eq("id",me.id).single();if(p.data)role=p.data.role}
$("au").textContent=me?"لوحتي":"دخول";
$("sg").innerHTML=me?"":'<b>يلزم تسجيل الدخول لنشر عرض أو تسجيل اهتمام.</b> <button class="btn o" id="sgb" style="padding:4px 14px">دخول</button>';var sgb=$("sgb");if(sgb)sgb.onclick=function(){auth(false)};
var st=role==="admin"||role==="moderator";$("admin").hidden=!st;$("nad").hidden=!st;$("dash").hidden=!me;$("ndash").hidden=!me;
if(st)adm();if(me)dash()}
$("au").onclick=function(){if(!sb)return;if(me)$("dash").scrollIntoView();else auth(false)};
$("dso").onclick=async function(){if(sb)await sb.auth.signOut()};
cities();draw();form();
if(sb){sb.auth.onAuthStateChange(function(){refresh()});loadListings();refresh()}

async function publish(id){var r=await sb.rpc("publish_listing",{p_id:id});if(!r.error){loadListings();dash()}}
async function profileOk(){var p=await sb.from("profiles").select("full_name,phone,city").eq("id",me.id).single(),d=p.data||{};return!!(d.full_name&&d.phone&&d.city)}
async function dP(){var p=await sb.from("profiles").select("full_name,phone,city").eq("id",me.id).single(),d=p.data||{};
$("dbody").innerHTML='<div class="box"><div class="row"><span>الاسم</span><b>'+esc(d.full_name||"—")+'</b></div><div class="row"><span>الجوال</span><b>'+esc(d.phone||"—")+'</b></div><div class="row"><span>المدينة</span><b>'+esc(d.city||"—")+'</b></div><p class="note">بياناتك لا تظهر للطرف الآخر. يظهر له اسمك الأول فقط، وتراها الإدارة.</p><button class="btn" data-pf="1">'+(d.full_name?"تعديل بياناتي":"إكمال بياناتي")+'</button></div>'}
async function profileForm(cb){var p=await sb.from("profiles").select("full_name,phone,city").eq("id",me.id).single(),d=p.data||{};
say('<h3>بياناتك</h3><p class="note">مطلوبة قبل نشر عرض أو تسجيل اهتمام. لا تظهر للطرف الآخر.</p><label for="pn">الاسم الكامل كما في الهوية</label><input id="pn" maxlength="80"><label for="pp">رقم الجوال (أرقام فقط)</label><input id="pp" inputmode="tel" maxlength="16" placeholder="05XXXXXXXX"><label for="pc">المدينة</label><input id="pc" maxlength="60"><p class="note" id="pm" aria-live="polite"></p><div class="dact"><button class="btn" id="ps">حفظ</button>'+GH+'</div>');
$("pn").value=d.full_name||"";$("pp").value=d.phone||"";$("pc").value=d.city||"";
$("ps").onclick=async function(){var nm=$("pn").value.trim(),ph=$("pp").value.trim().replace(/[٠-٩]/g,function(c){return"٠١٢٣٤٥٦٧٨٩".indexOf(c)}).replace(/[\s-]/g,""),ct=$("pc").value.trim();
if(nm.length<3||!/^\+?[0-9]{8,14}$/.test(ph)||ct.length<2){$("pm").textContent="تأكد من الاسم (٣ أحرف فأكثر) والجوال (أرقام فقط) والمدينة.";return}
var r=await sb.from("profiles").update({full_name:nm,phone:ph,city:ct}).eq("id",me.id);
if(r.error){$("pm").textContent="تعذّر الحفظ.";return}
$("dg").close();dash();if(cb)setTimeout(cb,250)}}
