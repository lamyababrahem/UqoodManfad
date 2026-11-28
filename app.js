// العروض، النماذج، تسجيل الدخول، التفاوض، وتشغيل الموقع
function fv(l,v,t){if(t==="i")return(v&&v.length)?n(v.length)+" صور":"—";if(t==="c")return(v||[]).map(esc).join("، ")||"—";if(t==="n")return l.indexOf("ريال")>-1?R(v):n(v);return esc(v==null?"":v)}
function cities(){var s={};items.forEach(function(i){s[i.m]=1});var f=$("fc"),v=f.value;
f.innerHTML='<option value="">كل المدن</option>'+Object.keys(s).map(function(k){return"<option>"+esc(k)+"</option>"}).join("");f.value=v}
var STL={pending:"بانتظار المراجعة",approved:"منشور",rejected:"مرفوض",closed:"مغلق"};
function draw(){
var t=$("ft").value,c=$("fc").value;
var l=items.filter(function(i){return(!t||i.c===t)&&(!c||i.m===c)});
$("gnote").textContent=real?"":"هذه أمثلة تجريبية إلى أن تُنشر عروض حقيقية.";
$("gr").innerHTML=l.length?l.map(function(i){var C=CATS[i.c],sp=C.f.filter(function(x){return x[0]!=="ask"&&x[2]!=="c"&&x[2]!=="i"}).slice(0,3);
return'<div class="card"><div class="art"><svg viewBox="0 0 120 120" aria-hidden="true"><use href="#mk"/></svg></div><div class="in"><span class="tag">'+C.n+'</span><h3>'+esc(i.t)+'</h3><small>'+esc(i.m)+'</small>'+
'<div class="meta"><div style="grid-column:1/-1"><span>المطلوب للتنازل</span><b>'+R(i.f.ask)+'</b></div>'+sp.map(function(x){return'<div><span>'+x[1].replace(/ \(ريال\)/,"")+'</span>'+fv(x[1],i.f[x[0]],x[2])+'</div>'}).join("")+'</div>'+
'<button class="btn" style="width:100%" data-id="'+esc(i.id)+'">عرض التفاصيل</button></div></div>'}).join(""):'<p class="note">لا توجد عروض مطابقة.</p>'}
$("ft").onchange=draw;$("fc").onchange=draw;
$("gr").onclick=function(e){var b=e.target.closest("button[data-id]");if(b)openD(b.getAttribute("data-id"))};
function find(id){return items.filter(function(i){return i.id===id})[0]}
function stg(k){return'<div class="st">'+["العرض","التفاوض","الاتفاق","التوثيق"].map(function(x,j){return'<span'+(j<=k?' class="on"':'')+'>'+x+'</span>'}).join("")+'</div>'}
var GH='<button class="btn o" id="dx">إغلاق</button>';var after=null;
async function gal(p,id){var el=$(id);if(!el||!p||!p.length)return;
if(!me||!sb){el.innerHTML='<p class="note">صور الفحص تظهر للمسجلين فقط. <button class="btn o" style="padding:4px 12px" id="gl">سجّل الدخول</button></p>';var g=$("gl");if(g)g.onclick=function(){auth(false)};return}
var h='';for(var k=0;k<p.length;k++){var r=await sb.storage.from("inspections").createSignedUrl(String(p[k]),3600);if(r.data)h+='<a href="'+r.data.signedUrl+'" target="_blank" rel="noopener"><img src="'+r.data.signedUrl+'" alt="صورة تقرير الفحص" style="width:100%;border-radius:10px;margin:6px 0"></a>'}
el.innerHTML='<b style="font-size:14px">صور تقرير الفحص</b>'+h}
function say(h){$("db").innerHTML=h;if(!$("dg").open)$("dg").showModal();var x=$("dx");if(x)x.onclick=function(){$("dg").close()}}
function openD(id){var i=find(id),C=CATS[i.c];
say('<h3>'+esc(i.t)+'</h3><small style="color:var(--mut)">'+C.n+' · '+esc(i.m)+'</small>'+stg(0)+
C.f.map(function(x){return'<div class="row"><span>'+x[1]+'</span><b>'+fv(x[1],i.f[x[0]],x[2])+'</b></div>'}).join("")+
(i.f.note?'<div class="row"><span>ملاحظات</span><b>'+esc(i.f.note)+'</b></div>':'')+
'<div id="gal"></div><p class="note">'+C.nt+' فتح التواصل مجاني.</p><div class="dact"><button class="btn" id="dn">ابدأ التفاوض</button>'+GH+'</div>');
$("dn").onclick=function(){openN(id)};gal(i.f.insp,"gal")}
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
async function account(){
var L=await sb.from("listings").select("id,title,status").eq("owner_id",me.id).order("created_at",{ascending:false});
var N=await sb.from("negotiations").select("id,listings(title)").order("created_at",{ascending:false});
var l=L.data||[],ng=N.data||[];
say('<h3>حسابي</h3><small style="color:var(--mut)">'+esc(me.email)+'</small><h4 style="margin:14px 0 4px">عروضي</h4>'+
(l.length?l.map(function(x){return'<div class="row"><span>'+esc(x.title)+'</span><b>'+(STL[x.status]||"")+'</b></div>'}).join(""):'<p class="note">لا عروض بعد.</p>')+
'<h4 style="margin:14px 0 4px">مفاوضاتي</h4>'+(ng.length?ng.map(function(x){return'<div class="row"><span>'+esc(x.listings?x.listings.title:"عرض")+'</span><button class="btn o" style="padding:4px 12px" data-n="'+esc(x.id)+'">فتح</button></div>'}).join(""):'<p class="note">لا مفاوضات بعد.</p>')+
'<div class="dact"><button class="btn o" id="so">تسجيل الخروج</button>'+GH+'</div>');
$("so").onclick=async function(){await sb.auth.signOut();$("dg").close()};
$("db").querySelectorAll("[data-n]").forEach(function(b){b.onclick=function(){thread(b.getAttribute("data-n"),"")}})}
async function thread(nid,title){
var M=await sb.from("messages").select("sender_id,amount,body").eq("negotiation_id",nid).order("created_at"),d=M.data||[];
say('<h3>التفاوض'+(title?': '+esc(title):'')+'</h3>'+stg(d.length?1:0)+'<p class="note" style="margin:0 0 8px">التواصل والتفاوض مجانيان.</p>'+
(d.length?d.map(function(m){return'<div class="msg"><b>'+(m.sender_id===me.id?"أنا":"الطرف الآخر")+':</b> '+(m.amount?'عرض '+R(m.amount)+' ':'')+esc(m.body||"")+'</div>'}).join(""):'<p class="note">ابدأ بأول رسالة أو عرض.</p>')+
'<label for="no">عرض سعر (اختياري، ريال)</label><input id="no" type="number" min="0" inputmode="numeric"><label for="nm">رسالة</label><input id="nm" maxlength="1000"><p class="note" id="nn"></p>'+
'<div class="dact"><button class="btn" id="ns">إرسال</button><button class="btn o" id="nb">حسابي</button>'+GH+'</div>');
$("nb").onclick=account;
$("ns").onclick=async function(){var o=+$("no").value||null,t=$("nm").value.trim()||null;if(!o&&!t)return;
var r=await sb.from("messages").insert({negotiation_id:nid,amount:o,body:t});
if(r.error){$("nn").textContent="تعذّر الإرسال.";return}thread(nid,title)}}
async function openN(id){
var i=find(id);
if(!real||!sb){say('<h3>عرض تجريبي</h3><p class="note">هذا مثال توضيحي. التفاوض يعمل على العروض الحقيقية المنشورة.</p><div class="dact">'+GH+'</div>');return}
if(!me){after=function(){openN(id)};auth(false);return}
var r=await sb.from("negotiations").select("id").eq("listing_id",id).eq("buyer_id",me.id).maybeSingle(),nid=r.data&&r.data.id;
if(!nid){var c=await sb.from("negotiations").insert({listing_id:id}).select("id").single();
if(c.error){say('<p class="note">تعذّر بدء التفاوض. لا يمكنك التفاوض على عرضك.</p><div class="dact">'+GH+'</div>');return}nid=c.data.id}
thread(nid,i?i.t:"")}
var cur="unit";
function form(){
$("tabs").innerHTML=Object.keys(CATS).map(function(k){return'<button class="tab" data-k="'+k+'" aria-selected="'+(k===cur)+'">'+CATS[k].n+'</button>'}).join("");
var h='<div class="full"><label for="f_t">عنوان العرض</label><input id="f_t" maxlength="120" placeholder="مثال: '+({unit:"شقة ٣ غرف، حي الياسمين",car:"سيارة موديل ٢٠٢٤",equip:"حفارة ٣٢٠",shop:"مطعم بموقع تجاري"})[cur]+'"></div><div><label for="f_m">المدينة</label><input id="f_m" maxlength="60" placeholder="مثال: جدة"></div>';
CATS[cur].f.forEach(function(x){var id="f_"+x[0];
if(x[2]==="s")h+='<div><label for="'+id+'">'+x[1]+'</label><select id="'+id+'">'+x[3].map(function(o){return"<option>"+o+"</option>"}).join("")+'</select></div>';
else if(x[2]==="c")h+='<div class="full"><label>'+x[1]+'</label><div class="chk" id="'+id+'">'+x[3].map(function(o){return'<label><input type="checkbox" value="'+o+'">'+o+'</label>'}).join("")+'</div></div>';
else if(x[2]==="i")h+='<div class="full"><label for="'+id+'">'+x[1]+'</label><input id="'+id+'" type="file" accept="image/jpeg,image/png,image/webp" multiple><span class="note" style="margin:4px 0 0;display:block">صورة إلى ثلاث، حتى ٣ ميجا للصورة (jpg أو png أو webp). تظهر للمسجلين فقط.</span></div>';
else h+='<div><label for="'+id+'">'+x[1]+'</label><input id="'+id+'" maxlength="200"'+(x[2]==="n"?' type="number" min="0" inputmode="numeric"':'')+'></div>'});
h+='<div class="full"><label for="f_note">ملاحظات (اختياري)</label><input id="f_note" maxlength="300"></div>';
$("sf").innerHTML=h;$("sn").textContent=""}
$("tabs").onclick=function(e){var b=e.target.closest(".tab");if(b){cur=b.getAttribute("data-k");form()}};
document.querySelectorAll("[data-cat]").forEach(function(b){b.onclick=function(){cur=b.getAttribute("data-cat");form();$("sell").scrollIntoView()}});
$("sb").onclick=async function(){
var t=$("f_t").value.trim(),m=$("f_m").value.trim(),f={},files=[],ok=!!(t&&m);
CATS[cur].f.forEach(function(x){var el=$("f_"+x[0]);
if(x[2]==="c"){f[x[0]]=[].slice.call(el.querySelectorAll("input:checked")).map(function(c){return c.value});if(!f[x[0]].length)ok=false}
else if(x[2]==="i"){files=[].slice.call(el.files);if(!files.length||files.length>3||files.some(function(q){return q.size>3145728||["image/jpeg","image/png","image/webp"].indexOf(q.type)<0}))ok=false}
else if(x[2]==="n"){f[x[0]]=+el.value;if(!f[x[0]])ok=false}
else{f[x[0]]=el.value.trim();if(!f[x[0]])ok=false}});
if(!ok){$("sn").textContent="أكمل كل الحقول المطلوبة قبل النشر (وصور الفحص: من ١ إلى ٣ صور، حتى ٣ ميجا للصورة).";return}
var nt=$("f_note").value.trim();if(nt)f.note=nt;
if(!sb){$("sn").textContent="الخدمة غير متاحة الآن.";return}
if(!me){after=function(){$("sb").click()};auth(false);return}
$("sn").textContent="جارٍ الرفع...";
if(files.length){var ps=[];for(var k=0;k<files.length;k++){var q=files[k],ex=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[q.type],pth=me.id+"/"+crypto.randomUUID()+"."+ex,u=await sb.storage.from("inspections").upload(pth,q,{contentType:q.type});if(u.error){$("sn").textContent="تعذّر رفع الصور.";return}ps.push(pth)}f.insp=ps}
var r=await sb.from("listings").insert({category:cur,title:t,city:m,ask:f.ask,details:f});
if(r.error){$("sn").textContent="تعذّر إرسال العرض. تأكد من الحقول.";return}
form();$("sn").textContent="تم استلام عرضك وهو بانتظار مراجعة الإدارة قبل ظهوره."};
async function loadListings(){
if(!sb)return;
var r=await sb.from("listings").select("id,category,title,city,details").eq("status","approved").order("created_at",{ascending:false});
if(!r.error&&r.data&&r.data.length){items=r.data.map(function(x){return{id:x.id,c:x.category,t:x.title,m:x.city,f:x.details}});real=true}
cities();draw()}
async function refresh(){
var s=await sb.auth.getSession();me=s.data.session?s.data.session.user:null;role="user";
if(me){var p=await sb.from("profiles").select("role").eq("id",me.id).single();if(p.data)role=p.data.role}
$("au").textContent=me?"حسابي":"دخول";
$("sg").innerHTML=me?"":'<b>يلزم تسجيل الدخول لنشر عرض أو بدء التفاوض.</b> <button class="btn o" id="sgb" style="padding:4px 14px">دخول</button>';var sgb=$("sgb");if(sgb)sgb.onclick=function(){auth(false)};
var st=role==="admin"||role==="moderator";$("admin").hidden=!st;$("nad").hidden=!st;if(st)adm()}
$("au").onclick=function(){if(!sb)return;me?account():auth(false)};
cities();draw();form();
if(sb){sb.auth.onAuthStateChange(function(){refresh()});loadListings();refresh()}
