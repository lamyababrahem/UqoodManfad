window.V=window.V||{};window.V.admin="a10";
// لوحة الإدارة: نظرة عامة، مراجعة العروض، طلبات المشترين، صفقات قيد المتابعة، العروض، المستخدمون، سجل التدقيق
var atab="ov",ATABS=[["ov","نظرة عامة"],["pd","بانتظار المراجعة"],["bu","طلبات المشترين"],["rm","صفقات قيد المتابعة"],["dn","سجل الصفقات"],["ls","كل العروض"],["us","المستخدمون"],["au","سجل التدقيق"]];
function adm(){$("atabs").innerHTML=ATABS.map(function(t){return'<button class="tab" data-t="'+t[0]+'" aria-selected="'+(t[0]===atab)+'">'+t[1]+'</button>'}).join("");({ov:aOv,pd:aPd,bu:aBu,rm:aRm,dn:aDn,ls:aLs,us:aUs,au:aAu})[atab]()}
$("atabs").onclick=function(e){var b=e.target.closest(".tab");if(b){atab=b.getAttribute("data-t");adm()}};
async function cnt(tb,col,val){var q=sb.from(tb).select("id",{count:"exact",head:true});if(col)q=q.eq(col,val);var r=await q;return r.count||0}
async function aOv(){var v=await Promise.all([cnt("profiles"),cnt("listings","status","pending"),cnt("listings","status","needs_info"),cnt("listings","status","ready"),cnt("listings","status","approved"),cnt("deals","status","pending_approval"),cnt("deals","status","seller_pending"),cnt("deals","status","in_progress")]);
var L=["المستخدمون","عروض قيد المراجعة","عروض تحتاج استكمال","معتمدة بانتظار نشر أصحابها","عروض منشورة","مشترون بانتظار الاعتماد","بانتظار توقيع البائع","صفقات قيد المتابعة"];
$("abody").innerHTML='<div class="cats">'+L.map(function(x,i){return'<div class="box"><b style="font-size:28px;color:var(--ac)">'+n(v[i])+'</b><p class="note" style="margin:0">'+x+'</p></div>'}).join("")+'</div>'}
async function adocs(x){var el=$("g_"+x.id);if(!el||!x.details)return;var h='',S=[["docs","صور التوثيق"],["check","صور آخر فحص"],["sched","جدول الأقساط المدفوعة"]];
for(var s=0;s<S.length;s++){var a=x.details[S[s][0]];if(!a||!a.length)continue;h+='<b style="font-size:14px;display:block;margin-top:8px">'+S[s][1]+'</b>';
for(var k=0;k<a.length;k++){var r=await sb.storage.from("inspections").createSignedUrl(String(a[k]),3600);if(r.data)h+='<a href="'+r.data.signedUrl+'" target="_blank" rel="noopener"><img src="'+r.data.signedUrl+'" alt="" style="width:100%;border-radius:10px;margin:4px 0"></a>'}}
el.innerHTML=h}
async function pmap(ids){var m={};ids=ids.filter(Boolean);if(ids.length){var p=await sb.from("profiles").select("id,email,full_name,phone").in("id",ids);(p.data||[]).forEach(function(u){m[u.id]=u})}return m}
function whoS(u){return u?esc((u.full_name||"—")+" · "+(u.phone||"—")+" · "+(u.email||"")):"—"}
async function aPd(){var r=await sb.from("listings").select("id,owner_id,category,title,city,details").eq("status","pending").order("created_at"),d=r.data||[],om=await pmap(d.map(function(x){return x.owner_id}));
$("abody").innerHTML=d.length?'<div class="grid">'+d.map(function(x){var C=CATS[x.category];if(!C)return"";
var ph=(x.details.photos||[]).map(function(p){return'<img src="'+esc(purl(p))+'" alt="" loading="lazy" style="width:100%;border-radius:10px;margin:4px 0">'}).join("");
return'<div class="card"><div class="in"><span class="tag">'+C.n+'</span><h3>'+esc(x.title)+'</h3><small>'+esc(x.city)+'</small>'+ph+'<div class="row"><span>صاحب العرض</span><b>'+whoS(om[x.owner_id])+'</b></div>'+'<div style="margin:10px 0">'+C.f.filter(function(q){return q[2]!=="i"}).map(function(q){return'<div class="row"><span>'+q[1]+'</span><b>'+fv(q[1],x.details[q[0]],q[2])+'</b></div>'}).join("")+'</div><div id="g_'+esc(x.id)+'"></div><div class="dact"><button class="btn" data-a="approve" data-id="'+esc(x.id)+'">اعتماد</button><button class="btn o" data-a="needs_info" data-id="'+esc(x.id)+'">يحتاج استكمال</button><button class="btn o" data-a="reject" data-id="'+esc(x.id)+'">رفض</button></div></div></div>'}).join("")+'</div>':'<p class="note">لا عروض قيد المراجعة.</p>';
d.forEach(adocs)}
async function aBu(){var r=await sb.from("deals").select("id,ref_no,buyer_id,status_changed_at,listings(title)").eq("status","pending_approval").order("status_changed_at"),d=r.data||[];
var ids=d.map(function(x){return x.buyer_id}),em={};
if(ids.length){var p=await sb.from("profiles").select("id,email,full_name,phone").in("id",ids);(p.data||[]).forEach(function(x){em[x.id]=(x.full_name||"")+" · "+(x.phone||"")+" · "+(x.email||"")})}
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+(Date.now()-new Date(x.status_changed_at)>864e5?'<span class="tag" style="background:#b4474b;color:#fff">متأخر</span> ':'')+esc(x.ref_no)+' · '+esc(x.listings?x.listings.title:"")+' · '+esc(em[x.buyer_id]||"")+'</span><span style="display:flex;gap:6px"><button class="btn" style="padding:4px 12px" data-d="y" data-id="'+esc(x.id)+'">اعتماد</button><button class="btn o" style="padding:4px 12px" data-d="n" data-id="'+esc(x.id)+'">رفض</button></span></div>'}).join(""):'<p class="note">لا طلبات مشترين بانتظار الاعتماد.</p>'}
async function aRm(){var r=await sb.from("deals").select("id,ref_no,buyer_id,listings(title,owner_id)").eq("status","in_progress").order("status_changed_at"),d=r.data||[];
var ids={},pr={};d.forEach(function(x){ids[x.buyer_id]=1;if(x.listings)ids[x.listings.owner_id]=1});var ks=Object.keys(ids);
if(ks.length){var p=await sb.from("profiles").select("id,email,full_name,phone").in("id",ks);(p.data||[]).forEach(function(u){pr[u.id]=u})}
var who=function(id){var u=pr[id];return u?esc((u.full_name||"")+" · "+(u.phone||"")+" · "+(u.email||"")):"—"};
$("abody").innerHTML=d.length?d.map(function(x){var t=x.listings?x.listings.title:"";return'<div class="box" style="margin-bottom:12px"><b>'+esc(x.ref_no)+' · '+esc(t)+'</b>'+
'<div class="row"><span>البائع</span><b>'+who(x.listings&&x.listings.owner_id)+'</b></div><div class="row"><span>المشتري</span><b>'+who(x.buyer_id)+'</b></div>'+
'<div class="dact"><button class="btn o" data-dd="'+esc(x.id)+'">التفاصيل</button><button class="btn" data-c="completed" data-id="'+esc(x.id)+'">تمّت</button><button class="btn o" data-c="cancelled" data-id="'+esc(x.id)+'">ملغاة</button></div></div>'}).join(""):'<p class="note">لا صفقات قيد المتابعة.</p>'}
function askPrice(cb){say('<h3>تمّت الصفقة: أدخل السعر النهائي</h3><label for="fp">السعر النهائي المتفق عليه (ريال)</label><input id="fp" type="number" min="1" inputmode="numeric"><p class="note" id="fcm" aria-live="polite">العمولة (٢٫٥٪): —</p><div class="dact"><button class="btn" id="fok">تأكيد وإغلاق العرض</button>'+GH+'</div>');
$("fp").oninput=function(){var v=+$("fp").value||0;$("fcm").textContent="العمولة (٢٫٥٪): "+(v?R(v*0.025):"—")};
$("fok").onclick=function(){var v=+$("fp").value;if(!(v>0)){$("fcm").textContent="أدخل سعرًا صحيحًا.";return}$("dg").close();cb(v)}}
var DLB={in_progress:"قيد المتابعة",completed:"تمّت",cancelled:"ملغاة"};
async function aDn(){var r=await sb.from("deals").select("id,ref_no,status,listings(title),deal_finance(final_price,commission_amount)").in("status",["completed","cancelled"]).order("status_changed_at",{ascending:false}).limit(100),d=r.data||[],tot=0;
var fn=function(x){var f=x.deal_finance;return Array.isArray(f)?f[0]:f};
d.forEach(function(x){var f=fn(x);if(x.status==="completed"&&f)tot+=+f.commission_amount||0});
$("abody").innerHTML=(d.length?'<div class="box" style="margin-bottom:12px"><b>إجمالي العمولات المسجّلة: '+R(tot)+'</b></div>':'')+(d.length?d.map(function(x){var f=fn(x);return'<div class="row"><span>'+esc(x.ref_no)+' · '+esc(x.listings?x.listings.title:"")+' · '+(DLB[x.status]||"")+(f?' · السعر '+R(f.final_price)+' · العمولة '+R(f.commission_amount):'')+'</span><button class="btn o" style="padding:4px 12px" data-dd="'+esc(x.id)+'">التفاصيل</button></div>'}).join(""):'<p class="note">لا صفقات منتهية بعد.</p>')}
async function adetail(id){
var r=await sb.from("deals").select("id,ref_no,status,buyer_id,listings(id,owner_id,category,title,city,details)").eq("id",id).single(),x=r.data;
if(!x||!x.listings){say('<p class="note">تعذّر تحميل الصفقة.</p><div class="dact">'+GH+'</div>');return}
var L=x.listings,C=CATS[L.category]||{n:"",f:[]},dt=L.details||{};
var res=await Promise.all([sb.from("agreements").select("kind,version,signed_at,signer").eq("deal_id",id).order("signed_at"),
sb.from("deal_notes").select("body,created_at,author").eq("deal_id",id).order("created_at"),
sb.from("deal_finance").select("final_price,commission_rate,commission_amount").eq("deal_id",id).maybeSingle()]);
var ag=res[0].data||[],nt=res[1].data||[],fin=res[2].data&&res[2].data.final_price?res[2].data:null;
var pm=await pmap([x.buyer_id,L.owner_id].concat(nt.map(function(z){return z.author})));
var rows=C.f.filter(function(q){return q[2]!=="i"}).map(function(q){return'<div class="row"><span>'+q[1]+'</span><b>'+fv(q[1],dt[q[0]],q[2])+'</b></div>'}).join("")+(dt.note?'<div class="row"><span>ملاحظات</span><b>'+esc(dt.note)+'</b></div>':'');
var AK={seller:"عقد وساطة البائع",buyer:"عقد وساطة المشتري"};
say('<h3>'+esc(x.ref_no)+' · '+esc(L.title)+'</h3><small style="color:var(--mut)">'+C.n+' · '+esc(L.city)+' · '+(DLB[x.status]||x.status)+'</small>'+
'<h4>الطرفان</h4><div class="row"><span>البائع</span><b>'+whoS(pm[L.owner_id])+'</b></div><div class="row"><span>المشتري</span><b>'+whoS(pm[x.buyer_id])+'</b></div>'+
'<h4>العقود الموقّعة</h4>'+(ag.length?ag.map(function(g){return'<div class="row"><span>'+(AK[g.kind]||g.kind)+' · الإصدار '+esc(g.version)+'</span><b>'+esc((g.signer&&g.signer.name)||"")+' · '+esc(new Date(g.signed_at).toLocaleString("ar-SA"))+'</b></div>'}).join(""):'<p class="note">لا عقود موقّعة.</p>')+
'<h4>بيانات العرض</h4>'+rows+'<div id="g_'+esc(L.id)+'"></div>'+
(fin?'<h4>العمولة</h4><div class="row"><span>السعر النهائي</span><b>'+R(fin.final_price)+'</b></div><div class="row"><span>العمولة ('+n(fin.commission_rate)+'٪)</span><b>'+R(fin.commission_amount)+'</b></div>':'')+
'<h4>ملاحظات داخلية (للإدارة فقط)</h4>'+(nt.length?nt.map(function(z){var u=pm[z.author];return'<div class="msg"><b>'+esc(u&&u.full_name||"الإدارة")+'</b> · <small>'+esc(new Date(z.created_at).toLocaleString("ar-SA"))+'</small><br>'+esc(z.body)+'</div>'}).join(""):'<p class="note">لا ملاحظات.</p>')+
'<label for="nb">ملاحظة جديدة</label><input id="nb" maxlength="1000"><div class="dact"><button class="btn" id="nadd">إضافة الملاحظة</button>'+GH+'</div>');
$("nadd").onclick=async function(){var v=$("nb").value.trim();if(!v)return;var w=await sb.from("deal_notes").insert({deal_id:id,body:v});if(!w.error)adetail(id)};
adocs(L)}
async function aLs(){var r=await sb.from("listings").select("id,owner_id,category,title,city,status").order("created_at",{ascending:false}).limit(100),d=r.data||[],om=await pmap(d.map(function(x){return x.owner_id}));
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+esc(x.title)+' · '+esc(x.city)+' <small>('+(CATS[x.category]?CATS[x.category].n:"")+' · '+(STL[x.status]||"")+')</small><br><small>'+whoS(om[x.owner_id])+'</small></span>'+(x.status!=="closed"?'<button class="btn o" style="padding:4px 12px" data-a="close" data-id="'+esc(x.id)+'">إغلاق</button>':'')+'</div>'}).join(""):'<p class="note">لا عروض.</p>'}
async function aUs(){var r=await sb.from("profiles").select("id,email,role,full_name,phone").order("created_at",{ascending:false}).limit(200),d=r.data||[];
var O=function(x,v,t){return'<option value="'+v+'"'+(x.role===v?" selected":"")+'>'+t+'</option>'};
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+whoS(x)+'</span>'+(role==="admin"?'<select data-u="'+esc(x.id)+'" aria-label="الدور" style="width:auto">'+O(x,"user","مستخدم")+O(x,"moderator","مشرف")+O(x,"admin","أدمن")+'</select>':'<b>'+esc(x.role)+'</b>')+'</div>'}).join(""):'<p class="note">لا مستخدمين.</p>'}
async function aAu(){var r=await sb.from("audit_log").select("action,entity,detail,at").order("at",{ascending:false}).limit(50),d=r.data||[];
$("abody").innerHTML=d.length?d.map(function(x){return'<div class="row"><span>'+esc(x.action)+' · '+esc(x.entity||"")+' '+esc(JSON.stringify(x.detail||{}))+'</span><small>'+esc(new Date(x.at).toLocaleString("ar-SA"))+'</small></div>'}).join(""):'<p class="note">لا سجلات بعد.</p>'}
$("abody").onclick=async function(e){var b=e.target.closest("button");if(!b)return;var d=b.dataset;
if(d.a){var go=async function(note){var r=await sb.rpc("review_listing",{p_id:d.id,p_action:d.a,p_note:note||null});if(!r.error){adm();loadListings()}};
if(d.a==="approve"||d.a==="close")go();else askNote(d.a==="reject"?"سبب الرفض":"ما المطلوب استكماله؟",go)}
else if(d.d){var g2=async function(note){var r=await sb.rpc("decide_buyer",{p_deal:d.id,p_approve:d.d==="y",p_note:note||null});if(!r.error)adm()};
if(d.d==="y")g2();else askNote("سبب الرفض",g2)}
else if(d.dd)adetail(d.dd);else if(d.c){var fin=async function(price){var r=await sb.rpc("complete_deal",{p_deal:d.id,p_outcome:d.c,p_final_price:price||null});if(!r.error){adm();loadListings()}else say('<p class="note">تعذّر تنفيذ الطلب. حدّث الصفحة وحاول مرة أخرى.</p><div class="dact">'+GH+'</div>')};
if(d.c==="completed")askPrice(fin);else askOk("تأكيد: إلغاء الصفقة؟ سيرجع العرض متاحًا.",function(){fin()})}};
$("abody").onchange=async function(e){var x=e.target.closest("select[data-u]");if(!x)return;await sb.rpc("set_user_role",{p_user:x.getAttribute("data-u"),p_role:x.value});adm()};
