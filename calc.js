window.V=window.V||{};window.V.calc="a10";
// حاسبة الإلغاء مقابل التنازل
function calc(){
var p=+$("cp").value||0,d=+$("cd").value||0,x=+$("cx").value||0,y=+$("cy").value||1;
var cut=p*x/100,back=Math.max(0,d-cut),loss=d-back,rem=Math.max(0,p-d);
$("cr").innerHTML='<h3>النتيجة</h3>'+
'<div class="row"><span>لو ألغيت: يرجع لك</span><b class="bad">'+R(back)+'</b></div>'+
'<div class="row"><span>خسارتك بالإلغاء</span><b class="bad">'+R(loss)+'</b></div>'+
'<div class="row"><span>لو تنازلت عبر عقود منفذ: تستلم</span><b class="ok">'+R(d)+'</b></div>'+
'<div class="row"><span>المتبقي على المشتري</span><b>'+R(rem)+'</b></div>'+
'<div class="row"><span>القسط الشهري التقريبي للمشتري</span><b>'+R(rem/(y*12))+'</b></div>'+
'<div class="big2 ok">توفّر '+R(loss)+'</div>'}
["cp","cd","cx","cy"].forEach(function(i){$(i).oninput=calc});calc();
